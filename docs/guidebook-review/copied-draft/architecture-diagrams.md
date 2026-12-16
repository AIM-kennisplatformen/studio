# Copied architecture diagrams

These figures show the earlier Studio design with a separately deployed LLM worker and bundled MCP server. See the [current architecture](../../software%20guidebooks/general%20software%20guidebook/06-software-architecture.md) and [decision log](../../software%20guidebooks/general%20software%20guidebook/13-decision-log.md) for later changes.

## C4 system context

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-c4-context.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-c4-context.puml}}
```

</details>

## C4 container view

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-c4-container.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-c4-container.puml}}
```

</details>

## Backend components

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-backend-components.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-backend-components.puml}}
```

</details>

## Frontend components

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-frontend-components.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-frontend-components.puml}}
```

</details>

## LLM worker components

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-llm-worker-components.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-llm-worker-components.puml}}
```

</details>

## MCP server components

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-mcp-server-components.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-mcp-server-components.puml}}
```

</details>

## Authentication flow

The redirect path shown belongs to the earlier setup. See [current Authentik interface](../../software%20guidebooks/general%20software%20guidebook/07-external-interfaces.md#authentik).

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-auth-flow.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-auth-flow.puml}}
```

</details>

## Chat message flow

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-chat-message-flow.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-chat-message-flow.puml}}
```

</details>

## Subnode answer prefetch

The background prefetch workflow was superseded by [on-demand subnode answers](../../software%20guidebooks/general%20software%20guidebook/adr/017-on-demand-subnode-answers.md).

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-prefetch-flow.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-prefetch-flow.puml}}
```

</details>

## Technology stack

```plantuml
{{#include ../../software guidebooks/general software guidebook/diagrams/06-tech-stack-mindmap.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include ../../software guidebooks/general software guidebook/diagrams/06-tech-stack-mindmap.puml}}
```

</details>
