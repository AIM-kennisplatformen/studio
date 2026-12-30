# 12. Operation and support

This chapter tells an operator who did not build Studio where to find logs, how to tell whether each tier is alive, what to check when users report a failure, and what needs a restart. Nothing in this repository watches Studio for you. Deployment and rollback are in [Deployment](11-deployment.md).

## Where to look

Run the commands on the virtual machine, in the Studio checkout. The path is in the private `scepa-deploy` README. Containers log to Docker's default driver. No Compose file sets a log size limit or rotation, so the logs grow until Docker or the disk stops them.

| Tier | Where | Command |
|---|---|---|
| Backend | Container output | `docker compose -f compose.release.yaml logs --tail 200 -f backend` |
| Web Server | Container output (the Nginx image writes its access and error logs there; not checked on a running machine) | `docker compose -f compose.release.yaml logs frontend` |
| Chat Database | Container output | `docker compose -f compose.release.yaml logs studio_postgres` |
| Message Copy | Container output | `docker compose -f compose.release.yaml logs redis` |
| Caddy | The systemd journal (inferred, not checked) | `journalctl -u caddy` |
| Container state | Compose | `docker compose -f compose.release.yaml ps` |
| Each turn | Langfuse trace, one per question | Search by the trace id that the Backend prints as `[TRACE] send_message trace_id=...` |

The Backend log mixes three sources. `loguru` lines come from the stores and `chat.py`. About twenty bare `print` calls carry prefixes such as `[TRACE]`, `[PUSH]`, `[UNBIND]` and `[PREFETCH ERROR - ...]`. Uvicorn adds its access lines. An unhandled error in a Socket.IO handler, such as a failed unfocused turn, appears as `Task exception was never retrieved` followed by the traceback.

Langfuse holds the complete question and answer of every turn, so it is the quickest way to see what the model and the literature search did ([External interfaces](07-external-interfaces.md) covers what leaves Studio). Each browser connection also records `session_start` and `session_end` spans there.

## Health and monitoring

The Backend has no health endpoint. Use `GET /api/docs` against the loopback port. It answers HTTP 200 when the application has started, and the deployment tooling uses the same address.

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:10092/api/docs
```

That proves only that the process started and the Chat Database was reachable at startup. It does not prove that sign-in, the Model Provider or the Literature Platform work. Compose health checks exist only for the Chat Database and Message Copy. The Web Server answers on `http://127.0.0.1:10090/chatep/`.

No alerting, metrics or uptime check is configured in this repository. The nearest tool is the read-only smoke test in `scepa-deploy`, `deploy/deploy_smoke_test.sh <environment>`. It checks routes, the certificate, the sign-in redirect, container states and the Backend's environment. It does not ask a question. A person has to do that.

## Diagnosing a failure

The table maps what a user reports to the likely cause and the first check. Causes marked "not tested" come from reading the code.

| Symptom | Likely cause | First check |
|---|---|---|
| The browser bounces between Studio and the sign-in page | The session cookie is not kept or not accepted. Candidates: the public URLs in `BACKEND_BASE_URL` and `FRONTEND_BASE_URL` differ from the address in the browser; `OAUTH_REDIRECT_URI` is not registered exactly at the Identity Provider; the cookie is host-scoped and the user mixes hostnames such as `localhost` and `127.0.0.1`; `SESSION_SECRET` changes between restarts. The cookie holds all claims the Identity Provider returns, and a very large cookie being dropped is possible but not observed. | Browser developer tools: does `/chatep/api/me` return 200 after the callback? Is a cookie set? Then compare the three URL variables and the registered callback. |
| Page shows "Unable to connect to the application." | The Web App asked `/chatep/api/me` and got neither 200 nor 401, or the request failed. The Backend is down, restarting or crashed at start, or Caddy or Nginx does not route `/chatep/api`. | `docker compose ps`. Then `logs backend` for a start-up error, then the `/api/docs` check above. |
| A question is sent and the answer never arrives | In an unfocused turn nothing catches errors and no event reaches the browser. The Web App listens only for connect and disconnect, not for errors. Possible causes: Model Provider unreachable or wrong `OPENAI_HOST` or `LLM_MODEL`, Literature Platform down or refusing the token, Message Copy down (the turn aborts on its write), Chat Database down. | The Backend log: search for `Task exception was never retrieved` after the turn's `[TRACE]` line, and read the last line of the traceback. Then the turn's Langfuse trace, and `docker compose ps`. |
| An empty answer appears | In a turn with a selected node, the Backend catches the failure, prints `[PREFETCH ERROR - ...]` and stores an empty answer. | Search the Backend log for `PREFETCH ERROR`. The text after it names the cause, which is usually one of the previous row. |
| A second browser tab shows nothing while the first receives answers | The Backend sends answer tokens only to the user's most recently connected socket. Closing any of the user's sockets also removes that route. | Ask the user to keep one tab and reload it. The code works this way today ([Software architecture](06-software-architecture.md)). |
| Everyone is signed out after a restart or release | `SESSION_SECRET` is unset in `.env`, so each process start makes a random one. | Check that `.env` sets `SESSION_SECRET` to a constant value. Do not print it. Then recreate the container. |
| Answers cite nothing, or the log shows an authorisation error from the MCP endpoint | `MCP_TOOL_CONFIG_PATH` does not select `mcp_tools.local.json`, or that file has no token, the wrong token or the URL of the wrong environment. The default `mcp_tools.json` carries no token. The deployment preflight does not check any of this. | `docker compose exec backend printenv MCP_TOOL_CONFIG_PATH`. Then check the file on the machine and the Backend log. The literature search is a separate stack with its own logs. |
| The chat never connects. The log says `Rejecting socket: no user in session` | The socket arrived without a signed-in session. | Sign in again. If it persists, follow the first row of this table. |
| The chat never connects. The log says `... is not an accepted origin` | `FRONTEND_ORIGIN` does not equal the browser's origin exactly, including scheme and port. The Backend answers HTTP 400. | Compare `FRONTEND_ORIGIN` with the address bar. |
| Backend restarts in a loop | A required variable is missing or empty, or the Chat Database is unreachable at start. | `logs backend`. The error names the variable. |

