# 13. Development environment

This chapter takes a developer from a clean machine to a running Studio and a passing set of checks. It also lists what you need from other people first, because the repository does not provide it. Release work is in [Deployment](11-deployment.md).

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Git | any recent | Clone the repository |
| Docker with Compose | Compose 2.24 or later (inferred from the `include`, `!override` and `!reset` syntax in `compose.release.yaml`; checked with 5.5.0). The host must support `host-gateway`. | Run the full stack |
| Pixi | any recent; the lock was written with 0.87.0 | Installs Python 3.15, ruff, mypy and pytest for the Backend. No system Python is needed. |
| Node.js and npm | Node 24. The repository sets no `engines` and no `.nvmrc`; the Docker image uses `node:24-alpine`. | Run and check the Web App outside Docker |

Pixi manages only the Backend. The frontend uses npm.

```bash
git clone https://github.com/AIM-kennisplatformen/studio.git
cd studio
```

## External access you need first

Studio cannot answer a question without three outside services. Sign-in needs the first. The full chat path needs the other two.

| Service | What you need | How to get it |
|---|---|---|
| Identity Provider | An OAuth client for local use, its discovery URL and its logout URL. The callback `http://localhost:10090/chatep/api/auth/callback` must be registered exactly. | Not documented. Whom to ask is unknown. |
| Model Provider | `OPENAI_HOST`, `OPENAI_API_KEY` and `LLM_MODEL` for any OpenAI-compatible API | Not documented. The provider and model used in production are not in the repository. |
| Literature Platform | The URL of an MCP endpoint and a bearer token | The default file points at the production endpoint, which refuses requests without a token. How a developer legitimately obtains a token is not documented. |

Langfuse is optional in `.env.sample`. The code calls it on every turn, and its behaviour with empty keys was not checked.

Without the Model Provider and the Literature Platform the page loads but questions fail. Without the Identity Provider you cannot get past sign-in, because every data route and the socket require a session. The backend tests need none of the three.

Two warnings. A local Studio that uses the default MCP file talks to the production corpus, and a token you copy puts a production credential on your machine. `backend/scripts/setup_authentik.py` can create a local Authentik application, but it expects a container named `authentik-server` that no Compose file in this repository defines. The script creates the application slug `studio`, while the Backend's default discovery URL uses `kg`. Set `OAUTH_DISCOVERY_URL` explicitly if you use it. The script was not run for this guidebook.

## The `.env` file

```bash
cp .env.sample .env
```

Copying the sample unchanged does not work. The Backend treats an empty value as missing and stops at start with `Missing required environment variable`. Fill in at least these, which the sample leaves empty:

| Variable | Why it must be non-empty |
|---|---|
| `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET` | Sign-in. If you delete these lines instead, the code silently falls back to checked-in development credentials. Set both explicitly. |
| `OAUTH_DISCOVERY_URL`, `OAUTH_LOGOUT_URL` | Sign-in and sign-out |
| `OPENAI_HOST`, `OPENAI_API_KEY`, `LLM_MODEL` | Every answer |

The sample already fills `MCP_TOOL_CONFIG_PATH`, the three `STUDIO_POSTGRES_*` variables and `REDIS_PASSWORD`. All five are required, and an empty value stops the Backend. The passwords in the sample are `change-me-local`, and the development Compose file publishes the Redis and PostgreSQL ports on every network interface. Change them if your machine is on a shared network.

For answers from the real corpus, copy `backend/mcp_tools.json` to `backend/mcp_tools.local.json`, put the bearer token in its `auth` field and set `MCP_TOOL_CONFIG_PATH=mcp_tools.local.json` in `.env`. Git ignores the file. The README shows its shape.

The Backend does not load `.env` itself on `main`. Docker Compose reads it. Outside Compose you export every variable yourself.

## Run the stack in Docker

```bash
docker compose up --build
```

This starts four containers: Vite for the Web App, the Backend with `uvicorn --reload`, Redis and PostgreSQL. Source folders are bind-mounted, so edits reload. Open `http://localhost:10090/chatep/`. The Backend is also direct at `http://localhost:10092/api`, and its API documentation is at `http://localhost:10092/api/docs`.

To run the release images locally, use `docker compose -f compose.release.yaml up --build`. The file `backend/mcp_tools.local.json` must exist first, because the release file bind-mounts it.

## Run the Web App outside Docker

Start the Backend and its two stores in Docker, then run Vite on the host:

```bash
docker compose up --build backend redis studio_postgres
cd frontend
npm ci
npm run dev
```

