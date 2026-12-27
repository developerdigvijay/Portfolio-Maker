function setupSkills() {
  const input = byId('skills');
  const list = byId('skill-list');
  const summary = byId('skill-count');
  const status = byId('entry-status');
  const notice = byId('removal-notice').content.firstElementChild.cloneNode(true);
  const undo = notice.querySelector('button');
  list.before(notice);
  let previous;

  function render() {
    const names = parseSkills(input.value);
    summary.hidden = !names.length;
    summary.textContent = names.length + (names.length === 1 ? ' skill' : ' skills');
    list.replaceChildren(...names.map((name, index) => {
      const row = document.createElement('li');
      row.append(byId('entry-controls').content.cloneNode(true));
      row.querySelector('h3').textContent = name;
      for (const button of row.querySelectorAll('button')) {
        const direction = button.dataset.move;
        button.disabled = direction === 'up' && index === 0 ||
          direction === 'down' && index === names.length - 1;
        button.title = direction ? 'Move ' + name + ' ' + direction : 'Remove ' + name;
        button.setAttribute('aria-label', button.title);
      }
      return row;
    }));
  }

  function clearUndo() {
    previous = null;
    notice.hidden = true;
    notice.querySelector('span').textContent = '';
  }

  function apply(text, message) {
    input.value = text;
    render();
    populatePortfolio();
    scheduleSave();
    status.textContent = message;
  }

  function focusRow(index, direction) {
    const row = list.children[index];
    const button = direction && row.querySelector('[data-move="' + direction + '"]:enabled');
    (button || row.querySelector('button:enabled')).focus();
  }

  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const index = Array.from(list.children).indexOf(button.closest('li'));
    const names = parseSkills(input.value);
    const name = names[index];
    const direction = button.dataset.move;
    const separator = input.value.includes('\n') ? '\n' : ', ';
    previous = { text: input.value, index, name };
    let message;
    let target;
    if (direction) {
      target = index + (direction === 'up' ? -1 : 1);
      [names[index], names[target]] = [names[target], name];
      message = name + ' moved to position ' + (target + 1) + ' of ' + names.length + '.';
    } else {
      names.splice(index, 1);
      message = name + ' removed.';
    }
    notice.querySelector('span').textContent = message;
    notice.hidden = false;
    apply(names.join(separator), message);
    if (direction) focusRow(target, direction);
    else undo.focus();
  });

  undo.addEventListener('click', () => {
    const { text, index, name } = previous;
    clearUndo();
    apply(text, name + ' restored.');
    focusRow(index);
  });

  input.addEventListener('input', () => {
    clearUndo();
    render();
  });
  return { render, clearUndo };
}

const skillEditor = setupSkills();
