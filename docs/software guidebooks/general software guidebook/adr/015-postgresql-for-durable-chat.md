# ADR-015 · Persist chat sessions in PostgreSQL

## Status

Implemented

## Date

2026-05-21 (implementation commit)

## Decision

Studio stores chat sessions, transcripts, and title metadata in PostgreSQL. History restoration and the prompt history window read these durable messages. Redis history is still written separately as described in [ADR-016](016-redis-for-ephemeral-chat.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [PostgreSQL session implementation](https://github.com/AIM-kennisplatformen/studio/commit/b1fb457b709faf4f074a5fae3ee45f4927bbdb07)
- [Schema and queries](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/postgres.py)
- [Session API](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py)
