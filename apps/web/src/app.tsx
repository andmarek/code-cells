import { Outlet } from "react-router";

import { AppShell } from "./components/app-shell";

export function App() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
