const draftFields = ['fullName', 'email', 'phone', 'linkedin', 'github', 'address', 'about', 'skills', 'templateSelector'];
const statusLine = byId('draft-status');
const saveButton = byId('save-draft');
let photo = '';
let owner;
let revision;
let conflict = null;
let ready = false;
let pendingSave = null;
let dirty = false;
let timer;
let pendingPhoto = null;

function showDraftStatus(message, state = 'saved') {
  if (conflict) {
    statusLine.dataset.state = 'error';
    statusLine.textContent = 'Draft changed elsewhere. Autosave paused.';
    saveButton.textContent = 'Review';
    return;
  }
  statusLine.dataset.state = state;
  statusLine.textContent = message;
  saveButton.textContent = state === 'error' ? 'Retry' : 'Save now';
}

function snapshot() {
  const draft = { photo };
  for (const field of draftFields) draft[field] = byId(field).value;
  for (const type of Object.keys(sections)) {
    draft[type] = Array.from(byId(type + '-section').children, entryValues);
  }
  return draft;
}

function restore(draft) {
  for (const field of draftFields) byId(field).value = draft[field];
  photo = draft.photo;
  for (const type of Object.keys(sections)) {
    const group = byId(type + '-section');
    draft[type].forEach((values, index) => {
      if (index) addEntry(type);
      group.children[index].querySelectorAll('input, textarea').forEach((input, i) => {
        input.value = values[i];
      });
    });
  }
  generatePreview();
}

async function loadDraft() {
  builder.inert = true;
  byId('print-button').disabled = true;
  byId('templateSelector').disabled = true;
  saveButton.disabled = true;
  showDraftStatus('Opening your draft…', 'busy');
  try {
    const response = await fetch('/api/draft');
    if (response.status === 401) {
      const design = requestedDesign();
      return location.replace('/login.html' + (design ? '#' + design : ''));
    }
    if (!response.ok) throw new Error();
    const data = await response.json();
    owner = data.owner;
    revision = data.revision;
    const { draft } = data;
    if (draft) restore(draft);
    ready = true;
    showDraftStatus(draft ? 'Saved draft restored.' : 'Autosave on');
    builder.inert = false;
    byId('print-button').disabled = false;
    byId('templateSelector').disabled = false;
    offerDesign(draft);
  } catch {
    showDraftStatus('Could not open your draft. Retry before editing.', 'error');
  } finally {
    saveButton.disabled = false;
  }
}

function scheduleSave() {
  if (!ready) return;
  dirty = true;
  showDraftStatus('Unsaved changes', 'pending');
  clearTimeout(timer);
  if (!conflict) timer = setTimeout(saveDraft, 500);
}

// Keep one write in flight so a slow response cannot overwrite a newer edit.
function saveDraft() {
  clearTimeout(timer);
  if (pendingSave) return pendingSave;
  if (!ready || pendingPhoto || conflict) return;
  dirty = false;
  saveButton.disabled = true;
  showDraftStatus('Saving…', 'busy');
  pendingSave = writeDraft().finally(() => {
    pendingSave = null;
    saveButton.disabled = false;
  });
  return pendingSave;
}

function currentDraft() {
  const draft = snapshot();
  const empty = !photo && draft.templateSelector === 'template1' &&
    !draftFields.slice(0, -1).some(key => draft[key]) &&
    Object.keys(sections).every(key => draft[key].length === 1 && !draft[key][0].some(Boolean));
  return empty ? null : draft;
}

async function writeDraft() {
  try {
    const draft = currentDraft();
    const response = await fetch('/api/draft', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner, revision, draft }),
    });
    if (response.status === 409) {
      const latest = await response.json();
      if (latest.owner !== owner) throw new Error('401');
      // A retry can follow a successful write whose response never reached this tab.
      if (JSON.stringify(latest.draft) !== JSON.stringify(draft)) {
        conflict = latest;
        dirty = true;
        clearTimeout(timer);
        showDraftStatus();
        return false;
      }
      revision = latest.revision;
    } else {
      if (!response.ok) throw new Error(String(response.status));
      revision += 1;
    }
    clearDesignLink();
    if (dirty) scheduleSave();
    else showDraftStatus(draft ? 'Saved to your account.' : 'No saved draft.');
    return true;
  } catch (error) {
    dirty = true;
    if (error.message === '413') {
      showDraftStatus('Draft exceeds 1 MB. Shorten your entries and save again.', 'error');
      return false;
    }
    showDraftStatus(error.message === '401'
      ? 'Session expired. Log in again in another tab, then save.'
      : 'Could not save. Check your connection and retry.', 'error');
    return false;
  }
}

function updateProfileImage() {
  byId('remove-photo').hidden = !photo;
  renderPhoto(photo);
}

byId('profileImg').addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  showDraftStatus('Preparing photo…', 'busy');
  const task = readPhoto(file);
  pendingPhoto = task;
  task.finally(() => {
    if (pendingPhoto !== task) return;
    pendingPhoto = null;
    updateProfileImage();
    populatePortfolio();
    scheduleSave();
  });
});

async function readPhoto(file) {
  try {
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 360;
    const side = Math.min(image.width, image.height);
    canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2,
      side, side, 0, 0, 360, 360);
    image.close();
    if (byId('profileImg').files[0] !== file) return;
    photo = canvas.toDataURL('image/jpeg', 0.9);
    byId('photo-error').textContent = '';
  } catch {
    if (byId('profileImg').files[0] !== file) return;
    byId('photo-error').textContent = 'Choose a valid JPEG, PNG or WebP picture.';
  }
}

function clearPhoto() {
  pendingPhoto = null;
  photo = '';
  byId('profileImg').value = '';
  byId('photo-error').textContent = '';
  updateProfileImage();
  populatePortfolio();
  scheduleSave();
}

byId('remove-photo').addEventListener('click', clearPhoto);
saveButton.addEventListener('click', () => {
  if (conflict) {
    if (pendingPhoto) pendingPhoto.then(reviewConflict);
    else reviewConflict();
  } else if (!ready) loadDraft();
  else if (pendingPhoto) flushDraft();
  else saveDraft();
});
builder.addEventListener('input', scheduleSave);
window.addEventListener('beforeunload', event => {
  if (dirty || pendingSave || pendingPhoto) {
    event.preventDefault();
    event.returnValue = true;
  }
});
loadDraft();

// A new edit can arrive while the previous snapshot is being saved.
async function flushDraft() {
  while (pendingSave || pendingPhoto || dirty) {
    if (conflict) return false;
    if (pendingSave) {
      if (!await pendingSave) return false;
    } else if (pendingPhoto) {
      await pendingPhoto;
    } else if (!await saveDraft()) {
      return false;
    }
  }
  return true;
}
