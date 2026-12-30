# 8. Code

This chapter follows one chat turn through the code, from the question typed in the browser to the answer stored in the database. After reading it you can trace a turn, make the five changes people make most, and tell live code from code that only looks live.

## Components with a Code diagram

Three components are hard to follow from their files. Each has a Code diagram, and each sits in a Component diagram in [Software architecture](06-software-architecture.md).

- Chat Turn and Persistence Stores, in the Backend component diagram.
- Server Gateway, in the Web App component diagram.

The diagrams use class notation and mark Python and JavaScript modules as modules. Chat Turn, Socket Gateway and Title Generation share `endpoints/chat.py`. Agent Runtime and Socket Gateway share `utility/chat_util.py`.

## One chat turn

![Sequence of one chat turn without a focus, from the Web App through Chat Turn, the stores, the Model Provider and the Literature Platform back to the Web App](diagrams/08-sequence-chat-turn.svg)

[PlantUML source](diagrams/08-sequence-chat-turn.puml)

The Web App emits `send_message` with the text and the selected node number. It sends no chat session id. `send_message` in [chat.py](../../../backend/src/endpoints/chat.py) finds the user from the socket id, resolves the active chat session, reads the last `CHAT_HISTORY_LIMIT` messages (default 10, 0 means all) and only then stores the question, so the history excludes it. It builds the prompt, streams the agent's events to the browser, stores the answer, starts title generation and sends `done`.

![Code diagram of Chat Turn: chat.py, graph.py, the per-user focus context and the modules they call](diagrams/08-code-chat-turn.svg)

[PlantUML source](diagrams/08-code-chat-turn.puml)

The focused path runs when the selected node is not the root, and for one message after any node click, including a click on the root. Otherwise the unfocused path runs, as drawn. The focused path differs in these ways.

