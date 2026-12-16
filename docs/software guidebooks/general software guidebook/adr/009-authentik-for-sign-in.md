# ADR-009 · Use Authentik for sign-in

## Status

Implemented

## Decision

Studio uses Authentik OAuth/OIDC and a signed application session. Protected HTTP endpoints and the Socket.IO handshake require a user in that session. Development configuration includes Authentik defaults.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Auth routes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/auth.py)
- [Socket handshake](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)
- [Configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/config.py)
