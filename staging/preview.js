(() => {
  const english = document.documentElement.lang.startsWith('en');
  const copy = english
    ? ['Analytics preferences', 'Allow analytics', 'Decline analytics', 'Actions are simulated in this preview.']
    : ['Preferências de análise', 'Permitir análise', 'Recusar análise', 'As ações são simuladas neste preview.'];
  const key = 'mayara-preview-analytics';
  const dataLayer = window.dataLayer = [];
  const consent = (mode, analytics) => {
    function gtag() { dataLayer.push(arguments); }
    gtag('consent', mode, {
      analytics_storage: analytics,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  };
  let preference = null;
  try { preference = localStorage.getItem(key); } catch {}
  let allowed = preference === 'granted';
  consent('default', 'denied');
  if (allowed) consent('update', 'granted');

  window.previewTrack = event => {
    if (allowed && ['booking_click', 'checkout_click', 'contact_click', 'lead_form'].includes(event)) {
      dataLayer.push({ event, language: document.documentElement.lang, environment: 'preview' });
    }
  };
  window.previewSubmit = async event => {
    window.previewTrack(event);
    return new Response(null, { status: 204 });
  };

  const details = document.createElement('details');
  details.id = 'preview-actions';
  details.style.cssText = 'padding:1rem;background:#fff;color:#222;border-top:1px solid #ddd';
  details.open = !preference;
  details.hidden = english;
  const summary = document.createElement('summary');
  summary.textContent = copy[0];
  details.append(summary);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const update = () => { status.textContent = allowed ? copy[1] : copy[2]; };
  for (const [label, choice] of [[copy[1], true], [copy[2], false]]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.margin = '0.5rem';
    button.addEventListener('click', () => {
      allowed = choice;
      const value = allowed ? 'granted' : 'denied';
      try { localStorage.setItem(key, value); } catch {}
      consent('update', value);
      update();
    });
    details.append(button);
  }
  details.append(status);
  document.body.append(details);
  update();

  const menuButton = document.querySelector('.nav-burger');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
      menuButton.click();
      menuButton.focus();
    }
  });
  document.querySelectorAll('.preview-services details').forEach(entry => {
    const heading = entry.querySelector('summary');
    const sync = () => heading.setAttribute('aria-expanded', String(entry.open));
    sync();
    entry.addEventListener('toggle', sync);
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('[data-preview-event]');
    if (!link) {
      if (event.target.closest('footer [href="#preview-actions"]')) details.open = true;
      return;
    }
    event.preventDefault();
    window.previewTrack(link.dataset.previewEvent);
    details.hidden = false;
    details.open = true;
    status.textContent = copy[3];
    summary.focus();
  });
})();
