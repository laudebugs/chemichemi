// Captures one rendered page as a constant, so the Worker does no rendering.
// Subtracting this app's CPU per request from another app's isolates the render cost
// from HTTP handling in workerd and Wrangler's local proxy.
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2] ?? new URL('./page.html', import.meta.url).pathname;
const html = readFileSync(source, 'utf8');
writeFileSync(new URL('./src/page.js', import.meta.url), `export default ${JSON.stringify(html)};\n`);
