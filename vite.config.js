import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "0.0.0.0", port: 4747, strictPort: true },
  preview: { host: "0.0.0.0", port: 4747, strictPort: true },
});
