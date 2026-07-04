# Runner

The runner is the private compute-side daemon for Code Cells.

It should run on a developer machine, home server, VPS, or other host that can create disposable workspaces. For the MVP, the runner should not need inbound internet access. It polls the public Cloudflare control plane over outbound HTTPS, claims work, executes it, and reports progress back.

## Responsibilities

- Authenticate to the control plane with a runner token.
- Poll for queued cell runs.
- Claim a run and send heartbeats while working.
- Execute a fake job during early development.
- Later, start Docker containers for real code cells.
- Clone public Git repositories when requested.
- Run Pi in non-interactive mode.
- Stream stdout, stderr, structured events, and final results.
- Enforce timeout and output limits.
- Clean up containers and temporary workspaces.

## MVP shape

Start with a fake runner mode before Docker/Pi:

```text
claim job
  -> send started event
  -> send several fake log lines
  -> send completion result
```

Once the submit -> claim -> events -> complete loop works, add Docker execution behind the same runner contract.
