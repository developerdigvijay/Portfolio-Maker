const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const bcrypt = require('bcryptjs');
const { installRecovery, recoveryMail } = require('../recovery');

// Exercise the real HTTP routes without contacting MongoDB or sending email.
async function fixture(t, configured = true, waitUntil) {
  const user = { email: 'sample@example.com' };
  const sent = [];
  const matches = query => user.resetTokenHash === query.resetTokenHash &&
    user.resetTokenExpiry > query.resetTokenExpiry.$gt;
  const User = {
    async findOneAndUpdate(query, update) {
      if (query.email !== user.email) return null;
      if (user.resetTokenHash && user.resetTokenExpiry > query.$or[1].resetTokenExpiry.$lte) return null;
      return Object.assign(user, update.$set);
    },
    async exists(query) { return matches(query); },
    async updateOne(query, update) {
      if (!matches(query)) return { modifiedCount: 0 };
      Object.assign(user, update.$set);
      for (const key in update.$unset) delete user[key];
      return { modifiedCount: 1 };
    },
  };
  const app = express();
  app.use(express.json());
  installRecovery(app, User, configured ? (email, token) => sent.push({ email, token }) : null, waitUntil);
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  async function post(route, body) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  }
  return { user, sent, post };
}

test('mail uses a trusted HTTPS origin and keeps the token out of the query', async t => {
  const config = {
    APP_URL: 'https://portfolio.example.com',
    SMTP_URL: 'smtps://smtp.example.com',
    MAIL_FROM: 'accounts@example.com',
  };
  t.mock.method(require('nodemailer'), 'createTransport', () => ({
    sendMail: message => message,
  }));
  const token = 'a'.repeat(64);
  const message = await recoveryMail(config)('sample@example.com', token);
  assert.equal(message.to.address, 'sample@example.com');
  assert.ok(message.text.includes(config.APP_URL + '/reset.html#token=' + token));
  assert.throws(() => recoveryMail({ ...config, APP_URL: 'http://portfolio.example.com' }));
});

test('no mail settings disables recovery without revealing a link', async t => {
  assert.equal(recoveryMail({}), null);
  const { user, post } = await fixture(t, false);
  assert.equal((await post('forgot', { email: user.email })).status, 503);
});

test('the function host tracks recovery work after the generic response', async t => {
  const tasks = [];
  const { user, post, sent } = await fixture(t, true, task => tasks.push(task));
  for (const email of [user.email, 'unknown@example.com']) {
    assert.deepEqual(await post('forgot', { email }), { status: 200, data: { success: true } });
  }
  assert.equal(tasks.length, 2);
  await Promise.all(tasks);
  assert.equal(sent.length, 1);
});

test('private response, send cooldown and single use under concurrent submissions', async t => {
  const { user, sent, post } = await fixture(t);
  const known = await post('forgot', { email: user.email });
  assert.deepEqual(known, { status: 200, data: { success: true } });
  assert.deepEqual(await post('forgot', { email: 'unknown@example.com' }), known);
  await post('forgot', { email: user.email });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].email, user.email);
  const { token } = sent[0];
  assert.notEqual(user.resetTokenHash, token);
  const reset = () => post('reset', { token, password: 'sample-password' });
  const results = await Promise.all([reset(), reset()]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  assert.equal(await bcrypt.compare('sample-password', user.password), true);
  assert.equal(user.resetTokenHash, undefined);
  assert.equal((await reset()).status, 400);
});

test('invalid, outdated and expired tokens cannot change a password', async t => {
  const { user, sent, post } = await fixture(t);
  await post('forgot', { email: user.email });
  const password = 'sample-password';
  const { token } = sent[0];
  assert.equal((await post('reset', { token, password: 'short' })).status, 400);
  user.resetTokenExpiry = new Date(0);
  assert.equal((await post('reset', { token, password })).status, 400);
  await post('forgot', { email: user.email });
  assert.notEqual(sent[1].token, token);
  for (const value of [null, 'invalid', token]) {
    assert.equal((await post('reset', { token: value, password })).status, 400);
  }
  assert.equal(user.password, undefined);
});
