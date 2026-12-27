const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const controls = { addEventListener() {}, querySelectorAll: () => [] };
const editor = vm.createContext({ URL, builder: controls, document: { getElementById: () => controls } });
for (const script of ['portfolio', 'validation']) {
  vm.runInContext(fs.readFileSync(require.resolve('../assets/js/' + script + '.js'), 'utf8'), editor);
}

test('pasted domains get HTTPS and complete project links keep their destinations', () => {
  assert.equal(editor.safeURL(' example.org/demo?q=web#work ').href, 'https://example.org/demo?q=web#work');
  assert.equal(editor.safeURL('http://example.org/demo').href, 'http://example.org/demo');
  for (const value of ['incomplete', '/relative', 'mailto:team@example.org', 'https://name@example.org']) {
    assert.equal(editor.safeURL(value), null);
  }
});

test('social links and print validation accept the same profile domains', () => {
  for (const id of ['linkedin', 'github']) {
    const domain = id + '.com';
    for (const value of [domain + '/name', 'https://www.' + domain + '/name', domain + '.example.org/name', 'https://example.org']) {
      const accepted = Boolean(editor.safeURL(value, domain));
      assert.equal(accepted, value === domain + '/name' || value === 'https://www.' + domain + '/name');
      const input = { type: 'url', id, value, validity: {}, validationMessage: 'Missing scheme' };
      assert.equal(editor.fieldError(input) === '', accepted);
    }
  }
});

test('phone links retain the international prefix and omit display punctuation', () => {
  assert.equal(editor.phoneHref('+1 (202) 555-0148'), 'tel:+12025550148');
  assert.equal(editor.phoneHref('020 1234.5678'), 'tel:02012345678');
  for (const value of ['123', '12+3456789', '555-0100 ext 9']) {
    assert.equal(editor.phoneHref(value), '');
    assert.ok(editor.fieldError({ type: 'tel', value, validity: {} }));
  }
});
