import type { CellRunEvent } from "../types";

const eventStyles: Record<CellRunEvent["type"], string> = {
  status: "bg-sky-300",
  log: "bg-slate-300",
  result: "bg-emerald-300",
  error: "bg-rose-300",
};

export function EventLog({ events }: { events: CellRunEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
        No events have been recorded yet.
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {events.map((event, index) => (
        <li key={`${event.timestamp}-${index}`} className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-3">
            <span className={`mt-1 size-2.5 shrink-0 rounded-full ${eventStyles[event.type]}`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{event.type}</p>
                <time className="text-xs text-slate-500" dateTime={event.timestamp}>
                  {formatTimestamp(event.timestamp)}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{event.message}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}
