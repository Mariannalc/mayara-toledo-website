const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderLocale } = require('./layout');

const root = path.join(__dirname, '..');
const assets = [
  'favicon.svg', 'mayara-hero-new4-opt.jpg', 'Mayara Toledo-35-opt.jpg',
  'mayara-en-17.jpg', 'mayara-en-25.jpg', 'mayara-en-34.jpg', 'mayara-en-43.jpg', 'mayara-en-44.jpg',
];
const headers = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Content-Security-Policy', value: "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" },
];

function buildPreview(output, sources = [
  process.env.MAYARA_PREVIEW_PT_DOCX,
  process.env.MAYARA_PREVIEW_EN_DOCX,
], options) {
  if (sources.some(file => !file)) {
    throw new Error('Set MAYARA_PREVIEW_PT_DOCX and MAYARA_PREVIEW_EN_DOCX to the approved private Word inputs.');
  }
  const [pt, en] = JSON.parse(execFileSync('python3', [path.join(__dirname, 'read-copy.py'), ...sources]));
  const pages = [...renderLocale('pt', pt, root, options), ...renderLocale('en', en, root)];
  const publicDirectory = path.join(output, 'public');
  fs.mkdirSync(publicDirectory, { recursive: true });
  for (const { file, html } of pages) fs.writeFileSync(path.join(publicDirectory, file), html);
  for (const asset of assets) fs.copyFileSync(path.join(root, asset), path.join(publicDirectory, asset));
  for (const file of ['preview.js', 'preview.css', 'skip-link.css']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(publicDirectory, file));
  }
  fs.writeFileSync(path.join(publicDirectory, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  const aliases = [
    ['/elegancia-sem-frescura', '/#elegancia-sem-frescura'],
    ['/elegancia-sem-frescura.html', '/#elegancia-sem-frescura'],
    ['/servicos', '/#services'],
    ['/en/services', '/en#services'],
  ];
  const config = {
    framework: null,
    outputDirectory: 'public',
    headers: [{ source: '/(.*)', headers }],
    redirects: aliases.map(([source, destination]) => ({ source, destination, permanent: false })),
    rewrites: pages.filter(({ route }) => route !== '/').map(({ route, file }) => ({ source: route, destination: '/' + file })),
  };
  fs.writeFileSync(path.join(output, 'vercel.json'), JSON.stringify(config, null, 2));
}

if (require.main === module) {
  const output = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'mayara-preview-'));
  buildPreview(output);
  console.log(output);
}

module.exports = { buildPreview };
