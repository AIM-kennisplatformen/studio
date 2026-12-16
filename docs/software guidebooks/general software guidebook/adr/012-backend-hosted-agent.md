# ADR-012 · Move the LLM worker into the backend

## Status

Implemented

## Date

2026-03-27 (implementation commit)

## Decision

The agent moved from a separately deployed LLM worker into FastAPI. Chat and graph handlers now consume the agent event generator directly. This changed the service boundary recorded in [ADR-001](001-separate-backend-worker-and-mcp.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Worker consolidation](https://github.com/AIM-kennisplatformen/studio/commit/73a7c361a9c3614b22bfe4ad98feebe0a9bc1b45)
- [Backend agent setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py)
