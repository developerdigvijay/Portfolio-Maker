const test = require('node:test');
const assert = require('node:assert/strict');
const { readBackup } = require('../assets/js/draft-format');

const draft = {
  fullName: 'Avery', email: 'avery@example.org', phone: '', address: '', github: '', linkedin: '',
  skills: 'CSS, UX', photo: '', about: 'Designer', templateSelector: 'template1',
  education: [['', '', '', '', '']], experience: [['Editor', '', '2024-01', 'Present', '']],
  project: [['Private', '', '', '']], certification: [['', '', '', '']],
  palette: 'Ocean', hiddenSections: ['projects'], font: 'Serif',
};

test('portable backups preserve hidden entries and design settings', () => {
  assert.deepEqual(readBackup(JSON.stringify({ version: 1, draft })), draft);
});

test('incomplete or unsupported backups cannot replace an open draft', () => {
  for (const data of [null, {}, { version: 2, draft }, { version: 1, draft: { ...draft, order: ['x'] } },
    { version: 1, draft: { ...draft, photo: 'https://example.org/photo' } },
    { version: 1, draft: { ...draft, education: [['wrong length']] } }]) {
    assert.throws(() => readBackup(JSON.stringify(data)));
  }
});
