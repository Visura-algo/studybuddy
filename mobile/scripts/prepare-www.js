/* Stage the static web app into mobile/www for Capacitor sync.
   Allowlist copy from the repo root (../): the app shell files, js/, and
   assets/ (images + pdf.js + syllabus/textbook PDFs so the libraries work
   offline in-app). QA pages, tests, backend, docs and mobile/ itself are
   deliberately NOT copied. Re-run before every `cap sync`. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const out = path.resolve(__dirname, '..', 'www');

const ROOT_FILES = [
  'index.html', 'app.html', 'admin.html',
  'styles.css', 'admin.css', 'admin.js', 'sw.js',
  'manifest.webmanifest', 'icon.svg', 'logo.svg',
  'robots.txt', 'sitemap.xml',
];
const ROOT_DIRS = ['js', 'assets'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let files = 0, bytes = 0;
const copyOne = (src, dest) => {
  fs.cpSync(src, dest, { recursive: true });
  const walk = p => {
    const st = fs.statSync(p);
    if (st.isDirectory()) fs.readdirSync(p).forEach(n => walk(path.join(p, n)));
    else { files++; bytes += st.size; }
  };
  walk(src);
};
ROOT_FILES.forEach(f => {
  const src = path.join(root, f);
  if (fs.existsSync(src)) copyOne(src, path.join(out, f));
});
ROOT_DIRS.forEach(d => {
  const src = path.join(root, d);
  if (fs.existsSync(src)) copyOne(src, path.join(out, d));
});
console.log(`staged ${files} files (${(bytes / 1048576).toFixed(1)} MB) -> ${out}`);
