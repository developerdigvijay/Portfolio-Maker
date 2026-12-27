const fields = ['fullName', 'email', 'address', 'phone', 'linkedin', 'github', 'about', 'skills'];
const groups = { education: 5, experience: 5, project: 4, certification: 4 };

const sectionIds = ['about', 'experience', 'projects', 'education', 'skills', 'certifications'];

function validSections(ids, all) {
  return ids === undefined || (Array.isArray(ids) &&
    (!all || ids.length === sectionIds.length) && ids.length <= sectionIds.length &&
    new Set(ids).size === ids.length && ids.every(id => sectionIds.includes(id)));
}

function validDraft(draft) {
  return draft && ['template1', 'template2', 'template3'].includes(draft.templateSelector)
    && (draft.palette === undefined || ['Ocean', 'Plum', 'Forest', 'Ember', 'Slate'].includes(draft.palette))
    && (draft.font === undefined || ['Sans', 'Serif', 'Mono'].includes(draft.font))
    && validSections(draft.order, true) && validSections(draft.hiddenSections, false)
    && fields.every(key => typeof draft[key] === 'string')
    && typeof draft.photo === 'string'
    && (!draft.photo || /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(draft.photo))
    && Object.entries(groups).every(([key, size]) =>
      Array.isArray(draft[key]) && draft[key].length > 0 &&
      draft[key].every(row => Array.isArray(row) && row.length === size &&
        row.every(value => typeof value === 'string')));
}

function installDrafts(app, User) {
  async function sendDraft(req, res, status) {
    const user = await User.findById(req.session.userId, 'draft draftRevision');
    if (!user) return res.sendStatus(401);
    res.status(status).json({
      owner: String(user._id), draft: user.draft || null, revision: user.draftRevision ?? 0,
    });
  }

  app.route('/api/draft')
    .all((req, res, next) => {
      res.set('Cache-Control', 'no-store');
      if (!req.session.userId) return res.sendStatus(401);
      next();
    })
    .get((req, res) => sendDraft(req, res, 200))
    .put(async (req, res) => {
      if (req.body?.owner !== String(req.session.userId)) return res.sendStatus(401);
      const draft = req.body?.draft;
      if (draft !== null && !validDraft(draft)) return res.sendStatus(400);
      const { revision } = req.body;
      if (!Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER) {
        return res.sendStatus(400);
      }
      // Check and advance in the same write, including resets. Older accounts start at zero.
      const filter = {
        _id: req.session.userId,
        draftRevision: revision === 0 ? { $in: [0, null] } : revision,
      };
      const update = draft ? { $set: { draft } } : { $unset: { draft: 1 } };
      update.$inc = { draftRevision: 1 };
      const result = await User.updateOne(filter, update);
      if (!result.matchedCount) return sendDraft(req, res, 409);
      res.sendStatus(204);
    });
}

module.exports = { installDrafts };
