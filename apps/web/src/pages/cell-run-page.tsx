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
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-white">
      <div className="flex h-14 items-center gap-3 border-b border-black/10 px-4">
        <Link className="grid size-8 place-items-center rounded-lg text-lg text-[#6e6e80] hover:bg-[#f1f1f3]" to="/" aria-label="New task">←</Link>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold">{cellRun?.prompt ?? "Loading task…"}</h1>
          <p className="truncate text-[11px] text-[#8e8ea0]">{cellRun?.repoUrl ?? "No repository"} {cellRun?.ref ? `· ${cellRun.ref}` : ""}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {cellRun && <StatusBadge status={cellRun.status} />}
          <button className="rounded-lg border border-black/10 px-3 py-1.5 text-xs font-medium hover:bg-[#f7f7f8] disabled:opacity-50" disabled={isLoading} onClick={handleManualRefresh} type="button">
            {isLoading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      {cellRun ? (
        <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,42%)]">
          <section className="flex min-h-[34rem] flex-col border-r border-black/10">
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-3xl px-5 py-7">
                <div className="flex gap-3">
                  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ececf1] text-xs font-semibold">You</div>
                  <div><p className="text-xs font-semibold">You</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#343541]">{cellRun.prompt}</p></div>
                </div>
                <div className="my-7 border-t border-black/10" />
                <div className="flex gap-3">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#10a37f] text-xs font-bold text-white">CC</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><p className="text-xs font-semibold">Code Cells</p><span className="text-[11px] text-[#8e8ea0]">{isTerminal ? "Finished" : "Working"}</span></div>
                    <div className="mt-3"><EventLog events={cellRun.events} /></div>
                    {resultEvent && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950"><p className="mb-1 font-semibold">Done</p><p className="whitespace-pre-wrap">{resultEvent.message}</p></div>}
                    {errorEvent && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{errorEvent.message}</div>}
                  </div>
                </div>
              </div>
            </div>
            <div className="border-t border-black/10 p-4">
              <div className="mx-auto flex max-w-3xl items-end rounded-xl border border-black/15 bg-white p-2 shadow-sm">
                <textarea className="min-h-10 flex-1 resize-none border-0 px-2 py-2 text-sm outline-none placeholder:text-[#8e8ea0]" placeholder={isTerminal ? "Ask for a follow-up change…" : "You can add more detail while the agent works…"} />
                <button className="grid size-8 place-items-center rounded-lg bg-[#202123] text-white" type="button">↑</button>
              </div>
            </div>
          </section>

          <aside className="bg-[#fbfbfc]">
            <div className="flex h-12 items-center border-b border-black/10 px-4">
              <h2 className="text-sm font-semibold">Review changes</h2>
              <span className="ml-2 rounded-full bg-[#e7f6f2] px-2 py-0.5 text-[10px] font-semibold text-[#0d8f70]">{isTerminal ? "READY" : "LIVE"}</span>
              <span className="ml-auto text-xs text-[#8e8ea0]">{cellRun.events.length} updates</span>
            </div>
            <div className="border-b border-black/10 bg-white px-4 py-3">
              <div className="flex items-center gap-2 text-xs"><span className="font-medium">Workspace</span><span className="text-[#8e8ea0]">{cellRun.provider} · attempt {cellRun.attempt}</span></div>
            </div>
            <div className="p-4">
              <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
                <div className="flex items-center border-b border-black/10 bg-[#f7f7f8] px-3 py-2.5 text-xs"><span className="mr-2 text-[#8e8ea0]">▾</span><span className="font-mono">README.md</span><span className="ml-auto font-medium text-emerald-600">+12</span><span className="ml-2 font-medium text-red-500">−2</span></div>
                <div className="overflow-x-auto py-2 font-mono text-[11px] leading-6">
                  <DiffLine n="18" text="## Getting started" />
                  <DiffLine n="19" text="Clone the repository and install dependencies." />
                  <DiffLine n="20" text="npm install" tone="remove" />
                  <DiffLine n="20" text="npm ci" tone="add" />
                  <DiffLine n="21" text="npm run dev" tone="add" />
                  <DiffLine n="22" text="Open http://localhost:5173 to get started." tone="add" />
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-dashed border-black/15 px-4 py-5 text-center text-xs text-[#8e8ea0]">
                {isTerminal ? "Review the proposed diff before merging." : "File changes will appear here as the agent works."}
              </div>
            </div>
          </aside>
        </div>
      ) : <div className="grid flex-1 place-items-center text-sm text-[#8e8ea0]">{!cellRunId ? "Missing cell run id." : "Loading workspace…"}</div>}
    </div>
  );
}

function DiffLine({ n, text, tone }: { n: string; text: string; tone?: "add" | "remove" }) {
  const styles = tone === "add" ? "bg-emerald-50 text-emerald-900" : tone === "remove" ? "bg-red-50 text-red-900" : "text-[#565869]";
  return <div className={`flex px-3 ${styles}`}><span className="w-7 select-none text-right text-[#b4b4bd]">{n}</span><span className="mx-3 w-3 select-none">{tone === "add" ? "+" : tone === "remove" ? "−" : " "}</span><span className="whitespace-pre">{text}</span></div>;
}
