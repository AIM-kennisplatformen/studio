# Studio software guidebook

Studio pairs an interactive knowledge graph with a chat interface for exploring literature. The [repository README](https://github.com/AIM-kennisplatformen/studio/blob/main/README.md) is the starting point for running the application.

| Topic | Chapters |
| --- | --- |
| Product | [Context](01-context.md), [Functional overview](02-functional-overview.md) |
| Engineering | [Quality attributes](03-quality-attributes.md), [Constraints](04-constraints.md), [Principles](05-principles.md) |
| Implementation | [Software architecture](06-software-architecture.md), [External interfaces](07-external-interfaces.md), [Code](08-code.md), [Data](09-data.md) |
| Running Studio | [Infrastructure](10-infrastructure.md), [Deployment](11-deployment.md), [Operation and support](12-operation-support.md) |
| Architecture history | [Decision log](13-decision-log.md) |

## Building the guidebook

Run `mdbook build` from the repository root with mdBook, mdbook-plantuml, Graphviz, and a PlantUML version that bundles C4 Sequence. The [Pages workflow](https://github.com/AIM-kennisplatformen/studio/blob/main/.github/workflows/guidebook.yml) pins the tested versions.
