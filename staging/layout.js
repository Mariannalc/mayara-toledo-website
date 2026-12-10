function services(english) {
  const count = english ? 5 : 6;
  const label = english ? 'Services' : 'Serviços';
  const title = english ? 'Service title pending' : 'Título do serviço a validar';
  const paragraphs = english
    ? ['Service description pending.', 'Service details pending.']
    : ['Descrição do serviço a validar.', 'Detalhes do serviço a validar.'];
  const price = english ? 'Price pending' : 'Valor a validar';
  const cta = english ? 'Service link pending' : 'Link do serviço a validar';
  const entries = Array.from({ length: count }, (_, index) => {
    const name = !english && index === 0 ? 'Elegância sem Frescura'
      : english && index === 0 ? 'Personal Styling'
      : english ? 'Service name pending' : 'Nome do serviço a validar';
    return `<details${english && index === 0 ? ' id="personal-styling"' : ''}>
      <summary>${name}</summary>
      <div>
        <h3>${title}</h3>
        <p>${paragraphs[0]}</p>
        <p>${paragraphs[1]}</p>
        <p>${price}</p>
        <button type="button" disabled>${cta}</button>
      </div>
    </details>`;
  });
  const note = english
    ? 'The five service entries await approval of the Portuguese content and the English brief.'
    : 'Estrutura provisória com seis espaços para revisão. O total e as modalidades da Cápsula aguardam conferência.';
  return `<section class="preview-services" id="${english ? 'services' : 'servicos'}">
    <h2>${label}</h2>
    <p>${note}</p>
    ${entries.join('\n')}
  </section>`;
}

function applyLayout(html, page) {
  const english = page === 'en.html';
  if (page !== 'elegancia-sem-frescura.html') {
    const id = english ? 'services' : 'servicos';
    html = html.replace(new RegExp(`<section[^>]+id="${id}"[^>]*>[\\s\\S]*?<\\/section>`), services(english))
      .replace('aria-expanded="false" onclick="toggleMenu()"', 'aria-controls="mobile-menu" aria-expanded="false" onclick="toggleMenu()"');
  }
  if (english) {
    html = html
      .replace('Personal Stylist &amp; Colour Analysis', 'Personal Stylist')
      .replace('Personal Stylist &amp; Colour Consultant · United Kingdom', 'Personal Stylist · United Kingdom')
      .replace(/Online personal styling, with in-person wardrobe edits available in the Chesterfield area,\s*and in-person colour analysis in Chesterfield\./, 'Online personal styling, with in-person wardrobe edits available in the Chesterfield area.')
      .replace(/<cite>Elegância sem Frescura course participant<\/cite>/g, '<cite>Course participant</cite>')
      .replace(/That experience inspired Elegância sem Frescura \(Elegance without Fuss\) and the work I do\s+today\. Through personal styling and colour analysis,/, 'Through personal styling,')
      .replace(/  <!-- PALETTE RIBBON -->[\s\S]+?(?=  <!-- TESTIMONIALS -->)/, '');
  }
  const legal = english ? 'Privacy and cookie policies pending' : 'Políticas de privacidade e cookies a validar';
  const location = english ? 'Chesterfield · Online appointments' : 'Chesterfield · Atendimento online';
  const preferences = english ? 'Analytics preferences' : 'Preferências de análise';
  const contact = english ? 'WhatsApp link pending' : 'Link do WhatsApp a validar';
  return html
    .replace(/(<a href="https:\/\/wa\.me\/[^"]+"[^>]*>)WhatsApp(<\/a>)/g, `$1${contact}$2`)
    .replace('  </footer>', `    <p>${location}</p>\n    <p>${legal}</p>\n    <a href="#preview-actions">${preferences}</a>\n  </footer>`)
    .replace(/(<small>R\$<\/small>\s*\d+|<small>£<\/small>\s*\d+|R\$\s*\d+|£\s*\d+)/g, english ? 'Price pending' : 'Valor a validar')
    .replace(/<button onclick="toggleMenu\(\); setTimeout\(openIntake, 350\);">Agendar conversa<\/button>/, '<a href="#preview-actions" data-preview-event="booking_click" onclick="toggleMenu()">Agendar conversa</a>');
}
module.exports = { applyLayout };
