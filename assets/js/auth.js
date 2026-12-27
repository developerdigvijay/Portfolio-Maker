const registering = Boolean(document.getElementById('registerForm'));
const action = registering ? 'register' : 'login';
const accountForm = document.getElementById(action + 'Form');
const feedback = document.getElementById(action + 'Error');
const submit = accountForm.querySelector('[type=submit]');
const label = submit.textContent;

const chosenDesign = requestedDesign();
if (chosenDesign) {
  const proof = document.querySelector('.proof-frame');
  proof.append(proof.querySelector('[data-design="' + chosenDesign + '"]'));
  document.getElementById('proof-label').textContent = '0' + chosenDesign.slice(-1) + ' / ' + designNames[chosenDesign];
  const start = registering ? 'Sign up' : 'Log in';
  document.querySelector('.subtitle').textContent =
    start + ' to continue with the ' + designNames[chosenDesign] + ' template.';
  document.querySelector('.alternate a').hash = chosenDesign;
  document.querySelector('.intro a').search = '?design=' + chosenDesign;
}

accountForm.addEventListener('input', () => {
  feedback.textContent = '';
  if (registering) document.getElementById('confirmPassword').setCustomValidity('');
});

accountForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const body = {
    email: document.getElementById('email').value.trim(),
    password: document.getElementById('password').value,
  };
  if (registering) {
    body.name = document.getElementById('name').value.trim();
    const confirmation = document.getElementById('confirmPassword');
    confirmation.setCustomValidity(body.password === confirmation.value ? '' : 'Passwords do not match.');
  }
  accountForm.classList.add('was-validated');
  if (!accountForm.checkValidity()) {
    accountForm.querySelector(':invalid')?.focus();
    return;
  }
  feedback.textContent = '';
  submit.disabled = true;
  submit.textContent = registering ? 'Creating account…' : 'Signing in…';
  try {
    const response = await fetch('/api/' + action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (response.ok && data.success) {
      location.assign('/form.html' + (chosenDesign ? '#' + chosenDesign : ''));
      return;
    }
    feedback.textContent = data.error || 'Please try again.';
  } catch {
    feedback.textContent = 'Could not connect. Check your connection and retry.';
  }
  submit.disabled = false;
  submit.textContent = label;
});