Vite listens on `http://localhost:5174/chatep/` and proxies `/chatep/api`, including the socket, to `http://localhost:10092`. Set `VITE_API_PROXY_TARGET` to change that. The Backend's default origin is `http://localhost:10090`, so for this route also set `FRONTEND_ORIGIN`, `FRONTEND_BASE_URL`, `BACKEND_BASE_URL` and `OAUTH_REDIRECT_URI` in `.env` to the `5174` address and register that callback. Nothing documents this. It follows from the configuration and was not run.

No command is documented for running the Backend outside Docker. The Dockerfile's command, `pixi run python -m uvicorn src.main:app --port 10090` from `backend/`, should work with every variable exported and `STUDIO_POSTGRES_HOST=localhost`, `STUDIO_POSTGRES_PORT=5433`. This was not run.

## Tests and checks

Run the Backend tasks from `backend/`. `pixi task list` shows `format`, `lint`, `test` and `typecheck`.

```bash
cd backend
export STUDIO_POSTGRES_USER=studio STUDIO_POSTGRES_PASSWORD=test STUDIO_POSTGRES_DB=studio
pixi run test
pixi run lint
pixi run typecheck
```

The three PostgreSQL variables are not optional. `tests/conftest.py` sets defaults for `MCP_TOOL_CONFIG_PATH`, `LLM_MODEL`, `OPENAI_HOST` and `OPENAI_API_KEY` only. `src/config.py` builds the database address when it is imported, so test collection fails without them. Any non-empty values will do, because no test opens a database or Redis connection. On a clean copy of `627e2a7` all 36 tests passed, and lint and type check were clean.

`pixi run format` runs `ruff format` and `tombi format pyproject.toml`. The README does not mention it. Ruff skips the `tests` folder, and mypy checks `src` and `tests`.

For the Web App, from `frontend/`: `npm run check` runs ESLint and then `prettier --check`. `npm run build` makes the production bundle. Both succeeded on the same clean copy with Node 24.4. ESLint reports one warning in `SettingsDrawer.jsx`, and Vite warns about large chunks. The frontend has no test script.

## What CI runs

Four GitHub workflows run on pushes to `main` and `dev`, on pull requests and on demand.

| Workflow | Runs |
|---|---|
| Lint | `pixi run lint` |
| Typecheck | `pixi run typecheck` |
| Toolchain check | Installs the Pixi environment from the lock file and nothing else |
| Frontend linter | `npm ci`, then `npm run check` |

CI runs no tests, builds no Docker image and does not build the Web App. The step names say "Run Lefthook CI group", but the steps run the plain Pixi tasks and `.lefthook.yaml` has no such group. A green pipeline therefore says nothing about test results or whether the release images build.

## Commits and hooks

`cz.yaml` defines the intended message format, `type(scope): subject`, with a required scope and the types `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `ci` and `chore`. Add `!` for a breaking change. Of the last 50 non-merge commits, 40 follow it. Across all 503 non-merge commits, 92 do. Pull requests land as merge commits titled `Merge pull request #N`. Nothing enforces the convention.

`.lefthook.yaml` defines `pre-commit` hooks: `isort`, `ruff format`, `tombi`, a notebook cleaner, `ruff check --fix`, `mypy` on staged files and `lychee` over the whole repository. The gaps:

- No file says how to install Lefthook or activate the hooks.
- `isort`, `jupyter` and `lychee` are not in the Pixi environment, and the repository has no notebooks. Install them yourself, or the hooks fail.
- The `ruff` and `mypy` hooks run from your path, not through Pixi.
- The `ruff format` glob `'*.{py, ipynb}'` contains a space. Whether it matches was not tested.
- `lychee` checks links over the network on every commit.
- There is no `commit-msg` hook.

## Known traps

- `frontend/README.md` says to open `http://localhost:5174` and that Vite proxies `/api`. The real address is `http://localhost:5174/chatep/` and the proxied path is `/chatep/api`.
- `.vscode/launch.json` starts the module `src.main`. That file has no `__main__` block and no `uvicorn.run`, so the launch imports the app and exits without serving. Start the Backend with uvicorn.
- `cz.yaml` sets `version_provider: cargo`, but the repository has no `Cargo.toml`. It names a `CHANGELOG.md` that does not exist, and its example message mentions a `tei` component that Studio does not have. `commitizen` is installed nowhere. The only Git tag is `v0.1`.
- The Compose file passes `MCP_USE_OAUTH`, `QDRANT_URL`, `QDRANT_PORT`, `ZOTERO_API_KEY` and `ZOTERO_LIBRARY_ID` to the Backend, and the sample lists them. No code in this repository reads them.
- `REDIS_URL` and `STUDIO_POSTGRES_HOST` in `.env.sample` do not reach the container ([Deployment](11-deployment.md#configuration)).
- `localhost` and `127.0.0.1` are different hosts to the session cookie. Pick one and use it everywhere, including in the registered callback.

Previous: [Operation and support](12-operation-and-support.md) · Next: [Decision log](14-decision-log.md)
