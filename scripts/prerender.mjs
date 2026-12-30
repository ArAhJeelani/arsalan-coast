// Writes the server-rendered page into dist/index.html, so the first paint needs no JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const { render } = await import(pathToFileURL(path.join(root, '.ssr', 'entry-server.js')).href);
const file = path.join(root, 'dist', 'index.html');
const html = await readFile(file, 'utf8');
if (!html.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> placeholder');
await writeFile(file, html.replace('<!--app-->', () => render()));
await rm(path.join(root, '.ssr'), { recursive: true, force: true });
console.log('Prerendered dist/index.html');
