const byId = id => document.getElementById(id);
const builder = byId('portfolio-form');
const sections = {
  education: 'education', experience: 'experience',
  project: 'projects', certification: 'certifications',
};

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

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function safeURL(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    // An incomplete URL is normal during typing.
  }
  return null;
}

function link(value, label) {
  const url = safeURL(value);
  if (!url) return '';
  return Object.assign(element('a', label), {
    href: url.href, target: '_blank', rel: 'noopener noreferrer',
  });
}

function entryValues(entry) {
  return Array.from(entry.querySelectorAll('input, textarea'), field => field.value);
}

function renderEntry(type, values) {
  const [title, detail, start, end, description] = values.map(v => v.trim());
  const item = document.createElement('li');
  if (title) item.append(element('strong', title));
  if (type === 'project') {
    if (safeURL(detail)) item.append(title ? ' · ' : '', link(detail, 'View project'));
    if (end) item.append(element('div', end));
    if (start) item.append(element('em', start));
  } else {
    if (detail) item.append(title ? ' – ' : '', detail);
    const certificate = type === 'certification';
    const dates = certificate ? start : [start, end].filter(Boolean).join(' – ');
    if (dates) item.append(' (' + dates + ')');
    const summary = certificate ? end : description;
    if (summary) item.append(element('div', summary));
  }
  return item;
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
  for (const field of ['fullName', 'email', 'phone', 'address', 'about']) {
    byId('preview-' + (field === 'fullName' ? 'name' : field)).textContent = byId(field).value;
  }
  for (const [id, label] of [['linkedin', 'LinkedIn'], ['github', 'GitHub']]) {
    byId('preview-' + id).replaceChildren(link(byId(id).value, label));
  }
  const skills = byId('skills').value.split(',').map(v => v.trim()).filter(Boolean);
  byId('preview-skills').replaceChildren(...skills.map(skill => element('li', skill)));
  for (const [type, output] of Object.entries(sections)) {
    const items = Array.from(byId(type + '-section').children, entryValues)
      .filter(values => values.some(value => value.trim()))
      .map(values => renderEntry(type, values));
    byId('preview-' + output).replaceChildren(...items);
  }
  for (const id of ['about', 'skills', ...Object.values(sections)]) {
    const content = byId('preview-' + id);
    content.closest('section').hidden = !content.textContent.trim();
  }
  for (const id of ['phone', 'email', 'address', 'github', 'linkedin']) {
    const content = byId('preview-' + id);
    content.parentElement.hidden = !content.textContent.trim();
  }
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
designs.forEach(button => button.addEventListener('click', () => {
  byId('templateSelector').value = button.dataset.design;
  generatePreview();
  scheduleSave();
}));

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
