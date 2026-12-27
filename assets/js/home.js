const choices = document.querySelectorAll('[data-sample]');
const createPortfolio = document.getElementById('createPortfolioBtn');
const fullSample = document.getElementById('open-example');

choices.forEach(choice => {
  choice.addEventListener('click', () => {
    const design = choice.dataset.sample;
    const name = choice.querySelector('strong').textContent;
    renderExample(design);
    document.getElementById('use-example').textContent = 'Use ' + name;
    for (const link of document.querySelectorAll('#use-example, #createPortfolioBtn, #loginNav a, #signupNav a')) {
      link.hash = design;
    }
    createPortfolio.querySelector('span').textContent = 'Use ' + name;
    choices.forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
    fullSample.href = 'templates/' + design + '.html';
    fullSample.setAttribute('aria-label', 'Full preview of ' + name);
  });
});

const menu = document.getElementById('navbarNav');
menu.querySelectorAll('a.nav-link[href^="#"]:not(.dropdown-toggle)').forEach(link => {
  link.addEventListener('click', () => bootstrap.Collapse.getInstance(menu)?.hide());
});
