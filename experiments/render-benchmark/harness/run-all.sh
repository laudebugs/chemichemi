#!/usr/bin/env bash
# Builds and measures every app in turn. Run from experiments/render-benchmark.
set -euo pipefail
cd "$(dirname "$0")/.."

apps=(astro-vanilla astro-preact marko qwik1 qwik)
port=8910

for app in "${apps[@]}"; do
  (cd "apps/$app" && npm run build >/dev/null 2>&1)
  node harness/measure.mjs "$app" "$port" >/dev/null
  echo "measured $app"
  port=$((port + 1))
done

# The baseline returns the Astro no-framework page as a constant string.
(cd apps/baseline && node build.mjs ../../tmp/astro-vanilla.html)
node harness/measure.mjs baseline "$port" >/dev/null
echo "measured baseline"
