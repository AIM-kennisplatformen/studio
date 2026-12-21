# ADR-006 · Use Jotai for shared frontend state

## Status

Implemented

## Decision

Jotai atoms expose state shared by the chat and graph, including messages, graph selection, and graph refresh triggers.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Shared atoms](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/lib/atoms.js)
- [Socket.IO consumers](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js)
