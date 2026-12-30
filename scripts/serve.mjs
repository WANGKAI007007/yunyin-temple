// Local development only. Limit the server to a snapshot of the web/ tree.
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('../web/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};
export async function publicFiles() {
  const files = new Map();
  async function walk(dir, prefix) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
      const file = join(dir, entry.name),
        key = prefix + entry.name;
      if (entry.isDirectory()) await walk(file, key + '/');
      else if (entry.isFile() && types[extname(key)]) files.set(key, file);
    }
  }
  await walk(root, '');
  return files;
}
export async function makeServer() {
  const files = await publicFiles();
  return createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort;
    const fail = (code) => {
      res.writeHead(code);
      res.end();
    };
    if (![host, 'localhost:' + req.socket.localPort].includes(req.headers.host)) return fail(403);
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
    const pathname = req.url.split('?')[0];
    const key = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!files.has(key)) return fail(404);
    try {
      const data = await readFile(files.get(key));
      res.writeHead(200, {
        'Content-Type': types[extname(key)],
        'Content-Length': data.byteLength,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
      });
      res.end(req.method === 'GET' ? data : undefined);
    } catch {
      fail(404);
    }
  });
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.PORT || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
  const server = await makeServer();
  server.on('error', (err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () =>
    console.log('云隐寺 · Yunyin Temple   http://127.0.0.1:' + port + '/   Ctrl+C to stop')
  );
}
