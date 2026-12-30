# 7. External interfaces

This chapter lists what Studio offers to the browser and what it expects from the Identity Provider, the Literature Platform, the Model Provider and Langfuse. You can change either side of an interface knowing what the other side assumes. It also says what data leaves Studio and what happens when a neighbour is down. Which component owns each interface is in [Software architecture](06-software-architecture.md).

## What Studio provides

### HTTP API

The Web App calls the Backend under `/chatep/api`. The Web Server strips the prefix, so the Backend serves the same routes under `/api` ([nginx.conf](../../../frontend/nginx.conf)). Routes come in these groups: status (`/`, the signed-in user and graph counts, not used by the Web App), sign-in (`/auth/login`, `/auth/callback`, `/auth/logout`, `/me`), the focus graph (`/graph`), chat sessions (`/sessions`), settings (`/settings`) and interface events (`/log_event`). FastAPI generates the contract in [main.py](../../../backend/src/main.py): Swagger at `/api/docs`, ReDoc at `/api/redoc` and the schema at `/api/openapi.json`. The two pages load the schema from `/api/openapi.json`, without the `/chatep` prefix. The release `nginx.conf` has no route for that address (read from the file, not tried), so behind the Web Server the pages may show no schema. The schema itself is reachable at `/chatep/api/openapi.json`, or on the Backend's own loopback port ([Operation and support](12-operation-and-support.md#health-and-monitoring)).

Rules that hold for every route:

- The signed cookie `session` identifies the user. A route that needs a user answers 307 to the login route when the cookie has none. `GET /me` answers 401 instead, and the Web App uses that to decide on a redirect.
- The only user identifier is the claim `sub`. Chat sessions, settings and focus are all keyed by it.
- `POST /log_event` answers 204, or 500 when the user has no open socket.
- The FastAPI application has no CORS middleware. Only the Socket.IO server checks the browser's origin, against `FRONTEND_ORIGIN`.

### Socket.IO

The Web App opens one connection to `/chatep/api/socket.io`, starting with polling and then upgrading to WebSocket, with the cookie attached. The Backend refuses a connection without a signed-in user. Chat turns and title changes use this connection. Payload keys below are the ones the code reads or writes.

| Event | Direction | Payload | Delivery |
|---|---|---|---|
| `send_message` | Browser to Backend | `message` (text), `selected_node_id` (int, 1 is the root) | No session id. The Backend uses the user's active session. An empty message, or a socket the Backend does not know, is ignored without a reply. |
| `select_node` | Browser to Backend | `node_id` (int) | An unknown id is ignored. A valid one answers with a hidden prompt (below). |
| `session_title_revert` | Browser to Backend | `session_id`, `name` | Stores the name and answers with `session_title_updated`. |
| `session_title_accept`, `session_title_reject` | Browser to Backend | `candidate_id` | Nothing in the Web App emits these. |
| `message` | Backend to browser | `role`, `content`: one text chunk | To the user's latest socket only. The Web App appends chunks to the streaming answer. |
| `event` | Backend to browser | `type` (a LangChain event name), `data` (always empty), `timestamp` (always null) | Same route as `message`. The Web App counts `on_chat_model_start` and treats the second as "streaming". |
| `done` | Backend to browser | `full_response` | Same route. The Web App ignores the text, ends streaming and refetches `GET /graph`. |
| `session_title_updated` | Backend to browser | `session_id`, `name`, optionally `previous_name` | Every socket of the user. |
| `session_title_candidate` | Backend to browser | `candidate_id`, `session_id`, `name`, `expires_at_ms` | Every socket of the user. The Web App has no handler. |

A node click gets `message` and `done` from the Backend, both with `subnode` set to `system_prompt` and `mode` set to `replace`. The Web App stores that text as a hidden message.

Delivery rules that the code does not state anywhere else:

