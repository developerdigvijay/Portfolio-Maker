// Keep layout choices separate from the data so hiding a section is reversible.
const sectionList = byId('layout-sections');
const defaultOrder = Object.keys(portfolioSections);
let sectionOrder = [...defaultOrder];
const excluded = new Set();

function layoutSettings() {
  const settings = {};
  const font = byId('portfolio-font').value;
  if (font) settings.font = font;
  if (sectionOrder.some((id, i) => id !== defaultOrder[i])) settings.order = [...sectionOrder];
  if (excluded.size) settings.hiddenSections = defaultOrder.filter(id => excluded.has(id));
  return settings;
}

function restoreLayout(draft = {}) {
  byId('portfolio-font').value = draft.font || '';
  sectionOrder = [...(draft.order || defaultOrder)];
  excluded.clear();
  for (const id of draft.hiddenSections || []) excluded.add(id);
  renderLayoutControls();
}

function renderLayoutControls() {
  const rows = sectionOrder.map((id, index) => {
    const title = portfolioSections[id][0];
    const row = document.createElement('li');
    row.dataset.section = id;
    row.append(byId('entry-controls').content.cloneNode(true));
    row.querySelector('h3').textContent = title;
    for (const move of row.querySelectorAll('[data-move]')) {
      const direction = move.dataset.move;
      move.disabled = direction === 'up' ? index === 0 : index === sectionOrder.length - 1;
      move.title = 'Move ' + title + ' ' + direction;
      move.setAttribute('aria-label', move.title);
    }
    const toggle = row.querySelector('[data-remove]');
    toggle.removeAttribute('data-remove');
    const hidden = excluded.has(id);
    toggle.dataset.toggle = id;
    toggle.title = (hidden ? 'Show ' : 'Hide ') + title;
    toggle.setAttribute('aria-label', toggle.title);
    toggle.querySelector('i').className = hidden ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
    if (hidden) row.querySelector('h3').append(element('small', 'Hidden'));
    return row;
  });
  sectionList.replaceChildren(...rows);
  byId('restore-sections').disabled = !layoutSettings().order && !excluded.size;
  for (const panel of builder.querySelectorAll('[data-content]')) {
    panel.classList.toggle('excluded', excluded.has(panel.dataset.content));
  }
}

function layoutChanged(message) {
  renderLayoutControls();
  generatePreview();
  updateReview();
  scheduleSave();
  byId('entry-status').textContent = message;
}

sectionList.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const id = button.closest('li').dataset.section;
  const title = portfolioSections[id][0];
  const index = sectionOrder.indexOf(id);
  const direction = button.dataset.move;
  let next = index;
  if (direction) {
    next += direction === 'up' ? -1 : 1;
    [sectionOrder[index], sectionOrder[next]] = [sectionOrder[next], id];
    layoutChanged(title + ' moved to position ' + (next + 1) + '.');
  } else {
    if (!excluded.delete(id)) excluded.add(id);
    layoutChanged(title + (excluded.has(id) ? ' hidden from the portfolio.' : ' shown in the portfolio.'));
  }
  const row = sectionList.children[next];
  const target = direction ? row.querySelector('[data-move="' + direction + '"]:enabled') ||
    row.querySelector('[data-move]:enabled') : row.querySelector('[data-toggle]');
  target.focus();
});

byId('restore-sections').addEventListener('click', () => {
  sectionOrder = [...defaultOrder];
  excluded.clear();
  layoutChanged('Default order restored. All sections enabled.');
  byId('layout-heading').focus();
});
restoreLayout();
