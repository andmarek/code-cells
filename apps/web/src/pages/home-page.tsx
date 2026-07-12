import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";

import { createCellRun } from "../api";

const examplePrompt = "Update the README with setup instructions, run the tests, and summarize the changes.";

export function HomePage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [ref, setRef] = useState("");
  const [model, setModel] = useState("");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!prompt.trim()) {
      setError("Describe what you want the agent to do.");
      return;
    }

    setIsSubmitting(true);

    try {
      const cellRun = await createCellRun({
        prompt: prompt.trim(),
        repoUrl: optionalValue(repoUrl),
        ref: optionalValue(ref),
        model: optionalValue(model),
      });

      navigate(`/cells/${cellRun.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not start the cell run.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-slate-950/30 sm:p-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">Remote Pi Cell</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
            Launch a coding agent in a disposable workspace.
          </h1>
          <p className="mt-5 text-base leading-7 text-slate-300 sm:text-lg">
            Point Code Cells at a public Git repository, describe the task, and return later to a stable run page
            with status, logs, and results.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm font-medium text-slate-200">Public Git repository URL</span>
            <input
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100 placeholder:text-slate-500 shadow-inner shadow-black/20 transition focus:border-cyan-300"
              inputMode="url"
              name="repoUrl"
              onChange={(event) => setRepoUrl(event.target.value)}
              placeholder="https://github.com/example/project.git"
              type="url"
              value={repoUrl}
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-slate-200">Branch, tag, or SHA</span>
              <input
                className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100 placeholder:text-slate-500 shadow-inner shadow-black/20 transition focus:border-cyan-300"
                name="ref"
                onChange={(event) => setRef(event.target.value)}
                placeholder="main"
                value={ref}
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-200">Model</span>
              <input
                className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100 placeholder:text-slate-500 shadow-inner shadow-black/20 transition focus:border-cyan-300"
                name="model"
                onChange={(event) => setModel(event.target.value)}
                placeholder="default"
                value={model}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-slate-200">Task prompt</span>
            <textarea
              className="mt-2 min-h-40 w-full resize-y rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100 placeholder:text-slate-500 shadow-inner shadow-black/20 transition focus:border-cyan-300"
              name="prompt"
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={examplePrompt}
              required
              value={prompt}
            />
          </label>

          {error ? (
            <div className="rounded-2xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100" role="alert">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              className="inline-flex items-center justify-center rounded-2xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 shadow-lg shadow-cyan-300/20 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Starting cell…" : "Start cell run"}
            </button>
            <p className="text-sm text-slate-400">The browser can close after submission; the run page is reloadable.</p>
          </div>
        </form>
      </section>

      <aside className="rounded-[2rem] border border-white/10 bg-slate-900/80 p-6">
        <h2 className="text-lg font-bold text-white">MVP flow</h2>
        <ol className="mt-5 space-y-4 text-sm leading-6 text-slate-300">
          <li className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cyan-300 font-bold text-slate-950">1</span>
            Submit a public repository and task to the control-plane API.
          </li>
          <li className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cyan-300 font-bold text-slate-950">2</span>
            Queue a disposable remote workspace for the runner backend.
          </li>
          <li className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cyan-300 font-bold text-slate-950">3</span>
            Poll for status, logs, errors, and the final result.
          </li>
        </ol>
      </aside>
    </div>
  );
}

function optionalValue(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
