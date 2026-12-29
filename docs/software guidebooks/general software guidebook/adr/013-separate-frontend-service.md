# ADR-013 · Build and serve the frontend separately

## Status

Implemented

## Date

2026-08-24 (implementation commit)

## Decision

Studio builds the frontend and backend in separate containers. The frontend serves browser assets and proxies API and Socket.IO traffic to FastAPI. Development and release have separate Compose configurations. The change updated the serving boundary recorded in [ADR-001](001-separate-backend-worker-and-mcp.md).

## Decision history

The implementation commit describes the previous development hot reload and backend frontend-serving code as hard to maintain. Alternatives considered are unknown.

## Evidence

- [Frontend and backend split](https://github.com/AIM-kennisplatformen/studio/commit/7eded7eeaa330dea1105f390d03a913648db6dc2)
- [Development Compose](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml)
- [Release Compose](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.release.yaml)
