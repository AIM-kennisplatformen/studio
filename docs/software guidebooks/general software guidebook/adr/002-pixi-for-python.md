# ADR-002 · Use Pixi for the Python environment

## Status

Implemented

## Decision

The backend uses Pixi for its Python environment and task runner. The backend image installs that environment with the frozen lockfile. The separate frontend uses npm.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Backend Pixi project](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/pyproject.toml)
- [Backend lockfile](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/pixi.lock)
- [Backend build](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/Dockerfile)
