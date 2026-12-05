import { createRequire } from "node:module";
import { defineConfig } from "vite";

const require = createRequire(import.meta.url);

function inkBake() {
  const id = "\0virtual:ink-bake";
  return {
    name: "ink-bake",
    resolveId(source) {
      if (source === "virtual:ink-bake") return id;
    },
    load(source) {
      if (source !== id) return null;
      const studio = require("@shapeshift-labs/ink-studio");
      return studio.bundle({ format: "module", profile: "bake" }).replaceAll("require(", "globalThis.__inkRequire(");
    },
  };
}

export default defineConfig({
  plugins: [inkBake()],
  server: { host: "0.0.0.0", port: 4747, strictPort: true },
  preview: { host: "0.0.0.0", port: 4747, strictPort: true },
});
