const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const portfolio = vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('../assets/js/portfolio.js'), 'utf8'), portfolio);
const skills = text => [...portfolio.parseSkills(text)];

test('existing comma-separated skills keep punctuation, spelling and order', () => {
  assert.deepEqual(skills(' C, C++, C#, .NET, Node.js, UI/UX '),
    ['C', 'C++', 'C#', '.NET', 'Node.js', 'UI/UX']);
});

test('pasted lines, bullets and commas produce one list with the first spelling retained', () => {
  const text = '• JavaScript, CSS\r\n- JAVASCRIPT\n  Figma , css\r- Design systems';
  const expected = ['JavaScript', 'CSS', 'Figma', 'Design systems'];
  assert.deepEqual(skills(text), expected);
  assert.deepEqual(skills(expected.join('\n')), expected);
  assert.deepEqual(skills(expected.join(', ')), expected);
});

test('blank rows, list markers and repeated separators produce no skills', () => {
  assert.deepEqual(skills('  ,,\r\n•  \n- \n, ,'), []);
});
