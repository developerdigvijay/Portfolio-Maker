function fieldError(input) {
  if (input.disabled) return '';
  const value = input.value.trim();
  if (input.required && !value) return 'This field is required.';
  // Unfinished numbers and dates expose an empty value while the user is editing.
  if (input.validity.badInput) {
    return input.type === 'month' ? 'Complete the month and year or clear the date.' : 'Enter a valid number or clear the field.';
  }
  if (!value) return '';
  if (input.type === 'email' && input.validity.typeMismatch) return 'Enter an email like name@example.com.';
  if (input.type === 'url') {
    const url = safeURL(value);
    if (!url) return 'Use a complete http:// or https:// link.';
    const domain = { linkedin: 'linkedin.com', github: 'github.com' }[input.id];
    if (domain && ![domain, 'www.' + domain].includes(url.hostname)) {
      return 'Use a link from ' + domain + '.';
    }
  }
  if (input.type === 'tel' && (!/^[+()\d.\s-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) {
    return 'Enter a phone number with at least 7 digits.';
  }
  if (input.type === 'month') {
    const dates = input.closest('.row').querySelectorAll('input[type=month]');
    if (input === dates[1] && input.valueAsNumber < dates[0].valueAsNumber) {
      return 'End date cannot be earlier than the start date.';
    }
  }
  return input.validationMessage;
}

function showError(field, message) {
  const feedback = field.parentElement.querySelector('.field-error');
  if (feedback.textContent === message && feedback.hidden === !message && field.hasAttribute('aria-invalid')) return;
  field.classList.toggle('is-invalid', Boolean(message));
  field.setAttribute('aria-invalid', String(Boolean(message)));
  feedback.textContent = message;
  feedback.hidden = !message;
}

// Only start showing errors after the user asks to print.
let reviewing = false;
let lastField = null;

function updateReview() {
  if (!reviewing) return;
  for (const field of builder.querySelectorAll('input.form-control, textarea')) {
    showError(field, fieldError(field));
  }
  updateIssueCounts();
}

function updateIssueCounts() {
  let total = 0;
  for (const step of steps) {
    const panel = byId(step.getAttribute('aria-controls'));
    const count = panel.querySelectorAll('.is-invalid').length;
    total += count;
    if (Number(step.dataset.issues || 0) === count) continue;
    if (count) {
      step.dataset.issues = count;
      step.setAttribute('aria-label', step.textContent + ', ' + count + (count === 1 ? ' issue' : ' issues'));
    } else {
      delete step.dataset.issues;
      step.removeAttribute('aria-label');
    }
  }
  const count = byId('issue-count');
  const message = total === 1 ? '1 field to fix' : total + ' fields to fix';
  byId('export-issues').hidden = total === 0;
  if (count.textContent !== message) {
    count.textContent = message;
    byId('next-issue').textContent = total === 1 ? 'Go to field' : 'Next issue';
  }
}

function clearReview() {
  reviewing = false;
  lastField = null;
  builder.querySelectorAll('.is-invalid').forEach(field => showError(field, ''));
  updateIssueCounts();
}

function focusIssue(field) {
  const panel = field.closest('section');
  selectPanel(steps.findIndex(step => step.getAttribute('aria-controls') === panel.id));
  field.focus({ preventScroll: true });
  // Center the field in the space below the sticky save and review controls.
  const rect = field.getBoundingClientRect();
  const top = saveLine.getBoundingClientRect().bottom;
  const bottom = fields.getBoundingClientRect().bottom;
  fields.scrollTop += (rect.top + rect.bottom - top - bottom) / 2;
}

function validateForm() {
  reviewing = true;
  updateReview();
  const first = builder.querySelector('.is-invalid');
  if (first) focusIssue(first);
  return !first;
}

builder.addEventListener('input', updateReview);
builder.addEventListener('focusin', event => {
  if (event.target.matches('input, textarea')) lastField = event.target;
});

byId('next-issue').addEventListener('click', () => {
  const issues = [...builder.querySelectorAll('.is-invalid')];
  if (!issues.length) return;
  // Keep moving forward even if the previous issue has just been fixed.
  const next = lastField?.isConnected && issues.find(field =>
    lastField.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING);
  focusIssue(next || issues[0]);
});

let nextFieldId = 1;
function setupFields(root) {
  root.querySelectorAll('input.form-control, textarea').forEach(field => {
    const parent = field.parentElement;
    if (!field.id || root !== builder) field.id = 'entry-' + nextFieldId++;
    parent.querySelector('label').htmlFor = field.id;
    parent.querySelector('.field-error')?.remove();
    const feedback = element('div', '');
    feedback.id = field.id + '-error';
    const help = { profileImg: 'photo-error', skills: 'skills-help' }[field.id];
    field.setAttribute('aria-describedby', help ? help + ' ' + feedback.id : feedback.id);
    feedback.className = 'field-error';
    feedback.setAttribute('role', 'alert');
    parent.append(feedback);
    showError(field, '');
  });
}

setupFields(builder);
