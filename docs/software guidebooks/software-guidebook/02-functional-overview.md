# 2. Functional overview

This chapter describes what people can do with Studio, what it is meant to become and where the two differ. After reading it you can tell a working feature from an intention, and you know which parts of the experience belong to Studio and which to the Literature Platform.

It builds on [Marijn Siebel's September 2026 text](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#functional-overview), with spelling and grammar corrected. His capability descriptions state intent. Each was checked against the code and is labelled "today" or "intended".

## The platform and what makes an instance specific

Studio is meant to be a generic knowledge platform. Marijn calls it domain agnostic and says an instance needs two parts that are not generic. One is a domain-specific graph model, built from qualitative user research, that describes the domain's people, processes, topics, organisations and documents. The other is a set of domain-specific data sources.

Today SCEPA, the energy-poverty project, is the only instance, and its specifics reach further than those two parts. Studio's code also fixes the following to SCEPA.

- The 13-topic graph file and the prompt rules that map topics to document filters, in [`config.py`](../../../backend/src/config.py) and [`graph.py`](../../../backend/src/endpoints/graph.py).
- The welcome message, which names energy poverty.
- The address of the Literature Platform's search server, in [`mcp_tools.json`](../../../backend/mcp_tools.json).

A second instance would need changes in those places as well as a new graph and new documents.

Marijn describes a pipeline that feeds the graph. It is partly built, inside the Literature Platform. An uploaded document goes into TypeDB as a record and into Qdrant as passages, and a hash links the two. Today the hash is a SHA-256 digest of the whole PDF, so the link is per document. Marijn intends the vector store to relate text to the graph's concepts, objects and relations, and the code does not do that. Studio takes no part in that pipeline. It calls the search server and receives text.

## Asking and exploring

Marijn asks for two separate but interacting paths, and the screen offers them. The graph fills the left side and the chat the right. A drag handle between them resizes the panes.

Asking. The user types a question. Studio builds a prompt from the question, the last ten messages of the chat session (the default limit), citation rules and, if a topic is selected, filter instructions. The model decides to call the `search_literature` tool. The Literature Platform finds documents that match the filters, searches their passages by meaning, ranks the hits and returns text with a formatted reference per document. The model writes an answer from that text and Studio streams it to the browser. Marijn calls this retrieval-augmented generation (RAG). It works today.

Exploring. The user clicks a topic. The graph then shows that topic and its direct neighbours, the click becomes the focus and a line under the chat reads "Focus: ...". The next question carries the focus. The focus changes only the prompt. It adds the topic's name, asks the model to include it in the search query, and adds filter instructions. The filters narrow the search to one persona (Best practices, Target groups or Strategic overview) and, one level down, one literature kind (scientific literature, grey literature or project reports). Naming another persona or kind in the question adds it to the filters. Nothing forces the model to use those filters. The literature-kind filter may also be lost on its way to the search server, because the two systems name it differently. [External interfaces](07-external-interfaces.md) explains.

The paths interact in one direction only. A click posts a message in the chat that asks for a question, but the Web App hides it. The chat never changes the graph. Marijn lists "chat dynamically interacts with the graph and refines the sub-graph selection" as under development, and no code does it.

### Knowledge graph and focus graph

Marijn's knowledge graph is the intended domain model. It would live in TypeDB and show entities as nodes and relationships, optionally with roles, as edges. A user would click through it to select a sub-graph, and that sub-graph would set the context for the answer.

The focus graph is what Studio has. It is a checked-in JSON file with 13 topics and 12 unlabelled links, loaded at start-up, the same for every user and read-only. It does not come from TypeDB and has no roles. A click picks one of 12 fixed topics, not a path. Later chapters say "focus graph" for the code and "knowledge graph" only for Marijn's intent.

![Domain model with chat sessions, questions, answers, focus and focus graph in Studio, and corpus, documents, passages and references in the Literature Platform](diagrams/02-domain.svg)

[PlantUML source](diagrams/02-domain.puml)

The diagram shows today's concepts. Persona and literature kind appear in both systems. Studio uses them as focus names and the Literature Platform as tags on documents. The domain Marijn describes would add processes, topics, organisations and people, and no code has them.

## Answers with citations

The prompt tells the model to number the documents it uses, cite them as [1], [2] in the text and end with a "References" list that copies each document's formatted reference. Studio shows this as ordinary text. It checks nothing: not that numbers match, not that a document says what the model claims, not that the model searched at all. If the search finds nothing, the prompt tells the model to say so.

Marijn writes that cited texts can be viewed. Today they cannot. Users see the reference line only. The passages stay in the backend, and the Web App cannot open a document or a passage.

## Chat sessions

Each question and answer is stored in a chat session that belongs to the signed-in user. Users reopen earlier sessions from the "Chats" button, rename or delete them, and start a new one by typing. Studio names a session from its first exchange. Two settings work, dynamic titles and notices of title changes. Nobody else can see a session, and several people cannot share one. Marijn lists shared sessions as not implemented, and that holds.

## Sign-in

Marijn's draft calls sign-in optional. Today it is mandatory. The Web App sends every visitor without a session to the Identity Provider. A session cookie then keeps the user signed in, and "Log Out" in the menu ends the session and goes to the provider's sign-out page. Studio checks no role or group, so everyone the provider admits has access.

## Curated upload

Marijn replaces the old "literature search" capability with an upload interface for curators, who add documents and position them in the knowledge graph. The upload exists today, but outside Studio.

The upload application belongs to the Literature Platform. It has its own address under `/upload/`, its own sign-in and its own writes to the databases. Studio never calls it. A Studio user cannot upload, edit or situate anything, and Studio's graph has no write route. In the upload application a curator can do the following today.

- Upload a PDF of up to 64 MiB. The platform extracts text and bibliography, stores the record and passages and makes the document searchable. No approval step sits between upload and publication.
- Correct the bibliographic details, add a description and classify the document by persona (several allowed) and literature kind (one).
- Re-upload a known document. The platform spots the duplicate by hash and opens the existing record.

"Situate" means little more than that tagging today. The tool does not place a document at a node of Studio's graph, and it cannot delete or withdraw a document. Only users with the editor role can sign in, and its name, `SCEPA:EDITOR`, is SCEPA-specific. How curators receive the role is not recorded.

## Source connectivity

Marijn's draft flags missing connectivity to several source databases. The design intends the graph to connect them, either by copying their data or by querying them at run time, and leaves the choice open. Today there is one source, the uploaded PDFs. No code reads another database or queries a source at run time. Draft specifications in scepa-deploy (private) describe a question-specific graph built from TypeDB that would replace the focus graph. None of it is in this checkout.

## Integrated AI-powered tutorials

Marijn's draft has this heading with no text under it. Neither repository contains tutorial code or text, and the draft does not say what the heading meant. The capability is unresolved. This guidebook treats it as neither planned nor dropped.

## Status

| Capability | Intended, in Marijn's words | Today |
|---|---|---|
| Domain knowledge graph in TypeDB | Models the domain's people, processes, topics, organisations and documents | Not in Studio. TypeDB holds bibliography and three topic tags inside the Literature Platform |
| Graph view | Shows the graph relevant to the user's question, with roles on edges | A fixed 13-topic graph, the same for everyone, with no roles |
| Node click selects a sub-graph for RAG | The selected path sets the context | One topic sets filter instructions |
| Chat and graph refine each other | Chat refines the selection and the reverse | Click to chat only, and that message is hidden. Chat to graph does not exist |
| Natural-language chat | Yes | Works |
| Streamed answers | Complete, over SSE and WebSocket | Works, over Socket.IO. The code has no SSE |
| Citations | Responses cite texts, and cited texts can be viewed | The model writes unchecked citations. No viewing |
| Vector search and MCP tools | The chat calls MCP tools that query TypeDB | The backend calls one tool. The Literature Platform queries TypeDB and Qdrant behind it |
| Chat sessions | Logged and reopenable | Works, with rename and delete |
| Sign-in | Optional, through Authentik | Works and is mandatory |
| Curated upload | Curators upload and situate documents | Works in the Literature Platform, not in Studio |
| Graph editing | His status table says users can upload and situate. His limits say the graph is read-only in the UI | Read-only in Studio. Upload happens in the Literature Platform |
| Several source databases | Yes | Not present |
| ERP, HR, SharePoint and CRM connectors | Implied by the examples in [Context](01-context.md) | Not present |
| Integrated AI-powered tutorials | A heading only | Unresolved |
| Mobile app, export and reporting | Out of scope | No mobile layout. No export feature was found, only a button that copies one message |

## Limitations users notice

- Users cannot open a citation, and nothing checks it.
- A topic click shows only the "Focus" line, and the user must still type a question.
- The graph does not change when a question is answered.
- A failed answer shows no error. With the root topic selected, the chat shows nothing at all. With another topic selected, Studio stores an empty answer.
- The dark theme, language and system-message settings do nothing. The interface is English only.
- The layout assumes a wide screen. The chat pane needs 448 pixels.
- By default the model sees only the last ten messages of a session.
- Streamed text reaches only the user's most recently opened browser tab.
- Users can select 12 fixed topics. Changing the graph file without changing the code breaks the link from topic to filter.
- The Literature Platform holds one Qdrant collection. Marijn lists this as a limit.

## Prefetch

Marijn's July review marked "prefetched subnode answers" as not relevant, and he struck the instant-answer target from the quality attributes. Nothing in this chapter promises instant answers on a topic click. Studio computes no answer in advance. The `prefetched` store in the code only keeps finished answers, and replays one when the user replies exactly "yes" to repeat the last question. [Quality attributes](03-quality-attributes.md) records the rejected target and [Decision log](14-decision-log.md#d5-no-answers-ahead-of-the-question) the decision.

Previous: [Context](01-context.md) · Next: [Quality attributes](03-quality-attributes.md)
