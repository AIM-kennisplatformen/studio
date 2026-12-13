import asyncio

import pytest
from fastapi import HTTPException, Request

from src.endpoints.auth import me


def _request_with_session(session: dict[str, object]) -> Request:
    return Request({"type": "http", "session": session})


def test_me_returns_the_authenticated_user() -> None:
    user = {"sub": "user-1", "email": "user@example.com"}

    response = asyncio.run(me(_request_with_session({"user": user})))

    assert response == {"authenticated": True, "user": user}


def test_me_returns_401_without_a_session() -> None:
    with pytest.raises(HTTPException, match="Not authenticated") as exc_info:
        _ = asyncio.run(me(_request_with_session({})))

    assert exc_info.value.status_code == 401
