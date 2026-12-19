import asyncio
import time
from typing import cast
from uuid import UUID, uuid4

import socketio
from fastapi import APIRouter
from langchain_openai import ChatOpenAI
from langfuse import get_client, propagate_attributes
from loguru import logger
from openai import (
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    BadRequestError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
)

from src.config import (
    DYNAMIC_TITLE_PROMPT,
    STATIC_TITLE_PROMPT,
    config,
    node_no_question_prompt,
    node_repeat_question_prompt,
    root_question_prompt,
    subnode_no_question_prompt,
    subnode_repeat_question_prompt,
)
from src.endpoints.graph import (
    default_user_graph_context,
    fetch_subnode_stream,
    lookup_subnode,
    user_graph_contexts,
)
from src.models.auth import AuthentikUser
from src.models.chat_message import ChatMessage
from src.models.json_value import JsonValue
from src.models.session import Session as ChatSession
from src.models.session import SessionMessage, TitleCandidate
from src.stores.postgres import DEFAULT_SESSION_NAME, postgres_store
from src.stores.redis import redis_store
from src.utility.chat_util import (
    bind_user,
    emit_to_user,
    push_chat_message,
    push_chat_message_stream,
    register_socketio,
    sid_connections,
    stream_agent_events,
    unbind_sid,
)
from src.utility.log_util import end_session, start_session
from src.utility.session_store import (
    ACTIVE_SESSION_KEY,
    get_active_session_id,
    parse_session_id,
    set_active_session_id,
)

cors_origins = [config["frontend_origin"]]

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=cors_origins,
    cors_credentials=True,
)

register_socketio(sio)

# Starlette strips the mount prefix before forwarding requests to this app, so
# every request reaching it is already a Socket.IO request.
#
# python-socketio stubs type socketio_path as str, but runtime accepts None
# to route all traffic here after Starlette strips the mount prefix.
socket_app = socketio.ASGIApp(sio, socketio_path=None)  # pyright: ignore[reportArgumentType]
chat_router = APIRouter()

_title_generation_locks: set[str] = set()

user_title_settings: dict[str, bool] = {}

_pending_title_candidates: dict[str, TitleCandidate] = {}

CANDIDATE_TITLE_TIMEOUT_SECONDS = 20.0


def _payload_str(data: dict[str, object], key: str) -> str | None:
    value = data.get(key)
    return value if isinstance(value, str) else None


def _payload_int(data: dict[str, object], key: str) -> int | None:
    value = data.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        return None
    try:
        return int(value)
    except ValueError:
        return None


def _resolve_selected_subnode(
    data: dict[str, object], current_node_id: int, current: str
) -> tuple[int, str]:
    selected_node_id = _payload_int(data, "selected_node_id")
    if selected_node_id is None:
        return current_node_id, current

    if selected_node_id == 1:
        return selected_node_id, "root"
    subnode = lookup_subnode(selected_node_id)
    if subnode is not None:
        return selected_node_id, subnode
    return current_node_id, current


async def _resolve_active_session(
    user_id: str,
    session_state: dict[str, object] | None = None,
    create: bool = False,
) -> ChatSession | None:
    session_id = get_active_session_id(user_id)
    active_session = None

    if session_id is not None:
        active_session = await postgres_store.get_session(user_id, session_id)

    if active_session is None and session_state is not None:
        session_id = parse_session_id(session_state.get(ACTIVE_SESSION_KEY))
        if session_id is not None:
            active_session = await postgres_store.get_session(user_id, session_id)

    if active_session is None:
        active_session = await postgres_store.get_latest_session(user_id)

    if active_session is None and create:
        active_session = await postgres_store.create_session(user_id)

    if active_session is not None:
        set_active_session_id(user_id, active_session.session_id)

    return active_session


def _format_history_text(messages: list[SessionMessage]) -> str:
    labels = {"ai": "AI", "user": "User"}
    return "\n".join(
        f"{labels.get(item.role, item.role)}: {item.content}" for item in messages
    )


def _fallback_session_title(user_msg: str) -> str:
    title = " ".join(user_msg.split())
    if not title:
        return DEFAULT_SESSION_NAME
    if len(title) > 80:
        return f"{title[:77].rstrip()}..."
    return title


