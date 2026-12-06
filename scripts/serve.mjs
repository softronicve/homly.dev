import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../dist/', import.meta.url);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.ts': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
};

export async function openServer(port = 0) {
  const headerFile = await readFile(new URL('_headers', root), 'utf8');
  const headers = Object.fromEntries([...headerFile.matchAll(/^ {2}([^:]+): (.+)$/gm)].map(([, key, value]) => [key, value]));
  const server = createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
      return;
    }
    let path = '';
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch { /* se sirve la página 404 */ }
    const allowed = /^\/(?:[A-Za-z0-9_./-]+)?$/.test(path) &&
      !path.split('/').some((part) => part.startsWith('.'));
    const route = path.replace(/\/+$/, '');
    const target = route && extname(route) ? route : (route ? route + '.html' : '/index.html');
    let file = new URL(allowed ? target.slice(1) : '404.html', root);
    let status = allowed && target !== '/404.html' ? 200 : 404;
    const exists = await stat(file).then((info) => info.isFile(), () => false);
    if (!exists) {
      file = new URL('404.html', root);
      status = 404;
    }
    try {
      const bytes = await readFile(file);
      response.writeHead(status, {
        ...headers, 'Content-Type': types[extname(file.pathname)] ?? 'application/octet-stream',
        'Content-Length': bytes.length,
      }).end(request.method === 'HEAD' ? undefined : bytes);
    } catch {
      response.writeHead(500, headers).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await openServer(Number(process.env.PORT ?? 8080));
  console.log('http://127.0.0.1:' + server.address().port);
}
