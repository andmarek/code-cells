import type { CellRunStatus } from "../types";

const statusStyles: Record<CellRunStatus, string> = {
  queued: "border-amber-300/30 bg-amber-300/10 text-amber-100",
  provisioning: "border-sky-300/30 bg-sky-300/10 text-sky-100",
  running: "border-cyan-300/30 bg-cyan-300/10 text-cyan-100",
  completed: "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
  failed: "border-rose-300/30 bg-rose-300/10 text-rose-100",
  timed_out: "border-orange-300/30 bg-orange-300/10 text-orange-100",
  cancelled: "border-slate-300/30 bg-slate-300/10 text-slate-100",
};

export function StatusBadge({ status }: { status: CellRunStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusStyles[status]}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
