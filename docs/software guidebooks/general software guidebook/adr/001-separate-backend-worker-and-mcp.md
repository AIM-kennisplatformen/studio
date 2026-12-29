# ADR-001 · Separate the backend, LLM worker, and MCP server

## Status

Historical

## Decision

A previous Studio stack ran the web backend, LLM worker, and MCP server as separate services. An earlier Compose configuration also ran Qdrant alongside those three application services.

## Decision history

The original rationale and alternatives considered are unknown. See [ADR-012](012-backend-hosted-agent.md), [ADR-013](013-separate-frontend-service.md), and [ADR-014](014-external-literature-mcp.md) for the later boundaries.

## Evidence

- [Historical Compose stack with Qdrant](https://github.com/AIM-kennisplatformen/studio/blob/3492577621df1b59959e5d3c1a71e2df452f80d3/docker-compose.yml)
- [Historical Compose configuration](https://github.com/AIM-kennisplatformen/studio/blob/1d4cfb83ad941cf2ac6f739967002e094873dcaa/docker-compose.yml)
