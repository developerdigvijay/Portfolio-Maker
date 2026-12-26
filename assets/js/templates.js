// Only fixed design markup belongs here. User values are assigned as text in portfolio.js.
const portfolioSections = {
  about: ['About me', 'user'],
  education: ['Education', 'graduation-cap'],
  experience: ['Experience', 'briefcase'],
  projects: ['Projects', 'folder-open'],
  certifications: ['Certifications', 'certificate'],
  skills: ['Skills', 'cogs'],
};

function sectionMarkup(id, design) {
  const [title, icon] = portfolioSections[id];
  const tag = id === 'about' ? 'p' : 'ul';
  const heading = design === 'template2'
    ? '<i aria-hidden="true" class="fa fa-' + icon + '"></i>' + title
    : title;
  return `<section>
    <h5>${heading}</h5>
    <${tag} id="preview-${id}"></${tag}>
  </section>`;
}

function renderTemplate(design) {
  const output = document.getElementById('portfolio-output');
  const identity = `
    <div id="preview-img-container"></div>
    <h2 id="preview-name"></h2>
    <div class="contact-list">
      <div><i class="fa fa-envelope" aria-hidden="true"></i><span id="preview-email"></span></div>
      <div><i class="fa fa-phone" aria-hidden="true"></i><span id="preview-phone"></span></div>
      <div><i class="fa fa-location-dot" aria-hidden="true"></i><span id="preview-address"></span></div>
      <div><i class="fa-brands fa-linkedin" aria-hidden="true"></i><span id="preview-linkedin"></span></div>
      <div><i class="fa-brands fa-github" aria-hidden="true"></i><span id="preview-github"></span></div>
    </div>`;
  const section = id => sectionMarkup(id, design);
  const sections = Object.keys(portfolioSections);

  if (design === 'template3') {
    output.innerHTML = `<article class="template3-card">
      <header>${identity}</header>
      ${sections.map(section).join('')}
    </article>`;
  } else {
    const professional = design === 'template2';
    const sidebar = professional ? 'education' : 'skills';
    const layout = professional ? 'd-flex cv-layout' : 'row g-0 minimal-layout';
    output.innerHTML = `<article class="${layout}">
      <div class="col-md-4 left-panel">${identity}${section(sidebar)}</div>
      <div class="col-md-8 right-panel">
        ${sections.filter(id => id !== sidebar).map(section).join('')}
      </div>
    </article>`;
  }
}

const example = document.querySelector('[data-example]');
if (example) renderExample(example.dataset.example);

function renderExample(design) {
  renderTemplate(design);
  const sample = {
    name: 'Avery Patel', email: 'avery@example.com', phone: '+1 202 555 0148',
    address: 'Pune, India', about: 'I build accessible websites and design systems for small teams.',
  };
  for (const [field, value] of Object.entries(sample)) {
    document.getElementById('preview-' + field).textContent = value;
  }
  for (const id of ['linkedin', 'github']) document.getElementById('preview-' + id).parentElement.hidden = true;
  const lists = {
    skills: ['HTML', 'CSS', 'JavaScript'],
    education: ['BSc Computer Science, 2023'], experience: ['Frontend developer, Example Studio'],
    projects: ['City guide — a mobile guide to local events'],
    certifications: ['Web accessibility fundamentals, 2024'],
  };
  for (const [field, items] of Object.entries(lists)) {
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      document.getElementById('preview-' + field).append(li);
    }
  }
}
