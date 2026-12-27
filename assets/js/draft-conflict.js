const conflictDialog = byId('draft-conflict');
const conflictForm = conflictDialog.querySelector('form');
const applyVersion = conflictForm.querySelector('[type=submit]');
const compareFields = {
  font: 'Font', order: 'Section order', hiddenSections: 'Hidden sections',
  fullName: 'Name', email: 'Email', phone: 'Phone', address: 'Location',
  linkedin: 'LinkedIn', github: 'GitHub', about: 'About', photo: 'Photo',
  education: 'Education', experience: 'Experience', project: 'Projects',
  skills: 'Skills', certification: 'Certifications', templateSelector: 'Template', palette: 'Color palette',
};

function describeValue(id, value, title) {
  const cell = document.createElement('div');
  cell.append(element('small', title));
  if (id === 'photo' && value) {
    const image = new Image();
    image.alt = 'Profile photo';
    image.src = value;
    cell.append(image);
    return cell;
  }
  let text = id === 'font' && !value ? 'Template default' : value;
  if (id === 'templateSelector') text = designNames[value];
  if (id === 'order' || id === 'hiddenSections') {
    text = value?.map(key => portfolioSections[key][0]).join(' · ') || (id === 'order' ? 'Template order' : 'None');
  } else if (Array.isArray(value)) {
    text = value.map(row => row.filter(Boolean).join(' · ')).filter(Boolean).join('\n\n');
  }
  cell.append(text || '—');
  return cell;
}

function reviewConflict() {
  if (conflictDialog.open) return;
  const table = byId('draft-differences');
  const local = currentDraft();
  const saved = conflict.draft;
  table.replaceChildren();
  for (const [id, label] of Object.entries(compareFields)) {
    const here = id === 'palette' && local ? local.palette || 'Original' : local?.[id];
    const there = id === 'palette' && saved ? saved.palette || 'Original' : saved?.[id];
    if (JSON.stringify(here) === JSON.stringify(there)) continue;
    if (!local || !saved) {
      const value = here ?? there;
      if (!value || (Array.isArray(value) && !value.flat().some(Boolean))) continue;
    }
    const row = element('div', '');
    row.className = 'versions';
    row.append(describeValue(id, here, 'This tab'), describeValue(id, there, 'Saved draft'));
    table.append(element('h3', label), row);
  }
  if (!table.childElementCount) table.append(element('h3', 'Both versions now match.'));
  conflictForm.reset();
  applyVersion.disabled = true;
  byId('choice-result').textContent = !saved ? 'The saved draft was cleared.' :
    !local ? 'This tab has an empty portfolio.' : 'Neither version changes until you apply a choice.';
  conflictDialog.showModal();
  table.scrollTop = 0;
}

byId('decide-later').addEventListener('click', () => conflictDialog.close());
conflictForm.addEventListener('change', () => {
  applyVersion.disabled = false;
  byId('choice-result').textContent = conflictForm.elements.version.value === 'saved'
    ? 'Reload the latest saved draft and discard edits in this tab.'
    : currentDraft() ? 'Replace the saved draft with this tab’s version.' : 'Clear the saved draft on your account.';
});

conflictForm.addEventListener('submit', event => {
  event.preventDefault();
  conflictDialog.close();
  if (conflictForm.elements.version.value === 'saved') {
    dirty = false;
    clearDesignLink();
    location.reload();
    return;
  }
  // Only replace the version that was reviewed. Another change will pause saving again.
  revision = conflict.revision;
  conflict = null;
  saveDraft();
});
