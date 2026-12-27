const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('frontend scripts parse and local links and assets resolve', () => {
  for (const script of fs.readdirSync(path.join(root, 'assets/js'))) {
    const file = path.join(root, 'assets/js', script);
    new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
  }
  for (const folder of ['', 'templates', 'assets/css']) {
    const dir = path.join(root, folder);
    for (const file of fs.readdirSync(dir).filter(name => /\.(html|css)$/.test(name))) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      for (const [, target] of source.matchAll(/(?:href="|src="|url\(["']?)([^"')]+)/g)) {
        if (/^(https?:|mailto:|data:|#$)/.test(target)) continue;
        if (target.startsWith('#')) {
          assert.ok(source.includes('id="' + target.slice(1) + '"'), file + ' ' + target);
        } else {
          const [url, fragment] = target.split('#');
          const [pathname] = url.split('?');
          const asset = pathname.startsWith('/') ? path.join(root, pathname) : path.resolve(dir, pathname);
          assert.ok(fs.existsSync(asset), file + ' ' + target);
          if (fragment) {
            const destination = fs.readFileSync(asset, 'utf8');
            assert.ok(destination.includes('id="' + fragment + '"'), file + ' ' + target);
          }
        }
      }
    }
  }
});

test('registration requires consent and opens the terms separately from the form', () => {
  const html = fs.readFileSync(path.join(root, 'register.html'), 'utf8');
  const checkbox = html.match(/<input[^>]*id="terms"[^>]*>/)?.[0];
  assert.match(checkbox, /type="checkbox"/);
  assert.match(checkbox, /\brequired\b/);
  assert.doesNotMatch(checkbox, /\bchecked\b/);
  assert.match(html, /<label for="terms">/);
  const link = html.match(/<a[^>]*href="terms\.html"[^>]*>/)?.[0];
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener"/);
});

test('each sample opens its own editor design and unrelated fragments are ignored', () => {
  const source = fs.readFileSync(path.join(root, 'assets/js/design-choice.js'), 'utf8');
  const context = vm.createContext({ location: { hash: '' } });
  vm.runInContext(source, context);
  const design = vm.runInContext('requestedDesign', context);
  for (const id of ['template1', 'template2', 'template3']) {
    const sample = fs.readFileSync(path.join(root, 'templates', id + '.html'), 'utf8');
    const link = sample.match(/href="\/form\.html\?start=1(#[^"]+)"/);
    assert.ok(sample.includes('href="/index.html?design=' + id + '#templates"'));
    assert.ok(link, id + ' should link to the editor');
    context.location.hash = link[1];
    assert.equal(design(), id);
    for (const page of ['login.html', 'register.html', 'form.html']) {
      const html = fs.readFileSync(path.join(root, page), 'utf8');
      assert.ok(html.includes('data-design="' + id + '"'), page + ' should offer ' + id);
    }
  }
  for (const hash of ['', '#template4', '#constructor', '#templates', '#template1/extra']) {
    context.location.hash = hash;
    assert.equal(design(), null);
  }
});
