# ADR-016 · Keep ephemeral chat history in Redis

## Status

Implemented

## Date

2026-04-24 (implementation commit)

## Decision

Studio introduced Redis chat history before adding durable sessions. The current handler appends messages to Redis lists keyed by durable session ID and refreshes the configured expiration. PostgreSQL supplies prompt history under [ADR-015](015-postgresql-for-durable-chat.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Redis chat history implementation](https://github.com/AIM-kennisplatformen/studio/commit/9837e96dca6fe66570c564b3ca878645714e2c6d)
- [Redis store](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/redis.py)
- [Current reads and writes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)
