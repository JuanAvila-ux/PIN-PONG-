const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const web = path.join(root, 'www');
fs.rmSync(web, { recursive: true, force: true });
fs.mkdirSync(web, { recursive: true });

for (const file of [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'app.ico',
  'icon-16.png',
  'icon-32.png',
  'icon-48.png',
  'icon-64.png',
  'icon-128.png',
  'icon-192.png',
  'icon-256.png',
  'icon-512.png'
]) {
  fs.copyFileSync(path.join(root, file), path.join(web, file));
}

fs.cpSync(path.join(root, 'assets'), path.join(web, 'assets'), { recursive: true });
