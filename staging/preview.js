(() => {
  const english = document.documentElement.lang === 'en-GB';
  const legacyRoutes = english ? {
    about: '/en/about',
    faq: '/en/faq',
    testimonials: '/en/testimonials#testimonials',
  } : {
    faq: '/perguntas-frequentes',
    'quem-sou': '/sobre-mim',
    depoimentos: '/depoimentos',
    resultados: '/depoimentos#resultados',
    mentoria: '/#elegancia-sem-frescura',
  };
  const homePaths = english ? ['/en', '/en.html'] : ['/', '/index.html'];
  if (homePaths.includes(location.pathname)) {
    const redirectLegacySection = () => {
      const section = location.hash.slice(1);
      if (!Object.hasOwn(legacyRoutes, section)) return;
      const [route, hash] = legacyRoutes[section].split('#');
      const destination = route + location.search + (hash ? '#' + hash : '');
      if (destination !== location.pathname + location.search + location.hash) location.replace(destination);
    };
    redirectLegacySection();
    window.addEventListener('hashchange', redirectLegacySection);
  }

  const key = 'mayara-preview-analytics-v1';
  const consent = document.querySelector('#consent');
  const consentOptions = document.querySelector('#consent-options');
  const manage = document.querySelector('#manage-cookies');
  const status = document.querySelector('.simulation-status');
  const dataLayer = window.dataLayer = [];
  const preferences = value => ({
    analytics_storage: value,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function gtag() { dataLayer.push(arguments); }
  gtag('consent', 'default', preferences('denied'));
  if (choice === 'granted') gtag('consent', 'update', preferences(choice));
  consent.hidden = choice === 'granted' || choice === 'denied';

  function track(event, fields = {}) {
    if (choice === 'granted') dataLayer.push({
      event, language: document.documentElement.lang, environment: 'preview', ...fields,
    });
  }
  const serviceView = document.querySelector('main[data-service]');
  if (serviceView) track('service_view', { service: serviceView.dataset.service });
  const esf = document.querySelector('#elegancia-sem-frescura');
  if (esf) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || choice !== 'granted') return;
      track('service_view', { service: 'esf' });
      observer.disconnect();
    });
    observer.observe(esf);
  }

  document.documentElement.classList.add('has-preview-js');
  const header = document.querySelector('.top');
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 60);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  if (document.querySelector('.home-en') && 'ResizeObserver' in window) {
    const measureHeader = () => document.documentElement.style.setProperty('--en-home-header-height', `${header.getBoundingClientRect().height}px`);
    measureHeader();
    new ResizeObserver(measureHeader).observe(header);
  }

  if ('IntersectionObserver' in window) {
    const observeEntrance = (threshold, rootMargin) => new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < threshold) continue;
        if (!entry.target.matches(':focus-within')) entry.target.classList.add('editorial-enter');
        observer.unobserve(entry.target);
      }
    }, { threshold, rootMargin });
    const rootMargin = english ? '0px' : '0px 0px -40px';
    const usualEntrance = observeEntrance(.12, rootMargin);
    const tallEntrance = observeEntrance(0, rootMargin);
    const entranceFor = target => target.offsetHeight > window.innerHeight / 2 ? tallEntrance : usualEntrance;
    document.querySelectorAll('[data-reveal]').forEach(element => {
      if (element.getBoundingClientRect().top >= window.innerHeight) entranceFor(element).observe(element);
    });
  }

  function updateChoice(value) {
    choice = value;
    try { localStorage.setItem(key, choice); } catch {}
    gtag('consent', 'update', preferences(choice));
    consent.hidden = true;
    consentOptions.hidden = true;
    manage.focus({ preventScroll: true });
  }
  consent.addEventListener('click', event => {
    const value = event.target.dataset.consent;
    if (value === 'customise') {
      consentOptions.hidden = false;
      consentOptions.elements.analytics.checked = choice === 'granted';
      consentOptions.elements.analytics.focus();
    } else if (value) updateChoice(value);
  });
  consentOptions.addEventListener('submit', event => {
    event.preventDefault();
    updateChoice(consentOptions.elements.analytics.checked ? 'granted' : 'denied');
  });
  manage.addEventListener('click', () => {
    consent.hidden = false;
    consent.querySelector('button').focus();
  });

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  function menu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }
  toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', () => menu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      toggle.focus();
    }
  });
  document.querySelectorAll('main details').forEach(details => {
    const summary = details.querySelector('summary');
    summary.setAttribute('aria-expanded', 'false');
    details.addEventListener('toggle', () => {
      summary.setAttribute('aria-expanded', String(details.open));
      if (!details.open) return;
      const service = details.closest('[data-service]')?.dataset.service;
      track('accordion_open', service ? { service } : {});
    });
  });

  const notify = destination => {
    const notice = english ? 'Actions are simulated in this preview.' : 'As ações são simuladas neste preview.';
    status.textContent = destination ? `${notice} ${destination}` : notice;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => { status.textContent = ''; }, 7000);
  };
  document.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', () => {
      track(button.dataset.action, serviceView ? { service: serviceView.dataset.service } : {});
      notify(button.dataset.destination);
    });
  });

  document.querySelectorAll('[data-open]').forEach(trigger => {
    const dialog = document.getElementById(trigger.dataset.open);
    const form = dialog.querySelector('form');
    const service = form.dataset.flow;
    const currency = form.elements.currency;
    const plan = form.elements.plan;
    const brl = form.querySelector('[data-brl]');
    const prices = form.dataset.prices && JSON.parse(form.dataset.prices);
    const destinations = form.dataset.destinations && JSON.parse(form.dataset.destinations);
    const query = new URLSearchParams(window.location.search);
    const priceIndex = () => Number(currency.value) + (plan ? 2 * Number(plan.value) : 0);
    const selections = () => currency ? {
      service,
      currency: currency.value === '0' ? 'GBP' : 'BRL',
      ...(plan ? { plan: plan.value === '0' ? 'essential' : 'plus' } : {}),
    } : { service };
    const updatePrice = () => {
      form.querySelector('output').value = prices[priceIndex()];
      if (brl) brl.hidden = currency.value !== '1';
    };
    if (!english && currency && service !== 'ebook') {
      if (query.get('currency') === 'BRL') currency.value = '1';
      if (plan && query.get('plan') === 'plus') plan.value = '1';
      updatePrice();
    }
    trigger.addEventListener('click', () => dialog.showModal());
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => trigger.focus());
    if (currency) form.addEventListener('change', event => {
      if (event.target !== currency && event.target !== plan) return;
      updatePrice();
      track(event.target === currency ? 'currency_selection' : 'plan_selection', selections());
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const action = { esf: 'waitlist_click', ebook: 'ebook_click', rediscover: 'booking_click', capsule: 'booking_click' }[service];
      const selection = selections();
      track(action, selection);
      dialog.close();
      if (form.dataset.brlRoute && selection.currency === 'BRL') {
        const handoff = new URLSearchParams({ currency: selection.currency });
        if (selection.plan) handoff.set('plan', selection.plan);
        window.location.assign(form.dataset.brlRoute + '?' + handoff);
      } else {
        const destination = destinations?.[service === 'ebook' ? 0 : priceIndex()];
        notify(destination || form.dataset.destination);
      }
    });
  });
})();
