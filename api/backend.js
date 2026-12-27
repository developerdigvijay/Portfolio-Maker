const { waitUntil } = require('@vercel/functions');
const { readConfig } = require('../config');
const { connectApp } = require('../runtime');

// Concurrent requests on one warm function share a single MongoDB connection pool.
let runtime;
module.exports = async function backend(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let app;
  try {
    runtime ??= connectApp(readConfig({ ...process.env, PORT: undefined }), { vercel: true, waitUntil });
    ({ app } = await runtime);
  } catch (error) {
    runtime = undefined;
    console.error('Portfolio startup failed. Check database and environment settings.', error.name);
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ready: false, error: 'The service is temporarily unavailable.' }));
    return;
  }
  return app(req, res);
};
