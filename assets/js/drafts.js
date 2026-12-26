const draftFields = ['fullName', 'email', 'phone', 'linkedin', 'github', 'address', 'about', 'skills', 'templateSelector'];
const statusLine = byId('draft-status');
const saveButton = byId('save-draft');
let photo = '';
let owner;
let ready = false;
let saving = false;
let dirty = false;
let timer;
let readingPhoto = false;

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
  statusLine.textContent = 'Opening your draft…';
  try {
    const response = await fetch('/api/draft');
    if (response.status === 401) return location.replace('/login.html');
    if (!response.ok) throw new Error();
    const data = await response.json();
    owner = data.owner;
    const { draft } = data;
    if (draft) restore(draft);
    ready = true;
    saveButton.textContent = 'Save now';
    statusLine.textContent = draft ? 'Saved draft restored.' : 'Autosave on';
    builder.inert = false;
    byId('print-button').disabled = false;
    byId('templateSelector').disabled = false;
  } catch {
    statusLine.textContent = 'Could not open your draft. Retry before editing.';
    saveButton.textContent = 'Retry';
  } finally {
    saveButton.disabled = false;
  }
}

function scheduleSave() {
  if (!ready) return;
  dirty = true;
  statusLine.textContent = 'Unsaved changes';
  clearTimeout(timer);
  timer = setTimeout(saveDraft, 500);
}

async function saveDraft() {
  clearTimeout(timer);
  if (saving || readingPhoto) return;
  saving = true;
  dirty = false;
  saveButton.disabled = true;
  statusLine.textContent = 'Saving…';
  try {
    const draft = snapshot();
    const empty = !photo && draft.templateSelector === 'template1' &&
      !draftFields.slice(0, -1).some(key => draft[key]) &&
      Object.keys(sections).every(key => draft[key].length === 1 && !draft[key][0].some(Boolean));
    const response = await fetch('/api/draft', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner, draft: empty ? null : draft }),
    });
    if (!response.ok) throw new Error(String(response.status));
    statusLine.textContent = empty ? 'No saved draft.' : 'Saved to your account.';
    if (dirty) scheduleSave();
  } catch (error) {
    dirty = true;
    if (error.message === '413') {
      statusLine.textContent = 'Draft exceeds 1 MB. Shorten your entries and save again.';
      return;
    }
    statusLine.textContent = error.message === '401'
      ? 'Session expired. Log in again in another tab, then save.'
      : 'Could not save. Check your connection and retry.';
  } finally {
    saving = false;
    saveButton.disabled = false;
  }
}

function updateProfileImage() {
  const container = byId('preview-img-container');
  container.replaceChildren();
  container.hidden = !photo;
  container.style.display = '';
  byId('remove-photo').hidden = !photo;
  if (!photo) return;
  const img = new Image(120, 120);
  img.id = 'preview-img';
  img.alt = 'Profile';
  img.className = 'mb-3';
  img.src = photo;
  container.append(img);
}

byId('profileImg').addEventListener('change', async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  readingPhoto = true;
  try {
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 360;
    const side = Math.min(image.width, image.height);
    canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2,
      side, side, 0, 0, 360, 360);
    image.close();
    if (input.files[0] === file) photo = canvas.toDataURL('image/jpeg', 0.9);
    byId('photo-error').textContent = '';
  } catch {
    byId('photo-error').textContent = 'Choose a valid JPEG, PNG or WebP picture.';
  } finally {
    readingPhoto = false;
    updateProfileImage();
    populatePortfolio();
    scheduleSave();
  }
});

function clearPhoto() {
  photo = '';
  byId('profileImg').value = '';
  byId('photo-error').textContent = '';
  updateProfileImage();
  populatePortfolio();
  scheduleSave();
}

byId('remove-photo').addEventListener('click', clearPhoto);
saveButton.addEventListener('click', () => ready ? saveDraft() : loadDraft());
builder.addEventListener('input', scheduleSave);
window.addEventListener('beforeunload', event => {
  if (dirty || saving || readingPhoto) {
    event.preventDefault();
    event.returnValue = true;
  }
});
loadDraft();

async function flushDraft() {
  if (saving || readingPhoto) {
    statusLine.textContent = 'Please wait for saving to finish before signing out.';
    return false;
  }
  if (dirty) await saveDraft();
  return !dirty;
}
