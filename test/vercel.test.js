const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { buildStatic } = require('../scripts/build-static');
const config = require('../vercel.json');

test('Vercel serves only the public files directly and routes protected pages through Express', t => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-cdn-'));
  t.after(() => fs.rmSync(output, { recursive: true, force: true }));
  buildStatic(output);
  assert.deepEqual(fs.readdirSync(output).sort(), [
    'assets', 'forgot.html', 'index.html', 'profile.html', 'reset.html', 'templates', 'terms.html',
  ]);
  for (const name of ['assets/js/home.js', 'templates/template1.html']) {
    assert.ok(fs.existsSync(path.join(output, name)));
  }
  for (const source of ['/form.html', '/login.html', '/register.html', '/healthz', '/api/:path*']) {
    assert.equal(config.rewrites.find(rule => rule.source === source)?.destination, '/api/backend');
  }
});

test('failed Vercel startup can retry and concurrent requests share one backend', async t => {
  const runtime = require('../runtime');
  const settings = require('../config');
  t.mock.method(settings, 'readConfig', () => ({}));
  t.mock.method(console, 'error', () => {});
  let attempts = 0;
  const connect = t.mock.method(runtime, 'connectApp', async (_, options) => {
    assert.equal(options.vercel, true);
    assert.equal(typeof options.waitUntil, 'function');
    if (++attempts === 1) throw new Error('private configuration');
    return { app: (req, res) => res.end(req.url) };
  });
  const server = http.createServer(require('../api/backend'));
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const first = await fetch(base + '/healthz');
  assert.equal(first.status, 503);
  assert.equal(first.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await first.text(), /private configuration/);
  const routes = ['/healthz', '/api/user', '/form.html?start=1'];
  const responses = await Promise.all(routes.map(async route => (await fetch(base + route)).text()));
  assert.deepEqual(responses, routes);
  assert.equal(connect.mock.callCount(), 2);
});
