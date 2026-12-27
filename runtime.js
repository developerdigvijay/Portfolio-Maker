const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const { createApp } = require('./app');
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

async function connectApp({ dbUri, sessionSecret }, { vercel = false, waitUntil, isClosing = () => false } = {}) {
  const sendMail = recoveryMail(process.env);
  const connection = mongoose.createConnection(dbUri, vercel
    ? { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 }
    : {});
  try {
    await connection.asPromise();
    const app = createApp({
      User: connection.model('User', userSchema),
      store: MongoStore.create({ client: connection.getClient(), dbName: connection.name }),
      sessionSecret,
      sendMail,
      waitUntil,
      secureCookies: vercel || process.env.NODE_ENV === 'production',
      trustProxy: vercel || process.env.TRUST_PROXY === '1',
      isReady: () => !isClosing() && connection.readyState === 1,
    });
    return { app, connection };
  } catch (error) {
    await connection.destroy().catch(() => {});
    throw error;
  }
}

module.exports = { connectApp };
