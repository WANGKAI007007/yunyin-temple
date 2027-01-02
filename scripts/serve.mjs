// Serve web/, optional individual profiles and the shared sitting room.
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { isIPv4 } from 'node:net';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSittingRoom, maxMessageBytes, sittingPath } from './room.mjs';
const root = fileURLToPath(new URL('../web/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.otf':'font/otf',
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
function localAddress(ip) {
  if (!ip) return '127.0.0.1';
  const privateIp = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
  // listen() checks whether the machine owns this address.
  if (!isIPv4(ip) || !privateIp.test(ip)) {
    throw Error('TEMPLE_LAN must name this machine’s private IPv4 address');
  }
  return ip;
}

async function serveRoom(req, res, room) {
  const headers = new Headers();
  for (const name of ['origin', 'sec-fetch-site', 'content-type', 'content-length']) {
    if (req.headers[name] !== undefined) headers.set(name, req.headers[name]);
  }
  let body;
  if (req.method === 'POST') {
    const chunks = [];
    let size = 0;
    // Reject oversized data before constructing a Fetch Request on the Node side.
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > maxMessageBytes) {
        req.resume();
        res.writeHead(413, { 'Cache-Control': 'no-store', Connection: 'close' });
        return res.end();
      }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
  }
  const request = new Request('http://' + req.headers.host + req.url, {
    method: req.method,
    headers,
    body,
  });
  const response = await room(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

export async function makeServer({ lan, publicOrigin, accountDir, clock } = {}) {
  const address = localAddress(lan);
  let publicHost;
  if (publicOrigin) {
    const url = new URL(publicOrigin);
    if (lan || url.protocol !== 'https:' || ![url.origin, url.origin + '/'].includes(publicOrigin)) {
      throw Error('TEMPLE_ORIGIN requires an HTTPS origin and a loopback listener');
    }
    publicOrigin = url.origin;
    publicHost = url.host;
  }
  const files = await publicFiles();
  const room = createSittingRoom({ publicOrigin });
  const { createIdentity } = await import('./identity.mjs');
  const accounts = createIdentity({ directory: accountDir, publicOrigin, clock });
  const server = createServer({ requestTimeout: 15_000 }, async (req, res) => {
    const port = req.socket.localPort;
    const suffix = port === 80 ? '' : ':' + port;
    const hosts = [address + suffix];
    if (address === '127.0.0.1') hosts.push('localhost' + suffix);
    const fail = (code) => {
      res.writeHead(code);
      res.end();
    };
    if (publicHost ? req.headers.host !== publicHost : !hosts.includes(req.headers.host)) return fail(403);
    const pathname = req.url.split('?')[0];
    if (pathname === sittingPath) {
      if (!['GET', 'POST'].includes(req.method)) return fail(405);
      try {
        return await serveRoom(req, res, room);
      } catch {
        if (!res.headersSent) fail(400);
        else res.end();
        return;
      }
    }
    if (pathname.startsWith('/api/')) return accounts.handle(req, res);
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
    const key = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!files.has(key)) return fail(404);
    try {
      const raw = await readFile(files.get(key));
      // A plain static export advertises neither of these services.
      const data =
        key === 'index.html'
          ? Buffer.from(raw.toString('utf8').replace('<html ', '<html data-sitting-room data-identity '))
          : raw;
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
  server.once('close', accounts.close);
  return server;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.PORT || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
  const lan = process.env.TEMPLE_LAN;
  const publicOrigin = process.env.TEMPLE_ORIGIN;
  const server = await makeServer({ lan, publicOrigin, accountDir: process.env.TEMPLE_ACCOUNT_DIR });
  const address = lan || '127.0.0.1';
  server.on('error', (err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
  const site = publicOrigin || 'http://' + address + ':' + port + '/';
  server.listen(port, address, () => console.log('云隐寺 · Yunyin Temple   ' + site + '   Ctrl+C to stop'));
}
