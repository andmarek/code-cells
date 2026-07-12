import type { CellRunEvent, CellRunRecord, CreateCellRequest } from "./types";
import { createMockCellRun, getMockCellRun } from "./mock-api";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";
const useMockApi = import.meta.env.VITE_MOCK_API === "true";

type ApiErrorBody = {
  error?: string;
};

export async function createCellRun(input: CreateCellRequest, signal?: AbortSignal): Promise<CellRunRecord> {
  if (useMockApi) return createMockCellRun(input);
  return request<CellRunRecord>("/api/cells", {
    method: "POST",
    body: JSON.stringify(input),
    signal,
  });
}

export async function getCellRun(cellRunId: string, signal?: AbortSignal): Promise<CellRunRecord> {
  if (useMockApi) return getMockCellRun(cellRunId);
  return request<CellRunRecord>(`/api/cells/${encodeURIComponent(cellRunId)}`, { signal });
}

export async function getCellRunEvents(
  cellRunId: string,
  signal?: AbortSignal,
): Promise<{ events: CellRunEvent[] }> {
  if (useMockApi) return { events: (await getMockCellRun(cellRunId)).events };
  return request<{ events: CellRunEvent[] }>(`/api/cells/${encodeURIComponent(cellRunId)}/events`, { signal });
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
    },
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed with ${response.status}`;

    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error) {
        message = body.error;
      }
    } catch {
      // Keep the status-based message when the response is not JSON.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}
