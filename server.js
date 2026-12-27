const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const { createApp } = require('./app');
const { loadConfig } = require('./config');
const { recoveryMail } = require('./recovery');

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  draft: { type: mongoose.Schema.Types.Mixed, select: false },
  draftRevision: Number,
  resetTokenHash: String,
  resetTokenExpiry: Date,
}, { timestamps: true });

async function start() {
  const { port, dbUri, sessionSecret } = loadConfig();
  const sendMail = recoveryMail(process.env);
  await mongoose.connect(dbUri);
  let closing = false;
  const app = createApp({
    User: mongoose.model('User', userSchema),
    store: MongoStore.create({ client: mongoose.connection.getClient(), dbName: mongoose.connection.name }),
    sessionSecret,
    sendMail,
    secureCookies: process.env.NODE_ENV === 'production',
    trustProxy: process.env.TRUST_PROXY === '1',
    isReady: () => !closing && mongoose.connection.readyState === 1,
  });
  const server = app.listen(port, () => console.log(`Server running at http://localhost:${port}`));
  function shutdown() {
    if (closing) return;
    closing = true;
    const deadline = setTimeout(() => process.exit(1), 15000);
    deadline.unref();
    server.close(async error => {
      try {
        await mongoose.disconnect();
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
