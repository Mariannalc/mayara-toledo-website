const { createServer } = require('node:http');
const { timingSafeEqual } = require('node:crypto');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { buildPreview } = require('./build');

const password = process.env.MAYARA_PREVIEW_PASSWORD;
if (!password) throw new Error('Set MAYARA_PREVIEW_PASSWORD before starting the local preview.');

const output = mkdtempSync(path.join(tmpdir(), 'mayara-local-preview-'));
process.on('exit', () => rmSync(output, { recursive: true, force: true }));
buildPreview(output);
const config = JSON.parse(readFileSync(path.join(output, 'vercel.json'), 'utf8'));
const routes = new Map(config.rewrites.map(({ source, destination }) => [source, destination]));
routes.set('/', '/index.html');
const redirects = new Map(config.redirects.map(({ source, destination }) => [source, destination]));
const types = {
  '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
};
const expected = Buffer.from('Basic ' + Buffer.from('preview:' + password).toString('base64'));
const port = Number(process.env.MAYARA_PREVIEW_PORT || 4173);

const server = createServer((req, res) => {
  for (const { key, value } of config.headers[0].headers) res.setHeader(key, value);
  const authorization = Buffer.from(req.headers.authorization || '');
  if (authorization.length !== expected.length || !timingSafeEqual(authorization, expected)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Mayara preview", charset="UTF-8"' });
    return res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  try {
    const route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (redirects.has(route)) {
      res.writeHead(307, { Location: redirects.get(route) });
      return res.end();
    }
    const destination = routes.get(route) || route;
    const directory = path.join(output, 'public');
    const file = path.resolve(directory, '.' + destination);
    const type = types[path.extname(file)];
    if (!type || !file.startsWith(directory + path.sep)) throw new Error('Invalid route');
    const body = readFileSync(file);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    return res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404);
    return res.end();
  }
});
server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${server.address().port}/`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
