# 10. Infrastructure architecture

This chapter shows the machines and networks a Studio release runs on, what they share, and where a single failure stops the system. After reading it you can find any Studio process on the host, say which ports are reachable from where, and judge what the arrangement does not survive. The release procedure is in [Deployment](11-deployment.md).

## One virtual machine per environment

Studio runs in two release environments, staging and production. Each has one virtual machine. The same machine also runs the Literature Platform. The diagram shows one such environment.

![Deployment view of one release environment: the user's browser, a host reverse proxy with TLS, the Studio Docker Compose project with Web Server, Backend, Chat Database and Message Copy, the Literature Platform stack on the same machine, and the Identity Provider, Model Provider and Langfuse outside it](diagrams/10-infrastructure.svg)

[PlantUML source](diagrams/10-infrastructure.puml)

Caddy runs on the host, outside Docker. It terminates TLS and routes by path prefix without stripping the prefix. `/chatep` goes to the Web Server. `/upload` and `/mcp` go to the Literature Platform. Any other path is redirected to `/chatep`. The Caddy configuration that is installed comes from a template in `scepa-deploy` (private). The sample in the [README](../../../README.md#single-host-https-routing) is an illustration. The template is the reference.

The Backend reaches the Identity Provider, the Model Provider and Langfuse over HTTPS from inside its container. Staging and production have separate credentials for all three.

## Ports and networks

Docker Compose publishes four container ports on the host. In the release configuration every one of them binds to `127.0.0.1`, so none is reachable from outside the machine. Only the first is used by another process. The other three exist for diagnosis through an SSH tunnel ([Operation and support](12-operation-and-support.md#ssh-tunnels)).

| Container | Loopback port | Variable that changes it | Used by |
|---|---|---|---|
| Web Server | 10090 | `FRONTEND_PORT` | Caddy |
| Backend | 10092 | `BACKEND_PORT` | Diagnosis only |
| Message Copy | 6379 | `REDIS_PORT` | Diagnosis only |
| Chat Database | 5433 | `POSTGRES_PORT` | Diagnosis only |

The development configuration `compose.yaml` publishes the same four ports on all interfaces, including the two data stores. Only the release override `compose.release.yaml` narrows them. Never run the development file alone on a server. The README forbids changing the release bindings to `0.0.0.0`, and [decision D10](14-decision-log.md#d10-one-base-path-and-loopback-ports) records the choice.

The four Studio containers share one Compose network. The Web Server finds the Backend by name through Docker's resolver, which Nginx re-resolves every ten seconds. The Literature Platform runs in its own Compose project and shares no Docker network with Studio. The Backend container carries a `host.docker.internal` alias that points at the host. Whether the MCP URL in the machine's `mcp_tools.local.json` uses that alias or the public hostname is unknown, because the file is not in the repository.

## What the machine shares

Both Compose projects use one Docker daemon, one disk and one set of CPU cores. Images are built on the machine itself during a release, so a build competes with live traffic for CPU and disk. A long build can plausibly slow answers, but nobody measured it. Neither Studio's Compose files nor the Literature Platform's set memory or CPU limits, and neither sets log size limits. The deployment tooling refuses to start when less than 10 GiB of disk is free.

## Single points of failure

Nothing in the arrangement is redundant.

| Failure | Effect |
|---|---|
| The virtual machine or its disk is lost | Studio and the Literature Platform stop together. The Chat Database is lost unless the disk survives. No backup exists ([Data](09-data.md)). |
| The Backend process stops | No chat. The Web Server still serves the page. In-memory state is lost ([Software architecture](06-software-architecture.md)). |
| Message Copy stops after the Backend has started | Every chat turn aborts when it writes a message, although nothing reads the copy. |
| Chat Database is down when the Backend starts | The Backend fails at start. The restart policy `unless-stopped` should start it again, which was not tested. |
| Caddy stops | Nothing is reachable from outside, for Studio and the Literature Platform alike. |
| The Literature Platform stops | Questions get no passages. The page and sign-in still work. |
| The Identity Provider, Model Provider or Langfuse is unreachable | Sign-in, answers or tracing fail. Studio has no fallback for the first two. Behaviour without Langfuse is not verified. |

A release also interrupts service. Compose recreates the containers on the machine, and no mechanism keeps the old ones running meanwhile. The length of the interruption has not been measured. No failover, standby or disaster recovery arrangement is recorded for either environment.

## Ownership and support

The people who own and administer the virtual machines, the Identity Provider and the Langfuse server are unknown. The production hostname sits under a SURF-hosted domain, which suggests SURF infrastructure. The repositories do not confirm it. The people who deploy hold SSH access and work from the private `scepa-deploy` repository. Who supports the machines outside a deployment is unknown.

## Environments

| Environment | Purpose | Notes |
|---|---|---|
| Developer machine | Development | Docker Compose with `compose.yaml` ([Development environment](13-development-environment.md)). |
| Staging | Test a release before it goes live | Same layout and tooling as production. Data and credentials are separate. |
| Production | Live use | Hostname in the README. |

No separate acceptance or pre-production environment exists. The deployment tooling does not copy data between staging and production.

## Sizing

The size of each machine is recorded in the private deployment records. The repositories contain no load test, no capacity measurement and no stated reason for the chosen sizes. Targets are in [Quality attributes](03-quality-attributes.md).

Previous: [Data](09-data.md) · Next: [Deployment](11-deployment.md)
