const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const editor = vm.createContext({ sections: {} });
vm.runInContext(fs.readFileSync(require.resolve('../assets/js/entries.js'), 'utf8'), editor);

function entry(withDates) {
  const fields = Array.from({ length: withDates ? 5 : 4 }, (_, index) => ({
    hasAttribute: name => withDates && name === 'data-end-month' && index === 3,
  }));
  const checkbox = {};
  return {
    fields, checkbox,
    querySelectorAll(selector) {
      assert.equal(selector, '.form-control');
      return fields;
    },
    querySelector(selector) {
      assert.equal(selector, '.ongoing');
      return checkbox;
    },
  };
}

test('ongoing, completed and unspecified end months round-trip in the same five fields', () => {
  const row = entry(true);
  for (const end of ['Present', '2025-10', '']) {
    const values = ['Developer', 'Studio', '2024-01', end, 'Built websites'];
    editor.setEntryValues(row, values);
    assert.equal(row.checkbox.checked, end === 'Present');
    assert.equal(row.fields[3].disabled, end === 'Present');
    assert.equal(row.fields[3].value, end === 'Present' ? '' : end);
    assert.deepEqual([...editor.entryValues(row)], values);
  }
});

test('marking an entry ongoing keeps the previous month in the editor only', () => {
  const row = entry(true);
  const values = ['Degree', 'University', '2022-07', '2026-05', 'Coursework'];
  editor.setEntryValues(row, values);
  row.fields[3].disabled = true;
  assert.deepEqual([...editor.entryValues(row)], values.with(3, 'Present'));
  row.fields[3].disabled = false;
  assert.deepEqual([...editor.entryValues(row)], values);
});

test('a description containing Present is ordinary text in a four-field entry', () => {
  const row = entry(false);
  const values = ['Project', '', 'CSS', 'Present'];
  editor.setEntryValues(row, values);
  assert.deepEqual([...editor.entryValues(row)], values);
});
