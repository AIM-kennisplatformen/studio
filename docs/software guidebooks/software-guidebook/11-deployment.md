# 11. Deployment

This chapter says where each Studio container runs, how configuration reaches it, how a release gets onto a machine and how to undo one. It also explains how `main` differs from the branches that are deployed. After reading it you can plan a release, read a deployment record and decide whether a rollback is enough.

The tooling lives in `scepa-deploy` (private), not in Studio. The two application repositories hold only the Compose files and Dockerfiles that the tooling builds. [Infrastructure architecture](10-infrastructure-architecture.md) shows the machine.

## Placement

Compose project `studio` runs four containers from `compose.release.yaml`.

| Container | Image or build target | Runs in | Port | Persistence |
|---|---|---|---|---|
| Web App | Built by `npm run build` in the `builder` stage of `frontend/Dockerfile`, copied into the Web Server image | The user's browser | none | none |
| Web Server | `frontend` service, target `release`, on `nginx:1.29-alpine` | Container `frontend` | 80, published on `127.0.0.1:10090` | none |
| Backend | `backend` service, target `release`, on `ghcr.io/prefix-dev/pixi:latest`. One uvicorn process on 10090 | Container `backend` | published on `127.0.0.1:10092` | none. Reads `backend/mcp_tools.local.json` through a read-only bind mount |
| Chat Database | `postgres:18-alpine` | Container `studio_postgres` | 5432, published on `127.0.0.1:5433` | Named volume `postgres_data`, so `studio_postgres_data` in project `studio` |
| Message Copy | `redis:8-alpine` | Container `redis` | 6379, published on `127.0.0.1:6379` | No volume declared. Whether data survives a container recreate is unknown |

Compose has no `name:`, so the project name is the directory name of the checkout. Renaming the directory on the machine would create a new project with an empty Chat Database volume.

The machine builds its own images, tagged `latest`, and no registry holds them. Base images are not pinned. `ghcr.io/prefix-dev/pixi:latest` and the floating `postgres` and `redis` tags can change between builds. Neither Dockerfile in this repository sets a user, so the Backend process runs as root in its container. Only the Chat Database and Message Copy have Compose health checks. The Backend and the Web Server have none, so `--wait` for them means "running".

## Configuration

Compose has no `env_file`. It reads `.env` in the project directory to fill `${...}` placeholders and to pass bare names such as `- OAUTH_CLIENT_ID` through to the Backend. A variable that is in `.env` but absent from the Backend's `environment` list in `compose.yaml` never reaches the container. Two entries in `.env.sample`, `REDIS_URL` and `STUDIO_POSTGRES_HOST`, are in that case, because Compose hard-codes the Redis URL and the Backend defaults the Postgres host to `studio_postgres`.

| Container | How it gets configuration |
|---|---|
| Backend | The `environment` list in `compose.yaml`. The Backend reads it once, at import of `src/config.py`. The list also passes `MCP_USE_OAUTH`, `QDRANT_URL`, `QDRANT_PORT`, `ZOTERO_API_KEY` and `ZOTERO_LIBRARY_ID`. No code in this repository reads those five. |
| Web Server | None at run time. The base path `/chatep/` is built into the page, and `nginx.conf` is copied into the image. |
| Chat Database | `POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD`, set from the three `STUDIO_POSTGRES_*` variables. |
| Message Copy | `--requirepass` from `REDIS_PASSWORD`. |

