// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

export default defineConfig({
  // Render every page on demand in the Worker; nothing is prerendered.
  output: 'server',
  adapter: cloudflare(),
  integrations: [preact()],
  // The page keeps no per-visitor state, so skip the KV-backed sessions the adapter enables by default.
  session: false,
});
