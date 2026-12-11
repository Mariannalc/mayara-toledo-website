const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildPreview } = require('../staging/build');

const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-test-'));
const read = name => fs.readFileSync(path.join(output, name), 'utf8');
beforeAll(() => buildPreview(output));
afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

test('preview excludes index signals, private files, production admin and transaction URLs', () => {
  for (const page of ['index.html', 'en.html', 'elegancia-sem-frescura.html']) {
    const html = read('public/' + page);
    expect(html).toContain('name="robots" content="noindex, nofollow, noarchive"');
    expect(html).not.toMatch(/rel="canonical"|href="https:\/\/(cal\.com|wa\.me|buy\.stripe\.com)|formsubmit\.co\/ajax/);
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      expect(() => new (require('node:vm').Script)(match[1])).not.toThrow();
    }
  }
  expect(fs.readdirSync(path.join(output, 'public'))).not.toEqual(expect.arrayContaining(['sitemap.xml']));
  expect(fs.existsSync(path.join(output, 'public/admin.html'))).toBe(false);
  expect(read('public/robots.txt')).toBe('User-agent: *\nDisallow: /\n');
  expect(JSON.parse(read('vercel.json')).headers[0].headers).toContainEqual({
    key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive',
  });
});

test('service entries and locale links are present in HTML before scripts run', () => {
  const pt = read('public/index.html');
  const en = read('public/en.html');
  expect(pt.match(/<summary>[^<]+<\/summary>/g)).toHaveLength(6);
  expect(en.match(/<div class="service(?: flip)? reveal"/g)).toHaveLength(2);
  expect(en).toContain('class="palette-ribbon"');
  expect(en).not.toContain('href="/preview.css"');
  expect(en.match(/<style>[\s\S]*?<\/style>/)[0]).toBe(
    fs.readFileSync(path.join(__dirname, '..', 'en.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0],
  );
  expect(pt).toContain('href="/en"');
  expect(en).toMatch(/href="\/"[^>]*>PT</);
});
