// The checkbox uses the existing end-month slot, keeping every saved row the same length.
const present = 'Present';

function entryValues(row) {
  return Array.from(row.querySelectorAll('.form-control'), field =>
    field.hasAttribute('data-end-month') && field.disabled ? present : field.value);
}

function setEntryValues(row, values = []) {
  row.querySelectorAll('.form-control').forEach((field, i) => {
    const value = values[i] || '';
    if (field.hasAttribute('data-end-month')) {
      const current = value === present;
      row.querySelector('.ongoing').checked = current;
      field.disabled = current;
      field.value = current ? '' : value;
    } else {
      field.value = value;
    }
  });
}

// The order of the form rows is also the order used by the draft, preview and PDF.
function setupEntryList(type) {
  const group = byId(type + '-section');
  const add = builder.querySelector('[data-add="' + type + '"]');
  const label = type[0].toUpperCase() + type.slice(1);
  group.firstElementChild.prepend(byId('entry-controls').content.cloneNode(true));
  const blank = group.firstElementChild.cloneNode(true);
  const notice = byId('removal-notice').content.firstElementChild.cloneNode(true);
  const undo = notice.querySelector('button');
  group.before(notice);
  let removed;

  function newRow(values) {
    const row = blank.cloneNode(true);
    setupFields(row);
    setEntryValues(row, values);
    return row;
  }

  function updateControls() {
    const count = group.childElementCount;
    Array.from(group.children).forEach((row, index) => {
      const name = label + ' ' + (index + 1);
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', name);
      row.querySelector('h3').textContent = name;
      for (const move of row.querySelectorAll('[data-move]')) {
        const direction = move.dataset.move;
        move.hidden = count === 1;
        move.disabled = direction === 'up' ? index === 0 : index === count - 1;
        move.title = 'Move ' + name + ' ' + direction;
        move.setAttribute('aria-label', move.title);
      }
      const remove = row.querySelector('[data-remove]');
      remove.disabled = count === 1 && !entryValues(row).some(Boolean);
      remove.title = 'Remove ' + name;
      remove.setAttribute('aria-label', remove.title);
    });
  }

  function changed() {
    updateControls();
    updateReview();
    populatePortfolio();
    scheduleSave();
  }

  function focusControl(control) {
    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  add.addEventListener('click', () => {
    const row = newRow();
    group.append(row);
    changed();
    focusControl(row.querySelector('input'));
  });

  group.addEventListener('input', event => {
    if (event.target.matches('.ongoing')) {
      const row = event.target.closest('.row');
      row.querySelector('[data-end-month]').disabled = event.target.checked;
    }
    if (group.childElementCount === 1) {
      group.querySelector('[data-remove]').disabled = !entryValues(group.firstElementChild).some(Boolean);
    }
  });

  group.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const row = button.closest('.row');
    if (button.hasAttribute('data-remove')) {
      const index = Array.from(group.children).indexOf(row);
      // The draft format requires at least one row, even for an empty section.
      const placeholder = group.childElementCount === 1 ? newRow() : null;
      removed = { row, index, placeholder };
      row.remove();
      if (placeholder) group.append(placeholder);
      changed();
      const title = row.querySelector('input').value.trim();
      const name = title ? '“' + title + '”' : label + ' ' + (index + 1);
      const message = name + ' removed.';
      notice.querySelector('span').textContent = message;
      notice.hidden = false;
      byId('entry-status').textContent = message;
      focusControl(undo);
      return;
    }

    const up = button.dataset.move === 'up';
    if (up) row.previousElementSibling.before(row);
    else row.nextElementSibling.after(row);
    changed();
    const position = Array.from(group.children).indexOf(row) + 1;
    byId('entry-status').textContent = label + ' moved to position ' + position + ' of ' + group.childElementCount + '.';
    focusControl(button.disabled ? row.querySelector('[data-move]:enabled') : button);
  });

  undo.addEventListener('click', () => {
    const { row, index, placeholder } = removed;
    if (placeholder && !entryValues(placeholder).some(Boolean)) placeholder.remove();
    group.insertBefore(row, group.children[index] || null);
    removed = null;
    notice.hidden = true;
    changed();
    byId('entry-status').textContent = label + ' restored.';
    focusControl(row.querySelector('input'));
  });

  updateControls();

  return function replaceRows(rows = [[]]) {
    removed = null;
    notice.hidden = true;
    notice.querySelector('span').textContent = '';
    group.replaceChildren(...rows.map(newRow));
    updateControls();
  };
}

const replaceEntries = {};
for (const type of Object.keys(sections)) replaceEntries[type] = setupEntryList(type);
