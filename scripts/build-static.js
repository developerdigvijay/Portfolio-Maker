const fs = require('node:fs');
const path = require('node:path');

// Keep the repository root, server code and session-guarded pages out of the CDN.
function buildStatic(destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const name of ['assets', 'templates', 'index.html', 'forgot.html', 'reset.html', 'profile.html', 'terms.html']) {
    fs.cpSync(path.join(__dirname, '..', name), path.join(destination, name), { recursive: true });
  }
}

if (require.main === module) buildStatic(path.join(__dirname, '..', 'dist'));
module.exports = { buildStatic };
