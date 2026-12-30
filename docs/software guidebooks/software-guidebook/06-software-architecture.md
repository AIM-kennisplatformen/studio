# 6. Software architecture

This chapter shows how Studio divides into containers and components, so you can find the code behind a behaviour before you open the repository. It ends with the state the Backend keeps in memory, which decides what happens when you add a second worker, open a second tab or restart the process. The chat turn step by step is in [Code](08-code.md).

## Containers

![Container diagram of Studio: Web Server, Web App, Backend, Chat Database and Message Copy inside the boundary, with the Identity Provider, Model Provider, Literature Platform, Langfuse and Feedback Survey outside](diagrams/06-containers.svg)

[PlantUML source](diagrams/06-containers.puml)

The Non-expert user talks only to the Web App. The Web App talks only to the Backend, through the Web Server. The Backend alone calls the Model Provider, the Literature Platform and Langfuse, and it alone reads and writes both stores. The browser reaches the Identity Provider through redirects that the Backend issues, and the Feedback Survey through a link.

| Container | Technology | What it does | Code |
|---|---|---|---|
| Web App | React 19, Vite, JavaScript, Jotai, React Flow | Draws the focus graph and the chat. Keeps all screen state. Stores nothing in the browser. | [frontend/src](../../../frontend/src) |
| Web Server | Nginx in the release image, Vite dev server in development | Serves the built Web App under `/chatep/`. Forwards `/chatep/api/` to the Backend as `/api/`, with the WebSocket upgrade. | [nginx.conf](../../../frontend/nginx.conf), [vite.config.js](../../../frontend/vite.config.js) |
| Backend | Python, FastAPI, python-socketio, one uvicorn process | Signs users in, runs each chat turn, calls the model and the literature tool, keeps per-user state in memory. | [backend/src](../../../backend/src) |
| Chat Database | PostgreSQL | Chat sessions and messages. The prompt history comes from here. | [stores/postgres.py](../../../backend/src/stores/postgres.py) |
| Message Copy | Redis | Expiring copy of each message. Nothing reads it, yet a failed write aborts the turn. | [stores/redis.py](../../../backend/src/stores/redis.py) |

Two interfaces cross the browser boundary, JSON over HTTP and one Socket.IO connection, both under `/chatep/api`. [External interfaces](07-external-interfaces.md) describes them. [Data](09-data.md) covers the two stores and [Infrastructure architecture](10-infrastructure-architecture.md) covers where the containers run.

The Web Server has no Component diagram. It is Nginx (Vite in development) and holds only configuration. The two stores have none either. They are off-the-shelf products, and their structure is the schema in chapter 9.

## Web App components

![Component diagram of the Web App: App Shell, Chat Window, Conversation, Rich Text Rendering, Graph View, Settings Panel, Server Gateway and Client State](diagrams/06-components-web-app.svg)

[PlantUML source](diagrams/06-components-web-app.puml)

Solid lines are calls or rendering. Dashed lines are access to shared state in Client State. The calls to the Backend go through the Web Server, which the diagram leaves out. Paths below are under `frontend/src`.

| Component | Responsibility | Where in the code | Talks to |
|---|---|---|---|
| App Shell | Checks sign-in before anything mounts and redirects to the login route on a 401. Splits the screen into graph and chat. Fetches the focus graph again after each `done`. | `main.jsx`, `App.jsx` | Backend (`GET /me`), Graph View, Chat Window, Server Gateway |
| Chat Window | Chat header, session overview, switching, renaming and deleting sessions, menu, log out. Decides whether the chat or the overview shows. | `components/chatwindow/ChatWindow.jsx`, `ChatSelectionToggle.jsx`, `ChatSessionOverview.jsx`, `UserMenu.jsx` | Conversation, Settings Panel, Server Gateway |
| Conversation | Message list, prompt box, lazy session creation on the first message, restore on switch, copy, thumbs, turn logging. Owns the socket, because the socket hook runs in `ChatInput.jsx`. | `components/chatwindow/chat/` (`Chat.jsx`, `ChatInput.jsx`, `Messages.jsx`, `message/`), `components/CopyButton.jsx` | Rich Text Rendering, Server Gateway, Client State |
| Rich Text Rendering | Markdown, maths and code in answers, scroll-to-bottom, prompt box. Vendored kit with local edits. Has no citation handling. | `components/shadcn-io/ai/` (`response.jsx`, `code-block.jsx`, `conversation.jsx`, `prompt-input.jsx`, and three more), six files in `components/ui/` | Third-party libraries only |
| Graph View | Draws the one-hop neighbourhood of the selected node with a dagre layout. A click selects the node and tells the Backend. | `components/graph/` | Client State, which holds the function that emits `select_node` |
| Settings Panel | The settings drawer with its two working settings, and the "Give feedback" button. | `components/slideover/`, `components/FeedbackButton.jsx` | Server Gateway, Client State, Feedback Survey |
| Server Gateway | The only code that calls the Backend after start-up. REST wrappers that swallow errors, and the socket hook with its status machine. | `data/api.js`, `data/graphResponse.js`, `data/chatWebsocket.js` | Backend, Client State |
| Client State | Jotai atoms for messages, status, selected node, the refetch trigger and the emit functions that the socket hook publishes. | `lib/atoms.js` | None. Others read and write it. |

