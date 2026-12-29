# 6. Software architecture

## Runtime overview

```plantuml
{{#include diagrams/system-containers.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/system-containers.puml}}
```

</details>

The browser uses Studio through the frontend. The backend coordinates sign-in, graph navigation, chat, and session storage. See [External interfaces](07-external-interfaces.md) for what Studio exchanges with each service shown here.

### Frontend and backend

| Container | Purpose | Integration |
| --- | --- | --- |
| React frontend | Provides the graph, chat, session history, and settings. | Vite serves it during development and supports hot reload. The release image serves the compiled app with Nginx. Both serving layers forward browser API traffic from `/chatep/api` to FastAPI under `/api`, including Socket.IO polling and WebSocket upgrades. The separate frontend service addresses the maintenance cost of the previous hot-reload and asset-serving setup. [Frontend split](adr/013-separate-frontend-service.md) · [Vite proxy](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/vite.config.js) · [Nginx proxy](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/nginx.conf) |
| FastAPI backend | Gives the browser one entry point for graph data, sessions, settings, and chat. | Uvicorn runs FastAPI and accepts its HTTP and Socket.IO traffic. The backend ties the browser session to an authenticated user, reads and writes conversation state, and runs the retrieval and generation clients in the same process. [Backend image](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/Dockerfile) · [Application entry point](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py) · [Backend-hosted agent](adr/012-backend-hosted-agent.md) |

### Conversation storage

| Data store | Purpose | Integration |
| --- | --- | --- |
| PostgreSQL | Keeps saved conversations available when users return or the backend restarts. | Session routes read and update titles and transcripts here. Chat also reads recent messages from PostgreSQL when composing a follow-up. Compose keeps the database files in the `postgres_data` volume. [Durable chat storage](adr/015-postgresql-for-durable-chat.md) · [Data lifecycle](09-data.md) |
| Redis | Maintains an expiring copy of chat messages keyed by the saved conversation ID. | The backend appends to it after writing each message to PostgreSQL, refreshing the key's expiration. Reopening a chat and preparing recent conversation context both read from PostgreSQL. [Ephemeral chat history](adr/016-redis-for-ephemeral-chat.md) · [Data lifecycle](09-data.md) |

### Hosting and networking

Docker Compose runs the frontend, backend, and both stores on a shared network. The frontend reaches the backend by service name, and the backend starts after the store health checks pass. The release configuration binds published ports to host loopback so services remain reachable for local administration. In a public release, the host reverse proxy provides HTTPS and forwards `/chatep/` to Nginx, which serves the application and proxies its API. [Compose](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) · [Loopback decision](adr/019-release-loopback-bindings.md) · [Infrastructure](10-infrastructure.md) · [Deployment](11-deployment.md)

## Root chat turn

```plantuml
{{#include diagrams/chat-turn.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/chat-turn.puml}}
```

</details>

The diagram follows a newly generated answer in the normal root workflow, with the submitting browser holding the user's primary chat connection. The handler reads recent history from the active PostgreSQL session, saves the new question, and streams answer text as it arrives. It saves the assembled answer before sending `done`. [Root chat handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L590-L632) · [Message write order](09-data.md)

### Other answer paths

| Path | Generation and completion |
| --- | --- |
| Fresh subnode answer | The backend retrieves and generates an answer for the selected focus on submission. After streaming the answer, the subnode helper caches it and sends `done`. The chat handler then saves the answer to the conversation and sends a second `done`. A browser can therefore see the first completion before the answer is available in saved history. [Subnode generation](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py#L81-L136) · [Subnode persistence](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L555-L582) |
| Repeat with a cached answer | A reply of `yes` can reuse an answer already in memory for the selected focus. The handler saves that answer, sends the cached text, and then sends `done`. Retrieval and generation for the answer are skipped on this path. [Cached repeat handling](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L512-L549) |

## Session and connection boundaries

The active chat UUID identifies a saved PostgreSQL conversation. The Socket.IO connection ID identifies a live connection. Tabs signed in as the same user share the backend's active-session selection and graph dialogue state. [Active-session map](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/session_store.py) · [Graph state](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/graph.py)

Each new connection becomes the user's primary socket. Chat chunks and `done` go only to the recorded primary socket, which can be a different tab from the one that submitted the question. Disconnecting clears the primary mapping, and chat output requires a recorded primary socket. Conversation title updates are sent to all sockets still bound to the user. [Connection mapping](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py#L50-L76) · [Chat stream delivery](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py#L255-L307) · [Title updates](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L200-L209)
