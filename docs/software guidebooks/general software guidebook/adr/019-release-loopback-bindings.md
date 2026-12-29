# ADR-019 · Bind published release ports to loopback

## Status

Implemented

## Date

2026-09-29 (implementation commit)

## Decision

Release Compose binds the frontend, backend, Redis, and PostgreSQL host ports to loopback. The README describes host proxying for public traffic and SSH forwarding for administration.

## Decision history

The implementation commit states the goal of retaining deployment-host access while keeping the published ports off public interfaces. Alternatives considered are unknown.

## Evidence

- [Release binding change](https://github.com/AIM-kennisplatformen/studio/commit/e0b8a1d6c0dde493be281c16cc4d78b631f220b4)
- [Release ports](https://github.com/AIM-kennisplatformen/studio/blob/main/compose.release.yaml)
- [Release access instructions](../11-deployment.md#release-networking-and-administrative-access)
