# 12. Operation and support

## Check the running stack

Run these commands from the same Studio checkout and Compose project used to start the release. For development, omit `-f compose.release.yaml`.

```bash
docker compose -f compose.release.yaml ps
docker compose -f compose.release.yaml logs --tail=100 frontend backend redis studio_postgres
```

| Check | What it tells you |
| --- | --- |
| Compose service status | The health column covers the two data stores. Compose checks Redis with `PING` and PostgreSQL with `pg_isready`. The backend waits for both checks at startup. [Compose service definitions](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) |
| Backend startup logs | Look for the loaded entity, relation, and question counts, then for store initialization and application startup. The Redis initialization message means the client was created. Use the Redis health check and chat logs to verify connectivity and writes. [Backend startup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py) · [Redis store](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/redis.py) |
| Signed-in `GET /chatep/api/` | Open this path on the Studio origin. Check that the response body reports `status: ok` and the expected graph counts. This check covers the graph loaded by the backend. To verify the complete path, open a saved conversation and submit a question that requires literature retrieval. [Status endpoint](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/assets.py) · [Chat and graph journeys](02-functional-overview.md) |

## Diagnose common failures

| Symptom | What to check |
| --- | --- |
| The page loads, but requests to the API fail | Compare frontend and backend logs for the same request. Check that the public route preserves `/chatep/api/` through to Nginx and that Nginx forwards it to `/api/` on the backend. [Release routing](11-deployment.md#public-https-routing) |
| Sign-in loops or chat cannot connect | In the browser, check `GET /chatep/api/me` after sign-in. A `401` means Studio has no signed-in session for that request. Check the Authentik callback registration, public URLs, and session cookie. If the session is present, inspect Socket.IO requests to `/chatep/api/socket.io` for polling and WebSocket upgrade failures. The handshake uses the same session. [Auth routes](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/auth.py) · [Socket handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py) · [Socket.IO client](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/src/data/chatWebsocket.js) |
| An answer stalls or arrives without useful literature | Find the turn in the backend logs and in Langfuse. Check the selected graph node and subnode. For a turn that requires retrieval, check the `search_literature` call and its result. If the tool call failed, verify the MCP endpoint and credentials. If generation failed, check the configured model endpoint, model name, and credentials. [Chat turn handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L444) · [Agent setup](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/chat_util.py) · [Environment setup](11-deployment.md#environment-setup) |
| A conversation opens with a question and no answer | Compare the saved transcript with the turn trace and backend logs. Studio saves the question before generation and saves the assembled answer after generation. A backend interruption can leave only the question. A Redis write failure can also occur after PostgreSQL saved a message. Reopen the conversation to see what was stored before deciding whether to resend. [Message write order](09-data.md#data-flow) · [Chat turn handler](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L444) |

For direct access to release services from another machine, use the SSH forwarding commands in the deployment chapter. [Administrative access](11-deployment.md#release-networking-and-administrative-access)

## Correlate logs and traces

Start with the time of the report and the user's Authentik subject. For a chat turn, the backend logs `[TRACE] send_message` with the Langfuse trace ID. The `chat_turn` observation uses the saved conversation UUID as its Langfuse session ID. Socket connection events and UI events such as response feedback use the Socket.IO connection ID. A reconnect can change that ID while the saved conversation UUID stays the same. [Chat tracing](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/chat.py#L462) · [Connection logging](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/utility/log_util.py) · [UI events](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/log_event.py)

Chat traces can contain the question, selected focus, and answer. Use identifiers and timestamps when recording a support case and include conversation text only when needed. [Access and external data destinations](09-data.md#access-and-external-data-destinations)

## Recover after a backend interruption

If the backend needs a restart, target that service in the running Compose project.

```bash
docker compose -f compose.release.yaml restart backend
```

Restarting the backend drops existing socket connections and clears in-memory dialogue state and cached answers. On startup the backend reloads the graph. The PostgreSQL transcript survives, so users can reopen the saved conversation after reconnecting and check whether an interrupted answer was saved. Resending a question starts a new turn and saves another question entry. [Backend lifecycle](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py) · [Conversation retrieval](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/endpoints/sessions.py#L41) · [Message persistence](09-data.md#data-flow)

The `postgres_data` volume holds the saved conversations. Preserve it when replacing containers. Restoring a lost volume requires a separate backup. Backup scheduling and a tested restore procedure remain undocumented in the repository. [Storage and service placement](10-infrastructure.md#storage-and-service-placement) · [Data lifecycle](09-data.md#lifecycle-and-schema-changes)