The Backend refuses to start when a required variable is missing or empty. [Development environment](13-development-environment.md#the-env-file) lists them. In each environment the sign-in variables (`OAUTH_*`, `BACKEND_BASE_URL`, `FRONTEND_BASE_URL`, `FRONTEND_ORIGIN`) must carry that environment's public address. If `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` are unset, the code falls back to checked-in development credentials, so set both explicitly in every environment.

Two files hold secrets and exist only on the machine. Git ignores both.

| File | Holds |
|---|---|
| `.env` in the Studio checkout | Sign-in client, session secret, database and cache passwords, model key, Langfuse keys |
| `backend/mcp_tools.local.json` | The URL of the literature MCP endpoint and its bearer token |

The deployment scripts neither create nor copy these files. They check that both exist. They also check that `.env` carries values for `LANGFUSE_TRACING_ENVIRONMENT`, `OAUTH_REDIRECT_URI` and `FRONTEND_ORIGIN` that match the target environment. They do not check that `MCP_TOOL_CONFIG_PATH` selects the local file or that the file holds the right URL and token. There is no secret manager. How the files are backed up is unknown.

## Rollout

Environment branches select the code. Both application repositories have `current-staging` and `current-production`. A push to `main` deploys nothing. The release candidate is a pair of commits, one in Studio and one in the Literature Platform repository.

1. A pull request merges the approved changes into `current-staging`. Do not force-push the branch.
2. `deploy/deploy.sh staging` plans. It resolves both branches to commits, compares them with what is live, runs preflight checks and shows any Caddy difference. It changes nothing and writes no record.
3. `deploy/deploy.sh staging --apply` runs the same plan, then deploys under a lock on the machine. It updates the Literature Platform checkout and runs `docker compose -f compose.release.yaml up -d --build --wait` in it. It does the same for Studio. It installs and reloads the Caddy configuration only if the template differs. Then it polls local endpoints and runs the smoke test.
4. The smoke test is read-only. It checks public routes, certificate validity, that sign-in redirects to the Identity Provider with the right callback, that every Compose service is running or healthy, and the Backend's environment, including `LANGFUSE_TRACING_ENVIRONMENT`.
5. A person checks the release by hand: sign in, ask a real question, read the citations, look at the trace in Langfuse. No script does this.
6. The script writes a record, `deployment-records/<environment>-deploy-<UTC time>.md`, in `scepa-deploy`. It holds the result, the commits before and after, the smoke output and the rollback command. A person commits it. The scripts do not.
7. `deploy/promote.sh <studio-sha> <literature-sha>` takes the full commits from the accepted staging record. With `--apply` and a typed confirmation it pushes the same commits to `current-production` in both repositories. It does not touch a machine. The two pushes are separate, so one can succeed alone. Do not deploy then.
8. `deploy/deploy.sh production --apply` repeats steps 2 to 6 against production and asks for a typed confirmation.

A record is history, not live state.

## Rollback

Take the commits from the failed record's "Commit before" fields and run `deploy/deploy.sh <environment> --apply --studio-ref <sha> --upload-ref <sha>`. `--upload-ref` names the Literature Platform commit. The machine then checks out those commits with a detached head and rebuilds the images from source. GitHub's branches do not move, so the next plain deployment ships the bad release again unless a fix reaches the branch first.

A rollback does not undo:

- Database changes. At every start the Backend adds missing tables and columns and drops nothing. An older Backend runs against the newer schema.
- Data in the Chat Database.
- The `.env` and `mcp_tools.local.json` files.
- The Caddy configuration.
- Dependencies. The images are rebuilt, and unpinned base images and floating tags can resolve differently from the first build.

Never run `docker compose down -v`. It deletes the Chat Database volume.

## Update order is not atomic

The Literature Platform is updated first, then Studio, then Caddy. A failure part-way can leave the new Literature Platform with the old Studio, or the reverse, and nothing rolls back automatically. A record that says `FAILED` does not mean the old release is still running. Read "Commit after" in the record. While Compose recreates the Backend, users lose their sockets and the Backend loses all in-process state ([Software architecture](06-software-architecture.md)).

## How `main` differs from the environment branches

Deployments take their code from the environment branches, not from `main`. In this checkout `main` has 86 commits that neither environment branch has. `current-staging` has 6 that `main` lacks, and `current-production` has 1. The Compose release file, both Dockerfiles, `nginx.conf` and the CI workflows are identical on all three.

| Topic | `main` | Environment branches |
|---|---|---|
| Langfuse environment | `compose.yaml` does not pass `LANGFUSE_TRACING_ENVIRONMENT` | Passed to the Backend and listed in `.env.sample` |
| Database settings | `STUDIO_POSTGRES_USER`, `_PASSWORD` and `_DB` build the connection string | One `POSTGRES_URL` variable |
| `.env` loading | None | The Backend loads `.env` files itself with `python-dotenv` |
| Dependencies | Python 3.15, `langfuse` 5 or later | Python 3.12, `langfuse` 3.13 |
| Frontend | No test greeting | `current-staging` only: a test greeting in `App.jsx` |
| Deployment files | None ever on `main` | Present on `current-staging` for four commits, removed since |

If someone merges `main` into an environment branch and deploys it to a machine prepared for the old branches:

- The container lacks `LANGFUSE_TRACING_ENVIRONMENT`. Preflight passes, because it reads the machine's `.env`. The smoke test fails, because it reads the container. Traces would carry no environment label.
- `POSTGRES_URL` in `.env` is ignored. The three `STUDIO_POSTGRES_*` variables must exist. The Chat Database container already uses them, so they probably do.
- The whole dependency set, the Python minor version and the Langfuse major version change together.

CI does not build the release images, and they were not built for this guidebook, so whether `main` builds in release form is unknown. No deployment record shows `main` at `627e2a7` deployed. Which commit each environment runs now is unknown here. Read it from the machine or from the plan that `deploy.sh` prints.

Previous: [Infrastructure architecture](10-infrastructure-architecture.md) · Next: [Operation and support](12-operation-and-support.md)
