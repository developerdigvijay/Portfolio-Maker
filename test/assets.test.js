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
          const [pathname, fragment] = target.split('#');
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
