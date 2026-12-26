const fields = ['fullName', 'email', 'address', 'phone', 'linkedin', 'github', 'about', 'skills'];
const groups = { education: 5, experience: 5, project: 4, certification: 4 };

function validDraft(draft) {
  return draft && ['template1', 'template2', 'template3'].includes(draft.templateSelector)
    && fields.every(key => typeof draft[key] === 'string')
    && typeof draft.photo === 'string'
    && (!draft.photo || /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(draft.photo))
    && Object.entries(groups).every(([key, size]) =>
      Array.isArray(draft[key]) && draft[key].length > 0 &&
      draft[key].every(row => Array.isArray(row) && row.length === size &&
        row.every(value => typeof value === 'string')));
}

function installDrafts(app, User) {
  app.route('/api/draft')
    .all((req, res, next) => {
      res.set('Cache-Control', 'no-store');
      if (!req.session.userId) return res.sendStatus(401);
      next();
    })
    .get(async (req, res) => {
      const user = await User.findById(req.session.userId, '+draft');
      if (!user) return res.sendStatus(401);
      res.json({ owner: String(user._id), draft: user.draft || null });
    })
    .put(async (req, res) => {
      if (req.body?.owner !== String(req.session.userId)) return res.sendStatus(401);
      const draft = req.body?.draft;
      if (draft !== null && !validDraft(draft)) return res.sendStatus(400);
      const update = draft ? { $set: { draft } } : { $unset: { draft: 1 } };
      const result = await User.updateOne({ _id: req.session.userId }, update);
      res.sendStatus(result.matchedCount ? 204 : 401);
    });
}

module.exports = { installDrafts };
