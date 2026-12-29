# ADR-004 · Use Socket.IO for browser chat

## Status

Implemented

## Date

2025-12-06 (implementation commit)

## Decision

Studio moved chat transport to Socket.IO. The browser enables polling and WebSocket and shares the HTTP session credentials. The backend checks that session during connection setup.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Socket.IO migration](https://github.com/AIM-kennisplatformen/studio/commit/23f660f9b2d0d3a090b69a5e0f0893986ff5b27a)
- [Browser events](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js)
- [Server events](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)
