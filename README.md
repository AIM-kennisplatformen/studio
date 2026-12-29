# Studio

A React frontend and FastAPI backend for chat-based knowledge graph exploration.
The browser reaches the backend through the frontend's same-origin
`/chatep/api` proxy.
The backend never builds or serves frontend assets.

## Project structure

```text
backend/                 # Python/Pixi project, tests, and backend Dockerfile
  src/                   # FastAPI package and application code
  tests/                 # Backend pytest suite
  scripts/               # Backend support scripts
frontend/                # React/npm project and frontend Dockerfile
compose.yaml             # Development containers
compose.release.yaml     # Release target overrides
```

Pixi manages only the backend. The frontend uses npm directly or its Node
container.

## Setup and deployment

See [Chapter 11 of the Studio Software Guidebook](docs/software%20guidebooks/general%20software%20guidebook/11-deployment.md) for environment configuration, local development, and release setup.

## Development checks

Run backend checks from `backend/` with Pixi.

```bash
pixi run test
pixi run lint
pixi run typecheck
```

Run `npm run check` from `frontend/`.
