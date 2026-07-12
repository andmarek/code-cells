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
    <ol className="space-y-2">
      {events.map((event, index) => (
        <li key={`${event.timestamp}-${index}`} className="rounded-lg bg-[#f7f7f8] px-3 py-2.5">
          <div className="flex items-start gap-3">
            <span className={`mt-1 size-2.5 shrink-0 rounded-full ${eventStyles[event.type]}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6e6e80]">{event.type}</p>
                <time className="text-[10px] text-[#8e8ea0]" dateTime={event.timestamp}>
                  {formatTimestamp(event.timestamp)}
                </time>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-[#565869]">{event.message}</p>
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
