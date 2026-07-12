import type { CellRunCoordinator } from "./cell-run-coordinator.ts";

export type CellRunStatus =
  | "queued"
  | "provisioning"
  | "running"
  | "completed"
  | "failed"
  | "timed_out"
  | "cancelled";

export type CreateCellRequest = {
  prompt: string;
  repoUrl?: string;
  ref?: string;
  model?: string;
};

export type CellRunJob = {
  cellRunId: string;
  provider: "docker" | "fly" | "cloudflare-containers" | "ecs";
  attempt: number;
};

export type CellRunRecord = {
  id: string;
  status: CellRunStatus;
  prompt: string;
  repoUrl?: string;
  ref?: string;
  provider: CellRunJob["provider"];
  model?: string;
  attempt: number;
  createdAt: string;
  events: CellRunEvent[];
};

export type CellRunEvent = {
  type: "status" | "log" | "result" | "error";
  message: string;
  timestamp: string;
};

export type Env = {
  CELL_RUNS: DurableObjectNamespace<CellRunCoordinator>;
  CELL_RUN_QUEUE: Queue<CellRunJob>;
  DB: D1Database;
  ARTIFACTS: R2Bucket;
};
