const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../assets/js/drafts.js'), 'utf8');

// Exercise the browser's actual draft queue without a database or a real clock.
async function editor(save, draft = null) {
  const fields = new Map();
  function byId(id) {
    if (!fields.has(id)) fields.set(id, { value: '', dataset: {}, addEventListener() {} });
    return fields.get(id);
  }
  byId('templateSelector').value = 'template1';
  const loaded = Promise.withResolvers();
  const sections = { project: 'projects' };
  const replaceEntries = {
    project(rows) { byId('project-section').children = structuredClone(rows); },
  };
  replaceEntries.project([['', '', '', '']]);
  const context = vm.createContext({
    byId, builder: byId('portfolio-form'), window: byId('window'),
    layoutSettings: () => ({}), restoreLayout() {},
    sections, replaceEntries, generatePreview() {}, entryValues: row => row, setTimeout() {}, clearTimeout() {},
    offerDesign: loaded.resolve, clearDesignLink() {},
    fetch: async (url, options) => {
      if (!options) return { ok: true, json: async () => ({ owner: 'alice', draft, revision: 0 }) };
      return save(JSON.parse(options.body));
    },
  });
  vm.runInContext(source, context);
  await loaded.promise;
  return {
    edit(name) {
      byId('fullName').value = name;
      context.scheduleSave();
    },
    projects: byId('project-section').children,
    palette: byId('palette'),
    save: context.saveDraft,
    flush: context.flushDraft,
    status: byId('draft-status'),
    button: byId('save-draft'),
  };
}

test('a color choice alone is saved and switching back to Original clears an otherwise blank draft', async () => {
  const writes = [];
  const session = await editor(({ draft }) => {
    writes.push(draft);
    return { ok: true };
  });
  session.palette.value = 'Ocean';
  await session.save();
  assert.equal(writes[0].palette, 'Ocean');
  session.palette.value = '';
  await session.save();
  assert.equal(writes[1], null);
});

test('old drafts keep their original colors and newer drafts restore their saved palette', async () => {
  const draft = { templateSelector: 'template3', project: [['Site', '', '', '']] };
  const original = await editor(null, draft);
  assert.equal(original.palette.value, '');
  const themed = await editor(null, { ...draft, palette: 'Ember' });
  assert.equal(themed.palette.value, 'Ember');
});

test('leaving the editor waits for a slow save and then writes the latest edit', async () => {
  const first = Promise.withResolvers();
  const writes = [];
  const session = await editor(({ draft }) => {
    writes.push(draft.fullName);
    return writes.length === 1 ? first.promise : { ok: true };
  });
  session.edit('First');
  session.save();
  session.edit('Latest');
  const leaving = session.flush();
  assert.deepEqual(writes, ['First']);
  first.resolve({ ok: true });
  assert.equal(await leaving, true);
  assert.deepEqual(writes, ['First', 'Latest']);
  assert.equal(session.status.dataset.state, 'saved');
  assert.equal(await session.flush(), true);
  assert.equal(writes.length, 2);
});

test('a failed save blocks navigation and keeps the draft available for retry', async () => {
  const writes = [];
  const session = await editor(body => {
    writes.push(body);
    if (writes.length === 1) throw new Error('Connection lost');
    return { ok: true };
  });
  session.edit('Still here');
  assert.equal(await session.flush(), false);
  assert.equal(session.status.dataset.state, 'error');
  assert.equal(session.button.textContent, 'Retry');
  assert.equal(session.button.disabled, false);
  assert.equal(await session.flush(), true);
  assert.equal(writes[0].draft.fullName, 'Still here');
  assert.deepEqual(writes[1], writes[0]);
});

test('a conflict pauses writes and blocks navigation even after more local edits', async () => {
  let writes = 0;
  const session = await editor(() => {
    writes++;
    return { ok: false, status: 409, json: async () => ({ owner: 'alice', revision: 2, draft: null }) };
  });
  session.edit('Unsaved version');
  assert.equal(await session.flush(), false);
  session.edit('More changes');
  assert.equal(await session.flush(), false);
  assert.equal(session.button.textContent, 'Review');
  assert.equal(writes, 1);
});

test('retrying an already accepted write uses the saved revision without a conflict', async () => {
  const revisions = [];
  const session = await editor(({ draft, revision }) => {
    revisions.push(revision);
    if (revisions.length === 1) throw new Error('Response lost');
    if (revisions.length === 2) {
      return { status: 409, json: async () => ({ owner: 'alice', revision: 1, draft }) };
    }
    return { ok: true };
  });
  session.edit('Already saved');
  assert.equal(await session.flush(), false);
  assert.equal(await session.flush(), true);
  session.edit('Next edit');
  assert.equal(await session.flush(), true);
  assert.deepEqual(revisions, [0, 0, 1]);
});

test('restoring, reordering and removing projects preserves the remaining project details', async () => {
  const rows = [
    ['A', 'https://example.com/a', 'HTML', 'First project'],
    ['B', 'https://example.com/b', 'CSS', 'Second project'],
    ['C', 'https://example.com/c', 'JS', 'Third project'],
  ];
  const writes = [];
  const session = await editor(({ draft }) => {
    writes.push(draft.project);
    return { ok: true };
  }, { templateSelector: 'template2', project: rows });
  assert.deepEqual(session.projects, rows);
  assert.deepEqual(writes, []);
  session.projects.reverse();
  await session.save();
  session.projects.shift();
  await session.save();
  assert.deepEqual(writes, [[rows[2], rows[1], rows[0]], [rows[1], rows[0]]]);
});
