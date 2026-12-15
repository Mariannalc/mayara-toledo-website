const fs = require('node:fs');
const { createHash } = require('node:crypto');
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
    expect(routes.size).toBe(29);
    for (const [route, file] of routes) {
      const html = read('public' + file);
      expect(html).toContain('name="robots" content="noindex, nofollow, noarchive"');
      expect(html.match(/<h1\b[^>]*>/g)).toHaveLength(1);
      expect(html).not.toMatch(/rel="canonical"|(?:href|action|src)="https:\/\/(?:cal\.com\/|wa\.me\/|buy\.stripe\.com\/|go\.hotmart\.com\/|docs\.google\.com\/forms|formsubmit\.co\/ajax)/);
      const translations = Array.from(html.matchAll(/hreflang="(?:pt-BR|en-GB)" href="([^"]+)"/g), match => match[1]);
      if (route === '/elegancia-sem-frescura') {
        expect(translations).toEqual([]);
        expect(html).toMatch(/class="language" href="\/en"/);
        continue;
      }
      expect(translations).toHaveLength(2);
      const other = translations.find(item => item !== route);
      expect(read('public' + routes.get(other))).toContain(`href="${route}"`);
    }
    expect(read('public/robots.txt')).toBe('User-agent: *\nDisallow: /\n');
    expect(config.headers[0].headers).toContainEqual({ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' });
    expect(fs.readdirSync(path.join(output, 'public'))).not.toEqual(expect.arrayContaining(['sitemap.xml', 'admin.html']));
    expect(config.redirects).toContainEqual({ source: '/elegancia-sem-frescura.html', destination: '/elegancia-sem-frescura', permanent: false });
  });

  test('experience order, PT-only ESF, approved removal and same-page Capsule options', () => {
    const pt = read('public/index.html');
    const en = read('public/en.html');
    expect(pt.match(/<ol class="service-list">([\s\S]+?)<\/ol>/)[1].match(/<li\b/g)).toHaveLength(6);
    expect(en.match(/<ol class="service-list">([\s\S]+?)<\/ol>/)[1].match(/<li\b/g)).toHaveLength(5);
    expect(en).not.toMatch(/href="\/elegancia-sem-frescura"|complimentary introductory chat/i);
    const cards = pt.match(/<ol class="service-list">([\s\S]+?)<\/ol>/)[1];
    expect(cards).toMatch(/href="\/elegancia-sem-frescura"[^>]*>[\s\S]*?Elegância sem/);
    expect(pt).toContain('id="elegancia-sem-frescura"');
    expect(pt).not.toContain('class="esf-editorial"');
    expect(read('public/elegancia-sem-frescura.html')).toContain('<span>Investimento regular: R$ 697,00.</span> <span>Inscrições somente durante lançamentos.</span>');
    expect(read('public/en-wardrobe-capsule-with-intention.html')).toContain('Essential £99 • Plus £149');
    expect(read('public/capsula-com-intencao.html')).toContain('Essencial R$ 497,00 • Plus R$ 747,00');
    const faq = read('public/en-faq.html');
    expect(faq.match(/<details>/g)).toHaveLength(7);
    expect(faq).toContain('for a complimentary introductory chat.');
    const closing = read('public/en-testimonials.html');
    expect(closing).toContain('Your next step starts with you.');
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
    for (const anchor of ['top', 'services', 'personal-styling', 'colour-analysis', 'contact']) {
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
    expect(read("preview.css")).toMatch(/\[data-palette=en\] \{[^}]*--hero-position: 50% 22%/);
    expect(read("preview.css")).toMatch(/:root \{[^}]*--hero-position: 50% 50%/);
    expect(read("preview.css")).toMatch(/\.hero-image \{[^}]*width: 100%/);


    for (const [file, portrait] of [['index.html', 'mayara-hero-new4-opt.jpg'], ['en.html', 'mayara-en-25.jpg']]) {
      const hero = read(file).match(/<section class="hero"[^>]*>([\s\S]+?)<\/section>/)[1];
      expect(hero).toContain('class="hero-copy"');
      expect(hero).toContain('class="hero-divider"');
      expect(hero).toContain(`<div class="hero-image"><img src="/${portrait}"`);
      expect(hero).toContain('class="hero-caption"');
    }
  });

  test('AC-7: PT uses approved simulated destinations and keeps ESF closed by default', () => {
    const offer = read('elegancia-sem-frescura.html');
    expect(offer).toMatch(/data-flow="esf" data-destination="https:\/\/docs.google.com\/forms\/d\/e\//);
    expect(offer).toContain('ENTRAR NA LISTA DE ESPERA');
    expect(offer).not.toContain('QUERO FAZER PARTE');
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
  });

  test('AC-7: the alternative ESF state has one enrolment CTA and no waiting list', () => {
    const alternate = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-esf-open-'));
    try {
      buildPreview(alternate, undefined, { esfOpen: true });
      const offer = fs.readFileSync(path.join(alternate, 'public/elegancia-sem-frescura.html'), 'utf8');
      expect(offer).toMatch(/data-action="esf_enrolment_click" data-destination="https:\/\/go.hotmart.com\/Q108215144O\?dp=1">QUERO FAZER PARTE/);
      expect(offer).not.toContain('ENTRAR NA LISTA DE ESPERA');
      expect(offer).not.toContain('docs.google.com/forms');
    } finally {
      fs.rmSync(alternate, { recursive: true, force: true });
    }
  });

  test('AC-8: detail routes preserve the approved testimonial texts and attributions', () => {
    const verified = [
      ['depoimentos.html', [
        'e9305af410b701e5878681163c20898341b454b984997d84899107a5dd9a23ef',
        '93d7dc5729b41781847faee2d675c236157b1b81ed60f8b84151441ecba8de9a',
        '52e75d287d3cd252a5e5d9cd5a646848592b94f8368c11398456306460208bf2',
      ], 'ALUNA DO ELEGÂNCIA SEM FRESCURA'],
      ['en-testimonials.html', [
        '2bfdb540d5917ed4410cb31bcd058c80523fc1f62bd4de19086f7549939724bf',
        'da217b193a08d35a585401cd725eff5f2cd0381b40f1fda77cb28a22d70b2eed',
        '5b24695eed3d4cc572f33bb9865693aded510c9d68bfc0b206377c36d3450bc8',
      ], 'Elegância sem Frescura course participant'],
    ];
    for (const [file, hashes, participant] of verified) {
      const html = read(file);
      expect(Array.from(html.matchAll(/<blockquote>([^<]+)<\/blockquote>/g), ([, quote]) =>
        createHash('sha256').update(quote.trim().replace(/\s+/g, ' ')).digest('hex')
      )).toEqual(hashes);
      expect(Array.from(html.matchAll(/<figcaption>([^<]+)<\/figcaption>/g), ([, label]) => label))
        .toEqual(Array(3).fill(participant));
    }
    expect(read('en-testimonials.html')).toContain('Testimonials translated from Portuguese.');
    expect(read('depoimentos.html')).toContain('O que você vai levar dessa jornada');
  });

  test('both homes open each complete approved English testimonial with localized controls', () => {
    const approved = Array.from(read('en-testimonials.html').matchAll(/<blockquote>([^<]+)<\/blockquote>/g),
      ([, quote]) => quote);
    expect(approved).toHaveLength(3);
    for (const [file, language, label, close, participant] of [
      ['index.html', ' lang="en-GB"', 'Ler depoimento completo', 'Fechar', 'ALUNA DO ELEGÂNCIA SEM FRESCURA'],
      ['en.html', '', 'Read full testimonial', 'Close', 'Elegância sem Frescura course participant'],
    ]) {
      const html = read(file);
      const modals = Array.from(html.matchAll(/<dialog class="testimonial-dialog" id="([^"]+)" aria-labelledby="([^"]+)">([\s\S]*?)<\/dialog>/g));
      expect(modals).toHaveLength(3);
      modals.forEach(([, id, heading, body], index) => {
        expect(html).toContain(`aria-controls="${id}" aria-label="${label} ${index + 1}" data-open="${id}"`);
        expect(body).toContain(`aria-label="${close}"`);
        expect(body).toContain(`<h2 id="${heading}">`);
        expect(body).toContain(`<blockquote${language}>${approved[index]}</blockquote><figcaption>${participant}</figcaption>`);
      });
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
    expect(footer).not.toMatch(/href="\/en\/(privacy|terms|cancellation-and-refunds)"/);
    const pt = read('index.html');
    expect(pt).toContain('class="editorial-footer"');
    expect(pt.match(/<footer[^>]*>([\s\S]+?)<\/footer>/)[1].match(/<ul>/g)).toHaveLength(2);
    expect(pt).toContain('© 2026 Mayara Toledo');
  });

  test('AC-405-1: Manage cookies directly follows the localized policy in every footer', () => {
    for (const file of fs.readdirSync(path.join(output, 'public')).filter(file => file.endsWith('.html'))) {
      const english = file === 'en.html' || file.startsWith('en-');
      expect(read(file)).toMatch(new RegExp(
        `href="${english ? '/en/cookies' : '/cookies'}">[^<]+</a>\\s*<button type="button" id="manage-cookies">`
      ));
    }
  });

  test('AC-405-2/3: About keeps its portrait and groups only the three biography chapters', () => {
    for (const [file, portrait] of [['sobre-mim.html', 'Mayara%20Toledo-35-opt.jpg'], ['en-about.html', 'mayara-en-17.jpg']]) {
      const html = read(file);
      expect(html).toMatch(/class="split intro about-intro"/);
      expect(html).toContain(`src="/${portrait}"`);
      const [, chapters] = html.match(/<ol class="about-timeline"[^>]*>([\s\S]+?)<\/ol>/);
      expect(Array.from(chapters.matchAll(/aria-hidden="true">(\d)<\/span>/g), match => match[1])).toEqual(['1', '2', '3']);
      expect(chapters.match(/<h2>/g)).toHaveLength(3);
      expect(chapters).not.toContain('class="actions"');
    }
  });

  test('AC-405-4/5: Looks has its own layout and PT benefits precede the quotes', () => {
    for (const prefix of ['', 'en-']) {
      const looks = prefix ? 'en-looks-with-intention.html' : 'looks-com-intencao.html';
      const rediscover = prefix ? 'en-rediscover-your-wardrobe.html' : 'redescubra-seu-guarda-roupa.html';
      expect(read(looks)).toContain('class="intro offer looks-intro"');
      expect(read(rediscover)).not.toContain('looks-intro');
    }
    const pt = read('depoimentos.html');
    const [, benefits] = pt.match(/<ul class="benefits-list">([\s\S]+?)<\/ul>/);
    expect(benefits.match(/<li>/g)).toHaveLength(7);
    expect(pt.indexOf(benefits)).toBeLessThan(pt.indexOf('<blockquote>'));
    expect(read('en-testimonials.html')).not.toContain('benefits-list');
  });

  test('AC-407: every page loads the official stylesheet for its final typography', () => {
    for (const file of ['index.html', 'en.html', 'sobre-mim.html', 'en-about.html', 'depoimentos.html', 'en-testimonials.html']) {
      expect(read(file)).toMatch(/<link href="https:\/\/fonts.googleapis.com\/css2\?family=Cormorant\+Garamond:[^"]+" rel="stylesheet">/);
    }
  });

  test('AC-419-1: the authorized editorial layouts retain the established content slots', () => {
    for (const prefix of ['', 'en-']) {
      const about = read(prefix ? 'en-about.html' : 'sobre-mim.html');
      expect(about).toMatch(/<div class="about-portrait"><img[^>]+><\/div><div class="about-copy" data-reveal>/);
      const home = read(prefix ? 'en.html' : 'index.html');
      if (!prefix) {
        const services = home.match(/<section id="services"[^>]*>([\s\S]*?)<\/section>/)[1];
        expect(services).not.toMatch(/service-portrait|mayara-en-34\.jpg/);
        expect(services).toContain('<li id="rediscover"><a href="/redescubra-seu-guarda-roupa" data-reveal><div class="service-label"><span>Tenho peças que adoro, mas não sei como usar.</span><strong>Redescubra seu <span class="service-arrow">Guarda-Roupa <span aria-hidden="true">→</span></span></strong></div></a></li>');
      }
      expect(home).not.toContain('mayara-en-44.jpg');
      expect(read(prefix ? 'en-contact.html' : 'contato.html')).toContain('contact-panel');
    }
  });

  test('AC-419-3: Rediscover prioritizes its lead portrait and ESF keeps its PT-only panels', () => {
    for (const file of ['redescubra-seu-guarda-roupa.html', 'en-rediscover-your-wardrobe.html']) {
      expect(read(file)).toMatch(/class="offer-portrait"[^>]*><img src="\/mayara-en-34.jpg"[^>]+fetchpriority="high"/);
    }
    const pt = read('elegancia-sem-frescura.html');
    expect(pt.indexOf('class="esf-editorial"')).toBeLessThan(pt.indexOf('class="esf-investment"'));
    expect(pt).toMatch(/class="esf-editorial"[\s\S]+class="esf-investment"[\s\S]+data-open="waitlist"/);
    expect(read('en.html')).not.toContain('esf-editorial');
  });

  test('AC-419-2: scroll motion is progressive and FAQs preserve native disclosures', () => {
    const css = read('preview.css');
    const script = read('preview.js');
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*\{/);
    expect(css).toContain('650ms');
    expect(css).toContain('700ms');
    expect(script).toContain('window.scrollY > 60');
    expect(script).toContain('threshold, rootMargin');
    for (const file of ['sobre-mim.html', 'depoimentos.html', 'en-contact.html']) {
      const html = read(file);
      expect(html).toContain('data-reveal');
      expect(html).not.toContain('editorial-enter');
    }
    for (const file of ['perguntas-frequentes.html', 'en-faq.html']) {
      const html = read(file);
      expect(html).toContain('faq-panel');
      expect(html).toContain('<details><summary>');
      expect(html).not.toContain('data-reveal');
    }
  });

});

(hasPrivateInputs ? describe : describe.skip)('Theo 227 protected editorial preview', () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mayara-227-'));
  const read = file => fs.readFileSync(path.join(output, 'public', file), 'utf8');
  beforeAll(() => buildPreview(output));
  afterAll(() => fs.rmSync(output, { recursive: true, force: true }));

  test('AC-440: EN Rediscover uses the text card and preserves the closing portrait', () => {
    const home = read('en.html');
    const services = home.match(/<section id="services"[^>]*>([\s\S]*?)<\/section>/)[1];
    expect(services).toContain('What would make a difference to you right now?');
    expect(services).not.toMatch(/service-portrait|mayara-en-(34|43)\.jpg/);
    expect(services).toMatch(/<li id="personal-styling"><a href="\/en\/rediscover-your-wardrobe" data-reveal><div class="service-label">[^]*?Rediscover Your <span class="service-arrow">Wardrobe <span aria-hidden="true">→<\/span><\/span>[^]*?<\/div><\/a><\/li>/);
    expect(home.match(/\/mayara-en-43\.jpg/g)).toHaveLength(1);
  });

  test.each([
    ['AC-438', 'contato.html', '/#services'],
    ['AC-444', 'en-contact.html', '/en#services'],
  ])('%s: dedicated Contact places the palette portrait after both actions', (id, file, services) => {
    const contact = read(file);
    const panel = contact.match(/<section class="intro contact-panel">([\s\S]*?)<\/section>/);
    expect(panel).not.toBeNull();
    expect(panel[1]).toMatch(/^<div class="contact-inner" data-reveal><div><h1>/);
    expect(panel[1]).toContain('href="' + services + '"');
    expect(panel[1]).toMatch(/<h1>[^]*?<div class="actions" data-reveal>[^]*?data-action="contact_click"[^]*?<\/button><\/div><\/div><div class="offer-portrait" data-reveal><img[^>]+><\/div><\/div>$/);
    expect(panel[1]).toContain('<img src="/mayara-en-43.jpg" alt="Mayara Toledo with colour palette fan" loading="lazy">');
  });

  test('AC-424-1: PT summary keeps the existing portrait and links to the dedicated offer', () => {
    expect(read('index.html')).toMatch(/<section class="[^"]*esf-summary[^"]*"[^>]*>[\s\S]*?href="\/elegancia-sem-frescura"[\s\S]*?<img src="\/mayara-en-34.jpg"[^>]*>[\s\S]*?<\/section>/);
    for (const file of ['redescubra-seu-guarda-roupa.html', 'en-rediscover-your-wardrobe.html']) {
      expect(read(file)).toMatch(/class="offer-portrait" data-reveal"><img src="\/mayara-en-34.jpg"/);
    }
  });

  test('AC-424-2: the last disclosure and investment share the right panel', () => {
    const offer = read('elegancia-sem-frescura.html').match(/<section class="esf-offer">([\s\S]*?)<\/section>/)[1];
    expect(offer).toMatch(/class="esf-detail-panel"><div class="disclosures">[\s\S]*<details><summary>Para quem é o Elegância sem Frescura\?<\/summary>[\s\S]*?<\/details><\/div><div class="esf-investment">[\s\S]*?R\$ 697,00[\s\S]*?data-open="waitlist"/);
  });

  test('AC-424-3: the PT results grid centers both groups and retains the full list and trio', () => {
    expect(read('preview.css')).toMatch(/\.results-heading:has\(\.benefits-list\)\s*\{[^}]*align-items:\s*center/);
    const results = read('depoimentos.html').match(/id="resultados">([\s\S]*?)<\/section>/)[1];
    const [heading, quotes] = results.split('<div class="quotes">');
    expect(heading.match(/<li>/g)).toHaveLength(7);
    expect(quotes.match(/<figure\b/g)).toHaveLength(3);
  });

  test('AC-426: EN Home closing retains its portrait and testimonials remain textual', () => {
    const enClosing = read('en.html').match(/id="contact">([\s\S]*?)<\/section>/)[1];
    expect(enClosing).toMatch(/Your next step starts with you\.[\s\S]*?data-action="contact_click"[\s\S]*?<img src="\/mayara-en-43\.jpg" alt="Mayara Toledo with colour palette fan" loading="lazy">/);
    const ptClosing = read('index.html').match(/id="agendamento">([\s\S]*?)<\/section>/)[1];
    expect(ptClosing).not.toContain('<img');
    expect(fs.readFileSync(path.join(output, 'public/mayara-en-43.jpg'))).toEqual(
      fs.readFileSync(path.join(__dirname, '../mayara-en-43.jpg')),
    );
    expect(read('en-testimonials.html')).toContain('Your next step starts with you.');
    expect(read('en-testimonials.html')).not.toMatch(/\/mayara-en-(34|43)\.jpg/);
  });

  test('Home keeps both Contact navigation links and permits content to size each section', () => {
    const en = read('en.html');
    expect(en).toContain('<main id="main-content" tabindex="-1" class="home-en">');
    const closing = en.match(/id="contact">([\s\S]*?)<\/section>/)[1];
    expect(closing).not.toContain('href="/en/contact"');
    expect(closing).toContain('href="/en#services"');
    expect(closing).toContain('data-action="contact_click"');
    expect(en.match(/href="\/en\/contact"/g)).toHaveLength(2);
    expect(read('en-contact.html')).not.toContain('class="home-en"');
    expect(read('index.html')).not.toContain('class="home-en"');
    expect(read('index.html').match(/href="\/contato"/g)).toHaveLength(2);
    expect(read('preview.css')).not.toMatch(/min-block-size: calc\(100svh - var\(--en-home-header-height/);
    expect(read('preview.js')).toMatch(/new ResizeObserver\(measureHeader\)/);
  });

  test('AC-427: Manage cookies has a transparent border without removing the focus outline', () => {
    const css = read('preview.css');
    expect(css).toMatch(/\.editorial-footer #manage-cookies\s*\{\s*border-color: transparent/);
    expect(css).toMatch(/\.editorial-footer #manage-cookies:focus-visible\s*\{[^}]*outline-offset:\s*4px/);
  });
});
