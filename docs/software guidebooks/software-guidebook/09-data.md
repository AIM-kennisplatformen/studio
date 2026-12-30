# 9. Data

This chapter lists what Studio stores, where, who owns it and how long it lives. After reading it you can read the stored data without opening the code, and an operator can say what is lost when each store disappears. The corpus of documents is not Studio's data. It belongs to the Literature Platform.

## What Studio owns

Studio owns three stores and one browser cookie. Every other piece of data it touches belongs to a neighbour or is a copy sent to one.

![Schema of the three stores Studio owns: the sessions and session_messages tables in the Chat Database, the chat_history list in the Message Copy and the nuggets and relationships of the focus graph file](diagrams/09-schema.svg)

[PlantUML source](diagrams/09-schema.puml)

| Store | Technology | Holds | Written by | Loss if it disappears |
|---|---|---|---|---|
| Chat Database | PostgreSQL 18, named volume | Chat sessions and their messages. The authoritative history | Backend, on every turn and every rename | All chat history and titles. Nothing else |
| Message Copy | Redis 8, no named volume | A second, expiring copy of each message | Backend, on every turn | Nothing that anything reads. While it is down, chat turns fail |
| Focus graph file | JSON in the repository and the Backend image | The 13 topics Studio shows | Developers, through a commit | Nothing. Git holds it |
| Session cookie | Browser | Login and two preferences | Backend | Users sign in again |

## Chat Database

`sessions` has one row per chat session. `session_messages` has one row per message and refers to its session with `ON DELETE CASCADE`. Both keys are generated UUIDs. Studio has no users table. `user_id` is the `sub` claim from the Identity Provider, stored as text with no foreign key, and every query filters on it. The Backend queries enforce ownership. The database does not.

The extra `sessions` columns support titles. `message_count` counts messages. `title_type` is `dynamic` for every session the Web App creates. `title_overwritten` turns automatic titles off after a manual rename. `last_title_message_count` records the count at the last generated title. Roles are `user` and `ai`. Messages are ordered by `created_at` alone, so two messages stored in the same instant have no fixed order. `content` is unbounded text. `GET /sessions/{id}` returns all of a session's messages in one response.

## Message Copy

The key `chat_history:<session id>` is a Redis list. Each item is a JSON object with `role`, `message` and `timestamp`. The role is `user` or `assistant`, so the copy says `assistant` where the Chat Database says `ai`. Each append runs in one transaction with an `EXPIRE` of `REDIS_EXPIRATION_TIME` seconds (default 86,400, one day), so the key lives a day after its last message.

Nothing reads the copy. `RedisStore.get_history` has no caller, and prompt history comes from the Chat Database. The copy is not optional: a failed write to it ends the turn ([Code](08-code.md#failure-handling)). Why Redis was chosen is not recorded. [Decision D8](14-decision-log.md#d8-redis-message-copy) gives the reasons that were.

Removing Redis would not change any answer or screen. It touches the `store_message` call in `_store_chat_message`, the connect and close calls in `main.py`, the two Redis settings in `config.py`, `stores/redis.py`, the `redis` service, its `depends_on` entry and its variables in both Compose files, and the fakes in the tests. The deployment script also reads the Redis version from the container for its record. No decision to keep or remove it is recorded, so record one.

## Focus graph file

`backend/src/knowledge-graph/example-data.json` has a `nuggets` list (`id`, optional `type` and `title`) and a `relationships` list (`id`, `source_id`, `target_id`, optional labels and description). Pydantic validates it strictly when the Backend starts. The file holds 13 nodes and 12 links. The loader does not check that a link's ids exist. The ids of nodes 2 to 13 must also appear in `SUBNODE_MAP` and `NODE_CLASSIFICATION_FILTERS` ([Code](08-code.md#add-a-focus-node-or-literature-kind)). The file is read-only at run time. It is named `example-data.json`, and it is the real graph.

## Who owns which data

| Data | Owner | Studio's copy |
|---|---|---|
| Chat sessions, messages, titles | Studio | Chat Database, Message Copy |
| Focus graph | Studio | The JSON file |
| Corpus: documents, passages, references, tags | Literature Platform, maintained by curators | None. Passages pass through a turn and appear in answers as text and references |
| User accounts, passwords, claims | Identity Provider | `sub` in `sessions.user_id`, the claims in the cookie |
| Questions, answers and passages as traces | Langfuse | Sent by the Backend |
| Prompts, including history and passages | Model Provider | Sent by the Backend |

An error in a document or reference is corrected in the Literature Platform. Corrected text does not change answers already stored in a chat session.

## Data that Studio causes to exist elsewhere

Every turn sends the question, the answer, the retrieved passages and the user's `sub` to Langfuse. Every turn sends the prompt, with the last messages and the passages, to the Model Provider. Title generation sends the first question and the start of the first answer, or the last 20 messages, to the Model Provider as well. The `mcp-use` library sends the prompt, with the question and the last messages, to PostHog unless a setting turns that off ([External interfaces](07-external-interfaces.md#what-leaves-studio)). Deleting a chat session in Studio deletes none of these copies, and Studio has no call that asks a service to delete. Their retention periods are unknown. [External interfaces](07-external-interfaces.md) lists what leaves Studio.

## The session cookie

The cookie `session` holds `user` (the claims the Identity Provider returned, at least `sub`), `active_session_id`, `dynamic_title`, and during login the state that Authlib needs. Starlette signs the value with `SESSION_SECRET` and does not encrypt it, so the browser can read every claim in it. The code sets no `max_age`, so Starlette's default of 14 days applies (read from the upstream source, not from the pinned version). Without `SESSION_SECRET` the Backend picks a random secret at each start and every user signs in again after a restart ([Deployment](11-deployment.md#configuration)). Access and refresh tokens are not kept.

## How the schema is created and changed

`_init_schema` in [postgres.py](../../../backend/src/stores/postgres.py) runs on every start. It runs `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, then four `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements for the title columns. There is no migration tool and no version table. Only additive changes work. A rename, a type change or a dropped column needs a manual step on every database, and the code gives no mechanism. Rolling the code back does not remove added columns. Redis has no schema. The focus graph changes with a commit and a new image.

## Retention and deletion

- Chat Database. No retention job and no limit. A user can delete a chat session in the Web App, which removes the session and its messages. There is no archive. A team member wrote in [issue 222](https://github.com/AIM-kennisplatformen/studio/issues/222) that GDPR requires a way to delete data. The legal basis, retention period and any research use are not recorded. No function deletes everything for one user.
- Message Copy. Deleting a chat session leaves its key until it expires, up to a day after the last message.
- Langfuse and Model Provider. Unknown, as above.
- Cookie. Logout empties it. Otherwise it expires after the default 14 days.

## Volumes

No volume is recorded for any store, and nobody has measured them. Growth follows use: a row per message, with answers of several paragraphs. The Message Copy holds every session that had a message in the last day, each with its messages since the key was created.

## Backup

The deployment tooling makes no backup of the Chat Database or the Message Copy and says so. Whether the hosting provider takes disk or machine snapshots is unknown. Without one, losing the machine's data disk loses the Chat Database. The Chat Database sits on the named volume `postgres_data`. Compose prefixes it with the project name, which defaults to the directory name, so a checkout in another directory starts with an empty volume. Compose declares no volume for the Message Copy. Whether it survives a container being recreated is unknown. The machine layout is in [Infrastructure architecture](10-infrastructure-architecture.md), and the operator's view in [Operation and support](12-operation-and-support.md#routine-work).

Previous: [Code](08-code.md) · Next: [Infrastructure architecture](10-infrastructure-architecture.md)
