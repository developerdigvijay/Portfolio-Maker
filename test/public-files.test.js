const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const publicFiles = require('../public-files');

test('public files are limited to named pages, assets and templates', async t => {
  const app = express();
  app.use(publicFiles);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;

  for (const route of [
    '/', '/index.html', '/forgot.html', '/reset.html', '/profile.html', '/terms.html',
    '/assets/css/style.css', '/assets/js/script.js', '/assets/js/navbar.js',
    '/assets/images/logo.png', '/templates/template1.html',
    '/templates/template2.html', '/templates/template3.html',
  ]) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, route);
    assert.ok((await response.arrayBuffer()).byteLength > 0, route);
  }

  // The public router alone must never serve pages that have dedicated guards.
  for (const route of [
    '/form.html', '/login.html', '/register.html',
    '/server.js', '/recovery.js', '/public-files.js', '/package.json',
    '/package-lock.json', '/README.md', '/test/recovery.test.js',
    '/node_modules/express/package.json', '/.env', '/.git/config',
  ]) {
    const response = await fetch(base + route);
    assert.equal(response.status, 404, route);
    await response.body.cancel();
  }
});
