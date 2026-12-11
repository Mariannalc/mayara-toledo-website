const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildPreview } = require('../staging/build');

test('preview refuses builds without both private inputs', () => {
  expect(() => buildPreview('unused', ['example.docx', undefined])).toThrow('approved private Word inputs');
});

const hasPrivateInputs = process.env.MAYARA_PREVIEW_PT_DOCX && process.env.MAYARA_PREVIEW_EN_DOCX;
(hasPrivateInputs ? describe : describe.skip)('private-source preview', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-test-'));
  const read = name => fs.readFileSync(path.join(output, name), 'utf8');
  beforeAll(() => buildPreview(output));
  afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

  test('every page has noindex, one H1, reciprocal language links and no live transaction endpoints', () => {
    const config = JSON.parse(read('vercel.json'));
    const routes = new Map([['/', '/index.html'], ...config.rewrites.map(route => [route.source, route.destination])]);
    expect(routes.size).toBe(28);
    for (const [route, file] of routes) {
      const html = read('public' + file);
      expect(html).toContain('name="robots" content="noindex, nofollow, noarchive"');
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).not.toMatch(/rel="canonical"|(?:href|action|src)="https:\/\/(?:cal\.com\/|wa\.me\/|buy\.stripe\.com\/|go\.hotmart\.com\/|docs\.google\.com\/forms|formsubmit\.co\/ajax)/);
      const translations = Array.from(html.matchAll(/hreflang="(?:pt-BR|en-GB)" href="([^"]+)"/g), match => match[1]);
      expect(translations).toHaveLength(2);
      const other = translations.find(item => item !== route);
      expect(read('public' + routes.get(other))).toContain(`href="${route}"`);
    }
    expect(read('public/robots.txt')).toBe('User-agent: *\nDisallow: /\n');
    expect(config.headers[0].headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' });
    expect(fs.readdirSync(path.join(output, 'public'))).not.toEqual(expect.arrayContaining(['sitemap.xml', 'admin.html']));
    expect(config.redirects).toContainEqual({ source: '/elegancia-sem-frescura', destination: '/#elegancia-sem-frescura', permanent: false });
  });

  test('experience order, PT-only ESF, approved removal and same-page Capsule options', () => {
    const pt = read('public/index.html');
    const en = read('public/en.html');
    expect(pt.match(/<ol class="service-list">([\s\S]+?)<\/ol>/)[1].match(/<li>/g)).toHaveLength(6);
    expect(en.match(/<ol class="service-list">([\s\S]+?)<\/ol>/)[1].match(/<li\b/g)).toHaveLength(5);
    expect(en).not.toMatch(/Elegância sem Frescura|complimentary introductory chat/i);
    expect(pt).toContain('id="elegancia-sem-frescura"');
    expect(pt).toContain('Investimento regular: R$ 697,00. Inscrições somente durante lançamentos.');
    expect(read('public/en-wardrobe-capsule-with-intention.html')).toContain('Essential £99 • Plus £149');
    expect(read('public/capsula-com-intencao.html')).toContain('Essencial R$ 497,00 • Plus R$ 747,00');
    const faq = read('public/en-faq.html');
    expect(faq.match(/<details>/g)).toHaveLength(7);
    expect(faq).toContain('for a complimentary introductory chat.');
    const closing = read('public/en-testimonials.html');
    expect(closing).toContain('Your next step starts with you.');
    expect(closing).not.toContain('<blockquote>');
  });
});

