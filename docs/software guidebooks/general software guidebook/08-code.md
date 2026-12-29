# 8. Code

## Where code belongs

```text
backend/
├── src/
│   ├── main.py           FastAPI startup, middleware, and router registration
│   ├── config.py         Environment settings and chat prompt construction
│   ├── endpoints/        HTTP handlers and Socket.IO chat events
│   ├── models/           Shared request, response, and state types
│   ├── stores/           PostgreSQL and Redis access
│   └── utility/          Agent, graph, session, and logging helpers
└── tests/                Backend pytest suite

frontend/src/
├── main.jsx              Sign-in check and application startup
├── App.jsx               Graph and chat workspace
├── components/          Feature UI and reusable UI primitives
├── data/                HTTP and Socket.IO calls
└── lib/atoms.js         State shared by frontend views
```

Add HTTP handlers to the module for the capability they expose. Keep a request type local when one handler module owns it, as with `UpdateSessionRequest`. Use a shared model when several modules exchange the same state or response. Keep database queries inside the stores and browser transport calls in `frontend/src/data/`. [Session routes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py) · [Session types](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/models/session.py) · [Frontend data access](https://github.com/AIM-kennisplatformen/studio/tree/main/frontend/src/data)

Group related UI files around the feature that changes with them. For example, the chat input, message list, and message renderers live together under `chatwindow/chat/`. Keep screen state with the component that owns it. Use shared atoms when several views need the same state, as with the graph selection that accompanies a chat question. [Chat UI](https://github.com/AIM-kennisplatformen/studio/tree/main/frontend/src/components/chatwindow/chat) · [Shared atoms](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/lib/atoms.js) · [Chat client](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js)

## Where to start a change

| To change | Start here |
| --- | --- |
| Backend startup or middleware | [FastAPI entry point](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py) |
| Chat turn handling, title lifecycle, or socket events | [Chat handlers](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py) · [Agent and emit helpers](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py) |
| Search instructions or citation format | [Prompt constructors](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/config.py) · [Prompt tests](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/tests/test_question_prompts.py) |
| Graph data or retrieval focus | [Graph input loader](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/graph_data_loader.py) · [API models](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/graph_api_models.py) · [Classification mapping](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py) |
| Session selection or persistence | [Session routes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py) · [Active-session map](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/session_store.py) · [PostgreSQL store](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/postgres.py) |
| Browser chat, API calls, or shared state | [Chat window](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/chatwindow/ChatWindow.jsx) · [HTTP client](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/api.js) · [Socket.IO hook](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js) |
| Graph rendering or layout | [React Flow graph](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/Graph.jsx) · [Cytoscape Dagre layout](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/layout/cytoscapeLayout.js#L256) |
| Reusable UI controls | [UI primitives](https://github.com/AIM-kennisplatformen/studio/tree/main/frontend/src/components/ui) · [AI UI primitives](https://github.com/AIM-kennisplatformen/studio/tree/main/frontend/src/components/shadcn-io/ai) |

## Design patterns and frameworks

| Pattern or framework | How Studio uses it |
| --- | --- |
| FastAPI routers and Pydantic models | The application entry point registers routers by capability and initializes the stores in its startup lifespan. Pydantic models validate HTTP requests and the bundled graph data. [Application setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py#L21) · [Request models](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py#L18) · [Graph validation](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/graph_data_loader.py#L41) |
| Socket.IO chat workflow | The chat handler resolves the active conversation, loads recent history, and applies the graph focus to the question. It coordinates the LangChain model client and MCP agent, then forwards answer events to the browser. The PostgreSQL and Redis stores handle the database operations. [Chat handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L444) · [Agent setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py#L80) |
| React and Jotai shared state | Jotai atoms share the selected graph node and chat state across views. The Socket.IO hook sends the node ID with each question and appends streamed text to the active answer in the browser. [Shared atoms](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/lib/atoms.js#L29) · [Chat hook](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js#L61) |
| React Flow and Cytoscape | React Flow renders the nodes and edges. Cytoscape runs the Dagre layout. The graph view reuses previously calculated positions when a selection reveals a different neighborhood. [Graph view](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/Graph.jsx#L131) · [Dagre layout](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/components/graph/layout/cytoscapeLayout.js#L256) |

## Cross-cutting concerns

| Concern | How Studio handles it |
| --- | --- |
| Logging and tracing | Startup and socket handling use console logs. The stores and title generation also use Loguru. When configured, Langfuse records answer generation under the chat turn, while connection and UI events use the Socket.IO connection ID. [Chat tracing](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L464) · [Connection logging](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/log_util.py#L37) · [Operation and support](12-operation-support.md) |
| Exception handling | HTTP handlers raise errors for cases such as a missing or unowned session. Workflow errors are handled near the operation. For example, title generation logs provider failures and can fall back to a title derived from the first question. [Session handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py#L41) · [Title fallback](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L212) |
| Authentication and authorization | HTTP handlers and Socket.IO use the identity in the signed application session. PostgreSQL queries scope saved conversations by both authenticated user and chat ID. [HTTP identity](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/auth.py#L36) · [Socket identity](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L407) · [Session ownership query](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/postgres.py#L277) |
| Caching and temporary state | A per-user in-memory cache can reuse an answer when someone repeats a question at the same focus. Redis holds an expiring copy of messages. PostgreSQL supplies both reopened transcripts and recent history for follow-up questions. [Cached repeat](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L512) · [Redis history](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/redis.py#L120) · [Prompt history](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L482) |
| Transaction boundaries | PostgreSQL commits the message insert and session timestamp together. Redis appends the message and refreshes expiration in its own transaction. The chat handler increments the PostgreSQL message count afterward. If the Redis write fails, the saved message can remain with the count unchanged. [PostgreSQL write](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/postgres.py#L353) · [Redis write](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/redis.py#L133) · [Write order](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L390) |
