/**
 * Base Vite config from the Qwik 1 starter. `npm run build` uses
 * adapters/cloudflare-workers/vite.config.ts for the server build, which extends this file.
 */
import { defineConfig, type UserConfig } from "vite";
import { qwikVite } from "@builder.io/qwik/optimizer";
import { qwikCity } from "@builder.io/qwik-city/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig((): UserConfig => {
  return {
    plugins: [qwikCity(), qwikVite(), tsconfigPaths({ root: "." })],
  };
});
