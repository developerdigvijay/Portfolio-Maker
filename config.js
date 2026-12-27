const path = require('node:path');

function readConfig({ DB_URI, MONGODB_URI, SESSION_SECRET, PORT = '3000' }) {
  DB_URI = DB_URI || MONGODB_URI;
  if (!/^mongodb(?:\+srv)?:\/\/[^\s/]+/.test(DB_URI?.trim())) {
    throw new Error('Set DB_URI to a MongoDB connection string.');
  }
  if (!SESSION_SECRET || SESSION_SECRET.trim().length < 32) {
    throw new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
  }
  const port = Number(PORT);
  if (!/^\d+$/.test(PORT) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  return { dbUri: DB_URI.trim(), sessionSecret: SESSION_SECRET, port };
}

function loadConfig() {
  // Node keeps variables supplied by the host ahead of values in .env.
  try {
    process.loadEnvFile?.(path.join(__dirname, '.env'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return readConfig(process.env);
}

module.exports = { loadConfig, readConfig };
