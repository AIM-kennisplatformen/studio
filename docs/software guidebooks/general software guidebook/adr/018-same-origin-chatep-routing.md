# ADR-018 · Serve the SPA and browser API under /chatep/

## Status

Implemented

## Date

2026-09-29 (implementation commit)

## Decision

Studio is served under /chatep/. Vite and Nginx route /chatep/api to FastAPI, including Socket.IO traffic and the public OAuth callback.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Base-path change](https://github.com/AIM-kennisplatformen/studio/commit/6c24bc47037c086a29151287aed0fd7e53c161f0)
- [Development routing](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/vite.config.js)
- [Release routing](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/nginx.conf)
