const fs = require('node:fs');
const path = require('node:path');

const escape = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const paragraphs = lines => lines.map(line => `<p>${escape(line)}</p>`).join('');
const link = (href, label, className = '') => `<a class="${className}" href="${href}">${escape(label)}</a>`;
const button = label => `<button class="cta" type="submit">${escape(label)}</button>`;
const disclosure = (title, content) => `<details><summary>${escape(title)}</summary><div>${content}</div></details>`;
const section = (title, content, attributes = '') => `<section${attributes}><h2>${escape(title)}</h2>${content}</section>`;
const image = (file, alt, hero = false) => `<img src="/${encodeURIComponent(file)}" alt="${escape(alt)}" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
const splitCta = line => line.replace(/^CTA: /, '').split(' | ').map(item => item.replace(/^(Secondary|Secundário): /, ''));
const action = (event, label, destination = '') => `<button class="cta" type="button" data-action="${event}"${destination ? ` data-destination="${escape(destination)}"` : ''}>${escape(label)}</button>`;
const prodBase = 'https://mayaratoledo.com';
const shareImage = prodBase + '/mayara-en-34.jpg';
const booking = 'https://cal.com/mayaratoledo/';
const destinations = {
  ebook: ['https://go.hotmart.com/F108210257K?dp=1'],
  rediscover: ['rediscover-your-wardrobe', 'redescubra-seu-guarda-roupa-brl'].map(slug => booking + slug),
  capsule: ['wardrobe-capsule-with-intention-essential', 'capsula-essencial-brl', 'wardrobe-capsule-with-intention-plus', 'capsula-plus-brl'].map(slug => booking + slug),
};
const whatsapp = 'https://wa.me/447300462457';
const ptBookings = {
  rediscover: [booking + 'redescubra-seu-guarda-roupa-gbp', destinations.rediscover[1]],
  capsule: [booking + 'capsula-essencial-gbp', destinations.capsule[1], booking + 'capsula-plus', destinations.capsule[3]],
};
const esfWaitlist = 'https://docs.google.com/forms/d/e/1FAIpQLScDWMlh1IiJY1N4zyl3zx4ygpZz82zQFltZp9NXgxOcgDOE_g/viewform?usp=publish-editor';
const esfCheckout = 'https://go.hotmart.com/Q108215144O?dp=1';

const addresses = {
  pt: ['/', '/sobre-mim', '/looks-com-intencao', '/redescubra-seu-guarda-roupa', '/capsula-com-intencao', '/ocasiao-com-intencao', '/identidade-com-intencao', '/depoimentos', '/contato', '/privacidade', '/termos', '/cancelamento-e-reembolso', '/cookies', '/perguntas-frequentes', '/ESF'],
  en: ['/en', '/en/about', '/en/looks-with-intention', '/en/rediscover-your-wardrobe', '/en/wardrobe-capsule-with-intention', '/en/special-occasion-styling', '/en/identity-with-intention', '/en/testimonials', '/en/contact', '/en/privacy', '/en/terms', '/en/cancellation-and-refunds', '/en/cookies', '/en/faq', '/en'],
};
const markers = {
  pt: { hero: 15, about: 22, services: [33, 46, 61, 80, 95], esf: 112, close: 135, faq: [136, 152], seo: 183, legal: [[195, 205], [206, 216], [217, 223], [227, 228]], cookies: 230, checkout: 238, digital: 225, waitlist: 241 },
  en: { hero: 14, about: 21, services: [32, 45, 60, 79, 94], close: 113, faq: [114, 128], seo: 153, legal: [[163, 173], [174, 184], [185, 191], [195, 196]], cookies: 198, checkout: 206, digital: 193 },
};

function renderLocale(locale, source, root, { esfOpen = false, noindex = true } = {}) {
  const en = locale === 'en';
  const mark = markers[locale];
  const urls = addresses[locale];
  const other = addresses[en ? 'pt' : 'en'];
  const lang = en ? 'en-GB' : 'pt-BR';
  const altLang = en ? 'pt-BR' : 'en-GB';
  const home = urls[0];
  const enquiry = (label, offer) => {
    const message = en ? `Hello, Mayara! I'd like to know more about ${offer}.` : `Olá, Mayara! Gostaria de saber mais sobre ${offer}.`;
    return action('contact_click', label, offer ? whatsapp + '?text=' + encodeURIComponent(message) : whatsapp);
  };
  const labels = en
    ? ['Home', 'About', 'Services', 'Testimonials', 'Contact', 'PT', 'Manage cookies']
    : ['Início', 'Sobre mim', 'Serviços', 'Depoimentos', 'Contato', 'EN', 'Gerenciar cookies'];
  const sourceLine = line => {
    if (typeof source[line - 1] !== 'string') throw new Error(`Missing Word paragraph ${locale}:${line}`);
    return source[line - 1];
  };
  const lines = line => sourceLine(line).split('\n');
  const range = (start, end) => source.slice(start - 1, end).filter(Boolean);
  const [kicker, headline, ...heroContent] = lines(mark.hero);
  const heroCtas = splitCta(heroContent.pop());
  const heroParagraphs = heroContent.filter(line => line.trim() && (!en || line !== 'A complimentary introductory chat.'));
  const [closeTitle, closeActions, signature] = lines(mark.close);
  const [bioIntro] = lines(mark.hero + 6);
  const [explore, contact] = splitCta(closeActions);
  const altPortrait = en ? 'Mayara Toledo, personal stylist' : 'Mayara Toledo, consultora de imagem';
  const portrait = en ? 'mayara-en-17.jpg' : 'Mayara Toledo-35-opt.jpg';
  const legalNames = mark.legal.map(([start]) => sourceLine(start));
  const serviceNames = mark.services.map(sourceLine);
  const menuRoutes = [home, urls[1], home + '#services', urls[7], urls[8], urls[13]];
  const menuLabels = [...labels.slice(0, 5), 'FAQ'];
  const menu = index => menuRoutes.map((href, i) =>
    `<a href="${href}"${href === urls[index] ? ' aria-current="page"' : ''}>${menuLabels[i]}</a>`
  ).join('');
  const cookieCopy = lines(mark.cookies)[0];
  const cookieShort = en
    ? 'We use essential cookies and, with your consent, analytics to improve the site.'
    : 'Usamos cookies essenciais e, com sua autorização, analíticos para melhorar o site.';
  const cookieLabels = en ? ['Accept optional', 'Reject optional', 'Customise'] : ['Aceitar opcionais', 'Rejeitar opcionais', 'Personalizar'];
  const currency = en ? 'Select currency' : 'Escolha a moeda';
  const proceed = en ? 'Continue to booking' : 'Continuar';

  const nav = index => `<header class="top"><a class="brand" href="${home}">Mayara Toledo</a>
    <div class="navigation"><button type="button" class="menu-toggle" aria-expanded="false" aria-controls="navigation">Menu <span aria-hidden="true">☰</span></button>
    <nav id="navigation" aria-label="${en ? 'Main navigation' : 'Navegação principal'}">${menu(index)}</nav>
    <a class="language" href="${other[index]}" lang="${altLang}" hreflang="${altLang}">${labels[5]}</a></div></header>`;
  const socialIcon = content => `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24">${content}</svg>`;
  const instagramIcon = socialIcon('<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>');
  const whatsappIcon = socialIcon('<path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.5L3 21l1.6-4.8a8.5 8.5 0 1 1 15.9-4.4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.7 7.5c.5-.3.9-.2 1.1.3l.9 1.9c.1.3-.1.7-.7 1.3.6 1.4 1.6 2.4 3 3 .6-.6 1-.9 1.3-.7l1.9.9c.5.2.6.6.3 1.1-.5 1-1.4 1.4-2.4 1.2-3.2-.6-6-3.4-6.6-6.6-.2-1 .2-1.9 1.2-2.4Z" fill="currentColor"/>');
  const social = `<div class="footer-social">
    <a aria-label="Instagram" href="https://www.instagram.com/bymayaratoledo/">${instagramIcon}</a>
    <button type="button" aria-label="WhatsApp" data-action="contact_click" data-destination="${whatsapp}">${whatsappIcon}</button>
  </div>`;
  const manageCookies = `<button type="button" id="manage-cookies">${labels[6]}</button>`;
  const footerGroup = (title, links) => `<div><h2>${title}</h2><ul>${links.map(item => `<li>${item}</li>`).join('')}</ul></div>`;
  const footer = `<footer class="editorial-footer">
    <div class="footer-grid">
      <div>${link(home, 'Mayara Toledo', 'brand')}<p class="signature">${escape(signature)}</p>${en ? '' : '<p>Chesterfield, UK · Atendimento online internacional</p>'}</div>
      ${footerGroup('Explore', [link(urls[1], labels[1]), link(home + '#services', labels[2]), link(urls[7], labels[3]), link(urls[13], 'FAQ'), link(urls[8], labels[4])])}
      ${footerGroup(en ? 'Experiences' : 'Experiências', [
        ...serviceNames.map((name, i) => link(urls[i + 2], name)),
        ...(en ? [] : [link('/ESF', sourceLine(mark.esf))]),
      ])}
    </div>
    <div class="footer-base">
      <div class="footer-links">${social}</div>
      <div class="footer-links">${en ? link(urls[12], legalNames[3]) : legalNames.map((name, index) => link(urls[index + 9], name)).join('')}${manageCookies}</div>
      <small>© 2026 Mayara Toledo</small>
    </div>
  </footer>`;
  const consent = `<aside id="consent" aria-labelledby="consent-heading" hidden><h2 id="consent-heading">${labels[6]}</h2>
    <p class="consent-full">${escape(cookieCopy)}</p><p class="consent-short">${escape(cookieShort)}</p>${link(urls[12], legalNames[3])}
    <div class="actions">${cookieLabels.map((label, i) => `<button type="button" data-consent="${['granted', 'denied', 'customise'][i]}">${label}</button>`).join('')}</div>
    <form id="consent-options" hidden><label><input type="checkbox" name="analytics"> ${en ? 'Analytical cookies' : 'Cookies analíticos'}</label> ${button(en ? 'Save choices' : 'Salvar escolhas')}</form></aside>`;
  const status = '<div class="simulation-status" role="status"></div>';
  const baseline = fs.readFileSync(path.join(root, en ? 'en.html' : 'index.html'), 'utf8');
  const font = baseline.match(/<link href="https:\/\/fonts\.googleapis\.com[^\n]+/)[0];
  const palette = en ? 'en' : 'pt';
  const slug = route => route === '/' ? 'index' : route.slice(1).replaceAll('/', '-');
  const jsonld = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
  const page = (index, title, description, body, service = '') => {
    const route = urls[index];
    const alternate = other[index];
    const self = prodBase + route;
    // /ESF has no reciprocal EN counterpart, so it emits no EN alternate.
    const counterpart = (alternate && route !== '/ESF') ? prodBase + alternate : '';
    const ptHref = en ? (counterpart || self) : self;
    const ogLocale = en ? 'en_GB' : 'pt_BR';
    const ogLocaleAlt = en ? 'pt_BR' : 'en_GB';
    const serviceLd = jsonld({
      '@context': 'https://schema.org', '@type': 'ProfessionalService',
      name: 'Mayara Toledo', description, url: self, image: shareImage,
      areaServed: [{ '@type': 'Country', name: 'Brazil' }, { '@type': 'Country', name: 'United Kingdom' }],
      sameAs: ['https://www.instagram.com/bymayaratoledo/'],
      founder: { '@type': 'Person', name: 'Mayara Cristina de Oliveira Toledo' },
    });
    const productLd = service === 'ebook' ? jsonld({
      '@context': 'https://schema.org', '@type': 'Product',
      name: en ? 'Looks with Intention (e-book)' : 'Looks com Intenção (e-book)',
      description, image: shareImage, brand: { '@type': 'Brand', name: 'Mayara Toledo' },
      offers: { '@type': 'Offer', price: en ? '14.99' : '99.00', priceCurrency: en ? 'GBP' : 'BRL', availability: 'https://schema.org/InStock', url: self },
    }) : '';
    return { route, file: slug(route) + '.html', html: `<!doctype html>
<html lang="${lang}" data-palette="${palette}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${noindex ? '<meta name="robots" content="noindex, nofollow, noarchive">\n' : ''}<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${self}">
<link rel="alternate" hreflang="${lang}" href="${self}">${counterpart ? `
<link rel="alternate" hreflang="${altLang}" href="${counterpart}">` : ''}
<link rel="alternate" hreflang="x-default" href="${ptHref}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mayara Toledo">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${self}"><meta property="og:locale" content="${ogLocale}"><meta property="og:locale:alternate" content="${ogLocaleAlt}">
<meta property="og:image" content="${shareImage}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${shareImage}">
<link rel="icon" href="/favicon.svg">
${font}
<link rel="stylesheet" href="/preview.css"><link rel="stylesheet" href="/skip-link.css"><script src="/preview.js" defer></script>
${serviceLd}${productLd}
</head><body><a class="skip-link" href="#main-content">${en ? 'Skip to main content' : 'Pular para o conteúdo'}</a>
${nav(index)}<main id="main-content" tabindex="-1"${en && index === 0 ? ' class="home-en"' : ''}${service ? ` data-service="${service}"` : ''}>${body}</main>${footer}${consent}${status}</body></html>` };
  };
  const seo = line => sourceLine(line).split(/\n/i).map(text => text.replace(/^(title|meta): /i, ''));
  const serviceCards = lines(mark.hero + 4).map((entry, index) => {
    const [need, name] = entry.split(' → ');
    const esfCard = index === 5;
    const ebookCard = index === 0;
    const legacyId = index === 1 ? (en ? ' id="personal-styling"' : ' id="rediscover"') : en && index === 2 ? ' id="colour-analysis"' : '';
    const href = esfCard ? '/ESF' : urls[index + 2];
    const flag = esfCard ? `<span class="service-flag">${en ? 'Signature programme' : 'Programa Autoral'}</span>`
      : ebookCard ? '<span class="service-flag ebook-flag">E-book</span>' : '';
    const nameBreak = name.lastIndexOf(' ') + 1;
    const nameLabel = escape(name.slice(0, nameBreak)) + `<span class="service-arrow">${escape(name.slice(nameBreak))} <span aria-hidden="true">→</span></span>`;
    return `<li${legacyId}${esfCard ? ' class="esf-featured"' : ''}><a href="${href}" data-reveal><div class="service-label">${flag}<span class="service-need">${escape(need)}</span><strong>${nameLabel}</strong></div></a></li>`;
  }).join('');
  const accordions = (blocks, answers = {}) => {
    const entries = [];
    for (let index = 0; index < blocks.length; index += 2) {
      entries.push(disclosure(blocks[index].replace(/^\+ /, ''), answers[index] || paragraphs([blocks[index + 1]])));
    }
    return entries.join('');
  };
  // "Vamos conversar" closing (EN copy is a draft translation — flag for review).
  const closeHeading = en ? "LET'S TALK" : 'VAMOS CONVERSAR';
  const closeLead = en ? 'Every transformation begins with a conversation.' : 'Toda transformação começa com uma conversa.';
  const closeBody = en
    ? 'Not sure which experience is right for you, or would you like to know more about my services? Get in touch with me.'
    : 'Tem dúvidas sobre qual experiência é ideal para você ou gostaria de saber mais sobre meus serviços? Entre em contato comigo.';
  const closeLocal = en ? 'International online • Chesterfield, United Kingdom' : 'Atendimento online internacional • Chesterfield, Reino Unido';
  const whatsLabel = en ? "LET'S TALK ON WHATSAPP" : 'CONVERSAR PELO WHATSAPP';
  const emailLabel = en ? 'Send an email' : 'Enviar um e-mail';
  const closing = level => `<div class="closing-inner" data-reveal>
    <h${level}>${escape(closeHeading)}</h${level}>
    <p class="close-lead">${escape(closeLead)}</p>
    <p class="close-body">${escape(closeBody)}</p>
    <p class="close-local">${escape(closeLocal)}</p>
    <div class="actions close-actions">${action('contact_click', whatsLabel, whatsapp)}<a class="cta" href="mailto:bymayatoledo@gmail.com">${escape(emailLabel)}</a></div></div>`;
  const highlightPortrait = `<div class="offer-portrait" data-reveal>${image('mayara-en-34.jpg', altPortrait)}</div>`;
  const contactPortrait = `<div class="offer-portrait" data-reveal>${image('mayara-en-43.jpg', 'Mayara Toledo with colour palette fan')}</div>`;
  const faq = range(mark.faq[0] + 1, mark.faq[1]);
  const faqTitle = sourceLine(mark.faq[0]);
  const faqAnswers = en ? {} : {
    10: paragraphs([faq[11], 'Neste preview, agendamentos, conversas e compras são simulados.']),
    14: `<p>${escape(faq[15]).replace('Política de Cancelamento e Reembolso', link(urls[11], 'Política de Cancelamento e Reembolso'))}</p>`,
  };
  const serviceSlots = ['ebook', 'rediscover', 'capsule', 'occasion', 'identity'];
  const planLabels = en ? ['Essential', 'Plus'] : ['Essencial', 'Plus'];
  const legalLinks = [1, 2, 0].map(index => link(urls[index + 9], legalNames[index])).join(' · ');
  const checks = digital => `<fieldset><legend>${legalLinks}</legend>
    <label><input type="checkbox" required name="terms"> ${escape(sourceLine(mark.checkout))}</label>
    <label><input type="checkbox" name="early"> ${escape(sourceLine(mark.checkout + (digital ? 2 : 1)))}</label></fieldset>`;
  function serviceDialog(slot, label) {
    const capsule = slot === 'capsule';
    const ebook = slot === 'ebook';
    const price = slot === 'rediscover' ? ['£65', 'R$ 297,00'] : ebook ? ['£14.99', 'R$ 99,00'] : ['£99', 'R$ 497,00', '£149', 'R$ 747,00'];
    const brlRoute = en && !ebook ? other[slot === 'rediscover' ? 3 : 4] : '';
    const options = planLabels.map((plan, i) => `<option value="${i}">${plan}</option>`).join('');
    const destinationList = en || ebook ? destinations[slot] : ptBookings[slot];
    const simulatedDestinations = ` data-destinations="${escape(JSON.stringify(destinationList))}"`;
    return `<button type="button" class="cta" data-open="service-dialog">${escape(label)}</button>
      <dialog id="service-dialog" aria-labelledby="service-dialog-title"><form data-flow="${slot}"${brlRoute ? ` data-brl-route="${brlRoute}"` : ''} data-prices="${JSON.stringify(price).replaceAll('"', '&quot;')}"${simulatedDestinations}>
      <button type="button" class="dialog-close" data-close aria-label="${en ? 'Close' : 'Fechar'}">×</button>
      <h2 id="service-dialog-title">${escape(label)}</h2>
      ${capsule ? `<label class="choice">${planLabels.join(' / ')} <select name="plan">${options}</select></label>` : ''}
      <label class="choice">${currency} <select name="currency"><option value="0">GBP</option><option value="1"${en ? '' : ' selected'}>BRL</option></select></label>
      <output class="price" aria-live="polite">${price[en ? 0 : 1]}</output>
      ${en && !ebook ? '<p data-brl hidden>BRL booking continues in Portuguese.</p>' : ''}
      ${checks(ebook)}
      ${button(ebook ? label : proceed)}</form></dialog>`;
  }
  function renderOffer(start, end, level, slot) {
    const [name, tag, title, ...copy] = range(start, end);
    const ctaCopy = copy.pop();
    const [closedLabel, openLabel] = ctaCopy.replace(/^CTA: |^CTA fechado: /, '').split('. CTA aberto: ');
    const label = slot === 'esf' && esfOpen ? openLabel.replace(/\.$/, '') : closedLabel;
    const price = copy.pop().replace(en ? / \| R\$ [\d.,]+/g : /£[\d.]+ \| /g, '');
    const intro = copy.splice(0, copy.findIndex(line => line.startsWith('+'))).flatMap(line => line.split('\n'));
    let cta;
    if (slot === 'esf' && esfOpen) {
      cta = action('esf_enrolment_click', label, esfCheckout);
    } else if (slot === 'esf') {
      const [notice, optin] = sourceLine(mark.waitlist).split(' [ ] ');
      cta = `<button type="button" class="cta" data-open="waitlist">${label}</button>
        <dialog id="waitlist" aria-labelledby="waitlist-title"><form data-flow="esf" data-destination="${esfWaitlist}">
        <button type="button" class="dialog-close" data-close aria-label="Fechar">×</button>
        <h2 id="waitlist-title">${label}</h2><p>${escape(notice.replace(' [link de privacidade].', ''))} ${link(urls[9], legalNames[0])}.</p>
        <label><input type="checkbox" required> ${escape(optin.replace(/^\[ \] /, ''))}</label>
        ${button(label)}</form></dialog>`;
    } else if (slot === 'occasion' || slot === 'identity') cta = enquiry(label, name);
    else cta = serviceDialog(slot, label);
    const heading = `<p class="eyebrow">${escape(tag)}</p><h${level}>${escape(title)}</h${level}>${paragraphs(intro)}`;
    const disclosures = `<div class="disclosures">${accordions(copy)}</div>`;
    const priceCopy = !en && slot === 'esf'
      ? price.split(/(?<=\.)\s+/).map(sentence => `<span>${escape(sentence)}</span>`).join(' ')
      : escape(price);
    const investment = `<p class="price" data-reveal>${priceCopy}</p>${cta}`;
    const html = slot === 'esf'
      ? `<div class="esf-editorial"><div data-reveal>${heading}</div><div class="esf-detail-panel">${disclosures}<div class="esf-investment">${investment}</div></div></div>`
      : heading + disclosures + investment;
    return { name, description: intro[0], html, heading, cta, disclosures, priceCopy };
  }

  const [homeTitle, homeDescription] = seo(mark.seo);
  const [aboutTitle, aboutDescription] = seo(mark.seo + 1);
  const heroHeading = escape(headline).replace(en ? /you are today\.$/ : /você é hoje\.$/, '<em>$&</em>');
  const heroPortrait = en ? 'mayara-en-25.jpg' : 'mayara-hero-new4-opt.jpg';
  const heroCaption = en ? 'Mayara Toledo · Image Consultant' : 'Mayara Toledo · Consultora de imagem';
  const ribbonLabels = ['Sage', 'Powder Blue', 'Blush', 'Champagne', 'Camel', 'Burgundy'];
  const ribbon = en ? ribbonLabels.map(label => `<span class="palette-band"><span>${label}</span></span>`).join('') : '';
  // Bold the opening intention labels (identidade / intenção / autonomia).
  const introLabel = /^(Identidade|Intenção|Autonomia|Identity|Intention|Confidence and independence)(?=:)/;
  const introParagraphs = lines(mark.hero + 2).map(line => `<p>${escape(line).replace(introLabel, '<strong>$1</strong>')}</p>`).join('');
  // Testimonials: approved PT quotes (exact initials); EN keeps the real ones from en.html.
  const ptTestimonials = [
    ['Com o curso, aprendi sobre os diferentes estilos e tecidos, o que observar na hora de comprar e como fazer escolhas mais conscientes. Mudou completamente a minha relação com o meu guarda-roupa e comigo mesma!', 'A.E.S.F'],
    ['Desde o nosso primeiro encontro, já mudei a forma como escolho o que comprar e o que vestir. Hoje consigo enxergar com mais clareza o que funciona para mim e me sinto mais feliz e confortável com as minhas escolhas para diferentes ocasiões, sem deixar de transmitir a imagem que desejo.', 'T.C.'],
    ['Que diferença faz ter um guarda-roupa depois de um bom desapego! Sinceramente, só por você ter me feito fazer essa limpa no guarda-roupa, o curso já valeu o investimento. E ainda estou aprendendo tantas outras coisas com você!', 'M.M.'],
  ];
  // EN keeps the real EN quotes but signs with the same initials as PT
  // (the source only had a generic participant label, and the quotes match 1:1).
  const testimonialInitials = ptTestimonials.map(([, cite]) => cite);
  const testimonials = (en
    ? Array.from(baseline.matchAll(/<blockquote>([^<]+)<\/blockquote>\s*<cite>[^<]*<\/cite>/g), ([, quote], i) => `<figure data-reveal><blockquote>${quote}</blockquote><figcaption>${escape(testimonialInitials[i] || '')}</figcaption></figure>`)
    : ptTestimonials.map(([quote, cite]) => `<figure data-reveal><blockquote>${escape(quote)}</blockquote><figcaption>${escape(cite)}</figcaption></figure>`)
  ).join('');
  const testimonialHeading = en ? 'What women say about working with me' : 'O que você vai levar dessa jornada';
  const testimonialLabel = en ? labels[3] : 'Resultados e Depoimentos';
  const homeBody =`<section class="hero" id="top"><div class="hero-copy"><p class="eyebrow">${escape(kicker)}</p><h1>${heroHeading}</h1>
    ${paragraphs(heroParagraphs)}<div class="actions">${link(home + '#services', heroCtas[0], 'cta')}${link(urls[1], heroCtas[1], 'secondary')}</div></div>
    <div class="hero-image">${image(heroPortrait, altPortrait, true)}<span class="hero-caption">${heroCaption}</span></div></section>
    <div class="palette-ribbon" aria-hidden="true">${ribbon}</div>
    ${en ? `<section class="home-introduction"><div data-reveal><h2>${escape(sourceLine(mark.hero + 1))}</h2>${introParagraphs}</div></section>`
      : section(sourceLine(mark.hero + 1), introParagraphs, ' data-reveal')}
    <section id="services" class="tinted services-hub"><span id="servicos"></span><h2 data-reveal>${escape(sourceLine(mark.hero + 3))}</h2><ol class="service-list">${serviceCards}</ol></section>
    ${en ? '' : (() => {
      const [name, descriptor, cta] = lines(133);
      return `<section class="tinted esf-summary home-highlight"><div data-reveal><h2>${escape(name)}</h2>${paragraphs([descriptor])}${link('/ESF', splitCta(cta)[0].split(' → ')[0], 'cta')}</div>${highlightPortrait}</section>`;
    })()}
    <section class="results-band home-testimonials" id="${en ? 'testimonials' : 'depoimentos'}"><div class="results-heading"><div data-reveal><p class="eyebrow">${testimonialLabel}</p><h2>${testimonialHeading}</h2></div></div><div class="quotes">${testimonials}</div></section>
    <section class="closing" id="${en ? 'contact' : 'agendamento'}">${closing(2)}</section>`;
  const pages = [page(0, homeTitle, homeDescription, homeBody)];
  const aboutContent = range(mark.about + 1, mark.services[0] - 1);
  const [aboutHeadline, aboutIntro, ...history] = aboutContent;
  const chapters = history.slice(0, -2).filter((_, index) => index % 2 === 0).map((title, index) =>
    `<li><span class="timeline-index" aria-hidden="true">${index + 1}</span>${section(title, paragraphs(history[index * 2 + 1].split('\n')), ' data-reveal')}</li>`
  ).join('');
  const [closingTitle, closingCopy] = history.slice(-2);
  const closingLines = closingCopy.split('\n');
  const [find, talk] = splitCta(closingLines.pop());
  // Pull the training sentence into its own highlighted block.
  const training = /^(Minha formação inclui |My training includes )/.test(closingLines[0]) ? closingLines.shift() : '';
  const trainingBlock = training ? `<section class="about-training" data-reveal><h2>${en ? 'Professional training' : 'Formação profissional'}</h2>${paragraphs([training])}</section>` : '';
  const storyClosing = section(closingTitle, paragraphs(closingLines) + `<div class="actions">${link(home + '#services', find, 'cta')}${enquiry(talk)}</div>`, ' class="story-closing" data-reveal');
  pages.push(page(1, aboutTitle, aboutDescription, `<section class="split intro about-intro"><div class="about-portrait">${image(portrait, altPortrait, true)}</div><div class="about-copy" data-reveal><p class="eyebrow">${escape(sourceLine(mark.about))}</p><h1>${escape(aboutHeadline)}</h1>${paragraphs(en ? [aboutIntro] : [aboutIntro, bioIntro])}</div></section>
    <div class="about-history"><ol class="about-timeline" role="list">${chapters}</ol></div>${trainingBlock}${storyClosing}`));
  mark.services.forEach((start, index) => {
    const offer = renderOffer(start, (mark.services[index + 1] || (en ? 111 : 112)) - 1, 1, serviceSlots[index]);
    const images = [null, en ? null : 'mayara-en-34.jpg', null, null, en ? null : 'mayara-en-44.jpg'];
    const visual = images[index] ? `<div class="offer-portrait" data-reveal">${image(images[index], index === 4
      ? (en ? 'Mayara Toledo holding colour analysis drapes' : 'Mayara Toledo com tecidos de análise de coloração')
      : altPortrait, true)}</div>` : '';
    pages.push(page(index + 2, offer.name + ' | Mayara Toledo', offer.description,
      `<section class="intro offer offer-first ${index === 0 ? 'looks-intro' : visual ? 'split' : ''}"><div class="offer-fold-copy" data-reveal>${offer.heading}${offer.cta}</div>${visual}</section>
      <section class="offer-detail"><div class="offer-detail-inner" data-reveal>${offer.disclosures}<p class="price">${offer.priceCopy}</p></div></section>
      <section class="related tinted" data-reveal><h2>${labels[2]}</h2><div class="actions">${serviceNames.map((name, i) => i === index ? '' : link(urls[i + 2], name, 'secondary')).join('')}</div></section>`, serviceSlots[index]));
  });
  const benefits = en ? '' : `<ul class="benefits-list">${Array.from(baseline.matchAll(/<p class="result-col-text">([^<]+)<\/p>/g),
    ([, result]) => `<li><div data-reveal>${result}</div></li>`).join('')}</ul>`;
  const testimonialNote = en ? `<p>${baseline.match(/<p class="testi-note reveal">([^<]+)<\/p>/)[1]}</p>` : '';
  pages.push(page(7, labels[3] + ' | Mayara Toledo', testimonialHeading,
    `<section class="results-band" id="${en ? 'testimonials' : 'resultados'}">
    <div class="results-heading"><div data-reveal><p class="eyebrow">${testimonialLabel}</p><h1>${testimonialHeading}</h1></div>${benefits}</div>
    <div class="quotes">${testimonials}</div>${testimonialNote}</section>
    <section class="closing">${closing(2)}</section>`));
  pages.push(page(8, labels[4] + ' | Mayara Toledo', closeTitle, `<section class="intro contact-panel">${closing(1)}</section>`));
  mark.legal.forEach(([start, end], index) => {
    const [title, ...rawBody] = range(start, end);
    // Standardize the address placeholder (no residential address is ever shown).
    const body = rawBody.map(paragraph => paragraph
      .replace('[endereço de contato e e-mail]', '[endereço a definir e e-mail]')
      .replace('[endereço de contato]', '[endereço a definir]')
      .replace('[contact address]', '[address to be defined]'));
    const digital = index === 1 ? `<h2>${escape(sourceLine(mark.digital))}</h2>${paragraphs([sourceLine(mark.digital + 1)])}` : '';
    // These text-only pages need an in-content stop after the skip link.
    pages.push(page(index + 9, title + ' | Mayara Toledo', title, `<section class="intro legal"><h1 tabindex="0">${escape(title)}</h1>
      ${paragraphs(body)}${digital}</section>`));
  });
  pages.push(page(13, faqTitle + ' | Mayara Toledo', faqTitle, `<section class="intro faq-panel"><div class="faq-inner"><h1>${escape(faqTitle)}</h1>${accordions(faq, faqAnswers)}</div></section>`));
  if (!en) {
    const [waitNotice, waitOptin] = sourceLine(mark.waitlist).split(' [ ] ');
    const esfTopics = [
      'Um guarda-roupa que faz sentido para você',
      'Comprar melhor é saber reconhecer valor',
      'Seu estilo, sua identidade',
      'A elegância está nos detalhes',
      'Você aprende no seu ritmo, mas não caminha sozinha',
      'Para quem é o Elegância sem Frescura?',
    ];
    const esfBody = `<section class="intro offer offer-first esf-page"><div class="offer-fold-copy" data-reveal>
      <p class="eyebrow">Programa autoral</p>
      <h1>Elegância sem Frescura</h1>
      <p class="esf-impact">Vista-se de quem você é, não de quem esperam que você seja.</p>
      ${paragraphs(['Ter muitas roupas não significa ter facilidade para se vestir. O Elegância sem Frescura foi criado para ajudar você a olhar para o guarda-roupa com mais clareza e construir uma imagem que acompanhe sua vida.'])}
      <button type="button" class="cta" data-open="waitlist">ENTRAR NA LISTA DE ESPERA</button>
      <dialog id="waitlist" aria-labelledby="waitlist-title"><form data-flow="esf" data-destination="${esfWaitlist}">
        <button type="button" class="dialog-close" data-close aria-label="Fechar">×</button>
        <h2 id="waitlist-title">Entrar na lista de espera</h2><p>${escape(waitNotice.replace(' [link de privacidade].', ''))} ${link(urls[9], legalNames[0])}.</p>
        <label><input type="checkbox" required> ${escape(waitOptin.replace(/^\[ \] /, ''))}</label>
        ${button('Entrar na lista de espera')}</form></dialog>
    </div></section>
    <section class="offer-detail"><div class="offer-detail-inner" data-reveal>
      ${paragraphs(['Um programa prático em português, com mais de três horas de aulas gravadas, quatro módulos, exercícios e materiais em PDF, três encontros ao vivo em grupo e seis meses de acesso pela Hotmart. Conteúdo liberado progressivamente.'])}
      <ul class="esf-topics">${esfTopics.map(topic => `<li>${escape(topic)}</li>`).join('')}</ul>
      <p class="price">Investimento regular: R$ 697,00.</p>
      <p class="esf-note">Inscrições somente durante lançamentos.</p>
    </div></section>`;
    pages.push(page(14, 'Elegância sem Frescura | Mayara Toledo', 'Vista-se de quem você é, não de quem esperam que você seja.', esfBody, 'esf'));
  }
  return pages;
}

module.exports = { renderLocale };
