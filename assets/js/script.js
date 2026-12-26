const builder = byId('portfolio-form');

function addEntry(type) {
  const group = byId(type + '-section');
  const row = group.firstElementChild.cloneNode(true);
  row.querySelectorAll('input, textarea').forEach(input => input.value = '');
  const remove = element('button', 'Remove ' + type);
  remove.type = 'button';
  remove.className = 'btn btn-outline-danger w-auto ms-2';
  remove.addEventListener('click', () => {
    row.remove();
    populatePortfolio();
    scheduleSave();
    group.nextElementSibling.focus();
  });
  row.append(remove);
  setupFields(row);
  group.append(row);
  scheduleSave();
}

function entryValues(entry) {
  return Array.from(entry.querySelectorAll('input, textarea'), field => field.value);
}

function populatePortfolio() {
  const output = byId('portfolio-output');
  const design = byId('templateSelector').value;
  const empty = !photo && ![...builder.querySelectorAll('input, textarea')]
    .some(field => field.type !== 'file' && field.value.trim());
  byId('example-note').hidden = !empty;
  byId('preview-title').textContent = empty ? 'Sample preview' : 'Live preview';
  if (empty) {
    renderExample(design);
    output.classList.add('sample');
    return;
  }
  if (output.classList.contains('sample')) {
    output.classList.remove('sample');
    renderTemplate(design);
    updateProfileImage();
  }
  fillPortfolio(snapshot());
}

builder.addEventListener('input', populatePortfolio);
builder.querySelectorAll('[data-add]').forEach(button => {
  button.addEventListener('click', () => {
    const type = button.dataset.add;
    addEntry(type);
    byId(type + '-section').lastElementChild.querySelector('input').focus();
  });
});
byId('print-button').addEventListener('click', () => {
  if (ready && validateForm()) printPortfolio();
});
byId('templateSelector').addEventListener('change', () => {
  generatePreview();
  scheduleSave();
});
document.addEventListener('DOMContentLoaded', generatePreview);

const designs = builder.querySelectorAll('[data-design]');
designs.forEach(button => button.addEventListener('click', () => selectDesign(button.dataset.design)));

function selectDesign(id) {
  byId('templateSelector').value = id;
  generatePreview();
  scheduleSave();
}

function generatePreview() {
  designs.forEach(button => button.setAttribute('aria-pressed',
    String(button.dataset.design === byId('templateSelector').value)));
  renderTemplate(byId('templateSelector').value);
  updateProfileImage();
  populatePortfolio();
}

function printPortfolio() {
  populatePortfolio();
  window.print();
}

function fieldError(input) {
  const value = input.value.trim();
  if (input.required && !value) return 'This field is required.';
  if (!value) return '';
  if (input.type === 'url') {
    const url = safeURL(value);
    if (!url) return 'Use a complete http:// or https:// link.';
    const domain = { linkedin: 'linkedin.com', github: 'github.com' }[input.id];
    if (domain && ![domain, 'www.' + domain].includes(url.hostname)) {
      return 'Use a link from ' + domain + '.';
    }
  }
  if (input.type === 'tel' && (!/^[+()\d.\s-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) {
    return 'Enter a phone number with at least 7 digits.';
  }
  if (input.type === 'month') {
    const dates = input.closest('.row').querySelectorAll('input[type=month]');
    if (input === dates[1] && value < dates[0].value) return 'End date must follow the start date.';
  }
  return input.validationMessage;
}

function showError(field, message) {
  const feedback = field.parentElement.querySelector('.field-error');
  field.classList.toggle('is-invalid', Boolean(message));
  field.setAttribute('aria-invalid', String(Boolean(message)));
  feedback.textContent = message;
  feedback.hidden = !message;
}

builder.addEventListener('input', event => {
  const field = event.target;
  if (field.classList.contains('is-invalid')) showError(field, fieldError(field));
});

function validateForm() {
  let first;
  for (const field of builder.querySelectorAll('input.form-control, textarea')) {
    const error = fieldError(field);
    showError(field, error);
    if (error) {
      first ||= field;
    }
  }
  if (first) {
    const panel = first.closest('section');
    selectPanel(steps.findIndex(button => button.getAttribute('aria-controls') === panel.id));
    first.focus();
  }
  return !first;
}

let nextFieldId = 1;
function setupFields(root) {
  root.querySelectorAll('input.form-control, textarea').forEach(field => {
    const parent = field.parentElement;
    if (!field.id || root !== builder) field.id = 'entry-' + nextFieldId++;
    parent.querySelector('label').htmlFor = field.id;
    parent.querySelector('.field-error')?.remove();
    const feedback = element('div', '');
    feedback.id = field.id + '-error';
    field.setAttribute('aria-describedby', feedback.id);
    feedback.className = 'field-error';
    feedback.setAttribute('role', 'alert');
    parent.append(feedback);
    showError(field, '');
  });
}

setupFields(builder);

builder.addEventListener('reset', event => {
  if (!confirm('Clear your saved draft, including added entries and the photo?')) {
    event.preventDefault();
    return;
  }
  for (const type of Object.keys(sections)) {
    const group = byId(type + '-section');
    group.replaceChildren(group.firstElementChild);
  }
  builder.querySelectorAll('.is-invalid').forEach(field => showError(field, ''));
  clearPhoto();
  selectPanel(0);
  // Wait for the browser to reset the inputs and associated design selector.
  setTimeout(generatePreview, 0);
});
