import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const cargoLock = readFileSync(
  path.resolve(__dirname, "wasm/Cargo.lock"),
  "utf8",
);
const boonVersion = cargoLock.match(
  /\[\[package\]\]\s+name = "boon-deadlock"\s+version = "([^"]+)"/,
)?.[1];

if (!boonVersion) {
  throw new Error("boon-deadlock version not found in wasm/Cargo.lock");
}

const modelDirectory = path.resolve(__dirname, "public/models/win-probability");
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const modelVersion = readJson(path.join(modelDirectory, "manifest.json")).model_version;
if (typeof modelVersion !== "string" || !modelVersion) {
  throw new Error("Win probability model version not found in bundled manifest");
}
const modelIndex = path.join(modelDirectory, "models.json");
const modelReleases: { path: string; version: string }[] = existsSync(modelIndex)
  ? readJson(modelIndex)
  : [{ path: "", version: modelVersion }];
if (
  !modelReleases.length ||
  modelReleases[0].path !== "" ||
  modelReleases[0].version !== modelVersion
)
  throw new Error("Win probability model index has no matching default release.");
for (const { path: relative, version } of modelReleases) {
  if (
    !["", "previous/"].includes(relative) ||
    readJson(path.join(modelDirectory, relative, "manifest.json")).model_version !== version
  )
    throw new Error("Win probability model index does not match its manifests.");
}

export default defineConfig({
  // Relative asset paths so the build works both at the GitHub Pages project
  // URL (username.github.io/deadlock-nyc/) and at the apex custom domain
  // (deadlock.nyc/) — neither needs a hardcoded base. Safe here because the app
  // is a single page with no client-side routing.
  base: "./",
  // The parse worker is a module worker (`new Worker(..., { type: "module" })`)
  // that code-splits the wasm-pack glue via dynamic import. Vite's default
  // worker format is IIFE, which can't code-split — emit ES instead.
  worker: { format: "es" },
  plugins: [react(), tailwindcss()],
  define: {
    __BOON_VERSION__: JSON.stringify(boonVersion),
    __WIN_PROBABILITY_MODEL_VERSION__: JSON.stringify(modelVersion),
    __WIN_PROBABILITY_MODEL_RELEASES__: JSON.stringify(modelReleases),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // wasm-pack --target web emits .wasm next to the JS glue; Vite serves it as-is.
  assetsInclude: ["**/*.wasm"],
});
