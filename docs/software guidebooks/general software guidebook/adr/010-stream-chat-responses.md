# ADR-010 · Stream chat responses to the browser

## Status

Implemented

## Decision

Studio sends answer text in chunks and emits a completion event. Historically the backend read the stream over HTTP from the LLM worker. The current implementation iterates agent events in process after [ADR-012](012-backend-hosted-agent.md). [ADR-004](004-socketio-for-chat.md) records the browser transport.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Initial streaming change](https://github.com/AIM-kennisplatformen/studio/commit/7ddcb85fc6435ea19662cedc4acc44aee558279f)
- [Historical backend stream consumer](https://github.com/AIM-kennisplatformen/studio/blob/1d4cfb83ad941cf2ac6f739967002e094873dcaa/src/backend/endpoints/chat.py)
- [Current stream handling](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py)
