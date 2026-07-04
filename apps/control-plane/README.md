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
