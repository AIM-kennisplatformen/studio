# ADR-017 · Generate subnode answers on demand

## Status

Implemented

## Date

2026-01-22 (implementation commit)

## Decision

Studio prompts for a new question or a repeat when selecting a mapped subnode. Generation runs on submission, and the process can reuse a previously generated response. This supersedes [ADR-011](011-subnode-answer-pregeneration.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [On-demand subnode change](https://github.com/AIM-kennisplatformen/studio/commit/74e2c970f80dfb8fc21f34d6e233503bd65cf30b)
- [Current dialogue and cache handling](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py)
