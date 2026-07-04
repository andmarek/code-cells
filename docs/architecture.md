# Code Cells Architecture

## Summary

Code Cells is a self-hostable platform for launching coding agents into disposable remote workspaces.

The MVP is self-hosted and single-tenant. It uses Cloudflare as the control plane and runs the actual coding agent in a real container or VM. Cloudflare Workers, Durable Objects, Queues, D1, and R2 handle API traffic, state, job dispatch, metadata, and artifacts. A runner backend creates the execution environment, clones a public Git repository when provided, installs or uses Pi, runs the task, captures output, and tears the environment down.

The first useful product slice is:

> Go to a website, enter a public Git URL and task, submit it, create a remote code cell, clone the repo, run the Pi coding agent inside it, and return the result.

The intended product experience is internet-first: a user should eventually be able to sign in from a phone, tablet, or desktop browser, start a cell, leave the page, and return later to inspect status, logs, and results. The MVP UI can stay simple, but the architecture should not depend on a browser tab remaining open while a cell runs.

## Non-goals for the first milestone

- No full GitHub App integration.
- No PR creation.
- No private repository access.
- No local file sync.
- No multi-agent orchestration.
- No interactive terminal multiplexing.
- No custom agent runtime.
- No attempt to run the full coding workspace inside Cloudflare Workers.

Those can come after the basic cell lifecycle works.

## High-level system

```diagram
╭────────────╮
│ Web UI     │
│ repo+task  │
╰─────┬──────╯
      │ POST /api/cells
      ▼
╭────────────────────╮
│ Cloudflare Worker  │
│ API + web entry    │
╰─────┬──────────────╯
      │ create/run state
      ▼
╭────────────────────╮
│ Durable Object     │
│ per cell run       │
╰─────┬──────────────╯
      │ enqueue job
      ▼
╭────────────────────╮
│ Cloudflare Queue   │
│ cell run jobs      │
╰─────┬──────────────╯
      │ dispatch
      ▼
╭────────────────────╮
│ Runner backend     │
│ Docker/Fly/etc.    │
╰─────┬──────────────╯
      │ creates
      ▼
╭────────────────────────────╮
│ Remote Code Cell           │
│ Node + git + tools + Pi    │
│ git clone + Pi             │
╰─────┬──────────────────────╯
      │ events/logs/result
      ▼
╭────────────────────╮
│ D1 + R2            │
│ metadata/artifacts │
╰────────────────────╯
```

## Why Workers AI is not the cell runtime

Workers AI can provide model inference, and Pi can use Cloudflare-hosted model providers, but a coding-agent workspace also needs a shell, filesystem, package managers, Git, test commands, and process execution.

Cloudflare Workers are the control plane. The code cell itself should be a container or VM.

```diagram
╭──────────────────────────────╮
│ Cloudflare Worker            │
│ API, state routing, queueing │
╰──────────────┬───────────────╯
               │ starts job
               ▼
╭──────────────────────────────╮
│ Remote Code Cell             │
│ runs Pi CLI + shell tools    │
╰──────────────┬───────────────╯
               │ model calls
               ▼
╭──────────────────────────────╮
│ Workers AI / AI Gateway /    │
│ Anthropic / OpenAI / etc.    │
╰──────────────────────────────╯
```

## Cloudflare components

### Worker

The Worker is the public HTTP surface.

Responsibilities:

- Serve the web UI or route to static assets.
- Accept `POST /api/cells` requests.
- Validate request payloads, including public Git URLs.
- Create the initial cell-run record.
- Route cell-specific operations to the correct Durable Object.
- Expose status and event endpoints.
- Authenticate runner callbacks.

Initial API:

```http
POST /api/cells
GET  /api/cells/:id
GET  /api/cells/:id/events
POST /api/runner/cells/:id/events
POST /api/runner/cells/:id/complete
```

`/events` can start as polling and later become SSE or WebSockets.

Initial `POST /api/cells` payload:

```ts
type CreateCellRequest = {
  prompt: string
  repoUrl?: string
  ref?: string
  model?: string
}
```

For the MVP, `repoUrl` must be an unauthenticated public Git URL. Private repository access, GitHub OAuth, deploy keys, and token-based clone credentials are intentionally deferred.

