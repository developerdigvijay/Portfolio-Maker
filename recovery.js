const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

const lifetime = 15 * 60 * 1000;
const cooldown = 60 * 1000;
const digest = token => createHash('sha256').update(token).digest('hex');
const clearToken = { resetTokenHash: 1, resetTokenExpiry: 1 };

function recoveryMail({ APP_URL, SMTP_URL, MAIL_FROM }) {
  if (!APP_URL || !SMTP_URL || !MAIL_FROM) return null;
  const base = new URL(APP_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) {
    throw new Error('APP_URL must use HTTPS outside local development.');
  }
  const transport = nodemailer.createTransport(SMTP_URL);
  return (email, token) => {
    // Fragments stay out of HTTP request logs and referrer headers.
    const link = new URL('/reset.html', base);
    link.hash = 'token=' + token;
    return transport.sendMail({
      from: MAIL_FROM,
      to: { address: email, name: '' },
      subject: 'Reset your Portfolio Maker password',
      text: `Use this link within 15 minutes to reset your password:\n\n${link}\n\nIf you didn't request this, ignore this email.`,
    });
  };
}

async function requestReset(User, email, sendMail) {
  const token = randomBytes(32).toString('hex');
  const resetTokenHash = digest(token);
  const now = Date.now();
  // Reserve one send per minute per account, even across server processes.
  const user = await User.findOneAndUpdate({
    email,
    $or: [
      { resetTokenHash: null },
      { resetTokenExpiry: { $lte: new Date(now + lifetime - cooldown) } },
    ],
  }, { $set: { resetTokenHash, resetTokenExpiry: new Date(now + lifetime) } });
  if (!user) return;
  try {
    await sendMail(user.email, token);
  } catch (error) {
    await User.updateOne({ resetTokenHash }, { $unset: clearToken });
    throw error;
  }
}

function installRecovery(app, User, sendMail, waitUntil) {
  app.post('/api/forgot', (req, res) => {
    if (!sendMail) {
      return res.status(503).json({ error: 'Password recovery is unavailable. Please try again later.' });
    }
    const email = req.body?.email;
    if (typeof email !== 'string' || email.length > 254 ||
        !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    // Keep delivery alive after the generic response on serverless hosts.
    const delivery = requestReset(User, email, sendMail).catch(() => {
      console.error('Password recovery request failed. Check database and SMTP settings.');
    });
    waitUntil?.(delivery);
    res.json({ success: true });
  });

  app.post('/api/reset', async (req, res) => {
    const { token, password } = req.body || {};
    const invalid = () => res.status(400).json({ error: 'Invalid or expired link. Request a new one.' });
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return invalid();
    if (typeof password !== 'string' || password.length < 6 || bcrypt.truncates(password)) {
      return res.status(400).json({ error: 'Use at least 6 characters and at most 72 bytes.' });
    }
    const active = () => ({ resetTokenHash: digest(token), resetTokenExpiry: { $gt: new Date() } });
    if (!await User.exists(active())) return invalid();
    const hash = await bcrypt.hash(password, 10);
    // Recheck expiry and consume the token atomically with the password change.
    const result = await User.updateOne(active(), {
      $set: { password: hash }, $unset: clearToken,
    });
    if (!result.modifiedCount) return invalid();
    res.json({ success: true });
  });
}

module.exports = { installRecovery, recoveryMail };
