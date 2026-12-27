const photoInput = byId('profileImg');
const cropDialog = byId('photo-editor');
const cropCanvas = byId('crop-preview');
const zoom = byId('photo-zoom');
const adjustPhoto = byId('adjust-photo');

// Only the square JPEG is part of the draft. Keep the source for adjustments in this tab.
let photoSource = null;
let appliedCrop = null;
let cropImage = null;
let crop = null;
let drag = null;

function centeredCrop(image) {
  return { x: image.width / 2, y: image.height / 2, zoom: 100 };
}

function cropBounds(image, position) {
  const size = Math.min(image.width, image.height) * 100 / position.zoom;
  const left = Math.max(0, Math.min(image.width - size, position.x - size / 2));
  const top = Math.max(0, Math.min(image.height - size, position.y - size / 2));
  return { left, top, size };
}

function drawCrop(image, position) {
  const { left, top, size } = cropBounds(image, position);
  const context = cropCanvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
  context.drawImage(image, left, top, size, size, 0, 0, cropCanvas.width, cropCanvas.height);
  return { x: left + size / 2, y: top + size / 2, zoom: position.zoom };
}

function updateProfileImage() {
  byId('photo-tools').hidden = !photo;
  const thumb = byId('photo-thumbnail');
  if (photo) thumb.src = photo;
  else thumb.removeAttribute('src');
  renderPhoto(photo);
}

function commitPhoto(value) {
  photo = value;
  byId('photo-error').textContent = '';
  updateProfileImage();
  populatePortfolio();
  scheduleSave();
}

async function preparePhoto(file) {
  let image;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return null;
    image = await createImageBitmap(file);
    if (photoInput.files[0] !== file) return null;
    const initial = drawCrop(image, centeredCrop(image));
    const jpeg = cropCanvas.toDataURL('image/jpeg', 0.9);
    photoSource = file;
    appliedCrop = initial;
    return jpeg;
  } catch {
    return null;
  } finally {
    image?.close();
  }
}

photoInput.addEventListener('change', async () => {
  const file = photoInput.files[0];
  if (!file) return;
  adjustPhoto.disabled = true;
  showDraftStatus('Preparing photo…', 'busy');
  const task = preparePhoto(file);
  pendingPhoto = task;
  const jpeg = await task;
  if (pendingPhoto !== task) return;
  pendingPhoto = null;
  adjustPhoto.disabled = false;
  if (jpeg) {
    commitPhoto(jpeg);
  } else {
    photoInput.value = '';
    byId('photo-error').textContent = 'Choose a valid JPEG, PNG or WebP picture.';
    if (dirty) scheduleSave();
    else if (!pendingSave) showDraftStatus('Photo unchanged.');
  }
});

function clearPhoto() {
  pendingPhoto = null;
  adjustPhoto.disabled = false;
  photoInput.value = '';
  photoSource = null;
  appliedCrop = null;
  cropCanvas.getContext('2d').clearRect(0, 0, cropCanvas.width, cropCanvas.height);
  commitPhoto('');
}

byId('remove-photo').addEventListener('click', () => {
  clearPhoto();
  photoInput.focus();
});

function refreshCrop() {
  crop = drawCrop(cropImage, crop);
  zoom.value = crop.zoom;
  byId('zoom-value').value = crop.zoom + '%';
  byId('apply-crop').disabled = crop.x === appliedCrop.x && crop.y === appliedCrop.y && crop.zoom === appliedCrop.zoom;
}

adjustPhoto.addEventListener('click', async () => {
  // On a restored draft the only available source is the last saved crop.
  photoSource ??= photo;
  const source = photoSource;
  adjustPhoto.disabled = true;
  try {
    let image;
    if (typeof source === 'string') {
      image = new Image();
      image.src = source;
      await image.decode();
    } else {
      image = await createImageBitmap(source);
    }
    if (photoSource !== source || pendingPhoto) {
      image.close?.();
      return;
    }
    cropImage = image;
    appliedCrop ??= centeredCrop(image);
    crop = { ...appliedCrop };
    cropCanvas.parentElement.classList.toggle('modern', byId('templateSelector').value === 'template3');
    byId('crop-note').hidden = typeof source !== 'string';
    refreshCrop();
    adjustPhoto.disabled = false;
    cropDialog.showModal();
  } catch {
    byId('photo-error').textContent = 'Could not open this photo. Choose the original file again.';
  } finally {
    adjustPhoto.disabled = Boolean(pendingPhoto);
  }
});

function panPhoto(dx, dy) {
  const scale = cropBounds(cropImage, crop).size / cropCanvas.getBoundingClientRect().width;
  crop.x -= dx * scale;
  crop.y -= dy * scale;
  refreshCrop();
}

cropCanvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || drag) return;
  cropCanvas.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
cropCanvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  panPhoto(event.clientX - drag.x, event.clientY - drag.y);
  drag.x = event.clientX;
  drag.y = event.clientY;
});
cropCanvas.addEventListener('lostpointercapture', () => { drag = null; });
cropCanvas.addEventListener('keydown', event => {
  const step = event.shiftKey ? 12 : 3;
  const movement = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
  }[event.key];
  if (!movement) return;
  event.preventDefault();
  panPhoto(...movement);
});

zoom.addEventListener('input', () => {
  crop.zoom = zoom.valueAsNumber;
  refreshCrop();
});
byId('reset-crop').addEventListener('click', () => {
  crop = centeredCrop(cropImage);
  refreshCrop();
});
byId('cancel-crop').addEventListener('click', () => cropDialog.close());
cropDialog.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  appliedCrop = { ...crop };
  commitPhoto(cropCanvas.toDataURL('image/jpeg', 0.9));
  cropDialog.close();
});
cropDialog.addEventListener('close', () => {
  drag = null;
  cropImage?.close?.();
  cropImage = null;
  adjustPhoto.focus();
});