### Durable Object

Use one Durable Object instance per cell run.

Responsibilities:

- Serialize state transitions for a cell run.
- Hold current status.
- Fan out live events to browser clients.
- Accept runner updates.
- Buffer recent logs.
- Persist checkpoints to D1/R2.
- Prevent duplicate starts or duplicate completions.

This is the Cloudflare-native replacement for a combination of DynamoDB conditional writes, Step Functions state, and API Gateway WebSocket coordination.

### Queue

Cloudflare Queues decouple user requests from cell execution.

Queue message shape:

```ts
type CellRunJob = {
  cellRunId: string
  provider: "docker" | "fly" | "cloudflare-containers" | "ecs"
  attempt: number
}
```

The queue message should stay small and refer to the durable run record. Prompt text, repo URL, timeout, model, and output limits are read from D1/R2 by `cellRunId` so queue retries do not duplicate large or sensitive payloads.

For the first version, the queue consumer can either:

1. call an external runner service, or
2. expose jobs through the control plane for a runner daemon to poll.

Polling is often easier for an open-source MVP because users can run a local or VM-hosted runner without exposing it publicly.

Because the product should be usable from a public website, including mobile browsers, the recommended MVP choice is runner polling: the Cloudflare-hosted control plane is public, authenticated, and durable, while the runner remains private and makes outbound HTTPS calls to claim work and report progress. This avoids requiring every self-hosted runner to expose a public HTTP endpoint, TLS configuration, firewall rules, or an inbound network path to the machine that can run Docker and model-backed coding agents.

Runner polling needs an explicit lease contract:

- Claiming a job moves the run to `provisioning`, increments `attempt_count`, sets `runner_id`, `claimed_at`, and `last_heartbeat_at`.
- The runner sends heartbeats while provisioning and running.
- Cron marks stale provisioning/running runs as timed out and asks the runner to clean them up.
- Completion and timeout callbacks are idempotent and include `attempt` so late callbacks from old attempts cannot overwrite newer state.
- Queue retries must be safe because the Durable Object remains the source of truth for whether a run can start, complete, or be retried.

### D1

D1 stores structured metadata.

Initial table:

```sql
CREATE TABLE cell_runs (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  prompt TEXT NOT NULL,
  repo_url TEXT,
  repo_ref TEXT,
  provider TEXT NOT NULL,
  model TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  runner_id TEXT,
  claimed_at TEXT,
  last_heartbeat_at TEXT,
  timeout_at TEXT,
  cleanup_started_at TEXT,
  cleanup_finished_at TEXT,
  result_summary TEXT,
  exit_code INTEGER,
  error TEXT,
  created_at TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT
);
```

D1 should not store unbounded logs. Store log pointers and summaries in D1; store full logs in R2.

### R2

R2 stores larger artifacts.

Suggested keys:

```text
cell-runs/{cellRunId}/events.jsonl
cell-runs/{cellRunId}/stdout.log
cell-runs/{cellRunId}/stderr.log
cell-runs/{cellRunId}/workspace.tar.zst
cell-runs/{cellRunId}/diff.patch
```

The MVP only needs events/stdout/stderr.

### Cron Trigger

Cron handles cleanup and reconciliation.

Responsibilities:

- Mark stale queued/running cells as timed out.
- Ask runners to terminate old environments.
- Delete old artifacts according to retention policy.
- Detect jobs that were claimed but never completed.

### Worker Secrets

Secrets needed initially:

- runner shared token
- provider API tokens
- model provider API keys if centrally managed
- Cloudflare Workers AI / AI Gateway credentials if Pi uses them

Long term, per-user secrets should be encrypted and scoped carefully rather than simply placed into global Worker secrets.

## Runner backend

The runner is responsible for real compute.

Responsibilities:

- Claim a queued cell-run job.
- Create an isolated workspace.
- Clone the public Git repository into that workspace, if `repoUrl` is set.
- Start a container or VM.
- Inject only the required secrets.
- Run Pi in non-interactive mode.
- Capture stdout, stderr, JSON events, exit code, and artifacts.
- Send incremental updates to the control plane.
- Enforce timeout and output limits.
- Destroy the workspace.

