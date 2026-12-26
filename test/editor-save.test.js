const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../assets/js/drafts.js'), 'utf8');

// Exercise the browser's actual draft queue without a database or a real clock.
async function editor(save) {
  const fields = new Map();
  function byId(id) {
    if (!fields.has(id)) fields.set(id, { value: '', dataset: {}, addEventListener() {} });
    return fields.get(id);
  }
  byId('templateSelector').value = 'template1';
  const loaded = Promise.withResolvers();
  const context = vm.createContext({
    byId, builder: byId('portfolio-form'), window: byId('window'),
    sections: {}, entryValues() {}, setTimeout() {}, clearTimeout() {},
    offerDesign: loaded.resolve, clearDesignLink() {},
    fetch: async (url, options) => {
      if (!options) return { ok: true, json: async () => ({ owner: 'alice', draft: null }) };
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
    save: context.saveDraft,
    flush: context.flushDraft,
    status: byId('draft-status'),
    button: byId('save-draft'),
  };
}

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
