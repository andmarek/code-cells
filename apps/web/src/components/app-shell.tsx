import type { PropsWithChildren } from "react";
import { Link } from "react-router";

export function AppShell({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.18),_transparent_30%)]" />
      <header className="border-b border-white/10 bg-slate-950/75 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-center gap-3" aria-label="Code Cells home">
            <span className="grid size-10 place-items-center rounded-2xl bg-cyan-400 font-black text-slate-950 shadow-lg shadow-cyan-400/20 transition group-hover:scale-105">
              CC
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">Code Cells</p>
              <p className="text-xs text-slate-400">Disposable agent workspaces</p>
            </div>
          </Link>
          <a
            href="https://pi.dev/"
            className="hidden rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-300/60 hover:text-cyan-100 sm:inline-flex"
          >
            Powered by Pi
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">{children}</main>
    </div>
  );
}
