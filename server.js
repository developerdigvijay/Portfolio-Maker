const { loadConfig } = require('./config');
const { connectApp } = require('./runtime');

async function start() {
  const config = loadConfig();
  const { port } = config;
  let closing = false;
  const { app, connection } = await connectApp(config, { isClosing: () => closing });
  const server = app.listen(port, () => console.log(`Server running at http://localhost:${port}`));
  function shutdown() {
    if (closing) return;
    closing = true;
    const deadline = setTimeout(() => process.exit(1), 15000);
    deadline.unref();
    server.close(async error => {
      try {
        await connection.close();
        process.exitCode = error ? 1 : 0;
      } catch {
        process.exitCode = 1;
      }
    });
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch(error => {
  // Avoid logging connection strings or credentials on startup failure.
  console.error('Startup failed. Check MongoDB, DB_URI, SESSION_SECRET, PORT and mail settings.', error.name);
  process.exit(1);
});