## Applying configuration changes

The Backend reads its environment once, when it starts. Edit `.env`, then recreate the container:

```bash
docker compose -f compose.release.yaml up -d
```

`docker compose restart` keeps the old environment, because Compose reads `.env` only when it creates a container. Recreating the Backend also drops all in-process state and every user's socket ([Software architecture](06-software-architecture.md)). Users reconnect when the page reloads.

The MCP configuration file is the exception. The Backend loads it for every question, so an edit applies to the next question. The file is a single-file bind mount. An editor that replaces the file instead of rewriting it may leave the container on the old copy. This was not tested. Recreate the container if an edit does not seem to apply. Changing which file is used is a `.env` change.

A change to the frontend, `nginx.conf` or a Dockerfile needs a rebuild: `docker compose -f compose.release.yaml up -d --build`. A change to Caddy goes through the template in `scepa-deploy`.

## SSH tunnels

The Backend, Message Copy and Chat Database ports are bound to the machine's loopback address. Reach them with a tunnel and keep the session open while you work:

```bash
ssh -N -L 10092:127.0.0.1:10092 -L 6379:127.0.0.1:6379 -L 5433:127.0.0.1:5433 user@your-vm
```

Change only the first number of a rule if the local port is taken. Passwords are in the machine's `.env`. Never publish these ports on all interfaces. Without a tunnel, run `psql` and `redis-cli` inside the containers:

```bash
docker compose -f compose.release.yaml exec studio_postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
docker compose -f compose.release.yaml exec redis sh -c 'redis-cli -a "$REDIS_PASSWORD" ping'
```

Tables are `sessions` and `session_messages` ([Data](09-data.md)).

## Routine work

Nothing is automated. A person has to remember each item.

| Item | State today |
|---|---|
| Backups of the Chat Database | None. Neither the repositories nor the deployment tooling make or test one. |
| Log growth | No rotation or size limit configured. |
| Old images and build cache | Builds happen on the machine and nothing prunes them. The deployment tooling refuses to start with less than 10 GiB of free disk. |
| Old chat sessions | They never expire. Users can delete their own. Message Copy entries expire after 24 hours by default (`REDIS_EXPIRATION_TIME`). |
| Certificates | Caddy renews them. The smoke test warns below 21 days left. |
| Operating system, Docker and Caddy updates | Not managed by this repository. The update policy for the machines is recorded privately or not at all; it is unknown here. |
| Base images | `postgres:18-alpine`, `redis:8-alpine` and `pixi:latest` move. A rebuild can pick up a new version. |
| Dependency updates | Dependabot branches exist on GitHub. Who set them up and whether any configuration is active is unknown. |
| Langfuse server | Outside Studio. Who looks after it is unknown. |
| Releases and acceptance | Manual, with tooling ([Deployment](11-deployment.md)). |

Previous: [Deployment](11-deployment.md) · Next: [Development environment](13-development-environment.md)
