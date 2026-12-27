const workspace = document.querySelector('.editor');
const fields = document.querySelector('.fields');
const saveLine = document.querySelector('.save-line');
const steps = [...document.querySelectorAll('#section-list button')];
const previewButton = byId('preview-button');
const preview = byId('preview-section');
const sectionJump = byId('section-jump');
steps.forEach((button, index) => sectionJump.add(new Option(button.textContent, index)));
sectionJump.addEventListener('change', () => selectPanel(sectionJump.selectedIndex));
let stepIndex = 0;

function setPreview(expanded) {
  workspace.classList.toggle('expanded', expanded);
  previewButton.setAttribute('aria-pressed', String(expanded));
  previewButton.querySelector('span').textContent = expanded ? 'Edit' : 'Preview';
  previewButton.querySelector('i').className = expanded ? 'fa-solid fa-pen' : 'fa-regular fa-eye';
  if (expanded) {
    preview.append(saveLine);
    preview.focus({ preventScroll: true });
    preview.querySelector('.canvas').scrollTop = 0;
  } else if (saveLine.parentElement !== fields) {
    fields.prepend(saveLine);
  }
}

function selectPanel(index, focus = true) {
  setPreview(false);
  stepIndex = index;
  sectionJump.selectedIndex = index;
  steps.forEach((button, i) => {
    const panel = byId(button.getAttribute('aria-controls'));
    panel.hidden = i !== index;
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  byId('previous').disabled = index === 0;
  byId('next').textContent = index === steps.length - 1
    ? 'Preview portfolio' : 'Next · ' + steps[index + 1].textContent;
  fields.scrollTop = 0;
  if (focus) {
    steps[index].scrollIntoView({ inline: 'nearest', block: 'nearest' });
    byId('panel-' + index).querySelector('h2').focus({ preventScroll: true });
  }
}

steps.forEach((button, i) => button.addEventListener('click', () => selectPanel(i)));
byId('preview-guide').querySelector('button').addEventListener('click', () => selectPanel(3));
byId('section-list').addEventListener('keydown', event => {
  const index = steps.indexOf(event.target);
  if (index === -1 || event.altKey || event.ctrlKey || event.metaKey) return;
  const positions = {
    ArrowLeft: index - 1, ArrowUp: index - 1, ArrowRight: index + 1, ArrowDown: index + 1,
    Home: 0, End: steps.length - 1,
  };
  if (!Object.hasOwn(positions, event.key)) return;
  event.preventDefault();
  steps[(positions[event.key] + steps.length) % steps.length].focus();
});
byId('previous').addEventListener('click', () => selectPanel(stepIndex - 1));
byId('next').addEventListener('click', () => {
  if (stepIndex === steps.length - 1) setPreview(true);
  else selectPanel(stepIndex + 1);
});
previewButton.addEventListener('click', () => setPreview(!workspace.classList.contains('expanded')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && workspace.classList.contains('expanded')) {
    setPreview(false);
    previewButton.focus();
  }
});
builder.addEventListener('submit', event => event.preventDefault());
selectPanel(0, false);

// Resolve the incoming design only after the account draft has loaded.
function offerDesign(draft) {
  const requested = requestedDesign();
  if (!requested) return;
  if (!draft) {
    byId('templateSelector').value = requested;
    generatePreview();
    showDraftStatus(designNames[requested] + ' selected. Autosave on');
    return;
  }
  clearDesignLink();
  if (draft.templateSelector === requested) return;

  const dialog = byId('design-choice');
  if (!dialog.showModal) return;
  for (const button of dialog.querySelectorAll('button')) {
    const keep = button.value === 'keep';
    const id = keep ? draft.templateSelector : requested;
    button.querySelector('span').textContent = (keep ? 'Keep ' : 'Use ') + designNames[id];
    button.prepend(byId(id).querySelector('img').cloneNode());
  }
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'switch') selectDesign(requested);
  }, { once: true });
  dialog.showModal();
}

function clearDesignLink() {
  if (requestedDesign()) history.replaceState(history.state, '', location.pathname + location.search);
}