(hasPrivateInputs ? describe : describe.skip)('English editorial preview', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-editorial-'));
  const read = file => fs.readFileSync(path.join(output, 'public', file), 'utf8');
  beforeAll(() => buildPreview(output));
  afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

  test('AC-1: About and FAQ have dedicated content, direct links and legacy entry points', () => {
    const home = read('en.html');
    const about = read('en-about.html');
    const faq = read('en-faq.html');
    const aboutHeading = about.match(/<h1>(.+?)<\/h1>/)[1];
    const firstQuestion = faq.match(/<summary>(.+?)<\/summary>/)[1];
    for (const file of fs.readdirSync(path.join(output, 'public')).filter(file => /^en[.-].*\.html$|^en\.html$/.test(file))) {
      const html = read(file);
      expect(html.includes(aboutHeading)).toBe(file === 'en-about.html');
      expect(html.includes(firstQuestion)).toBe(file === 'en-faq.html');
      expect(html).toMatch(/<nav id="navigation"[^>]*>.*href="\/en\/about".*href="\/en\/faq"/);
    }
    expect(home).not.toMatch(/id="(?:about|faq)"/);
    for (const anchor of ['top', 'services', 'personal-styling', 'colour-analysis', 'testimonials', 'contact']) {
      expect(home).toContain(`id="${anchor}"`);
    }
    expect(about).toContain('href="/sobre-mim"');
    expect(faq).toContain('href="/perguntas-frequentes"');
    const ptFaq = read('perguntas-frequentes.html');
    expect(ptFaq).toContain('href="/en/faq"');
    expect(ptFaq.match(/<details>/g)).toHaveLength(8);
    expect(read('index.html')).not.toContain(ptFaq.match(/<summary>(.+?)<\/summary>/)[1]);
  });
  test('AC-3: page navigation and locale defaults identify their state', () => {
    expect(read('en-about.html')).toMatch(/<a[^>]*href="\/en\/about" aria-current="page">About/);
    expect(read('en.html')).toMatch(/<a[^>]*href="\/en" aria-current="page">Home/);
    expect(read('looks-com-intencao.html')).toContain('<option value="1" selected>BRL</option>');
    expect(read('looks-com-intencao.html')).toContain('aria-live="polite">R$ 99,00');
    expect(read('en-looks-with-intention.html')).toContain('aria-live="polite">£14.99');
  });

  test('AC-6: PT and EN share the editorial hero while retaining their portraits', () => {
    expect(read("preview.css")).toMatch(/\[data-palette=en\] \{[^}]*--hero-position: 50% 0%/);
    expect(read("preview.css")).toMatch(/:root \{[^}]*--hero-position: 50% 35%/);

    for (const [file, portrait] of [['index.html', 'mayara-hero-new4-opt.jpg'], ['en.html', 'mayara-en-25.jpg']]) {
      const hero = read(file).match(/<section class="hero"[^>]*>([\s\S]+?)<\/section>/)[1];
      expect(hero).toContain('class="hero-copy"');
      expect(hero).toContain('class="hero-divider"');
      expect(hero).toContain(`<div class="hero-image"><img src="/${portrait}"`);
      expect(hero).toContain('class="hero-caption"');
    }
  });

  test('AC-7: PT uses approved simulated destinations and keeps ESF closed by default', () => {
    const home = read('index.html');
    expect(home).toMatch(/data-flow="esf" data-destination="https:\/\/docs.google.com\/forms\/d\/e\//);
    expect(home).toContain('ENTRAR NA LISTA DE ESPERA');
    expect(home).not.toContain('QUERO FAZER PARTE');
    const rediscover = read('redescubra-seu-guarda-roupa.html');
    expect(rediscover).toContain('https://cal.com/mayaratoledo/redescubra-seu-guarda-roupa-gbp');
    const capsule = read('capsula-com-intencao.html');
    expect(capsule).toContain('https://cal.com/mayaratoledo/capsula-essencial-gbp');
    expect(capsule).toContain('https://cal.com/mayaratoledo/capsula-plus');
    expect(capsule.match(/data-open="service-dialog"/g)).toHaveLength(1);
    expect(read('ocasiao-com-intencao.html')).toContain('https://wa.me/447300462457?text=');
    expect(read('contato.html')).toContain('data-destination="https://wa.me/447300462457"');
    expect(read('perguntas-frequentes.html')).toContain('href="/cancelamento-e-reembolso">Política de Cancelamento e Reembolso</a>');
    expect(read('looks-com-intencao.html')).toContain('Idioma e preço final na Hotmart a confirmar.');
    expect(read('depoimentos.html')).not.toContain('<blockquote>');
  });

  test('AC-7: the alternative ESF state has one enrolment CTA and no waiting list', () => {
    const alternate = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-esf-open-'));
    try {
      buildPreview(alternate, undefined, { esfOpen: true });
      const home = fs.readFileSync(path.join(alternate, 'public/index.html'), 'utf8');
      expect(home).toMatch(/data-action="esf_enrolment_click" data-destination="https:\/\/go.hotmart.com\/Q108215144O\?dp=1">QUERO FAZER PARTE/);
      expect(home).not.toContain('ENTRAR NA LISTA DE ESPERA');
      expect(home).not.toContain('docs.google.com/forms');
    } finally {
      fs.rmSync(alternate, { recursive: true, force: true });
    }
  });

  test('AC-4: the English footer groups approved routes and keeps consent and contact simulation', () => {
    const footer = read('en.html').match(/<footer[^>]*>([\s\S]+?)<\/footer>/)[1];
    expect(footer).toContain('class="brand" href="/en">Mayara Toledo');
    expect(footer.match(/<ul>/g)).toHaveLength(2);
    for (const route of ['/en/about', '/en#services', '/en/faq', '/en/contact', '/en/identity-with-intention']) {
      expect(footer).toContain(`href="${route}"`);
    }
    expect(footer).toContain('https://www.instagram.com/bymayaratoledo/');
    for (const file of ['en.html', 'index.html']) {
      const social = read(file).match(/<div class="footer-social">([\s\S]*?)<\/div>/)[1];
      expect(social).toMatch(/aria-label="Instagram" href="https:\/\/www.instagram.com\/bymayaratoledo\/"/);
      expect(social).toMatch(/aria-label="WhatsApp" data-action="contact_click" data-destination="https:\/\/wa.me\//);
      expect(social.match(/aria-hidden="true"/g)).toHaveLength(2);
    }
    expect(footer).toContain('id="manage-cookies"');
    expect(footer).toContain('© 2026 Mayara Toledo');
    expect(footer).not.toMatch(/href="\/en\/(privacy|terms|cancellation-and-refunds|cookies)"/);
    const pt = read('index.html');
    expect(pt).toContain('class="editorial-footer"');
    expect(pt.match(/<footer[^>]*>([\s\S]+?)<\/footer>/)[1].match(/<ul>/g)).toHaveLength(2);
    expect(pt).toContain('© 2026 Mayara Toledo');
  });

});
