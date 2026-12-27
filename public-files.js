const express = require('express');
const path = require('node:path');

const router = express.Router();

// Keep the project root private. Pages with session guards stay in app.js.
for (const page of ['index.html', 'forgot.html', 'reset.html', 'profile.html', 'terms.html']) {
  const routes = page === 'index.html' ? ['/', '/index.html'] : '/' + page;
  router.get(routes, (req, res) => res.sendFile(path.join(__dirname, page)));
}

router.use('/assets/images', express.static(path.join(__dirname, 'assets/images'), { maxAge: '1d' }));
router.use('/assets', express.static(path.join(__dirname, 'assets')));
router.use('/templates', express.static(path.join(__dirname, 'templates')));

module.exports = router;
