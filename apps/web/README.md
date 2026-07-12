# Web App

The web app is the responsive browser UI for Code Cells.

It should work well on phone, tablet, and desktop. A user should be able to sign in, start a cell run, close the browser or let a phone sleep, and return later to a stable run page with the latest status, logs, and result.

## Chosen tech stack

Use a static React app built with Vite and TypeScript.

- **React** for the interactive browser UI.
- **Vite** for fast local development and a simple static production build.
- **TypeScript** for shared API contracts and safer UI state handling.
- **React Router** for routes such as `/` and `/cells/:id`.
- **Tailwind CSS** for mobile-first responsive styling.
- **Plain `fetch` and simple polling first** for API calls and run updates.

The app is "static" only in the deployment sense: Cloudflare can serve prebuilt HTML, CSS, and JavaScript assets. After loading, the app fetches dynamic cell data from the control-plane API and can render rich interactive views such as logs, timelines, markdown summaries, file lists, and code diffs.

Do not start with Next.js or SSR for the MVP. The initial product is an authenticated app shell that talks to the Worker API, so SSR adds deployment and runtime complexity without solving a current requirement.

Libraries to consider after the lifecycle works:

- **TanStack Query** for more robust polling, caching, and request state.
- **react-markdown** for rendering agent summaries.
- **Shiki** for syntax-highlighted code blocks.
- **diff2html** or a React diff viewer for unified or side-by-side diffs.
- **TanStack Virtual** for very large logs or event lists.
- **xterm.js** if logs need a terminal-like display.

## Responsibilities

- Provide a mobile-friendly cell creation form.
- Accept a public Git repository URL and task prompt.
- Submit runs to the control-plane API.
- Show a stable cell run page, eventually at a route like `/cells/:id`.
- Poll status and events for the MVP.
- Display logs, errors, final result, and cleanup state clearly.

## MVP shape

Start simple and product-focused:

- Home page with repo URL, prompt, and Run button.
- Cell run page with status, event log, and final result.
- Polling instead of SSE/WebSockets until the lifecycle works.
- Responsive layout from the beginning, even if the visual design is minimal.

## Local development

This directory is a standalone Vite app.

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

By default, the Vite dev server proxies `/api` and `/health` requests to `http://localhost:8787`, which is the usual local Cloudflare Worker port. Set `VITE_CONTROL_PLANE_URL` when the control-plane dev server is running elsewhere:

```sh
VITE_CONTROL_PLANE_URL=http://localhost:3000 npm run dev
```

For deployed or separately hosted APIs, set `VITE_API_BASE_URL` so browser requests go directly to that origin instead of the current web origin.

## Mock model runs

The UI can exercise the complete run lifecycle without a control plane, runner, or model API. Start it with:

```sh
VITE_MOCK_API=true npm run dev
```

Mock runs are kept in browser local storage, so their run pages survive reloads. They progress from queued to provisioning to running and finish after about six seconds. Runs succeed by default; include `[mock:failure]` or `[mock:timeout]` anywhere in the task prompt to test those terminal states.
