const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderLocale } = require('./layout');

const root = path.join(__dirname, '..');
const prodBase = 'https://mayaratoledo.com';
const assets = [
  'favicon.svg', 'mayara-hero-new4-opt.jpg', 'Mayara Toledo-35-opt.jpg',
  'mayara-en-17.jpg', 'mayara-en-25.jpg', 'mayara-en-34.jpg', 'mayara-en-43.jpg', 'mayara-en-44.jpg',
];
const baseHeaders = [
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' https://www.googletagmanager.com; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; img-src 'self' https://www.google-analytics.com https://www.googletagmanager.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; form-action 'none'; frame-ancestors 'none'; base-uri 'none'" },
];

function buildPreview(output, sources = [
  process.env.MAYARA_PREVIEW_PT_DOCX,
  process.env.MAYARA_PREVIEW_EN_DOCX,
], options) {
  if (sources.some(file => !file)) {
    throw new Error('Set MAYARA_PREVIEW_PT_DOCX and MAYARA_PREVIEW_EN_DOCX to the approved private Word inputs.');
  }
  const [pt, en] = JSON.parse(execFileSync('python3', [path.join(__dirname, 'read-copy.py'), ...sources]));
  // noindex defaults true (isolated staging preview); a production build passes { noindex: false }.
  const noindex = !(options && options.noindex === false);
  const renderOptions = { ...options, noindex };
  const pages = [...renderLocale('pt', pt, root, renderOptions), ...renderLocale('en', en, root, renderOptions)];
  const publicDirectory = path.join(output, 'public');
  fs.mkdirSync(publicDirectory, { recursive: true });
  for (const { file, html } of pages) fs.writeFileSync(path.join(publicDirectory, file), html);
  for (const asset of assets) fs.copyFileSync(path.join(root, asset), path.join(publicDirectory, asset));
  for (const file of ['preview.js', 'preview.css', 'skip-link.css']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(publicDirectory, file));
  }
  // Index vs noindex is per-environment: preview blocks all crawling; production allows it and points to the sitemap.
  fs.writeFileSync(path.join(publicDirectory, 'robots.txt'),
    noindex ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${prodBase}/sitemap.xml\n`);
  // Sitemap always lists the production URLs (ready for when the new site ships).
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    pages.map(({ route }) => `  <url><loc>${prodBase}${route}</loc></url>`).join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(publicDirectory, 'sitemap.xml'), sitemap);
  const aliases = [
    ['/elegancia-sem-frescura', '/ESF'],
    ['/elegancia-sem-frescura.html', '/ESF'],
    ['/servicos', '/#services'],
    ['/en/services', '/en#services'],
  ];
  const headers = noindex
    ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }, ...baseHeaders]
    : baseHeaders;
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
