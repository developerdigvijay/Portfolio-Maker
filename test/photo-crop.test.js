const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../assets/js/photo.js'), 'utf8');

function photoEditor(options = {}) {
  const fields = new Map();
  function byId(id) {
    if (!fields.has(id)) fields.set(id, {
      addEventListener() {},
      querySelector() { return byId('crop-form'); },
    });
    return fields.get(id);
  }
  const context = vm.createContext({ byId, ...options });
  vm.runInContext(source, context);
  return context;
}

test('initial crop centers the largest square in landscape and portrait photos', () => {
  const { centeredCrop, cropBounds } = photoEditor();
  const wide = { width: 900, height: 300 };
  const tall = { width: 300, height: 900 };
  assert.deepEqual({ ...cropBounds(wide, centeredCrop(wide)) }, { left: 300, top: 0, size: 300 });
  assert.deepEqual({ ...cropBounds(tall, centeredCrop(tall)) }, { left: 0, top: 300, size: 300 });
});

test('zoom preserves the chosen center and panning stops at the image edges', () => {
  const { cropBounds } = photoEditor();
  const image = { width: 600, height: 300 };
  const bounds = (x, y) => ({ ...cropBounds(image, { x, y, zoom: 300 }) });
  assert.deepEqual(bounds(180, 100), { left: 130, top: 50, size: 100 });
  assert.deepEqual(bounds(-200, -500), { left: 0, top: 0, size: 100 });
  assert.deepEqual(bounds(900, 700), { left: 500, top: 200, size: 100 });
});

test('a replaced photo is released without drawing over the newer selection', async () => {
  const file = { type: 'image/png' };
  let released = false;
  const editor = photoEditor({
    createImageBitmap: async () => ({ close() { released = true; } }),
  });
  const input = editor.byId('profileImg');
  input.files = [file];
  let drawn = false;
  editor.drawCrop = () => { drawn = true; };
  const task = editor.preparePhoto(file);
  input.files = [{ type: 'image/jpeg' }];
  assert.equal(await task, null);
  assert.equal(released, true);
  assert.equal(drawn, false);
});