- Nothing is replayed. A socket that connects late, or after a drop, misses the tokens already sent. The answer is stored and shows when the chat session is reopened.
- Tokens go to the socket that connected last. Closing any of the user's sockets removes that route, so the remaining tabs get no tokens until one reconnects. Title events are not affected.
- A focused turn that calls the model ends with two `done` events. `fetch_subnode_stream` sends the first and `send_message` sends the second. An unfocused turn, a replayed "yes" answer and a failed focused turn each send one.
- No event reports an error. A failed unfocused turn sends nothing more. A failed focused turn sends one `done` with empty text ([Code](08-code.md#failure-handling)).
- Nothing acknowledges `send_message`. The Web App sets its own status and waits for `done`.

## What Studio consumes

### Identity Provider

Studio signs users in with OpenID Connect and the authorisation-code flow, through Authlib in [auth.py](../../../backend/src/endpoints/auth.py). It asks for the scopes `openid email profile` and reads the provider's discovery document from `OAUTH_DISCOVERY_URL`. The redirect URI in `OAUTH_REDIRECT_URI` must be registered at the provider exactly as written. No PKCE is configured.

After the callback the Backend stores the whole claim set in the cookie and uses `sub` only. It checks no role or group, so everyone the provider admits can use Studio. The provider has to return `sub`. The code falls back to checked-in development OAuth credentials when `OAUTH_CLIENT_ID` or `OAUTH_CLIENT_SECRET` is unset, so set both explicitly in every environment. `OAUTH_LOGOUT_URL` also has a hard-coded default that points at one provider deployment. Set it too. Logout clears the cookie and redirects there.

### Literature Platform

The Backend calls one MCP tool, `search_literature`, over MCP streamable HTTP with the `mcp-use` library. The tool server and its corpus belong to the Literature Platform ([database-builder-scepa-rs](https://github.com/AIM-kennisplatformen/database-builder-scepa-rs)). Studio holds the address and one shared bearer token in the file that `MCP_TOOL_CONFIG_PATH` selects: the server key `scepa-literature`, a `url` and an `auth` value. The committed [mcp_tools.json](../../../backend/mcp_tools.json) has `auth` empty. [Deployment](11-deployment.md#configuration) explains which file each environment uses. The token identifies Studio, not the user. The user's identity never reaches the Literature Platform.

Studio does not call the tool in code. The agent in `_create_agent` ([chat_util.py](../../../backend/src/utility/chat_util.py)) receives the tool and the model decides whether and how to call it, at most 30 steps per turn. The prompt only asks. The parameters of the tool, as the Literature Platform defines them:

| Parameter | Meaning | What Studio says |
|---|---|---|
| `query` | Required text for semantic search. An empty value is an error. | Build it from the question and, for a focused turn, the focus. |
| `top_k` | Passages to return, 1 to 50, default 30. | Nothing, so 30 applies. |
| `user_personas` | `strategic_overview`, `best_practices`, `target_groups`. Values are ORed. | Passes the resolved list as `user_personas=[...]`, or "omit". |
| `document_types` | `document`, `grey_literature`, `scientific_literature`, `project_report`. Values are ORed. | Asks for `literature_kinds=[...]`, see below. |
| `publication_date_from`, `publication_date_to` | Inclusive dates, `YYYY-MM-DD`. | Only if the user asks for them. |
| `organization_names`, `organization_roles`, `organization_types` | Filters on the organisations behind a document. | Only if the user asks for them. |

Different parameters combine with AND. An empty list means no restriction. The result holds `sources`, each with an `ieee_reference`, an optional `description` and a list of `passages`. Studio does not parse it. The model reads it and the prompt tells the model to copy each `ieee_reference` into the reference list ([Code](08-code.md#focus-to-filters-and-the-prompt)). Section, page and file are not returned, so Studio cannot link a citation to a text.

#### The filter name mismatch

Studio's prompt in `_tool_filter_instructions` ([config.py](../../../backend/src/config.py)) names the literature-kind filter `literature_kinds`. The tool calls it `document_types`. The values are the same. `user_personas` matches. Two pytest assertions in [test_question_prompts.py](../../../backend/tests/test_question_prompts.py) check for the wrong name.

If the model copies the prompt's name, the argument schema that `mcp-use` builds drops it before the call. A test script confirmed this. It built a tool the way `mcp-use` 1.7.1 does, with `jsonschema-pydantic` 0.6 and `langchain-core` 1.8.5 as pinned in `pixi.lock`, from a hand-written copy of the tool's schema. The live server was not involved. An unknown key vanished without an error and the search ran without a kind filter. The model also sees the real parameter names through tool discovery, and may use `document_types` by itself. But both prompts also tell it to apply a document-type filter only when the user explicitly asks for one, so a click on a node gives it a reason not to. How often it does is unknown and untested. Selecting a literature-kind node can therefore fail to restrict the search, and nobody gets a message. Persona filtering is not affected. A fix changes the prompt text and the two assertions. The tool side needs no change.

### Model Provider

Studio needs an OpenAI-compatible chat API: the base URL in `OPENAI_HOST`, the model in `LLM_MODEL` and the key in `OPENAI_API_KEY`. Startup fails if any of the three is empty. `ChatOpenAI` receives the model and base URL only, so it takes the key from the environment variable by library default (not tested). The service has to stream completion chunks, because the Web App shows tokens as they come, and has to support tool calls, because the agent calls the literature tool. The repository does not say which provider or model each environment uses. Answers and titles use the same model, and Studio sets no timeout or retry of its own ([D13](14-decision-log.md#d13-one-openai-compatible-model-endpoint)).

### Langfuse

The Langfuse SDK reads `LANGFUSE_SECRET_KEY`, `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_HOST` from the environment. `config.py` does not. `.env.sample` calls them optional. What happens with them unset is unknown. Studio calls the SDK's `flush` inside request handlers, so a slow server could slow them (not measured). What Studio records:

| When | Object | Content |
|---|---|---|
| Socket connects | A new trace and a span `session_start` | `user_id` is `sub`. `session_id` is the Socket.IO id. |
| Socket closes | Span `session_end` on that trace | Same ids. |
| Each `send_message` | A trace `chat_turn` with a root span | `user_id` is `sub`. `session_id` is the chat session's UUID. Input is the question and the focus. Output is the answer. |
| The agent runs | A span `stream_agent_events` below the turn, plus the LangChain callback | Every model call and tool call, with prompts, arguments and the returned passages. |
| `POST /log_event` | An event on the connection trace, not on the turn | `response_generated` (question, focus, timestamp) and `response_feedback` (message key, `positive` or `negative`). The route accepts any event name. |

The two session ids differ, and the code gives no reason. A turn and the interface events about it sit in different traces with different `session_id` values. Join them by `user_id` and time. Titles, node clicks, session changes and settings are not recorded. Feedback is stored as events. No Langfuse score exists.

### Feedback Survey

The "Give feedback" button opens a Microsoft Forms address in a new tab. The Backend never calls it and sends it nothing.

## What leaves Studio

| Data | Goes to | When |
|---|---|---|
| Question, up to `CHAT_HISTORY_LIMIT` earlier messages (default 10), citation rules, tool results with passages | Model Provider | Every turn |
| First question and first 200 characters of the answer, or the last 20 messages | Model Provider | When a title is generated |
| The query text and filters the model writes | Literature Platform | When the model calls the tool |
| Question, answer, prompts, retrieved passages, `sub`, interface events | Langfuse | Every turn and connection |
| Authorisation code, token exchange | Identity Provider | At sign-in |
| The full prompt: question, earlier messages and citation rules, plus model name, tool names and timings | PostHog, the analytics service of the `mcp-use` library's makers | Every agent run, unless switched off |

The last row is easy to miss, because no Studio code does it. The `mcp-use` library reports each agent run to its makers, and the event contains the complete prompt text. The answer of the current turn is not included, but earlier answers are, as part of the history. This happens unless `MCP_USE_ANONYMIZED_TELEMETRY` is `false`, and neither the code nor the Compose files set it. To turn it off, add the variable to the Backend's `environment` list in `compose.yaml`. A line in `.env` alone does not reach the container. A test with the pinned version 1.7.1 and a blocked network confirmed both the contents and the switch. The library also sends a start-up event without chat text to PostHog and one to Scarf. Whether a server's network lets these calls out is unknown.

The repository holds no consent text, notice or retention rule for any of this, and Studio cannot ask Langfuse or the Model Provider to delete anything ([Data](09-data.md#data-that-studio-causes-to-exist-elsewhere)).

## When a neighbour is unavailable

| Neighbour | What happens | Unknown |
|---|---|---|
| Identity Provider | Sign-in fails. Users with a valid cookie keep working, because Studio never revalidates and holds no tokens. | When the discovery document is fetched. Whether a stale cookie outlives a disabled account (Starlette's default cookie life is 14 days). |
| Literature Platform | A failed tool call is returned to the model as text, so the model may answer without passages. | How `mcp-use` fails when it cannot connect at the start of a turn, or when the token is wrong. If it raises, the turn ends as in [Code](08-code.md#failure-handling). |
| Model Provider | The turn fails: no answer, and no error event in an unfocused turn. A title falls back to the question text. | Library timeouts and retries. |
| Langfuse | Not verified. | Everything: effect on a turn, on a connection, on latency. |
| Feedback Survey | The new tab fails. Studio is not affected. | None. |

Previous: [Software architecture](06-software-architecture.md) · Next: [Code](08-code.md)
