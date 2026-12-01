// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { dataDir } from "./src/lib/paths.mjs";
import { cvcraftDev } from "./core/dev-api.mjs";

const root = dirname(fileURLToPath(import.meta.url));

// The editor, the send preview and React exist only in `astro dev`. Added here
// rather than in src/pages so a build never sees them: no pages, no editor
// code and no React runtime in dist/.
function devOnly() {
  return {
    name: "cvcraft-dev-only",
    hooks: {
      "astro:config:setup": ({ command, injectRoute, updateConfig }) => {
        if (command !== "dev") return;
        updateConfig({ integrations: [react()] });
        injectRoute({ pattern: "/editor", entrypoint: "./src/dev-pages/editor.astro" });
        injectRoute({ pattern: "/preview/[audience]/[profile]/[variant]", entrypoint: "./src/dev-pages/preview.astro" });
      },
    },
  };
}

export default defineConfig({
  site: "https://yorthehunter.github.io",
  base: "/cvcraft",
  trailingSlash: "always",
  build: { format: "directory" },
  // Published pages ship no JS: React and the editor load only in `astro dev`.
  integrations: [devOnly()],
  // Dev only: data reload and the editor's API (core/dev-api.mjs).
  vite: { plugins: [cvcraftDev({ root, dataDir })] },
});
