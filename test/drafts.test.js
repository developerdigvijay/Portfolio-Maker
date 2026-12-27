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
    updateOne({ _id, draftRevision }, update) {
      const record = records.get(_id);
      const revision = record.draftRevision ?? null;
      if (!(draftRevision.$in || [draftRevision]).includes(revision)) return { matchedCount: 0 };
      record.draftRevision = (revision ?? 0) + update.$inc.draftRevision;
      if (update.$set) Object.assign(record, update.$set);
      else delete record.draft;
      return { matchedCount: 1 };
    },
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/api/draft';
  const save = (draft, revision) => fetch(url, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ owner: 'alice', draft, revision }),
  });
  assert.equal((await fetch(url)).status, 401);
  account = 'alice';
  assert.equal((await save({}, 0)).status, 400);
  const draft = {
    fullName: 'Alice', email: '', address: '', phone: '', linkedin: '', github: '',
    about: '', skills: '', photo: '', templateSelector: 'template2',
    project: [['Example', '', '', '']], certification: [['', '', '', '']],
    education: [['', '', '', '', '']], experience: [['', '', '', '', '']],
  };
  assert.equal((await (await fetch(url)).json()).revision, 0);
  assert.equal((await save(draft)).status, 400);
  assert.equal((await save(draft, -1)).status, 400);
  assert.equal((await save({ ...draft, palette: 'Unknown' }, 0)).status, 400);
  for (const options of [{ font: 'bad' }, { order: ['about'] }, { hiddenSections: ['skills', 'skills'] },
    { hiddenSections: ['other'] }]) {
    assert.equal((await save({ ...draft, ...options }, 0)).status, 400);
  }
  assert.equal((await save(draft, 0)).status, 204);
  const stale = await save(null, 0);
  assert.equal(stale.status, 409);
  assert.deepEqual(await stale.json(), { owner: 'alice', revision: 1, draft });
  assert.deepEqual((await (await fetch(url)).json()).draft, draft);
  account = 'bob';
  assert.equal((await (await fetch(url)).json()).draft, null);
  assert.equal((await save(null)).status, 401);
  account = 'alice';
  assert.equal((await save(null, 1)).status, 204);
  assert.equal((await save(draft, 1)).status, 409);
  assert.equal((await (await fetch(url)).json()).revision, 2);
  assert.equal((await (await fetch(url)).json()).draft, null);
  const writes = await Promise.all([save(draft, 2), save({ ...draft, fullName: 'Other tab' }, 2)]);
  assert.deepEqual(writes.map(response => response.status).sort(), [204, 409]);
  assert.equal((await (await fetch(url)).json()).revision, 3);
  const themed = { ...draft, palette: 'Forest', font: 'Mono', hiddenSections: ['skills'],
    order: ['experience', 'projects', 'skills', 'education', 'about', 'certifications'] };
  assert.equal((await save(themed, 3)).status, 204);
  assert.deepEqual((await (await fetch(url)).json()).draft, themed);
});
