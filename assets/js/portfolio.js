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

const profileDomains = { linkedin: 'linkedin.com', github: 'github.com' };

function safeURL(value, domain) {
  let address = value.trim();
  if (/[\r\n\t\\]/.test(address)) return null;
  // Accept pasted domains without changing what the author typed in the draft.
  if (/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(address)) {
    address = 'https://' + address;
  }
  if (!/^https?:\/\/[^/]/i.test(address)) return null;
  try {
    const url = new URL(address);
    if (url.username || url.password) return null;
    if (domain && ![domain, 'www.' + domain].includes(url.hostname)) return null;
    return url;
  } catch {
    // An incomplete URL is normal during typing.
    return null;
  }
}

function link(value, label, domain) {
  const url = safeURL(value, domain);
  if (!url) return '';
  return Object.assign(element('a', label), {
    href: url.href, target: '_blank', rel: 'noopener noreferrer',
  });
}

function phoneHref(value) {
  const number = value.replace(/[().\s-]/g, '');
  return /^\+?\d{7,}$/.test(number) ? 'tel:' + number : '';
}

function emailHref(value) {
  // Match the editor's native email validation even on the read-only profile.
  const input = document.createElement('input');
  input.type = 'email';
  input.value = value;
  if (!value || input.value !== value || input.validity.typeMismatch) return '';
  const [local, domain] = value.split('@');
  // Keep special characters in the address from becoming mail headers.
  return 'mailto:' + encodeURIComponent(local).replace(/%2B/g, '+') + '@' + domain;
}

function renderContact(id, value, href) {
  const target = byId('preview-' + id);
  if (href) target.replaceChildren(Object.assign(element('a', value), { href }));
  else target.textContent = value;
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
    const project = link(detail, 'View project');
    if (project) item.append(title ? ' · ' : '', project);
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

function fillPortfolio(draft, { sample = false } = {}) {
  const output = byId('portfolio-output');
  if (draft.font) output.dataset.font = draft.font;
  else delete output.dataset.font;
  if (draft.order && !output.querySelector('article[data-ordered]')) {
    output.querySelector('article').dataset.ordered = 'true';
    const main = output.querySelector('.right-panel, .template3-card');
    for (const id of draft.order) {
      if (Object.hasOwn(portfolioSections, id)) main.append(byId('preview-' + id).closest('section'));
    }
  }
  const email = draft.email.trim();
  const phone = draft.phone.trim();
  renderContact('email', email, sample ? '' : emailHref(email));
  renderContact('phone', phone, sample ? '' : phoneHref(phone));
  for (const field of ['fullName', 'address', 'about']) {
    byId('preview-' + (field === 'fullName' ? 'name' : field)).textContent = draft[field];
  }
  for (const [id, label] of [['linkedin', 'LinkedIn'], ['github', 'GitHub']]) {
    byId('preview-' + id).replaceChildren(link(draft[id], label, profileDomains[id]));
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
    content.closest('section').hidden = draft.hiddenSections?.includes(id) || !content.textContent.trim();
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
