# 11. Deployment

Run the Docker Compose commands from the repository root on a machine with Docker and the Compose plugin.

## Environment setup

Copy `.env.sample` to `.env`. Set the Authentik client and session settings, LLM endpoint and model credentials, Redis password, PostgreSQL credentials, and Langfuse settings for the environment. The default local OAuth callback is `http://localhost:10090/chatep/api/auth/callback`. Register the exact callback with Authentik. If the browser URL changes, update the frontend and backend base URLs, frontend origin, and callback together. [Environment template](https://github.com/AIM-kennisplatformen/studio/blob/main/.env.sample)

### MCP credentials

Copy `backend/mcp_tools.json` to `backend/mcp_tools.local.json` and set the MCP endpoint for the environment. For the default SCEPA endpoint, set `auth` to the bearer token issued by that service.

```json
{
  "mcpServers": {
    "scepa-literature": {
      "url": "https://scepakp.mads-han.src.surf-hosted.nl/mcp",
      "auth": "REPLACE_WITH_PRODUCTION_MCP_BEARER_TOKEN"
    }
  }
}
```

Select the local file in `.env`.

```dotenv
MCP_TOOL_CONFIG_PATH=mcp_tools.local.json
```

Git and the backend build context exclude the local file. Release Compose mounts it read-only at `/app/mcp_tools.local.json`, so credentials stay on the host. [MCP configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/mcp_tools.json) · [Release Compose](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.release.yaml)

## Docker development

```bash
docker compose up --build
```

Open `http://localhost:10090/chatep/`. Vite forwards API and Socket.IO traffic to the backend. Compose bind-mounts the frontend and backend source directories and uses separate volumes for `node_modules` and `.pixi`. The backend reloads when its source changes. [Development Compose](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml)

To run Vite directly with a backend available on the default host port `10092`, run the following commands. Use the URL printed by Vite and set the frontend origin and OAuth callback to match it.

```bash
cd frontend
npm ci
npm run dev
```

For local Authentik setup, the optional helper reads the repository `.env` and expects a container named `authentik-server`. Set `AUTHENTIK_BASE_URL` to override its default of `http://localhost:10091`. [Authentik setup helper](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/scripts/setup_authentik.py)

```bash
python backend/scripts/setup_authentik.py
```

## Docker release

On the release host, validate the Compose configuration and build and start the services.

```bash
docker compose -f compose.release.yaml config --quiet
docker compose -f compose.release.yaml up --build
```

Release Compose builds the Nginx frontend and the FastAPI backend. Compose waits for Redis and PostgreSQL health checks before starting the backend. FastAPI loads the graph and initializes the stores on startup. PostgreSQL schema creation and additive changes run when the backend connects. Compose starts the frontend after starting the backend container. [Frontend Dockerfile](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/Dockerfile) · [Backend Dockerfile](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/Dockerfile) · [Startup dependencies](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) · [Backend lifespan](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/main.py) · [Schema initialization](https://github.com/AIM-kennisplatformen/studio/blob/main/backend/src/stores/postgres.py)

### Release networking and administrative access

| Service | Default endpoint on the release host |
| --- | --- |
| Frontend and proxied API | `http://127.0.0.1:10090/chatep/` |
| Backend diagnostics | `http://127.0.0.1:10092/api` |
| Redis | `127.0.0.1:6379` |
| PostgreSQL | `127.0.0.1:5433` |

Keep the published ports bound to loopback. From an administrator workstation, forward the ports needed for the diagnostic session. Replace `user@your-vm` with the deployment account and host.

```bash
ssh -N \
  -L 10092:127.0.0.1:10092 \
  -L 6379:127.0.0.1:6379 \
  -L 5433:127.0.0.1:5433 \
  user@your-vm
```

Keep the SSH session open while using the forwarded ports. The first port in each `-L` rule is on your workstation. The last port must match the published port on the release host, including any override in `.env`. [Host and container networking](10-infrastructure.md#host-and-container-networking)

## Public HTTPS routing

In the documented single-host release, Caddy terminates public HTTPS and forwards `/chatep/` to Nginx at `127.0.0.1:10090`, preserving the path. Nginx serves the UI and forwards `/chatep/api/` to `/api/` on `backend:10090`, including Socket.IO polling and WebSocket upgrades. [Nginx configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/frontend/nginx.conf)

Set the public URLs in `.env` before starting the release. Replace `studio.example.org` with the deployment hostname and register the exact HTTPS callback URL with Authentik.

```dotenv
BACKEND_BASE_URL=https://studio.example.org/chatep/api
FRONTEND_BASE_URL=https://studio.example.org/chatep/
FRONTEND_ORIGIN=https://studio.example.org
OAUTH_REDIRECT_URI=https://studio.example.org/chatep/api/auth/callback
```

Configure these Studio routes in the Caddy site block for that hostname. Use the configured frontend host port if it differs from `10090`.

```caddy
redir /chatep /chatep/ 308

handle /chatep/* {
    reverse_proxy 127.0.0.1:10090
}
```

```plantuml
{{#include diagrams/studio-release-deployment.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/studio-release-deployment.puml}}
```

</details>