- `fetch_subnode_stream` in [graph.py](../../../backend/src/endpoints/graph.py) builds the prompt with `subnode_question_prompt` and the node's filters, and streams the answer.
- It leaves the finished text in `ctx["prefetched"][focus]`, and `send_message` reads it back from there. The browser gets two `done` events, the first before the answer is stored. A replayed or failed turn sends one.
- A new question empties the whole `prefetched` map. A message of exactly "yes" (any letter case) after an earlier question replays the stored answer for that focus without calling the model. With nothing stored, it asks the earlier question again.
- The unfocused path also stores its answer in `prefetched`, under `"root"`, but only a focused turn after a root click replays it.
- Failures are handled differently ([Failure handling](#failure-handling)).

`ctx` is a `UserGraphContext` from `user_graph_contexts`, one per user, never evicted. The user's tabs and chat sessions share it.

![Code diagram of Persistence Stores: PostgresStore, AbstractStore, RedisStore, the singletons and the models they use](diagrams/08-code-persistence-stores.svg)

[PlantUML source](diagrams/08-code-persistence-stores.puml)

`_store_chat_message` writes three times: `add_message` in PostgreSQL (one transaction: ownership check, insert, `updated_at`), `store_message` in Redis, then `increment_message_count` in PostgreSQL. The three are not atomic. `PostgresStore` does not extend `AbstractStore`. Only `RedisStore` does. Every `PostgresStore` method for sessions and messages takes `user_id` and filters on it. [Data](09-data.md) describes what is stored.

## Focus to filters and the prompt

A click makes the browser emit `select_node`. The handler records the node in `ctx`, sets `dialogue_state_asked`, and pushes a short system prompt that the Web App hides. It calls no model and stores nothing. Every `send_message` also carries `selected_node_id`, and `_resolve_selected_subnode` lets it override `ctx`. An unknown id leaves `ctx` unchanged.

Node 1 is the root, nodes 2 to 4 are personas, and nodes 5 to 13 are a persona with a literature kind. `SUBNODE_MAP` gives each id its label, and `NODE_CLASSIFICATION_FILTERS` gives it a pair of persona and literature-kind lists. `_tool_filter_instructions` in [config.py](../../../backend/src/config.py) merges that pair with terms it finds in the question text (`USER_PERSONA_TERMS`, `LITERATURE_KIND_TERMS`). Target groups plus a question about "best practices" asks for both personas. The result is two lines of prompt text, `user_personas=[...]` and `literature_kinds=[...]`, or "omit". Studio does not check that the tool call follows them. [External interfaces](07-external-interfaces.md) explains why the literature-kind name may not reach the search.

Both builders write a meta-instruction, the filter lines, `CITATION_INSTRUCTIONS`, a rule for empty results, the history and the question. The focused builder adds "Selected focus".

## Streaming and the browser status machine

`stream_agent_events` in [chat_util.py](../../../backend/src/utility/chat_util.py) creates a new `MCPClient` and `MCPAgent` (30 steps at most) on every call and yields events. Text appears only in `on_chat_model_stream` events, from every model step. Tokens leave as `message`, other events as `event` with empty data, the end as `done`. They go to the user's most recently connected socket only ([Software architecture](06-software-architecture.md) covers this in-process state).

![Code diagram of the Server Gateway: api.js, graphResponse.js, chatWebsocket.js and the Client State atoms they write](diagrams/08-code-server-gateway.svg)

[PlantUML source](diagrams/08-code-server-gateway.puml)

`useChatWebSocket` in [chatWebsocket.js](../../../frontend/src/data/chatWebsocket.js) owns the socket. `ChatInput` calls it, so the socket lives only while the chat view is mounted, and opening the chat list disconnects it. The status in `textStatusAtom` goes from `ready` to `thinking` on send, to `streaming` on the second `on_chat_model_start` event, and back to `ready` on `done` or disconnect. The code does not record why the second. Messages sit in `messagesAtom`, newest first. Every `done` refetches `GET /graph`, and a node click also produces `done`, so a click during an answer resets the status early. There is no cancel. The hook publishes the `select_node` and title-revert emitters through atoms so that `Graph.jsx` and `Messages.jsx` can use a socket they do not own.

## Chat sessions between browser and server

The Web App keeps the open chat session in component state and stores nothing in the browser, so a reload shows an empty welcome chat. The first message of a new chat calls `POST /sessions`, then `POST /sessions/{id}` (redundant, since create already activates), then emits. Opening an older chat activates it and loads its messages.

Activation writes the cookie field `active_session_id` and `active_session_ids[user_id]` in [session_store.py](../../../backend/src/utility/session_store.py). `_resolve_active_session` tries the memory map, then the cookie (only at socket connect), then the user's latest chat session, then a new one. A user's tabs share one active session.

## Title generation

`_maybe_generate_title` runs after every stored answer and starts a task that nothing awaits. It skips a session whose `title_overwritten` is set, which a manual rename does. A session still called "New session" gets a title from the first question and the first 200 characters of the answer, and falls back to the question text if the model fails. Later, if the session's `title_type` is `dynamic` (the default) and `message_count` is at least 20 above `last_title_message_count`, a dynamic prompt reads the last 20 messages and, if the model fails, falls back to the start of the oldest of them. With dynamic titles on, the title is applied and `session_title_updated` goes to all the user's sockets. With them off, a `TitleCandidate` waits 20 seconds in memory and `session_title_candidate` is emitted, which the Web App does not handle. `_title_generation_locks` is emptied right after scheduling and prevents nothing. Title calls carry no Langfuse callback.

## Failure handling

- Unfocused path. Nothing catches errors. The question stays stored, no answer is stored, and no `done` or error event is sent. The status stays `thinking` or `streaming` until a disconnect. The Backend log shows `Task exception was never retrieved` with the traceback (tried with the pinned python-socketio).
- Focused path. `fetch_subnode_stream` catches `Exception` and prints `[PREFETCH ERROR - ...]`. `send_message` then stores an empty answer and sends `done` with empty text.
- Storing. A Message Copy failure after the PostgreSQL write ends the turn on both paths.
- Disconnect. Nothing is cancelled. The answer is stored and appears when the chat is reopened.
- Titles. `loguru` warnings and errors only.
- Browser. The REST wrappers in `api.js` swallow errors and return a fallback. `newSession` returns null on failure, the next line throws, and `ChatInput` still sends the message.
- Timeouts. Studio sets none on the model or MCP calls. The library defaults are unknown.

## Logging

Both styles occur. `print` is used in `chat.py`, `chat_util.py`, `graph.py` and `main.py`, with prefixes such as `[PUSH]` and `[TRACE]`, and writes user and socket ids. `loguru` is used in the title code and in both stores, which log connection URLs without credentials. No rule says which to use, so follow the file you edit. Nothing sets levels or format. Langfuse gets connection spans and one `chat_turn` span per turn. `POST /log_event` adds browser events and returns HTTP 500 when the user has no live socket. [External interfaces](07-external-interfaces.md) lists what Langfuse receives.

## Recipes

### Add a focus node or literature kind

1. Add the node and its link to `nuggets` and `relationships` in [example-data.json](../../../backend/src/knowledge-graph/example-data.json). Ids are integers.
2. Add the id to `SUBNODE_MAP` and `NODE_CLASSIFICATION_FILTERS` in `graph.py`.
3. For a new persona or kind, add its pattern to `USER_PERSONA_TERMS` or `LITERATURE_KIND_TERMS` in `config.py`. For a new top-level persona, also add its label to `USER_PERSONA_BY_FOCUS`.
4. A literature kind needs one node per persona, so three nodes and three links.
5. Use filter values the Literature Platform knows. Studio does not check them. A new kind or persona has to exist there first: in the TypeDB schema, in the filter values of the `search_literature` tool and in the classification screen of the upload application. Until the [filter name mismatch](07-external-interfaces.md#the-filter-name-mismatch) is fixed, a kind may not restrict the search at all.

The Web App needs no change, because it draws what `GET /graph` returns. Extend `tests/test_question_prompts.py` and the `_resolve_selected_subnode` test in `tests/test_chat_session_persistence.py`. No test compares the JSON ids with the two maps, so add one.

### Add an HTTP endpoint

Create a router in `backend/src/endpoints/`, take `CurrentUser` from `endpoints/auth.py` and pass `user["sub"]` to every store call. An unauthenticated call gets a 307 to the login URL, not a 401. Register the router in `main.py` with prefix `/api`. Nginx and Vite already forward `/chatep/api`. Add a wrapper to `frontend/src/data/api.js` with `credentials: "include"` and a fallback result. Test the handler with a fake store as `tests/test_sessions_endpoint.py` does, including the foreign-user 404.

### Add a Socket.IO event

Add a function decorated with `@sio.event(namespace="/")` in `chat.py`. The bare decorator is typed as returning `None`, which gets in the way of tests that call the handler. Start with `sid_connections.get(sid)` and return if it is empty, because only `connect` authenticates. Read the payload with `_payload_str` or `_payload_int`. Answer with `emit_to_user` for every tab, or with `sio.emit(event, payload, to=user_connections[user_id])` for the latest tab. Do not use `push_chat_message` for a new event: it always sends `message` and `done`, and `done` resets the browser's status. In the browser, add `socket.emit` or `socket.on` in `useChatWebSocket` and update atoms from the handler. Test by calling the handler with `sid_connections` and `emit_to_user` patched, as `test_title_revert_restores_previous_name` does.

### Add a stored column

Add an `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ... DEFAULT` statement to `_init_schema` in [postgres.py](../../../backend/src/stores/postgres.py). Then update `SessionRow`, the `Session` model in `models/session.py` and every column list in `postgres.py` (insert, `RETURNING`, `SELECT`). Pydantic fills a forgotten column with its default and raises no error. The tests fake the connection and never run SQL, so check the statements against a real PostgreSQL. Only additive changes work ([Data](09-data.md#how-the-schema-is-created-and-changed)).

### Change a prompt

Prompts live in `config.py`: the two question builders, `CITATION_INSTRUCTIONS`, the four hidden system prompts, `STATIC_TITLE_PROMPT` and `DYNAMIC_TITLE_PROMPT`. Keep the `{question}`, `{answer}` and `{conversation_text}` placeholders. `tests/test_question_prompts.py` asserts exact phrases, so update it with the text. No test checks model behaviour, so read a real turn in Langfuse afterwards.

## Code that misleads

- `prefetched`, `fetch_subnode_stream`, the "Prefetch Logic" heading and `[PREFETCH ERROR]` suggest answers computed ahead. They are a replay cache ([decision D5](14-decision-log.md#d5-no-answers-ahead-of-the-question)).
- No caller: `run_agent`, `get_current_user_ws`, `backfill_message_counts`, `RedisStore.get_history`, `SUBNODES`, `backend_root`. `chat_router` has no routes. Never read: `latest_keywords`, `pending`. Unused models: `ChatResponse`, `ContextResponse`, `Source`. The loader's question list is always empty.
- Unused atoms: `chatIdAtom`, `timerAtom`, `dataAtom`. `centerNodeAtom` is written and never read. `layoutNodesAtom` feeds a ref that nothing reads.
- `cytoscapeLayout.js` registers four layouts and applies only dagre, with options meant for another layout.
- The dark theme, language and system-message switches in the settings drawer do nothing.
- Six of 53 files in `components/ui` and seven of 16 in `components/shadcn-io/ai` are reachable from `main.jsx`. `inline-citation.jsx`, `source.jsx` and `LogOutButton.jsx` are unused.
- `session_title_candidate`, `session_title_accept` and `session_title_reject` have no Web App half.
- `example-data.json` holds the focus graph, not example data.

Previous: [External interfaces](07-external-interfaces.md) · Next: [Data](09-data.md)
