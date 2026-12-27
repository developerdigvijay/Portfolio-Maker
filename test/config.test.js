const test = require('node:test');
const assert = require('node:assert/strict');
const { readConfig } = require('../config');

const settings = {
  DB_URI: 'mongodb://127.0.0.1:27017/test',
  SESSION_SECRET: 'x'.repeat(32),
};

test('settings support local MongoDB, hosted MongoDB and a numeric port', () => {
  assert.deepEqual(readConfig(settings), {
    dbUri: settings.DB_URI, sessionSecret: settings.SESSION_SECRET, port: 3000,
  });
  const uri = 'mongodb+srv://db.example.com/accounts';
  const config = readConfig({ ...settings, DB_URI: uri, PORT: '8080' });
  assert.equal(config.dbUri, uri);
  assert.equal(config.port, 8080);
});

test('missing credentials and invalid settings fail before startup', () => {
  for (const DB_URI of [undefined, '', 'invalid']) {
    assert.throws(() => readConfig({ ...settings, DB_URI }), /DB_URI/);
  }
  for (const SESSION_SECRET of [undefined, 'short', ' '.repeat(32)]) {
    assert.throws(() => readConfig({ ...settings, SESSION_SECRET }), /SESSION_SECRET/);
  }
  for (const PORT of ['0', '-1', '65536', '3.5', 'invalid']) {
    assert.throws(() => readConfig({ ...settings, PORT }), /PORT/);
  }
});

test('accepts the Atlas integration variable while keeping explicit DB_URI precedence', () => {
  const MONGODB_URI = 'mongodb+srv://db.example.com/portfolio';
  assert.equal(readConfig({ SESSION_SECRET: settings.SESSION_SECRET, MONGODB_URI }).dbUri, MONGODB_URI);
  assert.equal(readConfig({ ...settings, MONGODB_URI }).dbUri, settings.DB_URI);
});
