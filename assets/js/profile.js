const field = id => document.getElementById(id);

function displayName(name) {
  field('profilePageUserName').textContent = field('account-name').value = name;
  field('initials').textContent = name.trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toUpperCase();
}

function showEmptyPortfolio() {
  field('draft-message').hidden = true;
  document.querySelector('.samples').hidden = false;
  field('draft-title').textContent = 'Create your first portfolio';
  field('draft-summary').textContent = 'Choose a design and add your details.';
  field('continue').textContent = 'Create portfolio';
}

async function showPortfolio(hasDraft) {
  const message = field('draft-message');
  if (!hasDraft) return showEmptyPortfolio();
  field('continue').textContent = 'Continue editing';
  try {
    const response = await fetch('/api/draft', { cache: 'no-store' });
    if (response.status === 401) return location.replace('/login.html');
    if (!response.ok) throw new Error();
    const { draft } = await response.json();
    message.hidden = true;
    if (!draft) return showEmptyPortfolio();
    const projects = draft.project.filter(row => row.some(value => value.trim())).length;
    const skills = parseSkills(draft.skills).length;
    field('draft-title').textContent = designNames[draft.templateSelector] + ' template';
    field('draft-summary').textContent = [
      projects + (projects === 1 ? ' project' : ' projects'),
      skills + (skills === 1 ? ' skill' : ' skills'),
    ].join(' · ');
    field('draft-badge').hidden = false;
    renderTemplate(draft.templateSelector);
    fillPortfolio(draft);
    renderPhoto(draft.photo);
    const output = field('portfolio-output');
    output.dataset.palette = draft.palette || '';
    if (!draft.photo && ![...output.querySelectorAll('[id^="preview-"]')].some(node => node.textContent.trim())) {
      message.textContent = 'Your design is saved. Add your first details in the editor.';
      message.hidden = false;
      return;
    }
    output.hidden = false;
    output.parentElement.tabIndex = 0;
  } catch {
    message.hidden = false;
    message.textContent = 'Preview unavailable. Reopen the editor to check your draft.';
  }
}

currentUser.then(data => {
  document.querySelector('main').setAttribute('aria-busy', 'false');
  if (!data) {
    field('loading').textContent = 'Account unavailable';
    return;
  }
  if (!data.authenticated) return location.replace('/login.html');
  field('loading').hidden = true;
  field('account-details').hidden = false;
  displayName(data.name);
  field('profilePageUserEmail').textContent = data.email;
  field('joiningDate').textContent = data.joinedAt ? new Date(data.joinedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';
  showPortfolio(data.hasDraft);
  const start = data.sessionStart || Date.now();
  function tick() {
    const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
    field('sessionTime').textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(n => String(n).padStart(2, '0')).join(':');
  }
  tick();
  let timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    clearInterval(timer);
    if (!document.hidden) {
      tick();
      timer = setInterval(tick, 1000);
    }
  });
});

async function updateAccount(button, route, method, body) {
  const message = button.nextElementSibling;
  button.disabled = true;
  message.dataset.error = 'false';
  message.textContent = 'Working…';
  try {
    const response = await fetch('/api/' + route, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (response.status === 401) return location.replace('/login.html');
    const data = await response.json();
    if (!response.ok) {
      message.dataset.error = 'true';
      message.textContent = data.error || 'Please retry.';
      return;
    }
    message.textContent = 'Saved.';
    return data;
  } catch {
    message.dataset.error = 'true';
    message.textContent = 'Could not save. Check your connection and retry.';
  } finally {
    button.disabled = false;
  }
}

field('name-form').addEventListener('submit', async event => {
  event.preventDefault();
  const data = await updateAccount(event.target.querySelector('button'), 'profile', 'PATCH',
    { name: field('account-name').value });
  if (!data) return;
  displayName(data.name);
  showAccount({ authenticated: true, name: data.name });
});

field('password-form').addEventListener('submit', async event => {
  event.preventDefault();
  const result = await updateAccount(event.target.querySelector('button'), 'change-password', 'POST', {
    current: field('current').value, password: field('new-password').value,
  });
  if (result) event.target.reset();
});

field('deleteAccountBtn').addEventListener('click', async event => {
  if (!confirm('Permanently delete your account and portfolio? This cannot be undone.')) return;
  if (await updateAccount(event.currentTarget, 'delete-account', 'DELETE')) location.replace('/');
});
