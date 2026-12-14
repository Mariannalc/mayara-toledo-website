// Browser regression coverage uses the approved preview inputs and is opt-in.
const browserModule = process.env.MAYARA_TEST_PLAYWRIGHT;
const previewUrl = process.env.MAYARA_TEST_PREVIEW_URL;
const browserSuite = browserModule && previewUrl ? describe : describe.skip;

browserSuite('Lex 233 consent focus', () => {
  let browser;

  beforeAll(async () => {
    browser = await require(browserModule).chromium.launch({ executablePath: process.env.MAYARA_TEST_CHROMIUM, timeout: 12000 });
  }, 15000);

  afterAll(async () => {
    await browser?.close();
  });

  async function openPreview(route, viewport, touch = false) {
    const page = await browser.newPage({
      viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce',
      httpCredentials: { username: 'preview', password: process.env.MAYARA_TEST_PREVIEW_PASSWORD },
    });
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.goto(new URL(route, previewUrl).href);
    return page;
  }

  async function expectVisibleFocus(page, expected) {
    const focus = await page.evaluate(selector => {
      const target = document.activeElement;
      const indicator = target.hasAttribute('data-consent-focus-label') ? target.querySelector('.service-label') : target;
      const rect = indicator.getBoundingClientRect();
      const style = getComputedStyle(indicator);
      const gap = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      const ring = { left: rect.left - gap, right: rect.right + gap, top: rect.top - gap, bottom: rect.bottom + gap };
      const banner = document.querySelector('#consent');
      const clippingParent = banner.contains(target) ? banner : target.closest('.top nav.open');
      const bounds = clippingParent?.getBoundingClientRect();
      const overlap = other => ring.left < other.right && ring.right > other.left
        && ring.top < other.bottom && ring.bottom > other.top;
      return {
        target: target.outerHTML.split('>')[0] + '>',
        expected: selector ? target.matches(selector) : target !== document.body,
        ring: style.outlineStyle === 'solid' && gap > 0,
        viewport: ring.left >= -1 && ring.right <= innerWidth + 1
          && ring.top >= -1 && ring.bottom <= innerHeight + 1,
        header: target.closest('.top') !== null || !overlap(document.querySelector('.top').getBoundingClientRect()),
        banner: banner.hidden || banner.contains(target) || !overlap(banner.getBoundingClientRect()),
        clipping: !bounds || (ring.top >= bounds.top && ring.bottom <= bounds.bottom
          && ring.left >= bounds.left && ring.right <= bounds.right),
      };
    }, expected);
    expect(focus).toEqual({ target: expect.any(String), expected: true, ring: true, viewport: true, header: true, banner: true, clipping: true });
  }

  async function expectConsent(page, analytics, update) {
    const commands = await page.evaluate(() => window.dataLayer
      .filter(entry => entry[0] === 'consent')
      .map(entry => Array.from(entry)));
    const preferences = analyticsStorage => ({
      analytics_storage: analyticsStorage,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    expect(commands[0]).toEqual(['consent', 'default', preferences('denied')]);
    expect(commands.at(-1)).toEqual(['consent', update ? 'update' : 'default', preferences(analytics)]);
    for (const [, , values] of commands) {
      expect(values).toEqual(preferences(values.analytics_storage));
    }
  }

  test.each([
    ['/', 320, 568, 'granted'], ['/en', 320, 568, 'denied'],
    ['/', 390, 844, 'denied'], ['/en', 390, 844, 'granted'],
    ['/', 1440, 900, 'customise'], ['/en', 1440, 900, 'customise'],
  ])('keeps Tab order, focus rings and the reading position on %s at %ix%i', async (route, width, height, action) => {
    const page = await openPreview(route, { width, height });
    try {
      await expectConsent(page, 'denied', false);
      const skipLink = page.locator('.skip-link');
      await page.keyboard.press('Tab');
      expect(await skipLink.evaluate(element => document.activeElement === element)).toBe(true);
      const keyboardOrder = await page.locator(':is(header, main, footer) :is(a[href], button, summary)')
        .evaluateAll(elements => elements.filter(element => element.getClientRects().length).map((element, index) => {
          element.dataset.testTab = String(index);
          return `[data-test-tab="${index}"]`;
        }));
      for (const selector of keyboardOrder) {
        await page.keyboard.press('Tab');
        await expectVisibleFocus(page, selector);
      }
      for (const selector of keyboardOrder.slice(0, -1).reverse()) {
        await page.keyboard.press('Shift+Tab');
        await expectVisibleFocus(page, selector);
      }

      await page.keyboard.press('Shift+Tab');
      expect(await skipLink.evaluate(element => document.activeElement === element)).toBe(true);

      if (width < 900) {
        await page.locator('.menu-toggle').focus();
        await page.keyboard.press('Enter');
        for (const link of await page.locator('.top nav a').all()) {
          await page.keyboard.press('Tab');
          expect(await link.evaluate(element => document.activeElement === element)).toBe(true);
          await expectVisibleFocus(page, '.top nav a');
        }
        await page.keyboard.press('Escape');
      }

      const manage = '#manage-cookies';
      const legal = '#consent > a';
      const accept = '[data-consent="granted"]';
      const reject = '[data-consent="denied"]';
      const customise = '[data-consent="customise"]';
      const analytics = '#consent-options input';
      const save = '#consent-options button';
      await page.locator(manage).focus();
      expect(await page.locator(manage).evaluate(element => getComputedStyle(element).borderColor)).toBe('rgba(0, 0, 0, 0)');
      await expectVisibleFocus(page, manage);
      for (const selector of [legal, accept, reject, customise]) {
        await page.keyboard.press('Tab');
        await expectVisibleFocus(page, selector);
      }
      for (const selector of [reject, accept, legal, manage]) {
        await page.keyboard.press('Shift+Tab');
        await expectVisibleFocus(page, selector);
      }

      // Initial dismissal should keep the page at the current reading position.
      await page.evaluate(() => document.querySelector('main section:nth-of-type(2)').scrollIntoView());
      await page.locator(`[data-consent="${action}"]`).focus();
      const before = await page.evaluate(() => scrollY);
      if (action === 'customise') {
        await page.keyboard.press('Space');
        await expectVisibleFocus(page, analytics);
        await page.keyboard.press('Space');
        await page.keyboard.press('Tab');
        await expectVisibleFocus(page, save);
        await page.keyboard.press('Enter');
      } else {
        await page.keyboard.press(action === 'granted' ? 'Enter' : 'Space');
      }
      expect(await page.locator('#consent').isHidden()).toBe(true);
      expect(await page.evaluate(() => scrollY)).toBe(before);
      await expectVisibleFocus(page, 'main :is(a, button, p, h1, h2, h3)');
      const savedChoice = action === 'denied' ? 'denied' : 'granted';
      await expectConsent(page, savedChoice, true);

      await page.reload();
      expect(await page.locator('#consent').isHidden()).toBe(true);
      await expectConsent(page, savedChoice, savedChoice === 'granted');
      await page.locator(manage).focus();
      await page.keyboard.press('Space');
      await expectVisibleFocus(page, analytics);
      expect(await page.locator(analytics).isChecked()).toBe(action !== 'denied');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expectVisibleFocus(page, manage);
    } finally {
      await page.close();
    }
  }, 15000);

  test.each(['/privacidade', '/en/privacy'])('keeps the heading visible after skipping on %s in a short viewport', async route => {
    const page = await openPreview(route, { width: 320, height: 225 });
    try {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      expect(await page.locator('main').evaluate(element => document.activeElement === element)).toBe(true);
      await page.keyboard.press('Tab');
      await expectVisibleFocus(page, 'main h1');
    } finally {
      await page.close();
    }
  });

  test.each(['/', '/en'])('keeps touch controls reachable after reflow on %s', async route => {
    const page = await openPreview(route, { width: 390, height: 844 }, true);
    try {
      const customise = page.locator('[data-consent="customise"]');
      const analytics = page.locator('#consent-options input');
      const save = page.locator('#consent-options button');
      const manage = page.locator('#manage-cookies');
      await customise.tap();
      await expectVisibleFocus(page, '#consent-options input');
      await page.setViewportSize({ width: 320, height: 568 });
      await page.evaluate(() => new Promise(requestAnimationFrame));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      await expectVisibleFocus(page, '#consent-options input');
      await analytics.tap();
      await save.tap();
      expect(await page.locator('#consent').isHidden()).toBe(true);
      await expectConsent(page, 'granted', true);
      await expectVisibleFocus(page);
      await manage.tap();
      await expectVisibleFocus(page, '#consent-options input');
      expect(await analytics.isChecked()).toBe(true);
      await analytics.tap();
      await save.tap();
      await expectVisibleFocus(page, '#manage-cookies');
      await expectConsent(page, 'denied', true);
      await page.reload();
      expect(await page.locator('#consent').isHidden()).toBe(true);
      await expectConsent(page, 'denied', false);
      await manage.tap();
      expect(await analytics.isChecked()).toBe(false);
    } finally {
      await page.close();
    }
  });
});
