# Review notes on Marijn Siebel's contributions

This table accounts for every substantive contribution in the [archive of Marijn Siebel's guidebook edits](sources/guidebook-teammate-contributions.md). It covers all five archive sections: Index, Context, Functional overview, Quality attributes, and Folder moves and the SCEPA copy.

Commits on other branches are not linked from this file or from the guidebook, because the user asked for no references to guidebooks there. The archive file keeps its own source links. The guidebook cites the archive instead.

Every row gives the contribution, where it now appears, and the change made with its reason and evidence. "Kept" means his wording survives with spelling and grammar corrected. "Intent" means the guidebook states it as his intention and not as a working feature. Evidence for current behaviour is in the code of this checkout, linked where it carries weight. Claims about the Literature Platform rest on its public repository, [database-builder-scepa-rs](https://github.com/AIM-kennisplatformen/database-builder-scepa-rs). Records in scepa-deploy (private) are named and not quoted.

No contribution was dropped. Three passages are marked for the user's decision at the end of this file.

## Index

Guidebook page: [00-index.md](../software-guidebook/00-index.md).

| Contribution | Where it appears | Change and reason |
|---|---|---|
| 8 Sept: disclaimer that the guidebook is partly AI generated | [How this guidebook was made](../software-guidebook/00-index.md#how-this-guidebook-was-made) | Kept as a disclosure. The index also states that an AI agent drafted this version, which is a fact about this edition. |
| Same: human-in-the-loop sequence (stakeholders write Context and Functional overview; a lead developer specialised in agentic AI generates and edits a first version; the team reviews and accepts it; later AI-assisted updates keep the same review) | Same section, as a numbered list | Kept and labelled the intended process. No tooling in this repository's CI enforces the sequence, and the review of this edition has not happened. |
| 10 Sept: spelling fixes in the disclaimer ("generated", "Functional", "specialised") | Same | Applied. |
| 10 Sept: the methodology sentence names "the knowledge platform application", not "the Studio application" | [Studio software guidebook](../software-guidebook/00-index.md) opening | Kept in spirit. The index keeps the attribution to Simon Brown's method and says "Studio" because the general guidebook describes Studio as a product. |
| Modular design: an instance needs two non-modular components, a domain-specific graph model and domain-specific data sources | [One general guidebook, one per instance](../software-guidebook/00-index.md#one-general-guidebook-one-per-instance), and [the platform and what makes an instance specific](../software-guidebook/02-functional-overview.md#the-platform-and-what-makes-an-instance-specific) | Quoted in the index, tested in chapter 2. The code fixes more to SCEPA than those two parts: the topic-to-filter mapping in [`config.py`](../../../backend/src/config.py) and [`graph.py`](../../../backend/src/endpoints/graph.py), the welcome text and the search-server address in [`mcp_tools.json`](../../../backend/mcp_tools.json). Chapter 2 lists them as SCEPA-specific. |
| One general guidebook plus one per instance, which refers back to the general one when nothing differs | Same index section | Kept. No instance guidebook exists yet, and the index says so. |
| 10 Sept: new folder structure paths in the diff header | Not reproduced | The paths are file locations, not content. The new guidebook lives in `docs/software guidebooks/software-guidebook/`. |

## Context

Guidebook page: [01-context.md](../software-guidebook/01-context.md).

### 6 July patch

| Contribution | Where it appears | Change and reason |
|---|---|---|
| Studio enables non-experts ("laymen") to explore complex topics and receive evidence-based answers backed by expert knowledge | [Purpose](../software-guidebook/01-context.md#purpose) | Superseded by his 8 Sept text, which the chapter uses. The audience shift from researchers to non-experts is kept. |
| Review note "Problem Statement needs revision", with the old researcher-centred problem list | [Three problems and their design aims](../software-guidebook/01-context.md#three-problems-and-their-design-aims) | Resolved. His 8 Sept problem space replaced the draft. The old list is not repeated, because he deleted it. |
| Solution bullet: a graph database gives access to curated and maintained, non-generated data | [Purpose](../software-guidebook/01-context.md#purpose) | Kept as his intent: "backed by curated expert knowledge and information". Today the graph in Studio is a fixed 13-topic file and the curated documents sit behind the Literature Platform. |
| Solution bullet: semantic search by vector embeddings, marked "???" | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | The question mark is answered. The Literature Platform embeds the question and searches passages in Qdrant. Studio does not search vectors itself. |
| Removed bullet: Zotero for bibliography | [System context](../software-guidebook/01-context.md#system-context) | His removal stands. Chapter 1 adds that no repository uses Zotero at run time. Documents enter by upload. |
| Primary users: "Laymen" replacing "Researchers" and "Domain Experts"; "Policy Makers" row removed | [Stakeholders](../software-guidebook/01-context.md#stakeholders) | Kept in his later term, non-expert users. |
| Review note "Primary Users, revise" and "Stakeholders, needs revision" | Same | Resolved by his 8 Sept tables. |
| Stakeholders removed: Development Team and Organization Leadership; Content Curators changed to Curators | Same | Curators kept. The development team is added as a stakeholder without an interest taken from him, because they change the code. Organisation leadership is not re-added, since he removed it. |
| New TypeDB section: type, purpose, integration ("The MCP server queries TypeDB") and "Why TypeDB" | [System context](../software-guidebook/01-context.md#system-context) and [Reasons Marijn recorded](../software-guidebook/01-context.md#reasons-marijn-recorded) | Integration kept: the Literature Platform's MCP server reads TypeDB. Studio never does. The reason is attributed to him because no other source records one. |
| Tech stack Data row adds TypeDB | Paragraph after the reasons table | Kept and corrected in its details. |
| Assumption 2 (pre-created, static graph) and 3 (literature indexed in Zotero; he changed "papers already indexed in Zotero and Qdrant" to "Literature is indexed in Zotero") | Same paragraph | Assumption 2 holds, because [`graph_data_loader.py`](../../../backend/src/utility/graph_data_loader.py) loads one file at start-up. Assumption 3 is outdated, as above. |

### 8 Sept patch and 10 Sept spelling corrections

| Contribution | Where it appears | Change and reason |
|---|---|---|
| Purpose paragraphs: domain-specific knowledge graph, human in the loop on ingestion, generative AI on output, easy access to data stored across source databases | [Purpose](../software-guidebook/01-context.md#purpose) | His text, with corrections, is the body of the section. "Trivial" (data) is left out, because it reads as "unimportant" in English. Only one source exists today, and "What exists today" says so. |
| Non-experts explore connected data with verifiable answers; make hard-to-obtain data accessible where and when it is needed | Same | Kept. "Verifiable" is intent. Today users cannot open cited texts (chapter 2). |
| Knowledge graph built by hand from interviews, surveys and UX testing; RAG context; roadmap in the UI | Same | Kept as his statement. No record in the repositories shows where the 13 topics came from, and the chapter says so. |
| Problem 1, high access thresholds (SharePoint, ERP, CRM, e-HRM, weeks of networking) | [High access thresholds](../software-guidebook/01-context.md#high-access-thresholds) | Kept. It is a problem statement, and no connector to any of those systems exists. |
| Design aim 1: one interface to several sources, graph tailored to a domain's use cases, chat beside a graph visualisation, lowering thresholds and gatekeepers | Same | Kept as aim. The two-pane layout is real ([`App.jsx`](../../../frontend/src/App.jsx)). The several sources are not. |
| Example: project lead asks how many hours each employee worked on a project and how many remain, without an ERP expert | Same | Kept as example, with the plain statement that no ERP connector exists. |
| Problem 2, exploration: questions need exploration; answers lead to new questions; vacation days as a simple number | [Answering questions requires exploration](../software-guidebook/01-context.md#answering-questions-requires-exploration) | Kept as assumption. |
| Meaning of a number depends on the employee and project it describes | Same | Kept. |
| Design aim 2: data and information landscape, narrow or broaden paths; follow-up questions and brainstorming with the model | Same | Kept as aim. Today a click selects one of 12 fixed topics and the chat keeps the last ten messages. Both facts appear in chapter 2. |
| The user decides when there is enough information; it need not be complete or accurate | Same | Kept. |
| Municipal example: policy makers see what other municipalities do, then narrow to strategies | Same | Kept as example. |
| Organisational examples: energy partners and projects, contacts | Same | Kept as example. |
| Organisational example: a data scientist with neural-network, energy-sector and grid-management experience, found through employers, projects and departments | Same | Kept as example. No HR source exists. |
| Problem 3, information is far away: European governments, NGOs, research institutions; "(humanly) impossible"; social distance between departments | [Information is far away](../software-guidebook/01-context.md#information-is-far-away) | Kept. |
| Design aim 3: graph as database, map for use cases, and filter and structure for RAG input; the user broadens or narrows the context; the graph connects source databases | Same | Kept as aim. Today only the filter role exists, and only through prompt text. Chapter 2 explains the difference between his knowledge graph and the focus graph. |
| Example: elderly citizens combined with financial interventions, to find thresholds for renovation funding | Same | Kept as example. The 13 topics include no such node, and the chapter states that. |
| 10 Sept rewording: "this relational context is already mapped to a certain degree" in place of "these connections are already facilitated" | Same | Applied. |
| Users table: non-experts, with a trailing "..." row | [Stakeholders](../software-guidebook/01-context.md#stakeholders) | Kept. The open row is mentioned in the text. |
| Stakeholders: larger organisations, research institutions/departments/projects, IT operations, curators | Same | Kept, with a column showing who touches Studio. Curators work only in the Literature Platform. |
| System context diagram heading | [System context](../software-guidebook/01-context.md#system-context) and [the diagram](../software-guidebook/diagrams/01-system-context.puml) | His mermaid diagram is not in the archive. A new C4 diagram replaces it. Elements: Literature Platform, Identity Provider, Model Provider, Langfuse, Feedback Survey. |
| Authentik: open-source, self-hosted, OAuth/OpenID Connect | [Reasons Marijn recorded](../software-guidebook/01-context.md#reasons-marijn-recorded) | Kept as his rationale. Studio uses OpenID Connect ([`auth.py`](../../../backend/src/endpoints/auth.py)). Where Authentik runs is not in the code. |
| TypeDB: situates documents and references in domain context and maps expert knowledge to end users | Same | Kept as intent. TypeDB holds bibliography and three topic tags. |
| Qdrant: relates graph documents to vectorised text as RAG input; open source, convenient API | Same | Kept. The Literature Platform links the two by a hash of each PDF. |
| Large Language Model: cloud hardware provider hosting open-source models, Nebius | [System context](../software-guidebook/01-context.md#system-context), Model Provider row | Kept. The Literature Platform's configuration also defaults to Nebius for embeddings. The guidebook calls it a provider that hosts models, because Studio calls an API and not hardware. |
| LLM provider: market-leading models perform significantly better than local ones; all open-source models and any commercial model with an API key; "Integration: ???" | [Reasons Marijn recorded](../software-guidebook/01-context.md#reasons-marijn-recorded) | The performance claim is kept as his reason and marked unverified. The support claim is narrowed to what the code supports, any OpenAI-compatible endpoint ([`chat_util.py`](../../../backend/src/utility/chat_util.py)). The unfilled integration field is answered in the Model Provider row. |
| Removed: Ollama as default provider, OpenAI | Not reproduced | His removal stands. The code has no default provider. |
| Langfuse: traces and logs calls for debugging, analytics and cost tracking; UX and data-science research on accuracy and satisfaction | Same | Kept as rationale. Tracing exists. No analysis, scores or cost reports are in the repositories. |
| Capabilities table: graph database and knowledge graph, visualisation, vector search, RAG, chat, upload for curators, authentication, streaming | [Status](../software-guidebook/02-functional-overview.md#status) | Moved to chapter 2, where each is compared with today. Chapter 1 links to it. |
| Out of scope: mobile app, export/reporting; content ingestion removed from the list | [Status](../software-guidebook/02-functional-overview.md#status), last row | Moved to chapter 2. Both exclusions hold. Studio has no ingestion, which is consistent with his removal. |
| Quality goals: usability for non-experts, responsiveness through streaming, flexibility across providers, "Containerized deployment" in place of "Easy local and containerized" | [Context](../software-guidebook/01-context.md#risks), paragraph before the risk table, and [Quality attributes](../software-guidebook/03-quality-attributes.md) | Listed in chapter 1. Chapter 3 holds the scenarios. |
| Tech stack table (AI/ML, Data, Infrastructure) | Paragraph after the reasons table | Kept as a summary with corrections: no sentence-transformers in Studio, Zotero outdated, PostgreSQL and Redis missing. |
| Risk: LLM provider unavailable | [Risks](../software-guidebook/01-context.md#risks) | Kept with today's status: one provider, no failover. |
| Risk: Qdrant not populated, with "literature citations" changed to "text citations" on 10 Sept | Same | Kept. The mechanism differs, because Studio never talks to Qdrant. The chapter describes what happens when the collection is missing or empty. |
| Risk: session data lost on restart | Same | Kept and marked outdated, because chat history is in PostgreSQL. In-memory state still disappears on restart, and the chapter says which. |

## Functional overview

Guidebook page: [02-functional-overview.md](../software-guidebook/02-functional-overview.md).

### 6 July review notes

| Contribution | Where it appears | Change and reason |
|---|---|---|
| "2.2 Feature Details needs revision" | Whole chapter | Resolved by rewriting each capability against the code. |
| "Wrong graph" beside the old energy-poverty graph (a mermaid tree with scientific literature, grey literature and project reports under Best practices only) | [Knowledge graph and focus graph](../software-guidebook/02-functional-overview.md#knowledge-graph-and-focus-graph) | The marked graph is not reused. The checked-in file has 13 topics. Its root has three personas, each with three literature kinds. See [`example-data.json`](../../../backend/src/knowledge-graph/example-data.json). The chapter describes the file in words and does not draw it, because the intended graph differs. |
| "How it works: is this how it works?", next to the paper_search steps (Zotero keyword match, then Qdrant) | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Answered. The tool is `search_literature`. It filters in TypeDB, searches in Qdrant and ranks the hits. Zotero plays no part. |
| "Prefetched Subnode Answers: not relevant" | [Prefetch](../software-guidebook/02-functional-overview.md#prefetch) | Kept as his objection. Studio computes nothing ahead. The `prefetched` store replays a finished answer for the reply "yes" ([`chat.py`](../../../backend/src/endpoints/chat.py)). |
| First-time user: reverse ask and explore, or "to separate but interacting paths" | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Adopted as the chapter's organising idea. |

### 10 Sept rewrite

| Contribution | Where it appears | Change and reason |
|---|---|---|
| Chapter covers the generic features | [The platform and what makes an instance specific](../software-guidebook/02-functional-overview.md#the-platform-and-what-makes-an-instance-specific) | Kept. |
| "Interactive knowledge platform with AI-powered (RAG) question answering" | Same, and [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Kept. |
| TODO 1: missing connectivity to different source databases | [Source connectivity](../software-guidebook/02-functional-overview.md#source-connectivity) | Resolved by adding the section. It is intent. Today there is one source. |
| TODO 2: literature search becomes an upload interface for curators | [Curated upload](../software-guidebook/02-functional-overview.md#curated-upload) | Resolved. Upload is its own capability, with its boundary stated: it lives in the Literature Platform. |
| TODO 3: RAG needs a place | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Resolved. RAG is the "asking" path. |
| 2.2.1 Graph database back end: TypeDB schema models the domain's personas, processes, themes, organisational forms and documents; draws from several pipelines; may copy data or query at run time | [The platform and what makes an instance specific](../software-guidebook/02-functional-overview.md#the-platform-and-what-makes-an-instance-specific) and [Source connectivity](../software-guidebook/02-functional-overview.md#source-connectivity) | Kept as intent. The schema in the Literature Platform has documents, people, organisations, three persona tags and three literature kinds. It has no process, theme or organisational-form entities, and the chapter says so. The copy-or-query choice is left open, as in his text. |
| A user question is matched with an MCP tool, the tool queries the graph database, and the result feeds RAG | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Kept with corrections. The model chooses to call the tool and the prompt demands it. Nothing matches questions to tools. TypeDB supplies filters and reference data, and Qdrant supplies the text. |
| Capabilities: connects data from different sources; references vectorised text in Qdrant through hash values; feeds RAG | Same sections | The hash is real and refers to a whole PDF. Connection of different sources is intent. |
| 2.2.2 Front end: renders the graph relevant to the user's question; click nodes to select a sub-graph | [Knowledge graph and focus graph](../software-guidebook/02-functional-overview.md#knowledge-graph-and-focus-graph) | Kept as intent. Today the graph is the same for every user and question, and a click selects one fixed topic ([`Graph.jsx`](../../../frontend/src/components/graph/Graph.jsx)). |
| Capabilities: TypeDB entities as nodes; relationships and optionally roles as edges | Same | Kept as intent. Nodes come from JSON, edges have no labels, and no roles exist. |
| Capability: click nodes to navigate and get context | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | Partly true. The click sets the focus. The chat message it triggers is hidden by default. |
| Capability: selected sub-graph determines the RAG input | Same | Narrow today. One topic changes filter instructions in the prompt. |
| Capability: responsive chat messages upon node clicks "and vice versa" | Same | The click-to-chat message exists and is hidden. The reverse does not exist. |
| Capability: resizable split-panel layout | Same | True. |
| 2.2.2 RAG chat: parallel to the graph, the interaction decides the information used as RAG input | Same | Kept. |
| Chat capabilities: natural language, streaming, citations, citations can be viewed | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) and [Answers with citations](../software-guidebook/02-functional-overview.md#answers-with-citations) | Language and streaming hold. Citations are model-written and unchecked. Viewing cited texts does not exist, because no route or screen opens a document or passage. |
| "[under development] chat dynamically interacts with the graph UI and refines sub-graph selection" | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring), [Status](../software-guidebook/02-functional-overview.md#status) | Kept as under development. No code exists. The chapter marks it as intent. |
| Logs chat sessions; sessions can be re-selected | [Chat sessions](../software-guidebook/02-functional-overview.md#chat-sessions) | True, with rename, delete and automatic titles. |
| 2.2.4 Integrated AI-powered tutorials, heading only | [Integrated AI-powered tutorials](../software-guidebook/02-functional-overview.md#integrated-ai-powered-tutorials) | Unresolved. No tutorial code or text exists. |
| 2.2.5 Authentication: optional, Authentik; capabilities: external login, session-based, redirects, logout | [Sign-in](../software-guidebook/02-functional-overview.md#sign-in) | "Optional" corrected, because sign-in is mandatory ([`auth.py`](../../../backend/src/endpoints/auth.py), [`main.jsx`](../../../frontend/src/main.jsx)). The rest holds. |
| 2.2.3 Curated upload interface, heading only | [Curated upload](../software-guidebook/02-functional-overview.md#curated-upload) | Written from the Literature Platform's code: upload, correct, classify. No approval, delete or placement at a graph node. |
| 2.3 user flow and 2.4 user journeys retitled | [Asking and exploring](../software-guidebook/02-functional-overview.md#asking-and-exploring) | The retitled headings carry no text in the archive. The chapter describes the journeys in prose and adds no persona journey map. |
| Feature status table: streaming "Complete, SSE and WebSocket" | [Status](../software-guidebook/02-functional-overview.md#status) | Works over Socket.IO. The code has no SSE. |
| Status: vector search "Complete, Zotero and Qdrant" | Same | Reworded. Qdrant does the searching inside the Literature Platform. Zotero is not used. |
| Status: MCP tools "Chat interface calls MCP tools, MCP queries TypeDB" | Same | Corrected: the backend calls one tool, and the browser calls none. |
| Status: OAuth "Complete, Authentik" | Same | True. |
| Status: chat history "Complete, user can select previous sessions" | Same | True. The authoritative store is PostgreSQL. |
| Status: multi-user rooms "Not implemented" | [Chat sessions](../software-guidebook/02-functional-overview.md#chat-sessions) | True. |
| Status: graph database editing "Complete, users can upload and situate new documents" | [Curated upload](../software-guidebook/02-functional-overview.md#curated-upload) and Status | Scoped, not dropped. It holds for the Literature Platform's upload application, for editors only. In Studio the graph is read-only, which is his own limitation 1. |
| Removed rows: subnode prefetching, literature search | [Prefetch](../software-guidebook/02-functional-overview.md#prefetch) | His removal stands. |
| Domain section: the application is domain agnostic and the TypeDB model decides the scope | [The platform and what makes an instance specific](../software-guidebook/02-functional-overview.md#the-platform-and-what-makes-an-instance-specific) | Kept as intent. The code fixes more to SCEPA than the graph model. |
| Domain table: knowledge graph, connected vector store (relating text to concepts, objects and relations), upload interface | Same, and the domain diagram | Kept as intent. The vector store relates text to a whole document by hash, and the chapter says so. |
| Removed: energy-poverty domain table, and "replace the knowledge graph JSON and Qdrant collection to adapt" | Same | His removal stands. The chapter adds that a second instance needs more than that. |
| Limitation 1: the graph is read-only in the UI | [Limitations users notice](../software-guidebook/02-functional-overview.md#limitations-users-notice) and Status | True of Studio. |
| Limitation 2: only one Qdrant collection | Same | True of the Literature Platform, not of Studio. |
| Removed limitations: no persistent history, fixed subnodes, no multi-turn context | Same | Persistent history and multi-turn context hold as he says: PostgreSQL and a ten-message window. "Fixed subnodes" is not fully gone: 12 topic identifiers are fixed in code, and the limitations list says so. |

## Quality attributes

Guidebook page: [03-quality-attributes.md](../software-guidebook/03-quality-attributes.md).

| Contribution | Where it appears | Change and reason |
|---|---|---|
| Streaming starts within 5 seconds instead of 2, with continuous updates; time to first token under 5 seconds, dependent on the LLM provider | [Responsiveness](../software-guidebook/03-quality-attributes.md#responsiveness) | Kept as the target. The chapter adds that nothing measures it. |
| Perceived performance by prefetching marked irrelevant; instant answers and the 100 ms measure struck out | Same section, and [Prefetch](../software-guidebook/02-functional-overview.md#prefetch) | Kept as a rejected draft target. The code computes no answer ahead ([D5](../software-guidebook/14-decision-log.md#d5-no-answers-ahead-of-the-question)). |
| Usability scenario for a user with no technical background and no domain expertise, without training | [Usability](../software-guidebook/03-quality-attributes.md#usability) | Kept. "Easily and intuitively" is left out of the scenario, because it cannot be judged. The chapter says that no measure was given. |
| Containerised deployment instead of easy local and containerised deployment (from his Context edits) | [Deployability](../software-guidebook/03-quality-attributes.md#deployability) | Kept. |
| Flexibility: different open-source LLM providers without code changes | [Flexibility of model provider](../software-guidebook/03-quality-attributes.md#flexibility-of-model-provider) | Kept. The chapter separates the property from the combinations that are known to work, of which there is no list. |
| Observability for developers and researchers instead of operations staff | [Observability](../software-guidebook/03-quality-attributes.md#observability) | Kept. |
| Testability and researchability, high priority: improvements are testable and loggable, live user tests are easy to set up, monitor and analyse | [Testability and researchability](../software-guidebook/03-quality-attributes.md#testability-and-researchability) | Kept with its priority. |
| Three measures: all LLM calls traceable in Langfuse; user interface inputs logged in Langfuse; embedding model, LLM, tokenizer and knowledge graph interchangeable | Same section, and [Logging of user input](../software-guidebook/03-quality-attributes.md#logging-of-user-input) | Kept and marked as proposed. Each is compared with the code. Title generation is not traced, node clicks are not logged, and Studio has no embedding model or tokenizer of its own. |
| "Implementation: ???" | Same section | The open question is mentioned. The comparison with the code answers it as far as the code does. |
| Security heading, shown as unchanged context in his patch | [Security](../software-guidebook/03-quality-attributes.md#security) | The archive has no text from him here. The chapter uses issue 28 and the code. |
| Quality ranking and risks (from his Context edits) | Opening of chapter 3, and [Risks](../software-guidebook/01-context.md#risks) | Kept. The archive does not show the third goal, and both chapters say so. |

## Folder moves and the SCEPA copy

| Contribution | Where it appears | Change and reason |
|---|---|---|
| Two folder moves that changed no file contents | Not in the guidebook | Provenance of the folder layout. The guidebook describes the current layout. The commit links stay in the archive only, because the user asked for no references to guidebooks on other branches. |
| The SCEPA-specific copy of the general chapters, whose only difference was one blank line in Context | Not in the guidebook | Provenance. The copy is a historical file on another branch and is not evidence of current behaviour. The index says no instance guidebook exists in this checkout. |
| Archive introduction: Marijn is the only contributor besides two others to edit guidebook content in the Studio branch history; edits date from July to September 2026 | [Context](../software-guidebook/01-context.md) and [Functional overview](../software-guidebook/02-functional-overview.md), opening paragraphs | Chapters 1 and 2 credit him by name and cite his September 2026 text through the archive. The claims about who else edited and when were not verified, because that history sits on branches the user excluded. |

## Passages for the user to decide

1. The folder-move and SCEPA-copy note appears in no guidebook page, only here and in the archive. The required-use rules say to use it as provenance for the index. Whether the index should state it without a branch reference is the user's call.
2. His tutorial heading has no text. The guidebook records it as unresolved, which is the only honest reading.
3. His table row "Graph database editing: Complete" conflicts with his own limitation "Read-only graph". The guidebook scopes the first to the upload application. If he meant something else, only he can say.
