const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const controls = { addEventListener() {}, querySelectorAll: () => [] };
const editor = vm.createContext({ builder: controls, byId: () => controls });
vm.runInContext(fs.readFileSync(require.resolve('../assets/js/validation.js'), 'utf8'), editor);

test('print checks distinguish incomplete dates and numbers from empty optional fields', () => {
  for (const type of ['month', 'number']) {
    const input = { type, value: '', validity: { badInput: true } };
    assert.ok(editor.fieldError(input));
    input.validity.badInput = false;
    assert.equal(editor.fieldError(input), '');
  }
});

test('the end month is checked against the current start month of its own entry', () => {
  const start = { valueAsNumber: 100 };
  const end = {
    type: 'month', value: '1978-04', valueAsNumber: 99, validity: {}, validationMessage: '',
    closest: () => ({ querySelectorAll: () => [start, end] }),
  };
  assert.match(editor.fieldError(end), /earlier/);
  end.disabled = true;
  assert.equal(editor.fieldError(end), '');
  end.disabled = false;
  for (const month of [98, 99, NaN]) {
    start.valueAsNumber = month;
    assert.equal(editor.fieldError(end), '');
  }
});
