# ADR-008 · Use Qdrant for vector search in the bundled MCP server

## Status

Historical

## Decision

The previous literature MCP implementation ran similarity searches using Qdrant and configured Jina as its default embedding model. Studio removed its bundled server. The current Studio checkout establishes a remote MCP contract through [ADR-014](014-external-literature-mcp.md).

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Historical Qdrant adapter](https://github.com/AIM-kennisplatformen/studio/blob/f19fa0c717806c3e28b069aa556a7f560b76a7be/src/mcp_servers/lib/qdrant/qdrant_source.py)
- [Bundled MCP removal](https://github.com/AIM-kennisplatformen/studio/commit/bb97ef1cb7528c35132889f230b02695b233c7ea)