def _sanitize_session_title(raw_title: object) -> str | None:
    if isinstance(raw_title, list):
        raw_title = " ".join(str(item) for item in cast(list[object], raw_title))

    title = " ".join(str(raw_title).split()).strip(" \"'")
    if title.lower().startswith("title:"):
        title = title[6:].strip()
    title = title.rstrip(".")

    if not title:
        return None
    if len(title) > 80:
        title = f"{title[:77].rstrip()}..."
    return title


async def _generate_session_title(user_msg: str, ai_response: str) -> str | None:
    llm = ChatOpenAI(
        model=config["llm_model"],
        base_url=config["openai_host"],
    )
    result = await llm.ainvoke(
        STATIC_TITLE_PROMPT.format(question=user_msg, answer=ai_response[:200])
    )
    return _sanitize_session_title(result.content)


async def _generate_dynamic_title(conversation_text: str) -> str | None:
    llm = ChatOpenAI(
        model=config["llm_model"],
        base_url=config["openai_host"],
    )
    result = await llm.ainvoke(
        DYNAMIC_TITLE_PROMPT.format(conversation_text=conversation_text)
    )
    return _sanitize_session_title(result.content)


async def _emit_title_updated(
    user_id: str,
    session_id: UUID,
    title: str,
    previous_name: str | None = None,
) -> None:
    payload: dict[str, JsonValue] = {"session_id": str(session_id), "name": title}
    if previous_name is not None:
        payload["previous_name"] = previous_name
    await emit_to_user(user_id, "session_title_updated", payload)


async def _update_session_title(
    user_id: str,
    session_id: UUID,
    user_msg: str,
    ai_response: str,
) -> None:
    title = _fallback_session_title(user_msg)
    try:
        generated_title = await _generate_session_title(user_msg, ai_response)
        if generated_title:
            title = generated_title
    except (APIConnectionError, APITimeoutError, RateLimitError) as exc:
        logger.warning(
            f"Temporary OpenAI failure while generating session title: {exc}"
        )
    except (
        AuthenticationError,
        BadRequestError,
        NotFoundError,
        PermissionDeniedError,
    ) as exc:
        logger.error(
            f"OpenAI configuration error while generating session title: {exc}"
        )
    except Exception as exc:
        logger.warning(f"Unexpected failure while generating AI session title: {exc}")

    try:
        session = await postgres_store.update_session_name(user_id, session_id, title)
        if session:
            await _emit_title_updated(user_id, session_id, session.name)
    except Exception as exc:
        logger.warning(f"Failed to update session title: {exc}")


async def _update_session_title_dynamic(
    user_id: str,
    session_id: UUID,
) -> None:
    title = DEFAULT_SESSION_NAME
    try:
        messages = await postgres_store.list_messages(user_id, session_id, limit=20)
        labels = {"ai": "AI", "user": "User"}
        conversation_text = "\n".join(
            f"{labels.get(m.role, m.role)}: {m.content}" for m in messages
        )
        title = _fallback_session_title(messages[0].content if messages else "")
        generated_title = await _generate_dynamic_title(conversation_text)
        if generated_title:
            title = generated_title
    except (APIConnectionError, APITimeoutError, RateLimitError) as exc:
        logger.warning(
            f"Temporary OpenAI failure while generating dynamic title: {exc}"
        )
    except (
        AuthenticationError,
        BadRequestError,
        NotFoundError,
        PermissionDeniedError,
    ) as exc:
        logger.error(
            f"OpenAI configuration error while generating dynamic title: {exc}"
        )
    except Exception as exc:
        logger.warning(f"Unexpected failure while generating dynamic title: {exc}")

    if user_title_settings.get(user_id, True):
        try:
            previous = await postgres_store.get_session(user_id, session_id)
            if not previous:
                return
            previous_name = previous.name
            session = await postgres_store.update_session_name(
                user_id, session_id, title, current_name=None
            )
            if session:
                _ = await postgres_store.update_session_meta(
                    user_id,
                    session_id,
                    last_title_message_count=session.message_count,
                )
                await _emit_title_updated(
                    user_id,
                    session_id,
                    session.name,
                    previous_name=previous_name,
                )
        except Exception as exc:
            logger.warning(f"Failed to update dynamic session title: {exc}")
        return

    # Advance generation counter so a rejected candidate isn't re-offered every message.
    try:
        session = await postgres_store.get_session(user_id, session_id)
        if not session:
            return
        _ = await postgres_store.update_session_meta(
            user_id,
            session_id,
            last_title_message_count=session.message_count,
        )
        _purge_expired_title_candidates()
        candidate_id = str(uuid4())
        expires_at = time.time() + CANDIDATE_TITLE_TIMEOUT_SECONDS
        _pending_title_candidates[candidate_id] = TitleCandidate(
            user_id=user_id,
            session_id=session_id,
            name=title,
            expires_at=expires_at,
        )
        await emit_to_user(
            user_id,
            "session_title_candidate",
            {
                "candidate_id": candidate_id,
                "session_id": str(session_id),
                "name": title,
                "expires_at_ms": int(expires_at * 1000),
            },
        )
    except Exception as exc:
        logger.warning(f"Failed to queue dynamic session title candidate: {exc}")


