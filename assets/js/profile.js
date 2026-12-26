const field = id => document.getElementById(id);

currentUser.then(data => {
  document.querySelector('main').setAttribute('aria-busy', 'false');
  if (!data) {
    field('profilePageUserName').textContent = 'Account unavailable';
    return;
  }
  if (!data.authenticated) return location.replace('/login.html');
  field('account-details').hidden = false;
  field('profilePageUserName').textContent = field('account-name').value = data.name;
  field('profilePageUserEmail').textContent = data.email;
  field('joiningDate').textContent = data.joinedAt ? new Date(data.joinedAt).toLocaleDateString() : '—';
  field('draft-summary').textContent = data.hasDraft ? 'Your last draft is ready to edit.' : 'Create your first draft.';
  field('continue').textContent = data.hasDraft ? 'Continue editing' : 'Create portfolio';
  const start = data.sessionStart || Date.now();
  function tick() {
    const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
    field('sessionTime').textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(n => String(n).padStart(2, '0')).join(':');
  }
  tick();
  setInterval(tick, 1000);
});

async function updateAccount(button, route, method, body) {
  const message = button.nextElementSibling;
  button.disabled = true;
  message.textContent = 'Working…';
  try {
    const response = await fetch('/api/' + route, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (response.status === 401) return location.replace('/login.html');
    const data = await response.json();
    if (!response.ok) {
      message.textContent = data.error || 'Please retry.';
      return;
    }
    message.textContent = 'Saved.';
    return data;
  } catch {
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
  field('profilePageUserName').textContent = field('account-name').value = data.name;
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