Recommended first runner: Docker on a single VM or local machine.

Why:

- fastest to build
- easy to debug
- no cloud-machine lifecycle complexity
- proves the API, queue, state, logging, and cleanup model
- keeps the compute backend private; it only needs outbound HTTPS access to the public Cloudflare control plane

Example container image:

```Dockerfile
FROM node:22-bookworm

RUN apt-get update && apt-get install -y \
  git \
  ripgrep \
  python3 \
  python3-pip \
  && rm -rf /var/lib/apt/lists/*

RUN npm install -g --ignore-scripts @earendil-works/pi-coding-agent

WORKDIR /workspace
```

Example execution:

```sh
docker run --rm \
  --network bridge \
  --memory 2g \
  --cpus 2 \
  -e PROMPT \
  -e REPO_URL \
  -e REPO_REF \
  -e ANTHROPIC_API_KEY \
  -e OPENAI_API_KEY \
  -e CLOUDFLARE_ACCOUNT_ID \
  -e CLOUDFLARE_API_TOKEN \
  code-cells-pi:latest \
  sh -lc 'if [ -n "$REPO_URL" ]; then git clone --depth 1 "$REPO_URL" /workspace/repo && cd /workspace/repo && if [ -n "$REPO_REF" ]; then git fetch --depth 1 origin "$REPO_REF" && git checkout FETCH_HEAD; fi; fi; pi --mode json -p "$PROMPT"'
```

Provider progression:

1. Docker runner on one host.
2. Fly Machines for true per-run remote machines.
3. Cloudflare Containers if the lifecycle fits coding-agent workloads.
4. ECS/Fargate as an AWS-native fallback provider.

## Pi integration

Pi is the initial coding agent payload.

Use non-interactive automation modes first:

```sh
pi -p "Create a Python script that estimates pi, run it, and explain the output."
```

Prefer JSON mode for UI integration:

```sh
pi --mode json -p "Create a Python script that estimates pi, run it, and explain the output."
```

Credential model is still an explicit design decision. Until Pi's supported credential flows are confirmed, the MVP should assume runner-managed, self-hosted model credentials with an explicit allowlist. Do not accept user-submitted secrets in the MVP. If Pi can use a brokered model endpoint or AI Gateway without raw provider keys inside the cell, prefer that over injecting long-lived provider keys into the workspace.

Future integration options:

- RPC mode for bidirectional control.
- SDK embedding inside a Node runner.
- Pi extensions for custom status events, artifact capture, or permission policy.
- Pi skills for code-cell-specific behavior.

## First user flow

1. User opens the web UI.
2. User enters a public Git URL and prompt.
3. Browser calls `POST /api/cells`.
4. Worker creates a cell-run ID and routes to the Durable Object.
5. Durable Object records `queued` state and writes metadata to D1.
6. Worker or Durable Object enqueues a `CellRunJob`.
7. Runner claims the job.
8. Runner starts a Docker container with Pi installed.
9. Runner clones the public Git repository into the workspace, if supplied.
10. Runner executes `pi --mode json -p <prompt>`.
11. Runner streams JSON events and logs back to the Durable Object.
12. Durable Object fans events out to the browser and stores durable logs in R2.
13. Runner reports execution outcome with exit code and final result.
14. Durable Object records the outcome and moves the run to `cleaning_up`.
15. Runner destroys the container/workspace.
16. Runner reports cleanup success or failure.
17. Durable Object marks the run `succeeded`, `failed`, `timed_out`, or `cleanup_failed`.

The browser is only an observer after submission. If the user's phone sleeps, loses network, or closes the tab, the cell run should continue. The user can reopen the run page later and fetch the current state and persisted events from the control plane.

## Public web and mobile experience

The control plane should be designed as a public, authenticated web application even if the first deployment is single-tenant.

MVP implications:

- The web UI should be responsive across phone, tablet, and desktop.
- Cell runs should have stable URLs such as `/cells/:id` so a user can return to a run later.
- Run state, summaries, and durable event/log pointers must be persisted independently of any active browser connection.
- Initial live updates can use polling; SSE or WebSockets can be added after the lifecycle works.
- Creating cells should require authentication before the control plane is exposed on the internet.
- The runner should authenticate with a separate runner token and should not share browser-user credentials.
- The runner should not need inbound internet access for the MVP; it should poll the control plane over outbound HTTPS.

