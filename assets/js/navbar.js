const accountStatus = document.createElement('div');
accountStatus.className = 'text-center bg-dark text-warning';
accountStatus.setAttribute('role', 'status');
document.querySelector('nav').after(accountStatus);

function showAccount(data) {
  document.getElementById('userDropdown').style.display = data.authenticated ? '' : 'none';
  for (const id of ['loginNav', 'signupNav']) {
    document.getElementById(id).hidden = data.authenticated;
  }
  document.getElementById('navbarUserName').textContent = data.name || '';
}

const currentUser = fetch('/api/user', { cache: 'no-store' })
  .then(response => {
    if (!response.ok) throw new Error();
    return response.json();
  })
  .then(data => {
    showAccount(data);
    return data;
  })
  .catch(() => {
    accountStatus.textContent = 'Could not load your account. Refresh to retry.';
    return null;
  });

document.getElementById('logoutBtn').addEventListener('click', async event => {
  event.preventDefault();
  const button = event.currentTarget;
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  try {
    if (window.flushDraft && !await window.flushDraft()) return;
    const response = await fetch('/api/logout', { method: 'POST' });
    if (!response.ok) throw new Error();
    location.assign('/login.html');
  } catch {
    accountStatus.textContent = 'Could not log out. Please retry.';
  } finally {
    button.removeAttribute('aria-busy');
  }
});
