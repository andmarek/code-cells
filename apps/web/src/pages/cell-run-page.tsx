import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import { getCellRun } from "../api";
import { EventLog } from "../components/event-log";
import { StatusBadge } from "../components/status-badge";
import type { CellRunRecord, CellRunStatus } from "../types";

const terminalStatuses = new Set<CellRunStatus>(["completed", "failed", "timed_out", "cancelled"]);

export function CellRunPage() {
  const { cellRunId } = useParams();
  const [cellRun, setCellRun] = useState<CellRunRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const isTerminal = cellRun ? terminalStatuses.has(cellRun.status) : false;
  const resultEvent = useMemo(
    () => cellRun?.events.findLast((event) => event.type === "result") ?? null,
    [cellRun?.events],
  );
  const errorEvent = useMemo(
    () => cellRun?.events.findLast((event) => event.type === "error") ?? null,
    [cellRun?.events],
  );

  useEffect(() => {
    const id = cellRunId ?? "";

    if (!id) {
      return;
    }

    const controller = new AbortController();
    const interval = window.setInterval(() => void refresh(), 2_500);

    async function refresh() {
      try {
        const nextCellRun = await getCellRun(id, controller.signal);
        setCellRun(nextCellRun);
        setLastUpdatedAt(new Date());
        setError(null);

        if (terminalStatuses.has(nextCellRun.status)) {
          window.clearInterval(interval);
        }
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : "Could not load this cell run.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void refresh();

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, [cellRunId]);

  async function handleManualRefresh() {
    if (!cellRunId) {
      return;
    }

    setIsLoading(true);

    try {
      const nextCellRun = await getCellRun(cellRunId);
      setCellRun(nextCellRun);
      setLastUpdatedAt(new Date());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not refresh this cell run.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link className="inline-flex text-sm font-medium text-cyan-200 transition hover:text-cyan-100" to="/">
        ← Start another cell
      </Link>

      <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-slate-950/30 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">Cell run</p>
            <h1 className="mt-3 break-all text-3xl font-black tracking-tight text-white sm:text-4xl">
              {cellRun?.id ?? cellRunId}
            </h1>
            <p className="mt-3 text-sm text-slate-400">
              {lastUpdatedAt ? `Updated ${lastUpdatedAt.toLocaleTimeString()}` : "Waiting for first update"}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
            {cellRun ? <StatusBadge status={cellRun.status} /> : null}
            <button
              className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/60 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isLoading}
              onClick={handleManualRefresh}
              type="button"
            >
              {isLoading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {error ? (
          <div className="mt-6 rounded-2xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100" role="alert">
            {error}
          </div>
        ) : null}

        {cellRun ? (
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <MetadataCard label="Repository" value={cellRun.repoUrl ?? "No repository provided"} />
            <MetadataCard label="Ref" value={cellRun.ref ?? "Default branch"} />
            <MetadataCard label="Provider" value={`${cellRun.provider} · attempt ${cellRun.attempt}`} />
          </div>
        ) : null}
      </section>

      {cellRun ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">Event log</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {isTerminal ? "Polling stopped because this run is finished." : "Polling every few seconds."}
                </p>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-300">
                {cellRun.events.length} events
              </span>
            </div>
            <EventLog events={cellRun.events} />
          </section>

          <aside className="space-y-6">
            <SummaryCard title="Task prompt" body={cellRun.prompt} />
            {resultEvent ? <SummaryCard title="Result" body={resultEvent.message} tone="success" /> : null}
            {errorEvent ? <SummaryCard title="Latest error" body={errorEvent.message} tone="danger" /> : null}
          </aside>
        </div>
      ) : !cellRunId ? (
        <div className="rounded-[2rem] border border-rose-300/30 bg-rose-300/10 p-8 text-rose-100">
          Missing cell run id.
        </div>
      ) : isLoading ? (
        <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 text-slate-300">Loading cell run…</div>
      ) : null}
    </div>
  );
}

function MetadataCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-medium text-slate-200">{value}</p>
    </div>
  );
}

function SummaryCard({ title, body, tone = "neutral" }: { title: string; body: string; tone?: "neutral" | "success" | "danger" }) {
  const toneClass = {
    neutral: "border-white/10 bg-slate-900/80",
    success: "border-emerald-300/30 bg-emerald-300/10",
    danger: "border-rose-300/30 bg-rose-300/10",
  }[tone];

  return (
    <section className={`rounded-[2rem] border p-5 ${toneClass}`}>
      <h2 className="text-lg font-bold text-white">{title}</h2>
      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{body}</p>
    </section>
  );
}
