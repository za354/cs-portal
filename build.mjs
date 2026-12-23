import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import { readFile, writeFile, mkdir, cp, readdir, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
if (existsSync('.env')) for (const line of readFileSync('.env', 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m) process.env[m[1]] ??= m[2];
}
const url = (process.env.SUPABASE_URL ?? '').replace(/\/$/, '');
const key = process.env.SUPABASE_ANON_KEY ?? '';
// Refuse to ship a secret key to browsers
const role = () => { try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role; } catch { return ''; } };
if (key.startsWith('sb_secret_') || role() === 'service_role') throw new Error('SUPABASE_ANON_KEY is a SECRET key. Use the anon / publishable key.');
if (!url || !key) console.warn('Warning: Supabase variables are not set; the site will only show the setup notice.');

await rm('dist', { recursive: true, force: true });
await mkdir('dist/assets', { recursive: true });
await build({
  entryPoints: ['src/main.tsx'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: 'dist/assets/app.js', jsx: 'automatic',
  define: { 'process.env.SUPABASE_URL': JSON.stringify(url), 'process.env.SUPABASE_ANON_KEY': JSON.stringify(key), 'process.env.NODE_ENV': '"production"' },
});

const files = (await readdir('src', { recursive: true })).filter((f) => f.endsWith('.tsx'));
const tokens = new Set();
for (const f of files) for (const c of (await readFile(path.join('src', f), 'utf8')).split(/[\s"'`<>{}=;,]+/)) if (c) tokens.add(c);
const compiler = await compile(await readFile('src/styles.css', 'utf8'), {
  base: process.cwd(),
  loadStylesheet: async (id) => { const p = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id); return { path: p, base: path.dirname(p), content: await readFile(p, 'utf8') }; },
});
await writeFile('dist/assets/app.css', compiler.build([...tokens]));
await cp('index.html', 'dist/index.html');
await cp('public', 'dist', { recursive: true });
console.log('Built dist/');
