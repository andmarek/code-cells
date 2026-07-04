# Code Cells

Code Cells is an open-source control plane for launching coding agents into ephemeral remote workspaces.

The first milestone is a **Remote Pi Cell** for self-hosted use: a web page accepts a public Git URL and task, provisions a disposable remote workspace, clones the repository, runs the [Pi coding agent](https://pi.dev/) inside it, streams status/logs back to the browser, and cleans up the workspace when finished.

This repo is intentionally starting as architecture-first. The goal is to keep the initial implementation small while proving the lifecycle that later supports richer coding-agent workflows.

## Initial Goals

- Deploy the control plane with [Alchemy](https://v2.alchemy.run/).
- Use Cloudflare Workers for the API and web entry point.
- Use Durable Objects for per-cell live state and coordination.
- Use Cloudflare Queues for asynchronous cell-run dispatch.
- Use D1 for run metadata and R2 for logs/artifacts.
- Clone public Git repositories into each disposable workspace.
- Run Pi inside an isolated remote container or machine.
- Return status, logs, and final result to the user.

## Terminology

- **Cell**: an ephemeral remote workspace for one agent task.
- **Cell run**: a single execution of a task inside a cell.
- **Runner**: the service or daemon that creates cells and executes Pi.
- **Control plane**: Cloudflare-hosted API, state, queueing, storage, and UI.
- **Provider**: the backend used to create execution environments, such as Docker, Fly Machines, ECS/Fargate, or Cloudflare Containers.

## Architecture

See [docs/architecture.md](docs/architecture.md).
