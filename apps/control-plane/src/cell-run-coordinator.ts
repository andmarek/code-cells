import { DurableObject } from "cloudflare:workers";

import type { CellRunEvent, CellRunRecord, CreateCellRequest, Env } from "./types.ts";

export class CellRunCoordinator extends DurableObject<Env> {
  async initialize(cellRunId: string, input: CreateCellRequest): Promise<CellRunRecord> {
    const existing = await this.ctx.storage.get<CellRunRecord>("record");
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const record: CellRunRecord = {
      id: cellRunId,
      status: "queued",
      prompt: input.prompt,
      repoUrl: input.repoUrl,
      ref: input.ref,
      provider: "docker",
      model: input.model,
      attempt: 0,
      createdAt: now,
      events: [
        {
          type: "status",
          message: "Cell run queued",
          timestamp: now,
        },
      ],
    };

    await this.ctx.storage.put("record", record);
    return record;
  }

  async getRecord(): Promise<CellRunRecord | null> {
    return (await this.ctx.storage.get<CellRunRecord>("record")) ?? null;
  }

  async appendEvent(event: Omit<CellRunEvent, "timestamp">): Promise<CellRunRecord | null> {
    const record = await this.getRecord();
    if (!record) {
      return null;
    }

    const next: CellRunRecord = {
      ...record,
      events: [
        ...record.events,
        {
          ...event,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    await this.ctx.storage.put("record", next);
    return next;
  }
}
