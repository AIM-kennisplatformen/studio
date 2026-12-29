# 10. Infrastructure

## Runtime environments

| Environment | Host | Configuration |
| --- | --- | --- |
| Local development | Developer workstation running Docker. | Compose builds development images and mounts the frontend and backend source directories for live changes. |
| Release | A single Docker host in the documented VM setup. | Compose builds release images and binds the published ports to the host's loopback interface. |

Both environments place the frontend, backend, Redis, and PostgreSQL on one host. The release map shows their network and storage placement. [Docker development setup](11-deployment.md#docker-development) · [Release host setup](11-deployment.md#release-networking-and-administrative-access)

```plantuml
{{#include diagrams/studio-infrastructure.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/studio-infrastructure.puml}}
```

</details>

## Host and container networking

Inside Compose, services reach one another by service name and container port on the default network. Development leaves the host bind address unspecified. Release binds every published port to loopback, so services remain reachable from the host while staying off its public interfaces. Operators use SSH port forwarding for remote diagnostics against the direct backend, Redis, and PostgreSQL ports. [Loopback decision](adr/019-release-loopback-bindings.md) · [Default ports and administrative access](11-deployment.md#release-networking-and-administrative-access) · [Public HTTPS routing](11-deployment.md#public-https-routing)

## Storage and service placement

PostgreSQL mounts the Docker-managed `postgres_data` volume on the Compose host. That volume keeps chat data available across container replacement. Redis has no named volume declared in Compose and holds expiring chat history. A move to another host must account for the PostgreSQL data alongside the application configuration. [Compose storage configuration](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) · [Data lifecycle](09-data.md#lifecycle-and-schema-changes)

Authentik, the LLM provider, the environment's MCP server, and Langfuse run outside the Studio Compose stack. Supply their endpoints and credentials for the environment. The backend needs network access to those endpoints. The browser also needs access to Authentik for sign-in and sign-out. [Environment setup](11-deployment.md#environment-setup) · [Sample environment](https://github.com/AIM-kennisplatformen/studio/blob/main/.env.sample) · [External interfaces](07-external-interfaces.md)

## Availability and capacity

Compose runs one instance of each service. All four services use the `unless-stopped` restart policy, and Redis and PostgreSQL have health checks. A host outage takes the entire Compose stack offline. The PostgreSQL volume keeps data across container replacement on that host. Recovery after losing the host or disk depends on a separate backup. Host sizing, backup schedules, and recovery time and recovery point targets are unspecified in the repository. [Service definitions](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) · [Data lifecycle](09-data.md#lifecycle-and-schema-changes) · [Quality validation limits](03-quality-attributes.md#validation-limits)

## Infrastructure definitions

The setup starts with an existing Docker host. `compose.yaml` defines the services, health checks, and storage volume. `compose.release.yaml` reuses that definition and sets release build targets, mounts, and host bindings. The environment file supplies instance-specific settings. [Base Compose definition](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.yaml) · [Release overrides](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.release.yaml) · [Deployment procedure](11-deployment.md)
