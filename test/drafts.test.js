const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const { installDrafts } = require('../drafts');

test('drafts are private, can be reopened and are cleared by reset', async t => {
  const records = new Map([['alice', { _id: 'alice' }], ['bob', { _id: 'bob' }]]);
  const app = express();
  app.use(express.json());
  let account;
  app.use((req, res, next) => {
    req.session = { userId: account };
    next();
  });
  installDrafts(app, {
    findById: id => records.get(id),
    updateOne({ _id }, update) {
      if (update.$set) Object.assign(records.get(_id), update.$set);
      else delete records.get(_id).draft;
      return { matchedCount: 1 };
    },
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/draft';
  const save = draft => fetch(url, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ owner: 'alice', draft }),
  });
  assert.equal((await fetch(url)).status, 401);
  account = 'alice';
  assert.equal((await save({})).status, 400);
  const draft = {
    fullName: 'Alice', email: '', address: '', phone: '', linkedin: '', github: '',
    about: '', skills: '', photo: '', templateSelector: 'template2',
    project: [['Example', '', '', '']], certification: [['', '', '', '']],
    education: [['', '', '', '', '']], experience: [['', '', '', '', '']],
  };
  assert.equal((await save(draft)).status, 204);
  assert.deepEqual((await (await fetch(url)).json()).draft, draft);
  account = 'bob';
  assert.equal((await (await fetch(url)).json()).draft, null);
  assert.equal((await save(null)).status, 401);
  account = 'alice';
  assert.equal((await save(null)).status, 204);
  assert.equal((await (await fetch(url)).json()).draft, null);
});
