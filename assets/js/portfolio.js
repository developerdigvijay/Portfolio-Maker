const byId = id => document.getElementById(id);
const sections = {
  education: 'education', experience: 'experience',
  project: 'projects', certification: 'certifications',
};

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

const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function formatMonth(value) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
  const date = new Date(value + '-01T00:00:00Z');
  return monthFormat.format(date);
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
    if (detail) item.append(title ? ' · ' : '', detail);
    const certificate = type === 'certification';
    const dates = (certificate ? [start] : [start, end]).filter(Boolean).map(formatMonth);
    if (dates.length) item.append(element('small', dates.join(' – ')));
    const summary = certificate ? end : description;
    if (summary) item.append(element('div', summary));
  }
  return item;
}

// Preserve the first spelling and order across the editor, profile and PDF.
function parseSkills(text) {
  const names = new Map();
  for (const part of text.split(/[,\r\n]+/)) {
    const name = part.trim().replace(/^(?:[•-](?:\s+|$))+/, '');
    const key = name.toLowerCase();
    if (name && !names.has(key)) names.set(key, name);
  }
  return [...names.values()];
}

function fillPortfolio(draft) {
  for (const field of ['fullName', 'email', 'phone', 'address', 'about']) {
    byId('preview-' + (field === 'fullName' ? 'name' : field)).textContent = draft[field];
  }
  for (const [id, label] of [['linkedin', 'LinkedIn'], ['github', 'GitHub']]) {
    byId('preview-' + id).replaceChildren(link(draft[id], label));
  }
  const skills = parseSkills(draft.skills);
  byId('preview-skills').replaceChildren(...skills.map(skill => element('li', skill)));
  for (const [type, output] of Object.entries(sections)) {
    const items = draft[type]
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

function renderPhoto(photo) {
  const container = byId('preview-img-container');
  container.replaceChildren();
  container.hidden = !photo;
  container.style.display = '';
  if (!photo) return;
  const img = new Image(120, 120);
  img.id = 'preview-img';
  img.alt = 'Profile';
  img.src = photo;
  container.append(img);
}
