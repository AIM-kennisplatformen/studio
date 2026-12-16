# ADR-011 · Pregenerate answers for subnodes

## Status

Superseded by [ADR-017](017-on-demand-subnode-answers.md)

## Decision

After answering a root question, the historical chat handler scheduled background generation for subnodes without pending or cached answers.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Historical task scheduling](https://github.com/AIM-kennisplatformen/studio/blob/4d4c5f71a089dab2c171625009ede64176ecd4e5/src/backend/endpoints/chat.py)
- [Removal of subnode pregeneration](https://github.com/AIM-kennisplatformen/studio/commit/74e2c970f80dfb8fc21f34d6e233503bd65cf30b)
