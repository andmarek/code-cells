# Control Plane

The control plane is the public Cloudflare-hosted part of Code Cells.

It will own the browser-facing API, runner-facing API, per-cell state coordination, and durable metadata/artifact storage. This app should be safe to expose on the internet once authentication and rate limits are in place.

## Responsibilities

- Serve or route the web app.
- Accept cell creation requests from authenticated users.
- Route each cell run to its Durable Object coordinator.
- Expose cell status and event/log endpoints for the UI.
- Expose runner polling, heartbeat, event, completion, and cleanup endpoints.
- Persist run metadata in D1.
- Persist larger logs and artifacts in R2.
- Enforce browser-user auth and separate runner-token auth.

## MVP shape

The first implementation should prove the fake vertical lifecycle:

```text
web submit
  -> Worker creates cell run
  -> Durable Object records queued state
  -> runner claims job
  -> runner sends fake logs/events
  -> runner completes job
  -> web polls and displays result
```

Docker and Pi integration should come after this lifecycle works end to end.

## Alchemy app

This directory is a standalone Alchemy app for the Cloudflare control plane.

### Resources

- Worker: public API entry point.
- Durable Object: one `CellRunCoordinator` instance per cell run.
- Queue: async cell-run dispatch.
- D1: structured cell-run metadata.
- R2: future logs and artifacts storage.

### Commands

```sh
npm install
npm run typecheck
npm run dev
npm run deploy
```

`npm run dev` runs `alchemy.run.ts --local` and uses local Cloudflare simulators where supported. `npm run deploy` provisions the Cloudflare resources from `alchemy.run.ts`.

### Initial API skeleton

```http
GET  /health
POST /api/cells
GET  /api/cells/:id
GET  /api/cells/:id/events
```

`POST /api/cells` accepts the architecture document's initial `CreateCellRequest` shape and creates a queued run record in the Durable Object and D1, then sends a small queue message for later runner dispatch.
