import type { cellRunQueue } from "../alchemy.run.ts";
import { CellRunCoordinator } from "./cell-run-coordinator.ts";
import type { CreateCellRequest, Env } from "./types.ts";

export { CellRunCoordinator };

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/api/cells") {
      return createCellRun(request, env);
    }

    const cellMatch = url.pathname.match(/^\/api\/cells\/([^/]+)(\/events)?$/);
    if (request.method === "GET" && cellMatch) {
      return getCellRun(env, cellMatch[1], cellMatch[2] === "/events");
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  },

  async queue(batch: typeof cellRunQueue.Batch): Promise<void> {
    for (const message of batch.messages) {
      console.log("cell run queued", message.body);
      message.ack();
    }
  },
};

async function createCellRun(request: Request, env: Env): Promise<Response> {
  const input = await parseCreateCellRequest(request);
  if (!input.ok) {
    return Response.json({ error: input.error }, { status: 400 });
  }

  const cellRunId = crypto.randomUUID();
  const coordinator = env.CELL_RUNS.get(env.CELL_RUNS.idFromName(cellRunId));
  const record = await coordinator.initialize(cellRunId, input.value);

  await env.DB.prepare(
    `INSERT INTO cell_runs (
      id, status, prompt, repo_url, repo_ref, provider, model, attempt_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      record.id,
      record.status,
      record.prompt,
      record.repoUrl ?? null,
      record.ref ?? null,
      record.provider,
      record.model ?? null,
      record.attempt,
      record.createdAt,
    )
    .run();

  await env.CELL_RUN_QUEUE.send({
    cellRunId,
    provider: record.provider,
    attempt: record.attempt,
  });

  return new Response(JSON.stringify(record), {
    status: 202,
    headers: jsonHeaders,
  });
}

async function getCellRun(env: Env, cellRunId: string, eventsOnly: boolean): Promise<Response> {
  const coordinator = env.CELL_RUNS.get(env.CELL_RUNS.idFromName(cellRunId));
  const record = await coordinator.getRecord();

  if (!record) {
    return Response.json({ error: "Cell run not found" }, { status: 404 });
  }

  return Response.json(eventsOnly ? { events: record.events } : record);
}

async function parseCreateCellRequest(
  request: Request,
): Promise<{ ok: true; value: CreateCellRequest } | { ok: false; error: string }> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return { ok: false, error: "Request body must be JSON" };
  }

  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be an object" };
  }

  const input = body as Record<string, unknown>;
  if (typeof input.prompt !== "string" || input.prompt.trim().length === 0) {
    return { ok: false, error: "prompt is required" };
  }

  if (input.repoUrl !== undefined && typeof input.repoUrl !== "string") {
    return { ok: false, error: "repoUrl must be a string" };
  }

  if (input.ref !== undefined && typeof input.ref !== "string") {
    return { ok: false, error: "ref must be a string" };
  }

  if (input.model !== undefined && typeof input.model !== "string") {
    return { ok: false, error: "model must be a string" };
  }

  return {
    ok: true,
    value: {
      prompt: input.prompt.trim(),
      repoUrl: input.repoUrl,
      ref: input.ref,
      model: input.model,
    },
  };
}