def _purge_expired_title_candidates() -> None:
    now = time.time()
    expired = [
        candidate_id
        for candidate_id, candidate in _pending_title_candidates.items()
        if now >= candidate.expires_at
    ]
    for candidate_id in expired:
        _ = _pending_title_candidates.pop(candidate_id, None)


def _schedule_session_title(
    user_id: str, session_id: UUID, user_msg: str, ai_response: str
) -> None:
    _ = asyncio.create_task(
        _update_session_title(user_id, session_id, user_msg, ai_response)
    )


def _schedule_dynamic_title(user_id: str, session_id: UUID) -> None:
    _ = asyncio.create_task(_update_session_title_dynamic(user_id, session_id))


async def _maybe_generate_title(
    user_id: str,
    session_id: UUID,
    user_msg: str,
    ai_response: str,
) -> None:
    session = await postgres_store.get_session(user_id, session_id)
    if not session or session.title_overwritten:
        return

    lock_key = str(session_id)
    if lock_key in _title_generation_locks:
        return

    if session.name != DEFAULT_SESSION_NAME and session.title_type != "dynamic":
        return

    if session.name != DEFAULT_SESSION_NAME and session.title_type == "dynamic":
        if session.message_count < session.last_title_message_count + 20:
            return

    _title_generation_locks.add(lock_key)
    try:
        if session.name == DEFAULT_SESSION_NAME:
            _schedule_session_title(user_id, session_id, user_msg, ai_response)
        elif session.title_type == "dynamic":
            _schedule_dynamic_title(user_id, session_id)
    finally:
        _title_generation_locks.discard(lock_key)


async def _store_chat_message(
    user_id: str,
    session_id: UUID,
    role: str,
    content: str,
) -> None:
    session_role = "ai" if role == "ai" else "user"
    redis_role = "assistant" if session_role == "ai" else "user"

    _ = await postgres_store.add_message(user_id, session_id, session_role, content)
    await redis_store.store_message(
        str(session_id),
        ChatMessage(role=redis_role, message=content),
    )
    await postgres_store.increment_message_count(user_id, session_id)


@sio.event
async def connect(
    sid: str,
    environ: dict[str, object],
    _auth: dict[str, object] | None,
) -> None:
    """
    Called when a client initiates a Socket.IO connection.
    Loads user from ASGI session (already decoded by SessionMiddleware).
    """
    scope = cast(dict[str, object], environ.get("asgi.scope") or {})
    session = cast(dict[str, object], scope.get("session") or {})
    user = session.get("user")

    if not user:
        print("❌ Rejecting socket: no user in session")
        raise ConnectionRefusedError("unauthorized")

    user_id = cast(AuthentikUser, user)["sub"]
    bind_user(user_id, sid)
    user_title_settings[user_id] = bool(session.get("dynamic_title", True))
    _ = await _resolve_active_session(user_id, session, create=False)
    # Preserve graph focus across reconnects and additional tabs. The client also
    # sends its current selection with every message, which remains authoritative.
    _ = user_graph_contexts.setdefault(user_id, default_user_graph_context())
    _ = start_session(user_id, sid)
    print(f"✓ Socket connected: {sid} user={user_id}")


@sio.event
async def disconnect(sid: str, _reason: str | None = None) -> None:
    user_id = unbind_sid(sid)
    end_session(user_id, sid)
    print(f"⚠ Socket disconnected sid={sid} user={user_id}")


