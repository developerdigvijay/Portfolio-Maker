const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { MemoryStore } = require('express-session');
const { createApp } = require('../app');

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
  assert.equal((await request('/api/profile', {}, 'PATCH')).status, 401);
  const email = 'member@example.com';
  const password = 'original-password';
  assert.equal((await request('/api/register', { name: 'Member', email, password })).status, 200);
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
