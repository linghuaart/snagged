import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const FILES = [
  'index.html',
  'styles.css',
  'favicon.svg',
  'site.webmanifest',
  'robots.txt',
  '_headers',
];

const DIRS = ['assets', 'audio', 'src', 'vendor'];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const file of FILES) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(dist, file));
  }
}

for (const dir of DIRS) {
  const src = path.join(root, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(dist, dir), { recursive: true });
  }
}

let totalBytes = 0;
let fileCount = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      fileCount++;
      totalBytes += fs.statSync(full).size;
    }
  }
}
walk(dist);
console.log(`Built SNAGGED static bundle -> dist/ (${fileCount} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
