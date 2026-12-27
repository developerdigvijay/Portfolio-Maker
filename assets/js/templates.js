// Only fixed markup belongs here. Portfolio values are inserted as text by portfolio.js.
const portfolioSections = {
  about: ['About me', 'user'],
  experience: ['Experience', 'briefcase'],
  projects: ['Projects', 'folder-open'],
  education: ['Education', 'graduation-cap'],
  skills: ['Skills', 'layer-group'],
  certifications: ['Certifications', 'certificate'],
};

function sectionMarkup(id, design) {
  const [title, icon] = portfolioSections[id];
  const tag = id === 'about' ? 'p' : 'ul';
  const symbol = design === 'template2'
    ? '<i aria-hidden="true" class="fa-solid fa-' + icon + '"></i>'
    : '';
  return `<section>
    <h3>${symbol}${title}</h3>
    <${tag} id="preview-${id}"></${tag}>
  </section>`;
}

function renderTemplate(design) {
  const output = document.getElementById('portfolio-output');
  const identity = `
    <div id="preview-img-container" hidden></div>
    <div class="identity-text">
      <h2 id="preview-name"></h2>
      <div class="contact-list">
        <div><i class="fa fa-envelope" aria-hidden="true"></i><span id="preview-email"></span></div>
        <div><i class="fa fa-phone" aria-hidden="true"></i><span id="preview-phone"></span></div>
        <div><i class="fa fa-location-dot" aria-hidden="true"></i><span id="preview-address"></span></div>
        <div><i class="fa-brands fa-linkedin" aria-hidden="true"></i><span id="preview-linkedin"></span></div>
        <div><i class="fa-brands fa-github" aria-hidden="true"></i><span id="preview-github"></span></div>
      </div>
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
    output.innerHTML = `<article class="${professional ? 'cv-layout' : 'minimal-layout'}">
      <div class="left-panel">${identity}${section(sidebar)}</div>
      <div class="right-panel">
        ${sections.filter(id => id !== sidebar).map(section).join('')}
      </div>
    </article>`;
  }
}

function renderExample(design, layout = {}) {
  renderTemplate(design);
  renderPhoto('/assets/images/portrait.jpg');
  fillPortfolio({
    ...layout,
    fullName: 'Avery Patel', email: 'avery@example.com', phone: '',
    address: 'Pune, India', linkedin: '', github: '',
    about: 'I’m a product designer in Pune. I work on maps, public transport and the details that make a city easier to navigate.',
    experience: [['Product designer', 'Independent', '2023-07', 'Present', 'Designed a route planner that shows walking distances and step-free entrances at each stop.']],
    project: [['Pune on foot', '', 'Figma, MapLibre', 'A guide to shaded walks and quiet streets, built with notes from local walking groups.']],
    education: [['Bachelor of Design', 'Pune University', '2020-07', '2023-05', '']],
    certification: [['Web accessibility fundamentals', '', '2024-03', '']],
    skills: 'Interaction design, User research, Prototyping, Figma',
  }, { sample: true });
}

const example = document.querySelector('[data-example]');
if (example) renderExample(example.dataset.example);
