# ADR-014 · Use the deployed SCEPA literature MCP

## Status

Implemented

## Decision

Studio removed its bundled MCP server and later configured the deployed SCEPA literature MCP as its default. This changes the MCP boundary in [ADR-001](001-separate-backend-worker-and-mcp.md) and supersedes the bundled retrieval implementation recorded in [ADR-008](008-qdrant-for-vector-search.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Bundled server removal](https://github.com/AIM-kennisplatformen/studio/commit/bb97ef1cb7528c35132889f230b02695b233c7ea)
- [Deployed SCEPA MCP configuration](https://github.com/AIM-kennisplatformen/studio/commit/66e868768c146c83a4f51374adf0ac9adcd97043)
- [Current defaults](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/mcp_tools.json)
