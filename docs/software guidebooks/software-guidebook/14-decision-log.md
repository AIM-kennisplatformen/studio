# 14. Decision log

This chapter records why Studio looks the way it does, as far as the repository and its tracker say. After reading it you can tell, for each major choice, which reason was written down, which alternatives were named, and which choices have no recorded reason at all.

Each entry holds the date, the decision, the context, the stated reason with a link, the alternatives, the tradeoffs and the state on `main` today. "Not recorded" means that no pull request, issue, archive text or README gives it. Where Marijn Siebel gave a rationale, it sits next to the recorded one and carries his name, taken from [his September 2026 text](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#context). The [constraints](04-constraints.md) chapter lists limits that made a choice for the team. Entries below say so where that applies. Quotes from the tracker keep the original wording. Dutch quotes are translated and marked.

## D1. Studio serves more than one project

| | |
|---|---|
| Date | 2026-04-02 |
| Decision | Keep project-specific data tooling out of Studio, because Studio is meant for reuse. |
| Context | The repository started as the SCEPA application. The MCP servers that searched Qdrant, Zotero and TypeDB were part of it. |
| Stated reason | [PR 169](https://github.com/AIM-kennisplatformen/studio/pull/169): "Studio will be re-used for many different projects." |
| Alternatives | Not recorded. |
| Tradeoffs | Not recorded. |
| Today | Studio has no code that calls Qdrant, TypeDB or Zotero. SCEPA specifics remain in Studio itself: the 13-node focus graph, the mapping from focus to persona and literature kind, and the prompts. [Functional overview](02-functional-overview.md) describes them. No instance guidebook exists yet. |

## D2. The agent runs in the Backend

| | |
|---|---|
| Date | 2025-10-09 for the MCP client, 2026-03-27 for the model loop |
| Decision | The Backend owns the MCP client, the model calls and the API token. Since March 2026 the agent runs inside the Backend process. |
| Context | In October 2025 the team split the work between an MCP client and an MCP server. From late November 2025 Studio ran a Backend, an MCP server and a separate LLM worker. |
| Stated reason | [Issue 23](https://github.com/AIM-kennisplatformen/studio/issues/23), 2025-10-09 (translated from Dutch): "it does seem smarter to do an important part of the server in the backend; mainly because you then have safer control over the calls to the LLM, API tokens etc." For the merge of the worker, [PR 165](https://github.com/AIM-kennisplatformen/studio/pull/165): "having a separate LLM-worker service actually did not prove beneficiary to our code-base and use-cases." [Issue 164](https://github.com/AIM-kennisplatformen/studio/issues/164) adds "so that only a single service needs to be started instead of two." |
| Alternatives | Doing the work on the MCP server side (issue 23). Keeping the LLM worker as its own service (PR 165). A reply on issue 23 says the Backend placement differed from an earlier agreement. How that was settled is not recorded. |
| Tradeoffs | Not recorded for the Backend placement. PR 165 says developers only lose the extra command that started the worker. |
| Today | `_create_agent` in [chat_util.py](../../../backend/src/utility/chat_util.py) builds an agent for each call, with `max_steps=30`. The Web App never holds a model or tool credential. |

## D3. Literature tools live outside Studio

| | |
|---|---|
| Date | 2026-04-02, confirmed 2026-09-28 |
| Decision | Studio calls one literature search tool over MCP. The tool, its stores and its ingestion belong to the Literature Platform. |
| Context | Until April 2026 the MCP servers were part of this repository. |
| Stated reason | [PR 169](https://github.com/AIM-kennisplatformen/studio/pull/169): "The MCP servers are project-specific, which would need specific infrastructure to get further development. Studio has a lot of development on the backend and frontend." [PR 280](https://github.com/AIM-kennisplatformen/studio/pull/280): "The SCEPA deployment now owns ingestion, document classification, literature retrieval, and the MCP endpoint." |
| Alternatives | Not recorded beyond the earlier arrangement, where the servers sat in this repository. |
| Tradeoffs | Not recorded. Visible in the code: Studio depends on a tool contract it does not own, and the filter name for literature kinds differs between the two sides. [External interfaces](07-external-interfaces.md) describes the mismatch. |
| Today | `backend/mcp_tools.json` names one MCP endpoint. A local, ignored file overrides it to carry a bearer token. |

## D4. Socket.IO for chat

| | |
|---|---|
| Date | 2025-12-03 for WebSocket, 2025-12-06 for Socket.IO |
| Decision | Chat answers stream over a WebSocket connection, implemented with Socket.IO, instead of request and response over REST. |
| Context | The Backend needed to push messages to the browser without being asked, for example when the graph changed. |
| Stated reason | [Issue 46](https://github.com/AIM-kennisplatformen/studio/issues/46), 2025-12-03 (translated from Dutch): "because when updating the graph I need to be able to send a message from the backend to the frontend without the frontend asking for it explicitly." [Issue 67](https://github.com/AIM-kennisplatformen/studio/issues/67): Robert Holwerda proposed Socket.IO "as it provides better scalability and features for future development and deployment." |
| Alternatives | REST, which the chat used before. Plain WebSocket, which came first and was replaced. |
| Tradeoffs | The scalability claim has no figures. The Backend keeps the user's active session and sockets in process memory, so one process serves all users. [Software architecture](06-software-architecture.md) describes that state. |
| Today | `python-socketio` serves `/api/socket.io`, mounted in [main.py](../../../backend/src/main.py). |

## D5. No answers ahead of the question

| | |
|---|---|
| Date | 2025-12-03 for pre-generation, 2026-01-22 for its removal |
| Decision | Studio first generated an answer for each of the three topic nodes in the background. It no longer does. A topic click only offers to reuse the last question. |
| Context | At the time the paths through the graph were "very limited" (issue 65), so generating every answer was feasible. |
| Stated reason | For pre-generation, [issue 65](https://github.com/AIM-kennisplatformen/studio/issues/65): "it might be impressive enough to demo." For removal, [issue 100](https://github.com/AIM-kennisplatformen/studio/issues/100): content generated automatically was "overwhelming", and clicking around "give the user a lot of answers, all the same." [PR 105](https://github.com/AIM-kennisplatformen/studio/pull/105) made the change together with two colleagues named in the pull request. In July 2026 Marijn Siebel marked prefetching "irrelevant" and struck the instant-answer target. He gave no further reason. |
| Alternatives | Keep pre-generation. Show the previous answer again on a revisit, which issue 100 describes as the old behaviour. |
| Tradeoffs | Issue 65 states one: "long-term with lot of nodes, it does not scale nicely." The cost of removal is that a topic click shows no answer until the user asks. |
| Today | Nothing is computed ahead. The `prefetched` store and `fetch_subnode_stream` kept their names but now hold the last finished answer per topic and replay it when the user types exactly "yes". [Quality attributes](03-quality-attributes.md#responsiveness) records the rejected target. |

## D6. Authentik for sign-in

| | |
|---|---|
| Date | 2025-10-30 for the reason, 2026-02-03 for the closed epic |
| Decision | Users sign in through OpenID Connect against Authentik, a self-hosted Identity Provider. |
| Context | SCEPA partners belong to different organisations. A direct Google or Microsoft login needs approval from each organisation. |
| Stated reason | [Issue 29](https://github.com/AIM-kennisplatformen/studio/issues/29), 2025-10-30 (translated from Dutch): "It requires permission from the organisation: for SCEPA this is not an option; so we need an alternative." [Issue 112](https://github.com/AIM-kennisplatformen/studio/issues/112): partners "face corporate license restrictions that make direct OAuth integration with services, especially Microsoft, cumbersome and bureaucratically challenging." Marijn Siebel's rationale: "Open-source, self-hosted identity provider that supports OAuth/OpenID Connect." |
| Alternatives | Google and Microsoft OAuth (issue 29). A username and password login for SCEPA, noted on [issue 23](https://github.com/AIM-kennisplatformen/studio/issues/23). A login with a HAN account through SURF, [issue 50](https://github.com/AIM-kennisplatformen/studio/issues/50), still open. Why Authentik won over other self-hosted providers is not recorded. |
| Tradeoffs | Not recorded. |
| Today | The Backend uses Authlib against the provider's discovery URL and checks no role or group. Whether the provider limits registration to partner domains is provider configuration and unknown here. |

## D7. PostgreSQL holds chat history

| | |
|---|---|
| Date | 2026-05-21 |
| Decision | Chat sessions and messages are stored in PostgreSQL and the Backend reads prompt history from there. |
| Context | At a SCEPA partner meeting users were surprised that the platform did not remember earlier questions. The first fix cached messages in Redis (D8). |
| Stated reason | The need for history: [issue 180](https://github.com/AIM-kennisplatformen/studio/issues/180). The need for durable sessions: [issue 203](https://github.com/AIM-kennisplatformen/studio/issues/203), "Sessions are stored in a persistent database". The choice of PostgreSQL has no recorded reason. Its author wrote only "For the database I'd like to use PostgreSQL." |
| Alternatives | No other database is named. The first step, Redis, is D8. |
| Tradeoffs | The author notes that the user id comes from the Identity Provider and is not stored as a user record. Studio has no migration tool, so only additive schema changes work. [Data](09-data.md) has the detail. |
| Today | [postgres.py](../../../backend/src/stores/postgres.py) uses asyncpg without an ORM. Session handling arrived in [PR 242](https://github.com/AIM-kennisplatformen/studio/pull/242). |

## D8. Redis message copy

| | |
|---|---|
| Date | 2026-04-24 |
| Decision | Redis keeps the last messages of a session for the prompt. Overtaken by D7, see Today. |
| Context | Issue 180 asked for memory of earlier questions. The team wanted a quick first step. |
| Stated reason | [PR 201](https://github.com/AIM-kennisplatformen/studio/pull/201): "A limit was set on the context in order to not overwhelm the LLM." An abstract store would "allow for easy implementation of a persistent storage solution for chat history later on." The expiry exists "for future use where we will want to be able to have multiple chats." Why Redis and not another cache is not recorded. |
| Alternatives | Not recorded. A persistent store was already planned as a later step. |
| Tradeoffs | Not recorded. In the code a failed Redis write aborts the chat turn, although no reader needs the copy. |
| Today | On 2026-05-21 the commit "Persist chat history by durable session" replaced the Redis read with a PostgreSQL read. The Redis write stayed. `RedisStore.get_history` has no caller. Nobody has recorded a decision to remove Redis. This entry stays as history; see [Data](09-data.md) for the present role. |

## D9. Separate frontend and backend containers

| | |
|---|---|
| Date | 2026-08-24 |
| Decision | The Web App and the Backend are separate projects and containers. Nginx serves the Web App in release builds. The Backend serves only `/api`. |
| Context | The Backend used to build and serve the frontend, and custom tooling provided hot reloading for it. |
| Stated reason | [PR 269](https://github.com/AIM-kennisplatformen/studio/pull/269): the old setup "tightly coupled both applications, complicated local development, and made their build and release workflows harder to maintain. Separating them creates clear ownership boundaries." The author added that it should remove problems with containers on Windows and root-owned directories on Linux. |
| Alternatives | The previous single-container arrangement. No other option is named. |
| Tradeoffs | Not recorded. |
| Today | `compose.yaml` runs development containers, `compose.release.yaml` runs release builds. The README states that the Backend never builds or serves frontend assets. |

## D10. One base path and loopback ports

| | |
|---|---|
| Date | 2026-09-28 |
| Decision | The release serves everything under `/chatep/` and binds every published port to `127.0.0.1`. |
| Context | The Backend, Web Server, Redis and PostgreSQL share one machine with the Literature Platform. A host reverse proxy handles TLS. |
| Stated reason | [PR 280](https://github.com/AIM-kennisplatformen/studio/pull/280): "Serve the SPA, API, OAuth callback, and Socket.IO traffic consistently under `/chatep/`" and "Bind release frontend, backend, Redis, and PostgreSQL ports to loopback for Caddy and SSH-tunnel access." The commit "restrict release services to loopback" says the services stay "reachable on the deployment host without publishing them on public interfaces." The reason for the name `/chatep` is not recorded. The prefix fits a host shared with other applications, but no source says that was the reason. |
| Alternatives | Not recorded. The development Compose file still publishes ports on all interfaces. |
| Tradeoffs | The README says the proxy must preserve the prefix, and that administration needs an SSH tunnel. |
| Today | See [Infrastructure architecture](10-infrastructure-architecture.md) and [Deployment](11-deployment.md). |

## D11. React Flow with a dagre layout

| | |
|---|---|
| Date | 2025-10-08 for the framework, 2026-01-21 for the layout |
| Decision | The graph is drawn with React Flow. Node positions come from a hierarchical dagre layout. |
| Context | The team needed nodes and edges that are "easily generated and customisable" and a way to position dense subsets. |
| Stated reason | [Issue 16](https://github.com/AIM-kennisplatformen/studio/issues/16): "We have reached consensus to use React and ReactFlow." The proof-of-concept comparison is not recorded. On the layout, [issue 80](https://github.com/AIM-kennisplatformen/studio/issues/80), Robert Holwerda: a hierarchical layout "will work very well for the current graph" but "will be of no use in more general cases." The product owner on 2026-02-12: "We have chosen the dagre-layout Cytoscape ... The expectation is that we can use this for most of our current cases." |
| Alternatives | A concentric layout was the first choice for a mind-map look ([issue 91](https://github.com/AIM-kennisplatformen/studio/issues/91), translated from Dutch). The code registers three more layouts and uses none. |
| Tradeoffs | The layout is explicitly temporary for the 13-node focus graph. A general graph needs a different approach. |
| Today | [PR 98](https://github.com/AIM-kennisplatformen/studio/pull/98) integrated dagre. Dragging nodes was removed on 2026-03-05, with no reason recorded. |

## D12. Langfuse for tracing

| | |
|---|---|
| Date | 2025-10-09 |
| Decision | Every chat turn is traced in Langfuse, together with some interaction events. |
| Context | The team wanted to compare retrieval variants on answer quality. |
| Stated reason | [Issue 6](https://github.com/AIM-kennisplatformen/studio/issues/6): "As a researcher I need user input and RAG output needs to be logged, so that different RAG implementation can be evaluated." Marijn Siebel's rationale: debugging, analytics, cost tracking, and research on information accuracy and user satisfaction. [PR 22](https://github.com/AIM-kennisplatformen/studio/pull/22) added it. |
| Alternatives | Not recorded. |
| Tradeoffs | Not recorded as such. Every turn sends the question, answer, passages and user id to Langfuse, and retention there is unknown ([Data](09-data.md)). [PR 184](https://github.com/AIM-kennisplatformen/studio/pull/184) fixed a defect where one message produced "2-4 separate Langfuse traces". A later commit pinned the client because of breaking changes, and the current dependency is version 5 or later. |
| Today | [Quality attributes](03-quality-attributes.md#observability) covers the target. |

## D13. One OpenAI-compatible model endpoint

| | |
|---|---|
| Date | 2025-12-10 (merge of PR 64) for the compose files, 2025-12-17 for the model |
| Decision | Studio talks to one chat endpoint that follows the OpenAI API. Host, model and key are configuration. |
| Context | The team ran local models first and moved to a hosted one. |
| Stated reason | [PR 64](https://github.com/AIM-kennisplatformen/studio/pull/64) added compose files for a local and a cloud provider "enabling easy switching between local and cloud inference providers" (generated PR text). Marijn Siebel's rationale: cloud hardware runs market-leading models with "significantly better performance" than local ones. [Issue 85](https://github.com/AIM-kennisplatformen/studio/issues/85) records the model change: "the thinking model looses a lot of time at unnecessary thinking", and the replacement showed "speedups from 4-5s to 0.5 seconds". The metric is not stated. [Issue 103](https://github.com/AIM-kennisplatformen/studio/issues/103) adds that the thinking model rewrote search keywords. |
| Alternatives | A local model. The sources name no other cloud provider. Why the current hosted provider was chosen is not recorded. |
| Tradeoffs | Prompts and retrieved passages leave Studio for the provider. The variable name `OPENAI_API_KEY` misleads readers who use another provider ([issue 267](https://github.com/AIM-kennisplatformen/studio/issues/267), open). |
| Today | `ChatOpenAI` is created from `OPENAI_HOST` and `LLM_MODEL`. The code names no provider. The repositories hold no list of models that were tested. |

## D14. TypeDB and Qdrant behind the Literature Platform

| | |
|---|---|
| Date | 2025-10-16 for Qdrant, 2026-04-02 for the move out of Studio |
| Decision | Documents sit in Qdrant for vector search and in TypeDB for bibliography records. Studio reaches both only through the Literature Platform. |
| Context | The first knowledge graph for SCEPA documents was built with the database-builder code. |
| Stated reason | Marijn Siebel gave the rationale. For TypeDB: "Intuitive, direct and rich knowledge graph modelling/programming". For Qdrant: open source with a convenient API. The recorded reason is traceability: in [issue 33](https://github.com/AIM-kennisplatformen/studio/issues/33), 2025-10-16, the author tried LightRAG and wrote that it "works perfectly fine, but doesn't offer the traceability needed for this project", so the team kept Qdrant with a manual ingestion pipeline. |
| Alternatives | LightRAG, tried for a time-boxed four hours (issue 33). No alternative to TypeDB is named. |
| Tradeoffs | Issue 33 states one: time. The manual pipeline had a bug that needed fixing first. |
| Today | Studio contacts neither store. Its focus graph is a JSON file, not a TypeDB model. The domain graph Marijn Siebel describes is not what Studio shows. [Context](01-context.md) compares the two. |

## Planned work

The team plans a read-only mode that answers questions against arbitrary TypeDB schemas and draws the result as a graph, tracked as GVTS in [issue 313](https://github.com/AIM-kennisplatformen/studio/issues/313). Planned, not built: the Backend and Web App source contain no reference to TypeDB or to this work. No decision from the draft design appears above.

## Choices without a recorded reason

| Choice | Evidence that it happened | What is missing |
|---|---|---|
| Jotai for Web App state | Commit "use Jotai", 2025-10-23 | Any reason or alternative |
| shadcn/ui components | Commit "setup shadcn", 2025-10-16 | Any reason or alternative |
| Pixi for the Backend, npm for the Web App | Both in `main` today | Why Pixi, and why not for both |
| Python 3.15 or later | `backend/pyproject.toml` | Why such a new version. Its stubs carry a nightly version string |
| PostgreSQL over other databases | [D7](#d7-postgresql-holds-chat-history) | The comparison |
| Redis over other caches | [D8](#d8-redis-message-copy) | The comparison |
| Authentik over other self-hosted providers | [D6](#d6-authentik-for-sign-in) | The comparison |
| The hosted model provider | [D13](#d13-one-openai-compatible-model-endpoint) | The comparison |
| The `/chatep/` prefix | [D10](#d10-one-base-path-and-loopback-ports) | Why this name |
| Removal of draggable nodes, 2026-03-05 | Commit "Removed dragable nodes" | Any reason |
| Removal of the PDF store, 2026-08-24 | [PR 269](https://github.com/AIM-kennisplatformen/studio/pull/269) lists it in its summary | Why it went. [PR 251](https://github.com/AIM-kennisplatformen/studio/pull/251) had added it for "interactive references" |
| Deployment scripts moved to `scepa-deploy` | [PR 382](https://github.com/AIM-kennisplatformen/studio/pull/382) | Why, beyond "now live in" the other repository |

## Adding an entry

Copy the last entry and keep the heading form `## D<n>. Short title`. GitHub makes the anchor by lower-casing the heading, dropping the full stop and joining words with hyphens, so `## D15. Example title` becomes `#d15-example-title`. Fill every row. Write "Not recorded" rather than a guess, and link each quote to its pull request, issue or file.

Do not edit an old entry to match the new situation. Add a new entry that says which one it replaces, and add a line "Superseded by D<n>" to the old one. D8 shows the pattern: it keeps the original decision and points to D7, which overtook it. Put the present behaviour in the chapter that owns it and link to the entry from there.

Previous: [Development environment](13-development-environment.md) · Next: [Index](00-index.md)
