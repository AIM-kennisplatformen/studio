# ADR-005 · Load the graph from JSON into application memory

## Status

Implemented

## Decision

The backend loads the bundled graph JSON during startup and serves the resulting in-memory nodes and edges via the graph route. Changes to the file need a reload to take effect.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Startup lifespan](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py)
- [Graph loader](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/graph_data_loader.py)
- [Graph route](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py)
