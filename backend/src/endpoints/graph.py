from collections import defaultdict
from typing import cast

from fastapi import APIRouter, FastAPI, Request

from src.config import subnode_question_prompt
from src.endpoints.auth import CurrentUser
from src.models.graph_context import UserGraphContext
from src.utility.chat_util import (
    push_chat_message_stream,
    stream_agent_events,
)
from src.utility.graph_api_models import GraphResponse
from src.utility.graph_data_loader import KnowledgeGraphData
from src.utility.typedb_graph import select_subgraph

graph_router = APIRouter()

# =====================================================
# Subnode Mapping
# =====================================================

SUBNODE_MAP = {
    2: "Best practices",
    3: "Target groups",
    4: "Strategic overview",
    5: "Best practices / Scientific literature",
    6: "Best practices / Grey literature",
    7: "Best practices / Project reports",
    8: "Target groups / Scientific literature",
    9: "Target groups / Grey literature",
    10: "Target groups / Project reports",
    11: "Strategic overview / Scientific literature",
    12: "Strategic overview / Grey literature",
    13: "Strategic overview / Project reports",
}

SUBNODES = list(SUBNODE_MAP.values())

# POC(fcose): the legacy subnode map only applies to the old research dataset.
# The bookstore payload reuses low node ids for addresses and cities, so using
# the map against it would trigger unrelated prompts. The flag defaults to on
# so unit tests and the old dataset keep working; the app sets it on startup.
_legacy_subnodes_enabled = True


def set_graph_dataset(kg_data: KnowledgeGraphData | None) -> None:
    """Disable legacy subnode ids when the loaded graph is not the old dataset."""
    global _legacy_subnodes_enabled
    types: set[str] = (
        {node.type for node in kg_data.entities.values()} if kg_data else set()
    )
    _legacy_subnodes_enabled = not bool(types & {"hardback", "paperback", "ebook"})


def lookup_subnode(node_id: int) -> str | None:
    """Return the legacy subnode name for an id, or None when disabled."""
    if not _legacy_subnodes_enabled:
        return None
    return SUBNODE_MAP.get(node_id)


NODE_CLASSIFICATION_FILTERS: dict[int, tuple[list[str] | None, list[str] | None]] = {
    2: (["best_practices"], None),
    3: (["target_groups"], None),
    4: (["strategic_overview"], None),
    5: (["best_practices"], ["scientific_literature"]),
    6: (["best_practices"], ["grey_literature"]),
    7: (["best_practices"], ["project_report"]),
    8: (["target_groups"], ["scientific_literature"]),
    9: (["target_groups"], ["grey_literature"]),
    10: (["target_groups"], ["project_report"]),
    11: (["strategic_overview"], ["scientific_literature"]),
    12: (["strategic_overview"], ["grey_literature"]),
    13: (["strategic_overview"], ["project_report"]),
}

# =====================================================
# Per-user Graph Context
# =====================================================


def default_user_graph_context() -> UserGraphContext:
    return {
        "selected_subnode": "root",
        "selected_node_id": 1,
        "latest_question": None,
        "previous_question": None,
        "latest_keywords": [],
        "prefetched": {},
        "pending": {},
        "dialogue_state_asked": False,
    }


user_graph_contexts: defaultdict[str, UserGraphContext] = defaultdict(
    default_user_graph_context
)

# =====================================================
# Prefetch Logic
# =====================================================


async def fetch_subnode_stream(
    user_id: str,
    question: str,
    subnode: str,
    history_text: str = "",
    trace_id: str | None = None,
    session_id: str | None = None,
    selected_node_id: int | None = None,
) -> None:
    """
    Stream an LLM response for a subnode question.

    :param user_id: Authenticated user id.
    :param question: The user's question text.
    :param subnode: Which subnode perspective to use.
    :param history_text: Existing conversation context to include in the prompt.
    :param trace_id: Optional Langfuse trace id to keep all
        observations under a single per-turn trace.
    :param session_id: Optional durable chat session id used as Langfuse session_id.
    """
    ctx = user_graph_contexts[user_id]

    try:
        if selected_node_id is None:
            required_user_personas, required_literature_kinds = None, None
        else:
            required_user_personas, required_literature_kinds = (
                NODE_CLASSIFICATION_FILTERS.get(selected_node_id, (None, None))
            )
        synthetic_prompt = subnode_question_prompt(
            question,
            subnode,
            history_text,
            required_user_personas=required_user_personas,
            required_literature_kinds=required_literature_kinds,
        )

        full_response = ""

        # ← Direct generator call — no HTTP, no SSE parsing
        async for evt in stream_agent_events(
            synthetic_prompt,
            user_id=user_id,
            trace_id=trace_id,
            session_id=session_id,
        ):
            event_type = evt["type"]
            event_data = evt["data"]

            await push_chat_message_stream(user_id, event_type, event_data, subnode)

            if event_type == "on_chat_model_stream" and event_data:
                full_response += event_data

        ctx["prefetched"][subnode] = full_response
        await push_chat_message_stream(user_id, "done", full_response)

    except Exception as e:
        print(f"[PREFETCH ERROR - {subnode}] {e}")


# =====================================================
# Graph Node Selection Endpoint
# =====================================================


# Full graph endpoint, to be called on session start and after each question is answered


@graph_router.get("/graph")
async def get_full_graph(
    request: Request,
    user: CurrentUser,
    focus: int | None = None,
    hops: int = 1,
) -> GraphResponse:
    user_id = user["sub"]
    ctx = user_graph_contexts[user_id]

    app = cast(FastAPI, request.app)
    kg_data = cast(KnowledgeGraphData | None, app.state.kg_data)

    if kg_data is None:
        return GraphResponse(
            nodes=[],
            edges=[],
            error="not_loaded",
        )

    full = GraphResponse(
        nodes=list(kg_data.entities.values()),
        edges=list(kg_data.relations.values()),
    )
    if focus is not None:
        # POC(fcose): manual stand-in for the MCP server choosing a subgraph.
        return select_subgraph(full, focus, max(1, min(hops, 3)))

    selected_node_id = ctx.get("selected_node_id", 1)
    if selected_node_id == 1:
        selected_subnode = None
    else:
        selected_subnode = kg_data.entities.get(selected_node_id)

    return GraphResponse(
        nodes=full.nodes,
        edges=full.edges,
        selected_subnode=selected_subnode,
        error=None,
    )


# POC(fcose): book options for the temporary focus picker. The MCP server will
# replace this with query-driven selection.
@graph_router.get("/graph/options")
async def get_graph_options(request: Request, user: CurrentUser) -> dict[str, object]:
    _ = user
    app = cast(FastAPI, request.app)
    kg_data = cast(KnowledgeGraphData | None, app.state.kg_data)
    if kg_data is None:
        return {"options": []}

    book_types = {"hardback", "paperback", "ebook"}
    options = [
        {"id": node.id, "type": node.type, "title": node.title}
        for node in kg_data.entities.values()
        if node.type in book_types
    ]
    options.sort(key=lambda item: str(item["title"]).lower())
    return {"options": options}
