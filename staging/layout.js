function services() {
  const entries = Array.from({ length: 6 }, (_, index) => {
    const name = index === 0 ? 'Elegância sem Frescura' : 'Nome do serviço a validar';
    return `<details>
      <summary>${name}</summary>
      <div>
        <h3>Título do serviço a validar</h3>
        <p>Descrição do serviço a validar.</p>
        <p>Detalhes do serviço a validar.</p>
        <p>Valor a validar</p>
        <button type="button" disabled>Link do serviço a validar</button>
      </div>
    </details>`;
  });
  return `<section class="preview-services" id="servicos">
    <h2>Serviços</h2>
    <p>Estrutura provisória com seis espaços para revisão. O total e as modalidades da Cápsula aguardam conferência.</p>
    ${entries.join('\n')}
  </section>`;
}

function applyLayout(html, page) {
  if (page === 'en.html') return html;
  if (page === 'index.html') {
    html = html.replace(/<section[^>]+id="servicos"[^>]*>[\s\S]*?<\/section>/, services())
      .replace('aria-expanded="false" onclick="toggleMenu()"', 'aria-controls="mobile-menu" aria-expanded="false" onclick="toggleMenu()"');
  }
  return html
    .replace(/(<a href="https:\/\/wa\.me\/[^"]+"[^>]*>)WhatsApp(<\/a>)/g, `$1Link do WhatsApp a validar$2`)
    .replace('  </footer>', `    <p>Chesterfield · Atendimento online</p>\n    <p>Políticas de privacidade e cookies a validar</p>\n    <a href="#preview-actions">Preferências de análise</a>\n  </footer>`)
    .replace(/(<small>R\$<\/small>\s*\d+|<small>£<\/small>\s*\d+|R\$\s*\d+|£\s*\d+)/g, 'Valor a validar')
    .replace(/<button onclick="toggleMenu\(\); setTimeout\(openIntake, 350\);">Agendar conversa<\/button>/, '<a href="#preview-actions" data-preview-event="booking_click" onclick="toggleMenu()">Agendar conversa</a>');
}
module.exports = { applyLayout };
