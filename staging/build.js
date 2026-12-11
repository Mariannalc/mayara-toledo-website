const fs = require('node:fs');
const path = require('node:path');
const { applyLayout } = require('./layout');

const root = path.join(__dirname, '..');
const pages = ['index.html', 'en.html', 'elegancia-sem-frescura.html'];
const assets = [
  'favicon.svg', 'mayara-hero-new4-opt.jpg', 'laurelnew1.png', 'Laurelnew2.png',
  'Laurelnew3.png', 'Mayara Toledo-35-opt.jpg', 'Mayara Toledo-11-opt.jpg',
  'mayara-en-17.jpg', 'mayara-en-25.jpg', 'mayara-en-34.jpg', 'mayara-en-43.jpg',
  'mayara-en-44.jpg', 'mayaratoledo_logo.png',
];

function buildPreview(output) {
  fs.mkdirSync(path.join(output, 'public', 'api'), { recursive: true });
  const write = (name, content) => fs.writeFileSync(path.join(output, 'public', name), content);
  for (const page of pages) {
    const stylesheet = page === 'en.html' ? '' : '  <link rel="stylesheet" href="/preview.css">\n';
    const html = applyLayout(fs.readFileSync(path.join(root, page), 'utf8'), page)
      .replace('<head>', `<head>\n  <meta name="robots" content="noindex, nofollow, noarchive">\n${stylesheet}  <script src="/preview.js" defer></script>`)
      .replace(/  <link rel="(?:canonical|alternate)"[^\n]+\n/g, '')
      .replace(/href="https:\/\/(cal\.com|buy\.stripe\.com|wa\.me)\/[^"]+"/g, (_, host) => {
        const event = { 'cal.com': 'booking_click', 'buy.stripe.com': 'checkout_click', 'wa.me': 'contact_click' }[host];
        return `href="#preview-actions" data-preview-event="${event}"`;
      })
      .replace(/fetch\('https:\/\/formsubmit\.co\/[^']+'/g, "window.previewSubmit('lead_form'")
      .replace("window.open(url, '_blank', 'noopener');", "window.previewTrack('booking_click');");
    write(page, html);
  }
  for (const asset of assets) {
    fs.copyFileSync(path.join(root, asset), path.join(output, 'public', asset));
  }
  for (const file of ['preview.js', 'preview.css']) {
    fs.copyFileSync(path.join(__dirname, file), path.join(output, 'public', file));
  }
  write('api/settings.json', JSON.stringify({ mode: 'ALWAYS_OPEN' }));
  write('robots.txt', 'User-agent: *\nDisallow: /\n');
  const config = {
    framework: null,
    outputDirectory: 'public',
    headers: [{
      source: '/(.*)',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        { key: 'Cache-Control', value: 'private, no-store' },
        { key: 'Content-Security-Policy', value: "connect-src 'self'; form-action 'none'; frame-ancestors 'none'" },
      ],
    }],
    rewrites: [
      { source: '/en', destination: '/en.html' },
      { source: '/elegancia-sem-frescura', destination: '/elegancia-sem-frescura.html' },
      { source: '/api/settings', destination: '/api/settings.json' },
    ],
  };
  fs.writeFileSync(path.join(output, 'vercel.json'), JSON.stringify(config, null, 2));
}

if (require.main === module) {
  const output = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'mayara-preview-'));
  buildPreview(output);
  console.log(output);
}

module.exports = { buildPreview };
