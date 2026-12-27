const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { MemoryStore } = require('express-session');
const { createApp } = require('../app');

test('readiness reflects database availability without opening sessions or sharing settings', async t => {
  let ready = false;
  const app = createApp({
    User: {}, sessionSecret: 'test'.repeat(10), store: new MemoryStore(), isReady: () => ready,
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  for (ready of [false, true]) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/healthz');
    assert.equal(response.status, ready ? 200 : 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.has('set-cookie'), false);
    assert.deepEqual(await response.json(), { ready });
  }
});

test('guest redirect, profile edits, password change, logout, login and deletion', async t => {
  let account;
  const User = {
    create(data) { return account = { ...data, _id: 'test-user' }; },
    findOne({ email }) { return account?.email === email ? account : null; },
    findById(id) { return account?._id === id ? account : null; },
    updateOne(query, update) {
      assert.equal(query._id, account._id);
      if (query.password) assert.equal(query.password, account.password);
      Object.assign(account, update.$set);
      for (const key in update.$unset) delete account[key];
      return { matchedCount: 1 };
    },
    deleteOne({ _id }) {
      assert.equal(_id, account._id);
      account = null;
    },
  };
  const app = createApp({ User, sessionSecret: 'test'.repeat(10), store: new MemoryStore() });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  let cookie = '';
  async function request(route, body, method = body ? 'POST' : 'GET') {
    const response = await fetch(base + route, {
      method, redirect: 'manual', headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return response;
  }
  assert.equal((await request('/form.html')).headers.get('location'), '/login.html');
  assert.equal((await request('/form.html?start=1')).headers.get('location'), '/register.html');
  assert.equal((await request('/api/profile', {}, 'PATCH')).status, 401);
  const email = 'member@example.com';
  const password = 'original-password';
  assert.equal((await request('/api/register', { name: 'Member', email, password })).status, 200);
  const sessionCookie = cookie;
  assert.equal((await request('/api/login', { email, password })).status, 200);
  assert.notEqual(cookie, sessionCookie);
  const page = await request('/form.html');
  assert.equal(page.status, 200);
  assert.equal((await request('/form.html?start=1')).status, 200);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(page.headers.get('x-powered-by'), null);
  const blocked = await fetch(base + '/api/logout', {
    method: 'POST', headers: { cookie, Origin: 'https://other.example.org' },
  });
  assert.equal(blocked.status, 403);
  assert.equal((await request('/form.html')).status, 200);
  assert.equal((await request('/login.html')).headers.get('location'), '/index.html');
  assert.equal((await request('/api/profile', { name: 'New name' }, 'PATCH')).status, 200);
  assert.equal((await (await request('/api/user')).json()).name, 'New name');
  const change = current => request('/api/change-password', { current, password: 'new-password' });
  assert.equal((await change('incorrect')).status, 400);
  assert.equal((await change(password)).status, 200);
  assert.equal((await request('/api/logout', {})).status, 200);
  assert.equal((await request('/api/login', { email, password })).status, 400);
  assert.equal((await request('/api/login', { email, password: 'new-password' })).status, 200);
  assert.equal((await request('/api/delete-account', undefined, 'DELETE')).status, 200);
  assert.equal(account, null);
  assert.equal((await request('/form.html')).headers.get('location'), '/login.html');
});

test('static assets skip session reads and HTTPS deployment issues a secure cookie', async t => {
  const store = new MemoryStore();
  let reads = 0;
  const get = store.get.bind(store);
  store.get = (...args) => { reads++; return get(...args); };
  const app = createApp({
    User: { findOne: () => null, create: data => ({ ...data, _id: 'member' }) },
    store, sessionSecret: 'test'.repeat(10), secureCookies: true, trustProxy: true,
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const result = await fetch(base + '/api/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-Proto': 'https' },
    body: JSON.stringify({ name: 'Avery', email: 'avery@example.org', password: 'test-password' }),
  });
  const cookie = result.headers.get('set-cookie');
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; HttpOnly/);
  const asset = await fetch(base + '/assets/images/logo.png', { headers: { cookie: cookie.split(';')[0] } });
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('cache-control'), /max-age=86400/);
  assert.equal(reads, 0);
});