@sio.event
async def send_message(sid: str, data: dict[str, object]) -> None:
    user_id = sid_connections.get(sid)
    if not user_id:
        return

    raw_message = _payload_str(data, "message")
    user_msg = raw_message.strip() if raw_message else ""
    if not user_msg:
        return

    active_session = await _resolve_active_session(user_id, create=True)
    if active_session is None:
        return

    durable_session_id = active_session.session_id
    durable_session_id_str = str(durable_session_id)

    # --------------------------------------------------
    # Create a single Langfuse trace for this chat turn
    # --------------------------------------------------
    langfuse = get_client()
    trace_id = langfuse.create_trace_id()
    print(f"[TRACE] send_message trace_id={trace_id} user={user_id}")

    with (
        langfuse.start_as_current_observation(
            as_type="span",
            name="chat_turn",
            trace_context={"trace_id": trace_id},
        ) as root_span,
        propagate_attributes(
            user_id=user_id,
            session_id=durable_session_id_str,
            trace_name="chat_turn",
        ),
    ):
        _ = root_span.update(input={"message": user_msg})

        limit = int(config.get("chat_history_limit", 0))
        history_items = await postgres_store.list_messages(
            user_id,
            durable_session_id,
            limit,
        )
        history_text = _format_history_text(history_items)
        await _store_chat_message(user_id, durable_session_id, "user", user_msg)

        ctx = user_graph_contexts[user_id]

        selected_node_id, selected_subnode = _resolve_selected_subnode(
            data,
            ctx.get("selected_node_id", 1),
            ctx.get("selected_subnode", "root"),
        )
        ctx["selected_node_id"] = selected_node_id
        ctx["selected_subnode"] = selected_subnode
        dialogue_state_asked = bool(ctx.get("dialogue_state_asked", False))
        prefetched = (ctx.get("prefetched") or {}).get(selected_subnode)

        trace_input = {
            "message": user_msg,
            "selected_node_id": selected_node_id,
            "selected_subnode": selected_subnode,
        }
        _ = root_span.update(input=trace_input)

        full_response = ""

        if dialogue_state_asked or selected_subnode != "root":
            try:
                prior_question = ctx.get("latest_question") or ctx.get(
                    "previous_question"
                )
                if prior_question and user_msg.lower() == "yes":
                    # Use prefetched if available
                    if prefetched:
                        full_response = prefetched
                        await _store_chat_message(
                            user_id,
                            durable_session_id,
                            "ai",
                            full_response,
                        )
                        await _maybe_generate_title(
                            user_id,
                            durable_session_id,
                            user_msg,
                            full_response,
                        )
                        await push_chat_message_stream(
                            user_id,
                            "on_chat_model_stream",
                            prefetched,
                            selected_subnode,
                        )
                        await push_chat_message_stream(
                            user_id,
                            "done",
                            prefetched,
                            selected_subnode,
                        )
                        _ = root_span.update(output={"response": full_response})
                        langfuse.flush()
                        return

                    question = prior_question
                else:
                    ctx["latest_question"] = user_msg
                    ctx["prefetched"] = {}
                    question = user_msg

                await fetch_subnode_stream(
                    user_id,
                    question,
                    selected_subnode,
                    history_text=history_text,
                    trace_id=trace_id,
                    session_id=durable_session_id_str,
                    selected_node_id=selected_node_id,
                )
                full_response = ctx.get("prefetched", {}).get(selected_subnode, "")
                await _store_chat_message(
                    user_id,
                    durable_session_id,
                    "ai",
                    full_response,
                )
                await _maybe_generate_title(
                    user_id,
                    durable_session_id,
                    user_msg,
                    full_response,
                )
                await push_chat_message_stream(
                    user_id,
                    "done",
                    full_response,
                    selected_subnode,
                )
                _ = root_span.update(output={"response": full_response})
                langfuse.flush()
                return

            finally:
                ctx["dialogue_state_asked"] = False

        # --------------------------------------------------
        # NORMAL ROOT WORKFLOW (user asked a new question in chat)
        # --------------------------------------------------
        ctx["previous_question"] = ctx.get("latest_question")
        ctx["latest_question"] = user_msg
        ctx["dialogue_state_asked"] = False

        synthetic_prompt = root_question_prompt(user_msg, history_text)

        async for evt in stream_agent_events(
            synthetic_prompt,
            user_id=user_id,
            trace_id=trace_id,
            session_id=durable_session_id_str,
        ):
            event_type = evt["type"]
            event_data = evt["data"]

            if event_type != "on_chat_model_stream":
                await push_chat_message_stream(user_id, event_type, event_data, "root")
                continue

            if event_data:
                await push_chat_message_stream(
                    user_id, "on_chat_model_stream", event_data, "root"
                )
                full_response += event_data

        # --------------------------------------------------
        # FINALIZE ROOT RESPONSE
        # --------------------------------------------------
        await _store_chat_message(user_id, durable_session_id, "ai", full_response)
        await _maybe_generate_title(
            user_id,
            durable_session_id,
            user_msg,
            full_response,
        )
        ctx.setdefault("prefetched", {})["root"] = full_response

        _ = root_span.update(output={"response": full_response})

        await push_chat_message_stream(user_id, "done", full_response, "root")

    langfuse.flush()


