const builder = byId('portfolio-form');

function populatePortfolio() {
  const output = byId('portfolio-output');
  const design = byId('templateSelector').value;
  const draft = snapshot();
  const empty = !photo && !draftFields.slice(0, -1).some(key => draft[key].trim()) &&
    !Object.keys(sections).some(key => draft[key].some(row => row.some(value => value.trim())));
  byId('example-note').hidden = !empty;
  byId('preview-guide').hidden = empty || draft.hiddenSections?.includes('projects') ||
    draft.project.some(row => row.some(value => value.trim())) ||
    draft.experience.some(row => row.some(value => value.trim()));
  byId('preview-state').textContent = empty ? 'Sample' : 'Live';
  if (empty) {
    renderExample(design, layoutSettings());
    output.classList.add('sample');
    return;
  }
  if (output.classList.contains('sample')) {
    output.classList.remove('sample');
    renderTemplate(design);
    updateProfileImage();
  }
  fillPortfolio(draft);
}

builder.addEventListener('input', populatePortfolio);
byId('print-button').addEventListener('click', printPortfolio);
byId('templateSelector').addEventListener('change', () => {
  generatePreview();
  scheduleSave();
});
document.addEventListener('DOMContentLoaded', generatePreview);

const palette = byId('palette');
const paletteOptions = byId('palette-options');
for (const option of palette.options) {
  const button = element('button', option.textContent);
  button.type = 'button';
  button.dataset.palette = option.value;
  button.addEventListener('click', () => {
    palette.value = option.value;
    changePalette();
  });
  paletteOptions.append(button);
}

function showPalette() {
  byId('portfolio-output').dataset.palette = palette.value;
  for (const button of paletteOptions.children) {
    button.setAttribute('aria-pressed', String(button.dataset.palette === palette.value));
  }
}

function changePalette() {
  showPalette();
  scheduleSave();
}

palette.addEventListener('change', changePalette);

const designs = builder.querySelectorAll('[data-design]');
designs.forEach(button => button.addEventListener('click', () => selectDesign(button.dataset.design)));

function selectDesign(id) {
  byId('templateSelector').value = id;
  generatePreview();
  scheduleSave();
}

function generatePreview() {
  showPalette();
  skillEditor.render();
  designs.forEach(button => button.setAttribute('aria-pressed',
    String(button.dataset.design === byId('templateSelector').value)));
  renderTemplate(byId('templateSelector').value);
  updateProfileImage();
  populatePortfolio();
}

async function printPortfolio() {
  if (!ready) return;
  const button = byId('print-button');
  button.disabled = true;
  try {
    // The draft can still be converting a newly selected image for the preview.
    if (pendingPhoto) {
      while (pendingPhoto) await pendingPhoto;
      if (byId('photo-error').textContent) {
        focusIssue(byId('profileImg'));
        return;
      }
    }
    if (!validateForm()) return;
    populatePortfolio();
    window.print();
  } finally {
    button.disabled = false;
  }
}

builder.addEventListener('reset', event => {
  if (!confirm('Clear your saved draft, including added entries and the photo?')) {
    event.preventDefault();
    return;
  }
  for (const reset of Object.values(replaceEntries)) reset();
  byId('entry-status').textContent = '';
  restoreLayout();
  skillEditor.clearUndo();
  clearReview();
  clearPhoto();
  selectPanel(0);
  // Wait for the browser to reset the inputs and associated design selector.
  setTimeout(generatePreview, 0);
});
