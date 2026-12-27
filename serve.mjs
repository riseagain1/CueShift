#!/usr/bin/env node
// Local preview only. The browser opens user files directly. No upload routes.
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const host = '127.0.0.1';
const site = 'https://muyanlabs.com';
const assets = new Map([
  'web/index.html', 'web/editor.css', 'web/editor.js', 'web/icons.js',
  'web/language.js', 'web/timeline.js',
  'src/cue-engine.mjs', 'src/cue-session.mjs', 'src/cue-media.mjs'
].map(path => ['/' + path, new URL(path, import.meta.url)]));
const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "media-src 'self' blob:", "img-src 'self' blob: data:", "connect-src 'self' blob:",
  "frame-ancestors 'none'", "base-uri 'none'", "form-action 'none'"
].join('; ');

async function serve(req, res) {
  const finish = (status, headers = {}, body) => res.writeHead(status, headers).end(body);
  const redirect = location => finish(302, { location });
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', policy);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const port = req.socket.localPort;
  if (![`${host}:${port}`, `localhost:${port}`].includes(req.headers.host)) return finish(403);
  if (!['GET', 'HEAD'].includes(req.method)) return finish(405, { allow: 'GET, HEAD' });
  if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.includes('\\')) return finish(400);

  const url = new URL(req.url, 'http://' + host);
  let path = url.pathname;
  if (['/', '/web', '/web/', '/web/index.html'].includes(path)) {
    const lang = url.searchParams.get('lang');
    const locale = ['zh', 'hk', 'en'].includes(lang) ? 'lang=' + lang : '';
    if (url.searchParams.get('demo') === 'film') {
      const prefix = lang === 'en' || lang === 'hk' ? '/' + lang : '';
      return redirect(site + prefix + '/products/muyan/#cueshift');
    }
    if (!path.startsWith('/web/')) return redirect('/web/' + (locale ? '?' + locale : ''));
    path = '/web/index.html';
  }
  if (['/products/muyan/', '/hk/products/muyan/', '/en/products/muyan/'].includes(path)) {
    return redirect(site + path + '#cueshift');
  }
  const file = assets.get(path);
  if (!file) return finish(404);
  const mime = path.endsWith('.html') ? 'text/html' :
    path.endsWith('.css') ? 'text/css' : 'text/javascript';
  try {
    const data = await readFile(file);
    return finish(200, { 'Content-Type': mime + '; charset=utf-8', 'Content-Length': data.length }, data);
  } catch {
    return finish(500);
  }
}

export async function startServer(port = 4173) {
  if (!/^\d{1,5}$/.test(String(port)) || Number(port) > 65535) {
    throw new Error('Usage: node serve.mjs [0–65535]');
  }
  const server = createServer((req, res) => {
    serve(req, res).catch(() => { if (!res.headersSent) res.writeHead(400); res.end(); });
  });
  server.listen(Number(port), host);
  await once(server, 'listening');
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const server = await startServer(process.argv[2]);
    console.log(`CueShift 2.0  http://${host}:${server.address().port}/web/`);
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? 'Port in use. Try node serve.mjs 0' : error.message);
    process.exitCode = 1;
  }
}
