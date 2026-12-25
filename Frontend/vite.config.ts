import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts.
    server: { entry: "server" },
  },

  vite: {
    server: {
      allowedHosts: ["employer-proud-removing.ngrok-free.dev"],
      proxy: {
           "/api": {
           target: "http://127.0.0.1:80",   
           changeOrigin: true,
           },
           },
    },
  },
});