// Captures each app's rendered page as a constant, so the Worker does no rendering.
// Subtracting the baseline's CPU per request for the same bytes isolates an app's render
// cost from HTTP handling in workerd and Wrangler's local proxy.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const captured = new URL('../../tmp/', import.meta.url);
const pages = {};
for (const file of readdirSync(captured)) {
  if (file.endsWith('.html') && file !== 'baseline.html') pages[file.replace('.html', '')] = readFileSync(new URL(file, captured), 'utf8');
}
writeFileSync(new URL('./src/pages.js', import.meta.url), `export default ${JSON.stringify(pages)};\n`);
