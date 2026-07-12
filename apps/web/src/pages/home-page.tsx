import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { createCellRun } from "../api";

const suggestions = ["Fix a bug", "Add a feature", "Review this code", "Improve documentation"];

export function HomePage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [ref, setRef] = useState("");
  const [model, setModel] = useState("");
  const [prompt, setPrompt] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prompt.trim()) return setError("Describe what you want the agent to do.");
    setError(null); setIsSubmitting(true);
    try {
      const run = await createCellRun({ prompt: prompt.trim(), repoUrl: optionalValue(repoUrl), ref: optionalValue(ref), model: optionalValue(model) });
      navigate(`/cells/${run.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not start the cell run.");
    } finally { setIsSubmitting(false); }
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-white">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-12">
        <div className="mb-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#202123] font-bold text-white shadow-sm">CC</span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#202123]">What would you like to build?</h1>
          <p className="mt-2 text-sm text-[#6e6e80]">Start an agent in an isolated workspace and review every change.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-black/15 bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)] focus-within:border-[#10a37f]/60">
          {showSetup && (
            <div className="grid gap-2 border-b border-black/10 p-2 pb-3 sm:grid-cols-[1fr_8rem_8rem]">
              <input className="setup-input" type="url" placeholder="Repository URL" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} />
              <input className="setup-input" placeholder="Branch" value={ref} onChange={(e) => setRef(e.target.value)} />
              <input className="setup-input" placeholder="Model" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
          )}
          <textarea
            className="min-h-28 w-full resize-none border-0 bg-transparent px-3 py-3 text-[15px] leading-6 outline-none placeholder:text-[#8e8ea0]"
            value={prompt} onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Code Cells to make a change, investigate a bug, or review your code…" required
          />
          {error && <p className="mx-3 mb-2 text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex items-center gap-2 px-1 pb-1">
            <button type="button" onClick={() => setShowSetup(!showSetup)} className="flex items-center gap-2 rounded-lg border border-black/10 px-3 py-2 text-xs font-medium text-[#565869] hover:bg-[#f7f7f8]">
              <span aria-hidden>⌘</span> {repoUrl ? repoName(repoUrl) : "Connect repository"}
            </button>
            {ref && <span className="rounded-lg bg-[#ececf1] px-2.5 py-2 text-xs text-[#6e6e80]">{ref}</span>}
            <button type="submit" disabled={isSubmitting || !prompt.trim()} className="ml-auto grid size-9 place-items-center rounded-lg bg-[#10a37f] text-lg text-white transition hover:bg-[#0d8f70] disabled:bg-[#d9d9e3]" aria-label="Start task">
              {isSubmitting ? <span className="text-xs">•••</span> : "↑"}
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {suggestions.map((item) => <button key={item} type="button" onClick={() => setPrompt(`${item}: `)} className="rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs text-[#6e6e80] hover:bg-[#f7f7f8]">{item}</button>)}
        </div>
      </div>
      <p className="pb-5 text-center text-[11px] text-[#8e8ea0]">Changes run in a disposable workspace. You approve what gets merged.</p>
    </div>
  );
}

function optionalValue(value: string) { const trimmed = value.trim(); return trimmed || undefined; }
function repoName(url: string) { return url.replace(/\/$/, "").split("/").pop()?.replace(/\.git$/, "") || "Repository"; }
