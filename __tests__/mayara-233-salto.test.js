const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildPreview } = require('../staging/build');

const hasPrivateInputs = process.env.MAYARA_PREVIEW_PT_DOCX && process.env.MAYARA_PREVIEW_EN_DOCX;

(hasPrivateInputs ? describe : describe.skip)('Lex 233 skip link', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-skip-link-'));

  beforeAll(() => buildPreview(output));
  afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

  test.each([
    ['index.html', 'Pular para o conteúdo'],
    ['contato.html', 'Pular para o conteúdo'],
    ['en.html', 'Skip to main content'],
    ['en-contact.html', 'Skip to main content'],
  ])('%s links to its single main before the header', (file, label) => {
    const html = fs.readFileSync(path.join(output, 'public', file), 'utf8');
    expect(html.split('</head>')[1].trim()).toMatch(
      new RegExp('^<body><a class="skip-link" href="#main-content">' + label + '</a>\\s*<header'),
    );
    const mains = html.match(/<main\b[^>]*>/g);
    expect(mains).toHaveLength(1);
    expect(mains[0]).toContain('id="main-content" tabindex="-1"');
  });

  test.each(['privacidade.html', 'en-privacy.html'])('%s keeps the next Tab in the text-only content', file => {
    const html = fs.readFileSync(path.join(output, 'public', file), 'utf8');
    expect(html).toContain('<section class="intro legal"><h1 tabindex="0">');
  });

  test('serves its stylesheet as a same-origin asset', () => {
    const publicDirectory = path.join(output, 'public');
    expect(fs.readFileSync(path.join(publicDirectory, 'index.html'), 'utf8'))
      .toContain('<link rel="stylesheet" href="/skip-link.css">');
    expect(fs.readFileSync(path.join(publicDirectory, 'skip-link.css'), 'utf8'))
      .toContain('.skip-link:focus');
  });
});
