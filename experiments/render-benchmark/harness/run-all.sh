#!/usr/bin/env bash
# Builds and measures every app in turn. Run from experiments/render-benchmark.
# Each app gets a full run, a second load-only run, and a baseline run that serves
# the app's own captured HTML as a constant.
set -euo pipefail
cd "$(dirname "$0")/.."

apps=(astro-vanilla astro-preact marko qwik1 qwik)
port=8930

for app in "${apps[@]}"; do
  (cd "apps/$app" && npm run build >/dev/null 2>&1)
  node harness/measure.mjs "$app" "$port" >/dev/null
  node harness/measure.mjs "$app" "$((port + 1))" --load-only --out="$app.repeat" >/dev/null
  echo "measured $app"
  port=$((port + 2))
done

(cd apps/baseline && node build.mjs)
for app in "${apps[@]}"; do
  node harness/measure.mjs baseline "$port" --page="$app" --load-only --out="baseline.$app" >/dev/null
  echo "measured baseline for $app"
  port=$((port + 1))
done
