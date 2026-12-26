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
    const section = content.closest('section, .section-divider, .section, .template3-section');
    const empty = !content.textContent.trim();
    if (section) section.hidden = empty;
    else if (id === 'skills') content.previousElementSibling.hidden = empty;
  }
  for (const id of ['phone', 'email', 'github', 'linkedin']) {
    const content = byId('preview-' + id);
    const row = content.tagName === 'SPAN' ? content.parentElement : content;
    row.hidden = !content.textContent.trim();
  }
}

builder.addEventListener('input', populatePortfolio);
byId('templateSelector').addEventListener('change', generatePreview);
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
  renderTemplate();        // Loads the selected template into preview area
  populatePortfolio();     // Fills in the data from the form
}

function renderTemplate() {
  const selectedTemplate = document.getElementById("templateSelector").value;
  const output = document.getElementById("portfolio-output");
  let templateHTML = "";

  if (selectedTemplate === "template1") {
    templateHTML = `
      <div class="card shadow p-4">
        <div class="row">
          <div class="col-md-4 text-center border-end">
            <!-- Profile image will be inserted here by JS if uploaded -->
            <div id="preview-img-container"></div>
            <h4 id="preview-name"></h4>
            <p id="preview-email" class="mb-1"></p>
            <p id="preview-phone"></p>
            <div id="preview-address"></div>
            <p id="preview-linkedin"></p>
            <p id="preview-github"></p>
            <hr>
            <h6>Skills</h6>
            <ul id="preview-skills" class="list-unstyled"></ul>
          </div>
          <div class="col-md-8">
            <section class="mb-4"><h5>About Me</h5><p id="preview-about"></p></section>
            <section class="mb-4"><h5>Education</h5><ul id="preview-education"></ul></section>
            <section class="mb-4"><h5>Experience</h5><ul id="preview-experience"></ul></section>
            <section class="mb-4"><h5>Projects</h5><ul id="preview-projects"></ul></section>
            <section><h5>Certifications</h5><ul id="preview-certifications"></ul></section>
          </div>
        </div>
      </div>`;
  }

  if (selectedTemplate === "template2") {
    templateHTML = `
      <div class="d-flex cv-layout" style="min-height:100vh;">
        <!-- Left Panel -->
        <div class="col-md-4 left-panel d-flex flex-column align-items-center" style="background:#1a1a1a;color:white;padding:2rem;min-height:100vh;">
          <div class="w-100 text-center mb-3">
            <!-- Profile image will be inserted here by JS if uploaded -->
            <div id="preview-img-container"></div>
            <h3 id="preview-name" class="mt-2 mb-0"></h3>
            <div class="highlight" id="preview-role" style="color:#ffc107;font-weight:bold;"></div>
          </div>
          <hr class="w-100 mb-3" style="border-top:2px solid #ffc107;opacity:1;"/>
          <div class="section w-100">
            <h5 style="margin-top:2rem;font-weight:bold;"><i class="fa fa-phone contact-icon" style="color:#ffc107;margin-right:8px;"></i>Contact Me</h5>
            <div class="mb-1"><i class="fa fa-phone contact-icon" style="color:#ffc107;margin-right:8px;"></i><span id="preview-phone"></span></div>
            <div id="preview-address"></div>
            <div class="mb-1"><i class="fa fa-envelope contact-icon" style="color:#ffc107;margin-right:8px;"></i><span id="preview-email"></span></div>
            <div class="mb-1"><i class="fa-brands fa-linkedin contact-icon" style="color:#ffc107;margin-right:8px;"></i><span id="preview-linkedin"></span></div>
            <div class="mb-1"><i class="fa-brands fa-github contact-icon" style="color:#ffc107;margin-right:8px;"></i><span id="preview-github"></span></div>
          </div>
          <div class="section w-100">
            <h5 style="margin-top:2rem;font-weight:bold;"><i class="fa fa-graduation-cap contact-icon" style="color:#ffc107;margin-right:8px;"></i>Education</h5>
            <ul id="preview-education" class="mb-0"></ul>
          </div>
        </div>
        <!-- Right Panel -->
        <div class="col-md-8 right-panel text-dark" style="background:#fff;padding:2rem 2.5rem;min-height:100vh;">
          <div class="section-divider" style="border-left:3px solid #ffc107;padding-left:20px;margin-bottom:2.5rem;margin-top:2.5rem;">
            <div class="icon-title" style="font-weight:700;font-size:1.2rem;margin-bottom:1rem;display:flex;align-items:center;gap:10px;">
              <i class="fa fa-user" style="color:#ffc107;font-size:1.2rem;"></i>About Me
            </div>
            <p id="preview-about"></p>
          </div>
          <div class="section-divider" style="border-left:3px solid #ffc107;padding-left:20px;margin-bottom:2.5rem;margin-top:2.5rem;">
            <div class="icon-title" style="font-weight:700;font-size:1.2rem;margin-bottom:1rem;display:flex;align-items:center;gap:10px;">
              <i class="fa fa-briefcase" style="color:#ffc107;font-size:1.2rem;"></i>Job Experience
            </div>
            <ul id="preview-experience" class="mb-0"></ul>
          </div>
          <div class="section-divider" style="border-left:3px solid #ffc107;padding-left:20px;margin-bottom:2.5rem;margin-top:2.5rem;">
            <div class="icon-title" style="font-weight:700;font-size:1.2rem;margin-bottom:1rem;display:flex;align-items:center;gap:10px;">
              <i class="fa fa-folder-open" style="color:#ffc107;font-size:1.2rem;"></i>Projects
            </div>
            <ul id="preview-projects" class="mb-0"></ul>
          </div>
          <div class="section-divider" style="border-left:3px solid #ffc107;padding-left:20px;margin-bottom:2.5rem;margin-top:2.5rem;">
            <div class="icon-title" style="font-weight:700;font-size:1.2rem;margin-bottom:1rem;display:flex;align-items:center;gap:10px;">
              <i class="fa fa-cogs" style="color:#ffc107;font-size:1.2rem;"></i>Skills
            </div>
            <ul id="preview-skills" class="list-unstyled d-flex flex-row flex-wrap gap-2 justify-content-center align-items-center mb-3"></ul>
          </div>
          <div class="section-divider" style="border-left:3px solid #ffc107;padding-left:20px;margin-bottom:2.5rem;margin-top:2.5rem;">
            <div class="icon-title" style="font-weight:700;font-size:1.2rem;margin-bottom:1rem;display:flex;align-items:center;gap:10px;">
              <i class="fa fa-certificate" style="color:#ffc107;font-size:1.2rem;"></i>Certifications
            </div>
            <ul id="preview-certifications" class="list-unstyled mb-0"></ul>
          </div>
        </div>
      </div>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css">
    `;
  }

  if (selectedTemplate === "template3") {
    templateHTML = `
      <div class="template3-card" style="background:#254767;color:#FFFFFF;border-radius:10px;max-width:800px;margin:auto;padding: 20px;">
        <div class="template3-header">
          <div id="preview-img-container" style="display:none;">
            <img id="preview-img" src="" class="template3-img  mb-3 photo mb-3 mx-auto d-block" width="120" height="120" style="object-fit:cover; display:none;" alt="Profile Photo">
          </div>
          <div>
            <h1 id="preview-name" class="template3-title"></h1>
            <div id="preview-role" class="fw-bold" style="color:#FFFFFF;"></div>
          </div>
        </div>
        <div class="template3-contact">
          <div><i class="fa fa-envelope"></i><span id="preview-email"></span></div>
          <div><i class="fa fa-phone"></i><span id="preview-phone"></span></div>
            <div id="preview-address"></div>
          <div><i class="fa-brands fa-linkedin"></i><span id="preview-linkedin"></span></div>
          <div><i class="fa-brands fa-github"></i><span id="preview-github"></span></div>
        </div>
        <div class="template3-section">
          <h5>About Me</h5>
          <p id="preview-about"></p>
        </div>
        <div class="template3-section">
          <h5>Education</h5>
          <ul id="preview-education"></ul>
        </div>
        <div class="template3-section">
          <h5>Experience</h5>
          <ul id="preview-experience"></ul>
        </div>
        <div class="template3-section">
          <h5>Projects</h5>
          <ul id="preview-projects"></ul>
        </div>
        <div class="template3-section">
          <h5>Certifications</h5>
          <ul id="preview-certifications"></ul>
        </div>
        <div class="template3-section">
          <h5>Skills</h5>
          <ul id="preview-skills" class="template3-skills"></ul>
        </div>
      </div>

    `;
  }

  output.innerHTML = templateHTML;
  // Ensure Template 3 preview always uses correct colors
  if (selectedTemplate === "template3") {
    const card = output.querySelector('.template3-card');
    if (card) {
      card.style.background = "#254767";
      card.style.color = "#FFFFFF";
    }
    const skillsList = output.querySelector('.template3-skills');
    if (skillsList) {
      skillsList.querySelectorAll('li').forEach(li => {
        li.style.background = "#20344a";
        li.style.color = "#FFFFFF";
        li.style.border = "1px solid #FFFFFF";
      });
    }
    // Add spacing to contact icons in preview (clean, JS-based)
    const contactDivs = document.querySelectorAll('.template3-contact > div > i');
    contactDivs.forEach(icon => {
      // Add a spacing class or inline style for margin-right
      icon.style.marginRight = '10px';
    });
  }
  // Always update image preview after rendering
  updateProfileImage();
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
      field.closest('details').open = true;
      first ||= field;
    }
  }
  first?.focus();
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
  queueMicrotask(generatePreview);
});
