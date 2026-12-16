import asyncio
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID, uuid4

import pytest
from fastapi import HTTPException, Request

from src.endpoints import sessions as sessions_module
from src.models.session import Session, SessionMessage
from src.utility.session_store import ACTIVE_SESSION_KEY, active_session_ids


class _FakeSessionStore:
    def __init__(self) -> None:
        self.session: Session = Session(
            session_id=uuid4(),
            user_id="user-1",
            name="Energy Poverty Actions",
            updated_at=datetime.now(UTC),
            message_count=2,
            title_type="dynamic",
            title_overwritten=False,
            last_title_message_count=0,
        )
        self.foreign_session: Session = Session(
            session_id=uuid4(),
            user_id="user-2",
            name="Foreign",
            updated_at=datetime.now(UTC),
            message_count=0,
            title_type="dynamic",
            title_overwritten=False,
            last_title_message_count=0,
        )
        self.messages: list[SessionMessage] = [
            SessionMessage(
                message_id=uuid4(),
                role="user",
                content="What works?",
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
            ),
            SessionMessage(
                message_id=uuid4(),
                role="ai",
                content="Targeted support works best.",
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
            ),
        ]
        self.created_session: Session | None = None

    async def create_session(
        self,
        user_id: str,
        name: str = "New session",
        title_type: Literal["static", "dynamic"] = "dynamic",
    ) -> Session:
        self.created_session = Session(
            session_id=uuid4(),
            user_id=user_id,
            name=name,
            updated_at=datetime.now(UTC),
            message_count=0,
            title_type=title_type,
            title_overwritten=False,
            last_title_message_count=0,
        )
        return self.created_session

    async def list_sessions(self, user_id: str) -> list[Session]:
        return [self.session] if user_id == self.session.user_id else []

    async def get_session(self, user_id: str, session_id: UUID) -> Session | None:
        if user_id == self.session.user_id and session_id == self.session.session_id:
            return self.session
        return None

    async def list_messages(
        self, user_id: str, session_id: UUID
    ) -> list[SessionMessage]:
        if user_id == self.session.user_id and session_id == self.session.session_id:
            return self.messages
        return []

    async def update_session_meta(
        self,
        user_id: str,
        session_id: UUID,
        name: str | None = None,
        title_type: Literal["static", "dynamic"] | None = None,
        title_overwritten: bool | None = None,
        last_title_message_count: int | None = None,
    ) -> Session | None:
        if user_id != self.session.user_id or session_id != self.session.session_id:
            return None
        if name is not None:
            self.session.name = name
        if title_type is not None:
            self.session.title_type
        if title_overwritten is not None:
            self.session.title_overwritten = title_overwritten
        if last_title_message_count is not None:
            self.session.last_title_message_count = last_title_message_count
        return self.session


def _request_with_session(session: dict[str, object]) -> Request:
    return Request({"type": "http", "session": session})


def _install_fake_store(
    monkeypatch: pytest.MonkeyPatch, fake_store: _FakeSessionStore
) -> None:
    monkeypatch.setattr(sessions_module, "postgres_store", fake_store)


def test_list_sessions_returns_only_current_user_sessions(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        response = await sessions_module.list_sessions(user={"sub": "user-1"})

        assert response == [fake_store.session]

    asyncio.run(exercise_endpoint())


def test_create_session_updates_http_and_socket_visible_state(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        request = _request_with_session({})
        _install_fake_store(monkeypatch, fake_store)
        active_session_ids.clear()

        response = await sessions_module.create_session(
            request,
            user={"sub": "user-1"},
        )

        assert fake_store.created_session is not None
        assert response.session_id == fake_store.created_session.session_id
        assert response.user_id == "user-1"
        assert active_session_ids["user-1"] == response.session_id
        assert request.session[ACTIVE_SESSION_KEY] == str(response.session_id)

    asyncio.run(exercise_endpoint())


def test_get_session_returns_session_and_messages(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        response = await sessions_module.get_session(
            fake_store.session.session_id,
            user={"sub": "user-1"},
        )

        assert response.session.session_id == fake_store.session.session_id
        assert [message.role for message in response.messages] == ["user", "ai"]
        assert [message.content for message in response.messages] == [
            "What works?",
            "Targeted support works best.",
        ]

    asyncio.run(exercise_endpoint())


def test_get_session_returns_404_for_foreign_session(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        with pytest.raises(HTTPException) as exc:
            _ = await sessions_module.get_session(
                fake_store.foreign_session.session_id,
                user={"sub": "user-1"},
            )

        assert exc.value.status_code == 404

    asyncio.run(exercise_endpoint())


def test_activate_session_updates_http_and_socket_visible_state(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        request = _request_with_session({})
        _install_fake_store(monkeypatch, fake_store)
        active_session_ids.clear()

        response = await sessions_module.activate_session(
            fake_store.session.session_id,
            request,
            user={"sub": "user-1"},
        )

        assert response.session_id == fake_store.session.session_id
        assert active_session_ids["user-1"] == fake_store.session.session_id
        assert request.session[ACTIVE_SESSION_KEY] == str(fake_store.session.session_id)

    asyncio.run(exercise_endpoint())


def test_update_session_name_sets_overwritten_flag(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        from src.endpoints.sessions import UpdateSessionRequest

        body = UpdateSessionRequest(name="Custom name")
        response = await sessions_module.update_session(
            fake_store.session.session_id,
            body,
            user={"sub": "user-1"},
        )

        assert response is not None
        assert response.name == "Custom name"
        assert response.title_overwritten is True

    asyncio.run(exercise_endpoint())


def test_update_session_title_type(monkeypatch: pytest.MonkeyPatch) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        from src.endpoints.sessions import UpdateSessionRequest

        body = UpdateSessionRequest(title_type="dynamic")
        response = await sessions_module.update_session(
            fake_store.session.session_id,
            body,
            user={"sub": "user-1"},
        )

        assert response is not None
        assert response.title_type == "dynamic"
        assert response.title_overwritten is False  # not changed

    asyncio.run(exercise_endpoint())


def test_update_session_returns_404_for_foreign_session(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def exercise_endpoint() -> None:
        fake_store = _FakeSessionStore()
        _install_fake_store(monkeypatch, fake_store)

        from src.endpoints.sessions import UpdateSessionRequest

        body = UpdateSessionRequest(name="Hack")
        with pytest.raises(HTTPException) as exc:
            _ = await sessions_module.update_session(
                fake_store.foreign_session.session_id,
                body,
                user={"sub": "user-1"},
            )

        assert exc.value.status_code == 404

    asyncio.run(exercise_endpoint())
