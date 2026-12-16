# ADR-003 · Use MCP for tool integration

## Status

Implemented

## Decision

Studio integrates agent tools through MCP. The earlier bundled server used FastMCP. The current backend creates an MCP client from configuration and passes it to the agent. [ADR-014](014-external-literature-mcp.md) records the current server boundary.

## Decision history

The original rationale and alternatives considered are unknown.

## Evidence

- [Historical FastMCP tool](https://github.com/AIM-kennisplatformen/studio/blob/f19fa0c717806c3e28b069aa556a7f560b76a7be/src/mcp_servers/tools/scepa_paper_search.py)
- [Current agent setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py)
