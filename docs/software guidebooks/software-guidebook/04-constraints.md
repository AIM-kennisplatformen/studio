# 4. Constraints

This chapter lists the limits that someone outside the design imposed on Studio. After reading it you can tell whether a proposed change is blocked by one of them, who could lift it, and which choices the team could still reopen.

A constraint here removes options. Choices the team made freely are not constraints. They sit in the [decision log](14-decision-log.md), and the rules the team follows in the remaining space are in [Principles](05-principles.md). Where the source of a limit is unknown, the entry says so.

## Imposed limits

| Constraint | Imposed by | Evidence | What it restricts |
|---|---|---|---|
| Partner organisations will not grant direct OAuth permission to an outside service for their staff | The IT approval processes of the SCEPA partner organisations | [Issue 29](https://github.com/AIM-kennisplatformen/studio/issues/29) and [issue 112](https://github.com/AIM-kennisplatformen/studio/issues/112) | The sign-in design. Direct Google or Microsoft login was ruled out for SCEPA, so Studio signs in through a self-hosted Identity Provider ([D6](14-decision-log.md#d6-authentik-for-sign-in)). Which provider among the self-hosted ones was a free choice. |
| Studio releases run on a virtual machine per environment, shared with the Literature Platform | Unknown. The production hostname sits under a SURF-hosted domain, which suggests the hosting arrangement, but no source says who set the terms | [Deployment](11-deployment.md), [Infrastructure architecture](10-infrastructure-architecture.md) | Where Studio can run and how much of the machine it can use. A heavy build or load shares CPU and disk with the Literature Platform. |
| Studio reaches literature only through the Literature Platform's MCP endpoint and its `search_literature` tool | The Literature Platform, which owns ingestion, classification and retrieval ([PR 280](https://github.com/AIM-kennisplatformen/studio/pull/280)) | [External interfaces](07-external-interfaces.md) | Retrieval behaviour. Studio cannot change ranking, filters or citation data, only the arguments and prompt it sends. |
| Model access depends on a provider account with usage limits | The provider's terms | The discussion on [PR 242](https://github.com/AIM-kennisplatformen/studio/pull/242), June 2026, records one outage of this kind | Availability. Studio has no fallback provider, so exhausted quota stops answers. |
| Personal data must be handled in line with the GDPR | Law. Whether it applies to every user, and on what legal basis, is not recorded | [Issue 28](https://github.com/AIM-kennisplatformen/studio/issues/28); [issue 222](https://github.com/AIM-kennisplatformen/studio/issues/222) says a deletion route is required, a claim the thread does not verify | Storage and logging of chat content and user ids. No retention rule, consent step or notice was found. See [Quality attributes](03-quality-attributes.md#logging-of-user-input) and [Data](09-data.md#retention-and-deletion). |
| Studio code reaches a server only through the environment branches `current-staging` and `current-production`, and the Literature Platform advances together with it | The deployment procedure kept in the private `scepa-deploy` repository | [Deployment](11-deployment.md#how-main-differs-from-the-environment-branches) | What counts as released. A merge to `main` deploys nothing. The environment branches carry changes that `main` lacks, so check them before relying on `main`. |
| Studio is built for the SCEPA project | The project context. Funding and contract terms are unknown | Issue labels and [PR 64](https://github.com/AIM-kennisplatformen/studio/pull/64), "Final delivery SCEPA" | Scope. SCEPA specifics, such as the focus graph and prompts, live in Studio code until an instance mechanism exists ([Context](01-context.md)). |
| The team is small, its membership changes between terms, and its hours are limited | The setting of the project. No agreement or staffing plan is in the repository | Contribution history and review threads | Scope per change and operations. Reviews and deployment rest on a few people, and no support rota is documented. Prefer changes that one person can review and roll back. |

## Standards Studio must follow

Studio uses OpenID Connect to sign in, the OpenAI chat API to reach the Model Provider, the Model Context Protocol to reach the Literature Platform, HTTP and Socket.IO towards the browser, and the Langfuse client API. Each is fixed by the service on the other side. Studio also needs network access to all four services. Marijn Siebel assumed this in his [Context text](01-context.md), and it holds. [External interfaces](07-external-interfaces.md) lists what Studio sends and expects.

## Unknown

- No licence file exists in the repository, and GitHub reports none. Who may reuse the code is therefore unstated.
- Who owns and administers the machines, the Identity Provider and Langfuse is unknown ([Infrastructure architecture](10-infrastructure-architecture.md#ownership-and-support)).
- Whether the Identity Provider limits registration to partner email domains is provider configuration and not visible here. Issue 112 lists it as a requirement.
- No browser or device support requirement was found ([Quality attributes](03-quality-attributes.md#qualities-with-no-agreed-target)).

## Chosen, not imposed

The team picked these freely or without a recorded outside demand: Python and FastAPI, React and Vite, Socket.IO, Docker Compose with Nginx, Pixi for the Backend, npm for the Web App, PostgreSQL, Redis, Langfuse, Authentik, Python 3.15 and the dagre layout. The reasons, where recorded, are in the [decision log](14-decision-log.md). A maintainer may reopen them if a quality target or a principle supports it.

Previous: [Quality attributes](03-quality-attributes.md) · Next: [Principles](05-principles.md)