@sio.event
async def select_node(sid: str, data: dict[str, object]) -> None:
    user_id = sid_connections.get(sid)
    if not user_id:
        return

    node_id = _payload_int(data, "node_id")
    if node_id is None:
        return
    ctx = user_graph_contexts[user_id]
    question = ctx.get("latest_question")

    if node_id == 1:
        ctx["selected_node_id"] = 1
        ctx["selected_subnode"] = "root"
        ctx["dialogue_state_asked"] = False

        if not question:
            await push_chat_message(
                user_id,
                node_no_question_prompt(),
                "system_prompt",  # ← was missing
            )
        else:
            await push_chat_message(
                user_id,
                node_repeat_question_prompt(question),
                "system_prompt",  # ← was missing
            )
        ctx["dialogue_state_asked"] = True
        ctx["previous_question"] = question
        return

    subnode = lookup_subnode(node_id)
    if subnode is not None:
        ctx["selected_node_id"] = node_id
        ctx["selected_subnode"] = subnode
        ctx["dialogue_state_asked"] = False

        if not question:
            await push_chat_message(
                user_id,
                subnode_no_question_prompt(subnode),
                "system_prompt",
            )
        else:
            await push_chat_message(
                user_id,
                subnode_repeat_question_prompt(subnode, question),
                "system_prompt",
            )

        ctx["dialogue_state_asked"] = True
        ctx["previous_question"] = question


async def _resolve_title_candidate(
    user_id: str, candidate_id: str
) -> TitleCandidate | None:
    """Fetch a pending candidate, enforcing ownership and expiry."""
    candidate = _pending_title_candidates.get(candidate_id)
    if candidate is None:
        return None
    if candidate.user_id != user_id:
        return None
    if time.time() >= candidate.expires_at:
        _ = _pending_title_candidates.pop(candidate_id, None)
        return None
    return candidate


@sio.event(
    namespace="/"
)  # Stub workaround: bare @sio.event is typed as None; "/" selects the typed overload.
async def session_title_accept(sid: str, data: dict[str, object]) -> None:
    user_id = sid_connections.get(sid)
    if not user_id:
        return

    candidate_id = _payload_str(data, "candidate_id")
    if not candidate_id:
        return
    candidate = await _resolve_title_candidate(user_id, candidate_id)
    if candidate is None:
        return

    session_id = candidate.session_id
    _ = _pending_title_candidates.pop(candidate_id, None)

    try:
        session = await postgres_store.update_session_name(
            user_id, session_id, candidate.name, current_name=None
        )
        if session:
            await _emit_title_updated(user_id, session_id, session.name)
    except Exception as exc:
        logger.warning(f"Failed to apply accepted session title: {exc}")


@sio.event(namespace="/")
async def session_title_reject(sid: str, data: dict[str, object]) -> None:
    user_id = sid_connections.get(sid)
    if not user_id:
        return

    candidate_id = _payload_str(data, "candidate_id")
    if not candidate_id:
        return
    candidate = await _resolve_title_candidate(user_id, candidate_id)
    if candidate is None:
        return

    _ = _pending_title_candidates.pop(candidate_id, None)


@sio.event(namespace="/")
async def session_title_revert(sid: str, data: dict[str, object]) -> None:
    user_id = sid_connections.get(sid)
    if not user_id:
        return

    session_id = parse_session_id(data.get("session_id"))
    raw_name = _payload_str(data, "name")
    if session_id is None or raw_name is None:
        return
    name = raw_name.strip()
    if not name:
        return

    try:
        session = await postgres_store.update_session_name(
            user_id, session_id, name, current_name=None
        )
        if session:
            _ = await postgres_store.update_session_meta(
                user_id,
                session_id,
                last_title_message_count=session.message_count,
            )
            await _emit_title_updated(user_id, session_id, session.name)
    except Exception as exc:
        logger.warning(f"Failed to revert session title: {exc}")
