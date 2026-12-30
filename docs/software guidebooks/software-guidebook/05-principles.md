# 5. Principles

This chapter lists the rules the team states or visibly enforces for recurring choices. After reading it you can tell what to do differently when you add code, and where the code breaks a rule today so that you do not copy the breach.

Only principles with a source are here. Each says what the source is, what a developer does because of it, and where the code departs from it. Limits imposed from outside are in [Constraints](04-constraints.md). A rule that appears only in a plan is at the end and marked planned. Most of the team's rules are stated in pull requests and issues, and only a few are enforced by a tool.

## Keep project-specific data tooling out of Studio

Source: [PR 169](https://github.com/AIM-kennisplatformen/studio/pull/169), "Studio will be re-used for many different projects." Stated by the team.

A developer who needs a new data source or search tool adds it to the Literature Platform and reaches it through MCP, not to this repository. Prompts and arguments that Studio sends are Studio's business.

Where the code breaks it: the focus graph, the persona and literature-kind mapping and the prompt wording are SCEPA-specific and sit in Studio ([Functional overview](02-functional-overview.md)). Compose and `.env.sample` still pass `QDRANT_*` and `ZOTERO_*` variables that no Studio code reads. Do not add more.

## The Backend holds model and tool credentials

Source: [issue 23](https://github.com/AIM-kennisplatformen/studio/issues/23) ([D2](14-decision-log.md#d2-the-agent-runs-in-the-backend)). Enforced by the layout: only the Backend talks to the Model Provider and the Literature Platform.

A developer adds model or MCP calls in the Backend and never ships a key, token or tool URL to the Web App. The bearer token for the literature endpoint lives in `backend/mcp_tools.local.json`, which Git ignores and the release Compose file mounts read-only.

Where the code breaks it: nowhere found. The session cookie carries the user's claims readable by the browser, but no credential.

## Read environment variables in one place

Source: [PR 201](https://github.com/AIM-kennisplatformen/studio/pull/201), which moved environment access into `config.py` "in the same way as is done in database-builder-scepa". Fail-fast reading: `require_env` in [config.py](../../../backend/src/config.py), which raises when a variable is missing and has no default.

A developer adds a new setting to `config.py` with `require_env`, to `compose.yaml` and to `.env.sample`, and imports the `config` dictionary elsewhere.

Where the code breaks it: [setup_authentik.py](../../../backend/scripts/setup_authentik.py) reads `os.environ` itself. `require_env` accepts defaults, and the OAuth client settings use checked-in development values, so a missing variable can pass unnoticed. Set `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` in every environment. `SESSION_SECRET` falls back to a random value at each start, and users then sign in again after every restart.

## Keep secrets out of Git

Source: the ignore rules in `.gitignore` for `.env` files and `mcp_tools.local.json`, and `.env.sample`, which holds placeholders.

A developer puts real values in an ignored file, never in a tracked one, and adds only a placeholder to `.env.sample`.

Where the code breaks it: the checked-in OAuth development credentials that the Backend falls back to, and the `.env.sample` default `SESSION_SECRET=change-me-local`. Treat both as development values only.

## Keep prompts in `config.py`

Source: [PR 165](https://github.com/AIM-kennisplatformen/studio/pull/165), which "centralized all system prompt templates as functions" there.

A developer who changes how the model is instructed edits the prompt functions and templates in `config.py` and not the endpoint code. [Code](08-code.md#recipes) has the recipe for changing a prompt.

Where the code breaks it: nowhere found. The filter tables that feed the prompts are in `endpoints/graph.py`.

## Bind release ports to loopback

Source: [PR 280](https://github.com/AIM-kennisplatformen/studio/pull/280) and the README, which says the loopback ports must not become `0.0.0.0` and that administrators reach them through SSH tunnels ([D10](14-decision-log.md#d10-one-base-path-and-loopback-ports)). Enforced in `compose.release.yaml`.

A developer who adds a published port to the release file prefixes it with `127.0.0.1` and routes outside traffic through the host proxy.

Where the code breaks it: `compose.yaml`, the development file, publishes the Web App, Backend, Redis and PostgreSQL on all interfaces. Use it on a trusted network only.

## The Backend never builds or serves Web App files

Source: the README, which says "The backend never builds or serves frontend assets", and [PR 269](https://github.com/AIM-kennisplatformen/studio/pull/269) ([D9](14-decision-log.md#d9-separate-frontend-and-backend-containers)). Enforced by the layout: the Backend mounts only `/api` and `/api/socket.io`.

A developer puts static files and page routes in the Web App, and puts new HTTP endpoints under `/api` in the Backend.

Where the code breaks it: nowhere found.

## Style the Web App with Tailwind classes, without hex colours

Source: [issue 249](https://github.com/AIM-kennisplatformen/studio/issues/249), whose criteria say there is "no inline CSS except for tailwind classes" and no hex codes in component class names. A reviewer raised hard-coded colours in [PR 242](https://github.com/AIM-kennisplatformen/studio/pull/242). Stated and reviewed, not enforced by a tool.

A developer uses utility classes or a named theme colour, not a `style` attribute or a literal colour.

Where the code breaks it: `style={{...}}` appears in `App.jsx`, `Graph.jsx`, `CustomNode.jsx` and `CustomEdge.jsx`. `Graph.jsx` and `graphUtils.js` hold hex colours, apart from the theme definitions in `index.css`. Most of this sits in graph drawing, where React Flow takes style objects.

## Pass the lint gates before merge

Source: four GitHub workflows run on pushes and pull requests. Enforced in CI. [Development environment](13-development-environment.md#what-ci-runs) lists them.

A developer runs `pixi run lint` and `pixi run typecheck` for the Backend and `npm run check` for the Web App before pushing.

Where the code breaks it: CI runs no tests, and the Backend's ruff configuration excludes the `tests` folder. The mypy settings skip imports and disable several error codes, so a green type check proves little. The Backend source holds no `Any`, but no CI step requires that. Tests exist and `pixi run test` runs them, but only a person decides to run them.

## Review before merging to `main`

Source: `main` is protected on GitHub. The rule details cannot be read with the access used here. Review threads show requests for changes, for example a reviewer asking that a 193-file change be split ([PR 253](https://github.com/AIM-kennisplatformen/studio/pull/253)).

A developer opens a pull request and keeps it small enough to review. Do not push to `main`.

Where the code breaks it: no evidence of a breach. Which approvals the protection requires is unknown.

## Write commits as `type(scope): subject`

Source: `cz.yaml` and [PR 255](https://github.com/AIM-kennisplatformen/studio/pull/255). Stated, and not enforced: no hook or workflow checks it.

A developer writes the message in that form with the types listed in `cz.yaml`.

Where the code breaks it: most of the history does not follow it. [Development environment](13-development-environment.md#commits-and-hooks) has the counts. `cz.yaml` still names `cargo` as its version provider, a leftover from another repository.

## Update the API description when endpoints change

Source: a maintainer's review comment on [PR 253](https://github.com/AIM-kennisplatformen/studio/pull/253): he wants the API documentation fixed "by updating it when we make changes to the endpoints". FastAPI builds `/api/docs` and `/api/openapi.json` from the endpoint code.

A developer types request and response models on each endpoint so the generated description stays correct.

Where the code breaks it: not checked per endpoint. The Socket.IO events appear in no generated description, so [External interfaces](07-external-interfaces.md) is their only record.

## Planned, not in force

The draft GVTS design states a rule that a graph update replaces the whole graph and is never merged into the old one. It is a rule for future work, tracked from [issue 313](https://github.com/AIM-kennisplatformen/studio/issues/313), and nothing in the code follows it today.

## Not principles

Several habits look like rules but have no source. No document says that new Backend behaviour must have a test. No rule says what counts as a large change. Rate limiting and session expiry were goals in issue 28 and are not implemented. Do not cite these as team rules.

Previous: [Constraints](04-constraints.md) · Next: [Software architecture](06-software-architecture.md)
