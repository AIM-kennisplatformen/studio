# Studio software guidebook

Studio is a web application in which people explore a small graph of topics and ask questions in a chat. An AI model answers from a curated collection of documents and cites its sources. Users see the product under the name ChatEP.

This guidebook helps you find your way in the system before you change or operate it. It explains what the code cannot tell you quickly, and links to the code for the rest. It follows [Simon Brown's guidebook method](https://softwarearchitecturefordevelopers.com/) from *Software Architecture for Developers, Volume 2*, and his [C4 model](https://c4model.com/) for diagrams.

The text describes the `main` branch at commit `627e2a7` of 16 December 2026. It does not describe what runs on a server today. [Deployment](11-deployment.md) explains how the two can differ.

## Where to start

| You want to | Read |
| --- | --- |
| Understand what Studio is for | [Context](01-context.md), then [Functional overview](02-functional-overview.md) |
| Change the code | [Software architecture](06-software-architecture.md), then [Code](08-code.md) |
| Get it running on your machine | [Development environment](13-development-environment.md) |
| Release it or undo a release | [Deployment](11-deployment.md) |
| Find out why it does not answer | [Operation and support](12-operation-and-support.md) |
| Connect something to it, or replace a service it uses | [External interfaces](07-external-interfaces.md) |
| Judge whether a design change is acceptable | [Quality attributes](03-quality-attributes.md), [Constraints](04-constraints.md), [Principles](05-principles.md) |
| Know why something was chosen | [Decision log](14-decision-log.md) |

## Chapters

| Chapter | Question it answers |
| --- | --- |
| [1. Context](01-context.md) | Why does Studio exist, who uses it and what surrounds it? |
| [2. Functional overview](02-functional-overview.md) | What can people do with it, and what is still an intention? |
| [3. Quality attributes](03-quality-attributes.md) | How good must it be, and what has been measured? |
| [4. Constraints](04-constraints.md) | Which limits were imposed on the design? |
| [5. Principles](05-principles.md) | Which rules apply to the next change? |
| [6. Software architecture](06-software-architecture.md) | What are the parts and how do they work together? |
| [7. External interfaces](07-external-interfaces.md) | What do Studio and its neighbours expect from each other? |
| [8. Code](08-code.md) | How do the difficult parts work, and how do I extend them? |
| [9. Data](09-data.md) | What is stored, where, and for how long? |
| [10. Infrastructure architecture](10-infrastructure-architecture.md) | Which machines and networks does it run on? |
| [11. Deployment](11-deployment.md) | How does a release reach a server, and how do I go back? |
| [12. Operation and support](12-operation-and-support.md) | How do I see that it works, and what do I check when it does not? |
| [13. Development environment](13-development-environment.md) | How do I build and test it from a clean machine? |
| [14. Decision log](14-decision-log.md) | What was decided, and which reasons were recorded? |

## One general guidebook, one per instance

This is the general guidebook. Marijn Siebel described why there should be a general one next to guidebooks for specific instances, in his [September 2026 contribution](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#index):

> The architecture of the application is designed in a modular fashion. Meaning that a specific instance of the application basically needs two non-modular components: a domain specific graph model and domain specific data sources. These differences are driven by the context for which a specific application is used. Because of this modular architecture, we have one general software guidebook, describing the modular components in a generic way. And we have a software guidebook per specific instance of the application, describing the specific context and implementations of the general components. If there are no specificities, the application specific guidebook refers to the general guidebook.

An instance guidebook therefore contains only what differs, such as the graph model and the data sources, and links back here for everything else.

Two things are not there yet. No instance guidebook has been written. SCEPA, the energy-poverty project, is the only instance this repository shows evidence of, and some of its specifics are fixed in Studio's own code. The chapters call these out as SCEPA-specific. [Functional overview](02-functional-overview.md) describes how far the modular design has been realised.

## Neighbouring repositories

| Repository | Contents |
| --- | --- |
| [studio](https://github.com/AIM-kennisplatformen/studio) | This system: the Web App and the Backend |
| [database-builder-scepa-rs](https://github.com/AIM-kennisplatformen/database-builder-scepa-rs) | The Literature Platform: document upload, processing, storage and search |
| [scepa-deploy](https://github.com/AIM-kennisplatformen/scepa-deploy) (private) | Deployment scripts, reverse proxy templates and deployment records for both |

## How this guidebook was made

Part of this document was generated by artificial intelligence. Marijn Siebel's contribution describes the intended process:

1. Human stakeholders write [Context](01-context.md) and [Functional overview](02-functional-overview.md) as input.
2. A lead developer specialised in agentic AI uses those chapters and the codebase to generate and edit a first version.
3. The development team reviews and edits that version, and then accepts it for the current state of the application.
4. Later AI-assisted updates go through the same human review.

This version is at step 2. An AI agent drafted every chapter, including the first two, which it based on Marijn Siebel's texts. The development team has not reviewed or accepted it yet. Remove this paragraph when it has.

## Keeping it current

Update the affected page and diagram in the same pull request as the change that makes them wrong. Every fact has one home, and other chapters link to it. Diagram sources are the `.puml` files in [diagrams](diagrams/). After editing one, render it again:

```bash
cd "docs/software guidebooks/software-guidebook/diagrams"
plantuml -tsvg 06-containers.puml
```

Project-specific writing instructions for each chapter are in [software-guidebook-instructions](../software-guidebook-instructions/00-index.md).

Next: [Context](01-context.md)
