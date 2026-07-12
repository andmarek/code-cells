import type { PropsWithChildren } from "react";
import { Link, NavLink } from "react-router";

export function AppShell({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#202123]">
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b border-black/10 bg-white px-4">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Code Cells home">
          <span className="grid size-8 place-items-center rounded-lg bg-[#202123] text-xs font-bold text-white">CC</span>
          <span className="font-semibold tracking-tight">Code Cells</span>
          <span className="rounded-md bg-[#ececf1] px-2 py-0.5 text-[11px] font-medium text-[#6e6e80]">Preview</span>
        </Link>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <span className="hidden text-[#8e8ea0] sm:block">Disposable workspace</span>
          <button className="grid size-8 place-items-center rounded-full border border-black/10 bg-white text-xs font-semibold" type="button" aria-label="Account">
            A
          </button>
        </div>
      </header>

      <aside className="fixed inset-y-14 left-0 z-20 hidden w-60 flex-col border-r border-black/10 bg-[#f1f1f3] p-3 md:flex">
        <NavLink to="/" className="flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 text-sm font-medium shadow-sm ring-1 ring-black/5">
          <span className="text-lg leading-none">＋</span> New task
        </NavLink>
        <p className="mt-6 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#8e8ea0]">Recent</p>
        <div className="mt-2 space-y-1">
          <div className="rounded-lg px-3 py-2 text-sm text-[#565869]">Improve onboarding docs</div>
          <div className="rounded-lg px-3 py-2 text-sm text-[#565869]">Fix mobile navigation</div>
          <div className="rounded-lg px-3 py-2 text-sm text-[#565869]">Review API error states</div>
        </div>
        <div className="mt-auto border-t border-black/10 pt-3">
          <a href="https://pi.dev/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#6e6e80] hover:bg-white/70">
            <span className="size-2 rounded-full bg-[#10a37f]" /> Powered by Pi
          </a>
        </div>
      </aside>

      <main className="min-h-screen pt-14 md:pl-60">{children}</main>
    </div>
  );
}
