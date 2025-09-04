// Copy built index.html from Django static to Django templates folder
// This script ensures Django serves the SPA shell while assets are served from static.

const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const djangoTemplates = path.resolve(projectRoot, '../backend/templates');
const djangoStaticFrontend = path.resolve(projectRoot, '../backend/static/frontend');

const src = path.join(djangoStaticFrontend, 'index.html');
const dest = path.join(djangoTemplates, 'index.html');

if (!fs.existsSync(src)) {
  console.error(`[copy-index-to-django] Missing built index.html at ${src}. Did the build succeed?`);
  process.exit(1);
}

try {
  if (!fs.existsSync(djangoTemplates)) {
    fs.mkdirSync(djangoTemplates, { recursive: true });
  }
  let html = fs.readFileSync(src, 'utf8');
  // No replacements needed when base is set to /static/frontend/; keep as-is.
  fs.writeFileSync(dest, html);
  console.log(`[copy-index-to-django] Copied index.html to ${dest}`);
} catch (err) {
  console.error('[copy-index-to-django] Failed:', err);
  process.exit(1);
}
