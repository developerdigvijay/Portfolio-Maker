const draftTextFields = ['fullName', 'email', 'address', 'phone', 'linkedin', 'github', 'about', 'skills'];
const draftGroups = { education: 5, experience: 5, project: 4, certification: 4 };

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
    && draftTextFields.every(key => typeof draft[key] === 'string')
    && typeof draft.photo === 'string'
    && (!draft.photo || /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(draft.photo))
    && Object.entries(draftGroups).every(([key, size]) =>
      Array.isArray(draft[key]) && draft[key].length > 0 &&
      draft[key].every(row => Array.isArray(row) && row.length === size &&
        row.every(value => typeof value === 'string')));
}

function readBackup(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1 || !validDraft(data.draft)) throw new Error('Invalid backup');
  const draft = data.draft;
  // Bound the number of generated controls before touching the open editor.
  if (Object.keys(draftGroups).some(key => draft[key].length > 500) ||
      draft.skills.split(/[,\r\n]+/).length > 1000) throw new Error('Too many entries');
  return draft;
}

if (typeof module !== 'undefined') module.exports = { validDraft, readBackup };