The socket belongs to Conversation, so Graph View cannot emit on it directly. The hook puts an emit function into an atom, and Graph View calls that. Opening the session overview unmounts Conversation and closes the socket. [Code](08-code.md#streaming-and-the-browser-status-machine) explains the consequences.

The diagram leaves out four things. App Shell reads the refetch trigger from Client State. App Shell places the feedback button. The session overview reuses prompt-box parts from Rich Text Rendering. The visual components import the vendored UI primitives in `components/ui/`.

## Backend components

![Component diagram of the Backend: Sign-in, Socket Gateway, Chat Turn, Prompt Policy, Agent Runtime, Session Management, Title Generation, Persistence Stores, Graph Catalogue and Interaction Log](diagrams/06-components-backend.svg)

[PlantUML source](diagrams/06-components-backend.puml)

Dashed lines are secondary relationships, mainly Langfuse tracing and title events. Paths below are under `backend/src`.

Several components share a file. `endpoints/chat.py` holds Socket Gateway (the server, `connect`, `disconnect`), Chat Turn (`send_message`, `select_node`) and Title Generation (every title function and the three title handlers). `utility/chat_util.py` holds Socket Gateway (the socket registry and the `push_*` functions) and Agent Runtime (`_create_agent`, `stream_agent_events`). `endpoints/graph.py` holds Graph Catalogue (`GET /graph`), Chat Turn (`fetch_subnode_stream`, `user_graph_contexts`) and the node tables of Prompt Policy. Look for the function by name, not by file.

| Component | Responsibility | Where in the code | Talks to |
|---|---|---|---|
| Sign-in | OpenID Connect login, callback, logout and `GET /me`. Keeps the user claims in the signed session cookie. Offers the `CurrentUser` dependency to every other router. | `endpoints/auth.py`, `models/auth.py` | Identity Provider |
| Socket Gateway | Accepts sockets, refuses those without a signed-in cookie, tracks which socket belongs to which user, pushes events to the browser. | `endpoints/chat.py` (server and `connect`/`disconnect`), `utility/chat_util.py` (registry, `emit_to_user`, `push_chat_message`, `push_chat_message_stream`) | Chat Turn, Title Generation, Interaction Log |
| Chat Turn | Runs one question or one node selection: finds the session, loads history, stores both messages, applies the focus, streams the answer. Holds the per-user focus and replay cache. | `endpoints/chat.py` (`send_message`, `select_node`, `_store_chat_message`), `endpoints/graph.py` (`fetch_subnode_stream`, `user_graph_contexts`), `models/graph_context.py` | Prompt Policy, Agent Runtime, Persistence Stores, Session Management, Title Generation, Socket Gateway |
| Prompt Policy | Builds the prompt text, maps focus nodes to persona and literature-kind filters, holds the citation rules. Pure functions. | `config.py` (`root_question_prompt`, `subnode_question_prompt`, `_tool_filter_instructions`), `endpoints/graph.py` (`SUBNODE_MAP`, `NODE_CLASSIFICATION_FILTERS`) | Nothing |
| Agent Runtime | Builds a model-and-tools agent for every call and turns its events into tokens. | `utility/chat_util.py`, `mcp_tools.json` (in the `backend/` folder) | Model Provider, Literature Platform, Langfuse |
| Session Management | Creates, lists, reads, renames, activates and deletes chat sessions. Writes the dynamic-title setting and holds the active session per user. | `endpoints/sessions.py`, `endpoints/settings.py`, `utility/session_store.py`, `models/session.py` | Persistence Stores, Title Generation (`user_title_settings`) |
| Title Generation | Names a session after its first answer and, for sessions of type `dynamic`, again every 20 messages. Applies, offers or reverts titles. Calls the model itself, without Langfuse. | `endpoints/chat.py` (`_maybe_generate_title`, `_update_session_title*`, `session_title_*` handlers) | Model Provider, Persistence Stores, Socket Gateway |
| Persistence Stores | The only code that touches PostgreSQL and Redis. Creates the schema at start-up. | `stores/postgres.py`, `stores/redis.py`, `stores/abstract_store.py`, `models/chat_message.py`, `models/store_config.py` | Chat Database, Message Copy |
| Graph Catalogue | Loads the focus graph from a checked-in JSON file at start-up and serves it, read-only and the same for everyone. | `utility/graph_data_loader.py`, `utility/graph_api_models.py`, `endpoints/graph.py` (`get_full_graph`), `endpoints/assets.py`, `knowledge-graph/example-data.json` | Chat Turn state (the user's selected node) |
| Interaction Log | Opens a Langfuse trace per socket and records the interface events that the Web App posts. | `utility/log_util.py`, `endpoints/log_event.py` | Langfuse, the socket registry in Socket Gateway |

Left out of the diagram:

- Every router except Sign-in depends on `CurrentUser`.
- `connect` starts the socket trace in Interaction Log and `disconnect` ends it.
- `POST /log_event` finds the user's socket in the registry.
- `settings.py` writes `user_title_settings`, which lives in `endpoints/chat.py`.
- `GET /graph` reads the selected node from `user_graph_contexts`.
- `config.py` holds the configuration that nearly every component reads.
- Socket Gateway reads the cookie that Sign-in wrote, with no call between them.

## State held in the Backend process

The Backend runs as one uvicorn process, without `--workers`. It keeps the state below in module-level variables. No other process can see it. The focus and the active session of a user stay in memory until the process stops. What survives a restart is in [Data](09-data.md).

| State | Holds | A second tab | A restart | A second worker (not tested) |
|---|---|---|---|---|
| `user_graph_contexts` | Per user: selected node, last question, replay cache of finished answers, "node just selected" flag | Shared by all tabs of the user. The `selected_node_id` sent with each message overrides the selection. | The focus returns to the root until the next message, which carries the browser's selected node. "yes" has no answer to replay. | Each worker has its own copy, so focus and replay differ by worker. |
| `active_session_ids` | Per user: the active chat session | Shared. `send_message` carries no session id, so the last session activated in any tab receives the next question from every tab. | Rebuilt at the next socket connect, from the cookie field `active_session_id`, else the latest session. | Each worker has its own value. |
| Socket registry (`user_connections`, `sid_connections`, `user_sids`, `active_trace_ids`) | Which sockets belong to which user, and which socket gets tokens | Only the latest socket receives tokens. Closing any socket removes the token route, so the other tab gets nothing until it reconnects. Title events still reach all sockets. | Every socket drops and the registry is empty. The Web App reconnects by library default, which was not tested. | The Socket.IO server has no shared manager, so an event cannot reach a socket held by another worker. |
| `user_title_settings`, pending title candidates | The dynamic-title switch, and offered titles with a 20 s life | The newest connection overwrites the switch from its cookie. | `GET /settings` answers `true` until a socket connects. Candidates vanish. | Separate copies. |
| Session secret | Cookie signing key | Not affected. | Everyone signs in again when `SESSION_SECRET` is unset, because the default is random for each process. | Workers with a random default reject each other's cookies. |
| `app.state.kg_data` | The focus graph, read once at start-up | Not affected. | A changed JSON file takes effect only now. | Not affected. |

A turn that is running when the process stops is lost. The question is already stored, the answer is not, and nothing resumes it. Two tabs of one user can also run turns at once. They share one context and one active session, and nothing serialises them.

A second worker needs more than a flag. It needs a shared Socket.IO message manager, sticky routing for the polling transport, a constant `SESSION_SECRET`, and these dictionaries moved into the stores. Nothing in the repository does any of this. The reason for the single process is not recorded.

Previous: [Principles](05-principles.md) · Next: [External interfaces](07-external-interfaces.md)
