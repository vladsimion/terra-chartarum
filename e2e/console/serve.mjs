/**
 * Serves admin/dist for the console suite with the headers of its `_headers`
 * file. `astro preview` ignores that file, and the content security policy is
 * part of what the suite proves: the page holds a token.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import process from 'node:process';

const DIST = resolve(import.meta.dirname, '../../admin/dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
const headers = (await readFile(resolve(DIST, '_headers'), 'utf8'))
  .split('\n')
  .filter((line) => /^\s+\S/.test(line))
  .map((line) => line.trim().match(/^([\w-]+): (.*)$/))
  .map(([, name, value]) => [name, value]);

createServer(async (request, response) => {
  const { pathname } = new globalThis.URL(request.url, 'http://localhost');
  const file = resolve(DIST, `.${pathname}${pathname.endsWith('/') ? 'index.html' : ''}`);
  for (const [name, value] of headers) response.setHeader(name, value);
  try {
    if (!file.startsWith(DIST + sep)) throw new Error('outside admin/dist');
    const body = await readFile(file);
    response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
    response.end(body);
  } catch {
    // As Cloudflare Pages does, once there is a 404.html.
    response.statusCode = 404;
    response.setHeader('Content-Type', TYPES['.html']);
    response.end(await readFile(resolve(DIST, '404.html')));
  }
}).listen(Number(process.argv[2]));