This means the public internet-facing surface is the Cloudflare Worker/web app, not the Docker host or runner machine.

## Cell run states

```diagram
╭────────╮
│ queued │
╰───┬────╯
    ▼
╭──────────────╮
│ provisioning │
╰───┬──────────╯
    ▼
╭─────────╮
│ running │
╰───┬─────╯
    ▼
╭─────────────╮
│ cleaning_up │
╰───┬─────────╯
    ├──────────────▶ ╭───────────╮
    │                │ succeeded │
    │                ╰───────────╯
    ├──────────────▶ ╭────────╮
    │                │ failed │
    │                ╰────────╯
    ├──────────────▶ ╭───────────╮
    │                │ timed_out │
    │                ╰───────────╯
    └──────────────▶ ╭────────────────╮
                     │ cleanup_failed │
                     ╰────────────────╯
```

## Security and isolation requirements

Even the MVP should enforce:

- no privileged containers
- no host Docker socket inside cells
- no broad host filesystem mounts
- per-run temporary workspace
- public Git clone only; no clone credentials
- fixed timeout
- max stdout/stderr/event size
- explicit secret allowlist
- container cleanup on success/failure/timeout
- authenticated runner callbacks
- basic rate limits on public API endpoints when the control plane is exposed outside a trusted self-hosted environment

Later hardening:

- network egress policy
- per-user secret isolation
- workspace snapshots with sensitive-file filtering
- repository allowlists
- audit log for every tool command/event
- provider-specific sandboxing, such as Firecracker/gVisor/Kata where available

## AWS to Cloudflare mental model

| Need | AWS mental model | Cloudflare choice |
| --- | --- | --- |
| HTTP API | API Gateway + Lambda | Workers |
| Static web UI | S3 + CloudFront / Amplify | Workers Static Assets or Pages |
| Queue | SQS | Cloudflare Queues |
| Per-session coordinator | Step Functions + DynamoDB + WebSocket API | Durable Objects |
| Object storage | S3 | R2 |
| Metadata DB | DynamoDB/RDS | D1 or external Postgres |
| Cron | EventBridge Scheduler | Workers Cron Triggers |
| Secrets | Secrets Manager / SSM | Worker Secrets |
| Container task | ECS/Fargate | External runner, Cloudflare Containers, Fly Machines, or ECS provider |
| IaC | CDK/Terraform/SST | Alchemy |
| Model inference | Bedrock/SageMaker | Workers AI / AI Gateway / external providers |

## Alchemy role

Alchemy should deploy stable platform infrastructure:

- Worker
- Durable Object binding
- Queue
- D1 database
- R2 bucket
- Cron trigger
- secrets/bindings
- web assets

Alchemy should not be invoked for every cell run. Individual cells are runtime resources created by the runner provider.

Desired developer experience:

```sh
pnpm install
pnpm alchemy deploy
pnpm runner:start
```

Then open the deployed web UI and launch a Remote Pi Cell against a public Git repository.

## MVP acceptance criteria

- Alchemy deploys the Cloudflare control plane.
- Web UI has public Git URL, prompt, and Run controls.
- Submitting creates a cell run.
- Cell status is visible from the browser.
- Runner starts an isolated environment.
- Runner clones the requested public Git repository when a URL is provided.
- Pi runs in that environment using the submitted prompt.
- Logs/events are captured.
- Final result is displayed in the UI.
- Metadata is stored in D1.
- Full logs are stored in R2 or otherwise durably accessible.
- The execution environment is cleaned up.
- Timeout and max-output limits are enforced.

## Next milestones after MVP

1. Show generated files and diffs.
2. Add GitHub authentication and private repo access.
3. Push branches and open PRs.
4. Add SSE/WebSocket live event streaming.
5. Add multiple runner providers.
6. Add per-user/team auth and quotas.
7. Add terminal attachment for running cells.
8. Add local sync/export.
9. Add reusable Pi skills/extensions for Code Cells.
