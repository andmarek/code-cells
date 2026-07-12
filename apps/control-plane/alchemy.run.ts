import alchemy from "alchemy";
import {
  D1Database,
  DurableObjectNamespace,
  Queue,
  R2Bucket,
  Worker,
} from "alchemy/cloudflare";

import type { CellRunCoordinator } from "./src/cell-run-coordinator.ts";
import type { CellRunJob } from "./src/types.ts";

const local = process.argv.includes("--local") ? true : undefined;

if (local) {
  process.env.CLOUDFLARE_ACCOUNT_ID ??= "local";
  process.env.CLOUDFLARE_API_TOKEN ??= "local";
}

export const app = await alchemy("code-cells-control-plane", {
  local,
});

export const cellRunMetadata = await D1Database("cell-run-metadata", {
  name: `${app.name}-${app.stage}-cell-run-metadata`,
  migrationsDir: "./migrations",
});

export const cellRunArtifacts = await R2Bucket("cell-run-artifacts", {
  name: `${app.name}-${app.stage}-cell-run-artifacts`,
});

export const cellRunQueue = await Queue<CellRunJob>("cell-run-queue", {
  name: `${app.name}-${app.stage}-cell-run-queue`,
});

export const controlPlane = await Worker("control-plane", {
  name: `${app.name}-${app.stage}`,
  entrypoint: "./src/worker.ts",
  bindings: {
    CELL_RUNS: DurableObjectNamespace<CellRunCoordinator>("CellRunCoordinator", {
      className: "CellRunCoordinator",
      sqlite: true,
    }),
    CELL_RUN_QUEUE: cellRunQueue,
    DB: cellRunMetadata,
    ARTIFACTS: cellRunArtifacts,
  },
  eventSources: [
    {
      queue: cellRunQueue,
      settings: {
        batchSize: 10,
        maxWaitTimeMs: 1000,
      },
    },
  ],
  url: true,
  bundle: {
    format: "esm",
    target: "es2022",
  },
  dev: {
    remote: false,
  },
});

console.log(controlPlane.url);

await app.finalize();
