# ADR-020 · Use fCoSE for graph layout

## Status

Implemented

## Date

2026-10-05 (implementation commit)

## Decision

The frontend computes graph positions with the Cytoscape fCoSE layout and renders the result with React Flow.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Layout change](https://github.com/AIM-kennisplatformen/studio/commit/ed24528f8858c4d2521d027e6cd686663ca4af02)
- [Position calculation](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/layout/cytoscapeLayout.js)
- [Graph rendering](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/Graph.jsx)
