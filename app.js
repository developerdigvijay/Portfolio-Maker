const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('node:path');
const { installRecovery } = require('./recovery');
const { installDrafts } = require('./drafts');
const { installProfile } = require('./profile');
const publicFiles = require('./public-files');

function createApp({ User, store, sessionSecret, sendMail }) {
  const app = express();
  app.use(express.urlencoded({ extended: true }));
  app.use('/api/draft', express.json({ limit: '1mb' }));
  app.use(express.json());
  app.use(session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store,
    cookie: { maxAge: 1000 * 60 * 60 * 24, sameSite: 'lax' },
  }));

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  function startSession(req, user) {
    req.session.userId = user._id;
    req.session.startedAt = Date.now();
    req.session.userName = user.name;
  }

  function requireAuth(req, res, next) {
    if (req.session.userId) return next();
    res.redirect('/login.html');
  }

  const disableAuthPages = (req, res, next) => {
    if (req.session.userId) return res.redirect('/index.html');
    next();
  };

  app.get('/login.html', disableAuthPages, (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
  });
  app.get('/register.html', disableAuthPages, (req, res) => {
    res.sendFile(path.join(__dirname, 'register.html'));
  });

  app.post('/api/register', async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({ error: 'Enter a name of 1 to 100 characters.' });
    }
    if (typeof email !== 'string' || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 6 || bcrypt.truncates(password)) {
      return res.status(400).json({ error: 'Use at least 6 characters and at most 72 bytes.' });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered.' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email, password: hash });
    startSession(req, user);
    res.json({ success: true });
  });

  app.post('/api/login', async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials.' });
    startSession(req, user);
    res.json({ success: true, name: user.name });
  });

  app.post('/api/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true });
    });
  });

  app.get('/api/user', async (req, res) => {
    if (!req.session.userId) return res.json({ authenticated: false });
    const user = await User.findById(req.session.userId, 'name email createdAt draft.templateSelector');
    if (!user) {
      req.session.destroy(() => res.json({ authenticated: false }));
      return;
    }
    res.json({
      authenticated: true,
      name: user.name,
      email: user.email,
      hasDraft: Boolean(user.draft?.templateSelector),
      sessionStart: req.session.startedAt,
      joinedAt: user.createdAt
    });
  });

  installRecovery(app, User, sendMail);
  installDrafts(app, User);
  installProfile(app, User);

  app.get('/form.html', requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'form.html'));
  });

  app.delete('/api/delete-account', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated.' });
    try {
      await User.deleteOne({ _id: req.session.userId });
      req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ success: true });
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete account.' });
    }
  });

  app.use('/api', (error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 11000) return res.status(409).json({ error: 'Email already registered.' });
    if (error.status === 413) return res.status(413).json({ error: 'Request too large.' });
    if (error.status === 400) return res.status(400).json({ error: 'Invalid request.' });
    res.status(500).json({ error: 'Could not complete your request. Please try again.' });
  });

  app.use(publicFiles);
  return app;
}

module.exports = { createApp };
