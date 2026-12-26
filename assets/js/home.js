const choices = document.querySelectorAll('[data-sample]');
const fullSample = document.getElementById('open-example');

choices.forEach(choice => {
  choice.addEventListener('click', () => {
    const design = choice.dataset.sample;
    renderExample(design);
    choices.forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
    fullSample.href = 'templates/' + design + '.html';
    fullSample.setAttribute('aria-label', 'Open ' + choice.textContent + ' sample');
  });
});

const menu = document.getElementById('navbarNav');
menu.querySelectorAll('a.nav-link[href^="#"]:not(.dropdown-toggle)').forEach(link => {
  link.addEventListener('click', () => bootstrap.Collapse.getInstance(menu)?.hide());
});
