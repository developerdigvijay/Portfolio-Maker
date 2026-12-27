const accountStatus = document.createElement('div');
accountStatus.setAttribute('role', 'status');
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

let navigating = false;
async function followLink(event) {
  const link = event.currentTarget;
  const logout = link.id === 'logoutBtn';
  if (!logout && (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download'))) return;

  event.preventDefault();
  if (navigating) return;
  navigating = true;
  link.setAttribute('aria-busy', 'true');
  try {
    if (window.flushDraft && !await window.flushDraft()) {
      document.getElementById('save-draft').focus();
      return;
    }
    if (!logout) return location.assign(link.href);
    const response = await fetch('/api/logout', { method: 'POST' });
    if (!response.ok) throw new Error();
    location.assign('/login.html');
  } catch {
    accountStatus.textContent = logout ? 'Could not log out. Please retry.' : 'Could not leave the editor. Please retry.';
  } finally {
    navigating = false;
    link.removeAttribute('aria-busy');
  }
}

document.getElementById('logoutBtn').addEventListener('click', followLink);
if (window.flushDraft) {
  document.querySelectorAll('nav a[href="index.html"], nav a[href="profile.html"]').forEach(link => {
    link.addEventListener('click', followLink);
  });
}
