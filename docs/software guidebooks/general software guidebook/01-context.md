# 1. Context

## Purpose

Studio helps people explore a topic by connecting a visual map to evidence from a literature collection. A broad question can lead to comparing approaches, understanding who they apply to, and deciding which evidence is relevant to a specific situation.

Studio puts a visual map of the domain next to a natural-language conversation. The graph exposes concepts and their connections so users can choose where to explore. Chat lets them ask questions, refine their focus, and use references to judge whether the retrieved evidence supports an answer. The current [functional overview](02-functional-overview.md) shows how those two paths interact.

See the [problem space](01-context.problem-space.md) for the problems Studio aims to address.

## People and use

- **Readers and researchers** include people without specialist knowledge of the corpus or source systems. A municipal policy officer can start by asking what other municipalities do about energy poverty, then examine evidence about barriers that a particular group faces when applying for renovation funding.
- **Operators** configure and maintain Studio and its external services. Their starting points are [Deployment](11-deployment.md) and [Operation and support](12-operation-support.md).

The application ships with an energy-poverty graph and a matching classification map for literature search. [Graph fixture](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/knowledge-graph/example-data.json) · [Classification map](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py)

## System context

```plantuml
{{#include diagrams/system-context.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/system-context.puml}}
```

</details>

Authentik handles sign-in. Studio retrieves literature through the configured MCP service, which defaults to SCEPA, and uses an OpenAI-compatible provider to generate responses. Langfuse receives chat traces and selected UI events when configured. [External interfaces](07-external-interfaces.md) · [MCP configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/mcp_tools.json)
