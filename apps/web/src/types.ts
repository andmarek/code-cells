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

export type CellRunRecord = {
  id: string;
  status: CellRunStatus;
  prompt: string;
  repoUrl?: string;
  ref?: string;
  provider: "docker" | "fly" | "cloudflare-containers" | "ecs";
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
