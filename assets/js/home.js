const choices = document.querySelectorAll('[data-sample]');
const fullSample = document.getElementById('open-example');

function showChoice(choice) {
  const design = choice.dataset.sample;
  const name = choice.querySelector('strong').textContent;
  renderExample(design);
  document.getElementById('use-example').textContent = 'Use ' + name;
  for (const link of document.querySelectorAll('#use-example, #createPortfolioBtn, #loginNav a, #signupNav a')) {
    link.hash = design;
  }
  choices.forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
  fullSample.href = 'templates/' + design + '.html';
  fullSample.setAttribute('aria-label', 'Full preview of ' + name);
}

const returningDesign = new URLSearchParams(location.search).get('design');
choices.forEach(choice => {
  if (choice.dataset.sample === returningDesign) showChoice(choice);
  choice.addEventListener('click', () => showChoice(choice));
});

const menu = document.getElementById('navbarNav');
menu.querySelectorAll('a.nav-link[href^="#"]:not(.dropdown-toggle)').forEach(link => {
  link.addEventListener('click', () => bootstrap.Collapse.getInstance(menu)?.hide());
});
