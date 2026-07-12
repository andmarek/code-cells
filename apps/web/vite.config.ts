import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const controlPlaneUrl = env.VITE_CONTROL_PLANE_URL || "http://localhost:8787";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api": {
          target: controlPlaneUrl,
          changeOrigin: true,
        },
        "/health": {
          target: controlPlaneUrl,
          changeOrigin: true,
        },
      },
    },
  };
});
