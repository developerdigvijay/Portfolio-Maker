const bcrypt = require('bcryptjs');

function installProfile(app, User) {
  app.patch('/api/profile', async (req, res) => {
    const id = req.session.userId;
    if (!id) return res.sendStatus(401);
    const { name } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({ error: 'Use a name of 1 to 100 characters.' });
    }
    const result = await User.updateOne({ _id: id }, { $set: { name: name.trim() } });
    if (!result.matchedCount) return res.sendStatus(401);
    req.session.userName = name.trim();
    res.json({ name: name.trim() });
  });

  app.post('/api/change-password', async (req, res) => {
    const id = req.session.userId;
    if (!id) return res.sendStatus(401);
    const { current, password } = req.body || {};
    if (typeof current !== 'string' || typeof password !== 'string' ||
        password.length < 6 || bcrypt.truncates(password)) {
      return res.status(400).json({ error: 'Use at least 6 characters and at most 72 bytes.' });
    }
    const user = await User.findById(id, 'password');
    if (!user || !await bcrypt.compare(current, user.password)) {
      return res.status(400).json({ error: 'Check your current password.' });
    }
    const result = await User.updateOne({ _id: id, password: user.password }, {
      $set: { password: await bcrypt.hash(password, 10) },
      $unset: { resetTokenHash: 1, resetTokenExpiry: 1 },
    });
    if (!result.matchedCount) return res.status(409).json({ error: 'Password changed. Please retry.' });
    res.json({ success: true });
  });
}

module.exports = { installProfile };
