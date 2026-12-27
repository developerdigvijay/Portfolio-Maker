const filesDialog = byId('portfolio-files');
const filesStatus = byId('files-status');
const backupInput = byId('backup-file');
const confirmation = byId('restore-confirm');
let importedDraft;

function showFileStatus(text, state = '') {
  filesStatus.dataset.state = state;
  filesStatus.textContent = text;
}

function cancelRestore() {
  importedDraft = null;
  backupInput.value = '';
  confirmation.hidden = true;
  showFileStatus('');
}

for (const button of document.querySelectorAll('[data-files]')) {
  button.addEventListener('click', () => {
    if (!ready) return;
    filesDialog.showModal();
    showFileStatus(pendingPhoto ? 'Preparing photo…' : '');
  });
}
byId('files-close').addEventListener('click', () => filesDialog.close());
filesDialog.addEventListener('close', cancelRestore);
byId('cancel-restore').addEventListener('click', () => {
  cancelRestore();
  byId('import').focus();
});

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

byId('backup').addEventListener('click', async () => {
  while (pendingPhoto) await pendingPhoto;
  if (!filesDialog.open) return;
  const draft = currentDraft();
  if (!draft) {
    showFileStatus('Add something to your draft before making a backup.');
    return;
  }
  const date = new Date().toISOString().slice(0, 10);
  download('portfolio-backup-' + date + '.json', JSON.stringify({ version: 1, draft }), 'application/json');
  showFileStatus('Backup download requested.', 'success');
});

byId('import').addEventListener('click', () => {
  cancelRestore();
  backupInput.click();
});

backupInput.addEventListener('change', async () => {
  const file = backupInput.files[0];
  if (!file) return;
  showFileStatus('Checking backup…');
  try {
    if (file.size > 1048576) throw new Error();
    const draft = readBackup(await file.text());
    if (draft.photo) {
      const image = new Image();
      image.src = draft.photo;
      await image.decode();
      if (image.naturalWidth !== 360 || image.naturalHeight !== 360) throw new Error();
    }
    if (!filesDialog.open || file !== backupInput.files[0]) return;
    importedDraft = draft;
    byId('restore-summary').textContent = (draft.fullName || 'Untitled portfolio') + ' · ' +
      designNames[draft.templateSelector] + ' · ' + draft.project.filter(row => row.some(Boolean)).length + ' project(s)';
    showFileStatus('');
    confirmation.hidden = false;
    byId('cancel-restore').focus();
  } catch {
    if (file === backupInput.files[0]) {
      cancelRestore();
      showFileStatus('Choose a valid Portfolio Maker JSON backup up to 1 MB. Your draft is unchanged.', 'error');
    }
  }
});

byId('apply-restore').addEventListener('click', async () => {
  const draft = importedDraft;
  if (!draft) return;
  while (pendingPhoto) await pendingPhoto;
  if (!filesDialog.open || importedDraft !== draft) return;
  if (conflict) {
    showFileStatus('Close this window and review the changes from the other tab first.', 'error');
    return;
  }
  clearReview();
  skillEditor.clearUndo();
  clearPhoto();
  restore(draft);
  clearDesignLink();
  scheduleSave();
  filesDialog.close();
  selectPanel(0);
});

// Serialize only rendered, visible content. No session, scripts, editor controls or remote assets.
function portfolioPage() {
  const copy = byId('portfolio-output').cloneNode(true);
  copy.querySelectorAll('[hidden], i').forEach(node => node.remove());
  const page = document.implementation.createHTMLDocument(byId('fullName').value + ' · Portfolio');
  page.documentElement.lang = 'en';
  page.head.insertAdjacentHTML('afterbegin', `<meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">`);
  const style = element('style', `* { box-sizing:border-box } body { margin:0 }
    @media screen { body { background:#e8ecef;padding:clamp(.5rem,3vw,3rem) }
    #portfolio-output { max-width:960px;margin:auto } }`);
  for (const file of ['templates.css', 'print.css']) {
    const sheet = document.querySelector('link[href$="/' + file + '"]').sheet;
    style.textContent += Array.from(sheet.cssRules, rule => rule.cssText).join('\n');
  }
  page.head.append(style);
  page.body.append(copy);
  return '<!doctype html>\n' + page.documentElement.outerHTML;
}

byId('export-html').addEventListener('click', async () => {
  while (pendingPhoto) await pendingPhoto;
  if (!filesDialog.open) return;
  filesDialog.close();
  if (!validateForm()) return;
  populatePortfolio();
  try {
    download('portfolio.html', portfolioPage(), 'text/html;charset=utf-8');
  } catch {
    filesDialog.showModal();
    showFileStatus('Could not load the portfolio styles. Please retry.', 'error');
  }
});
