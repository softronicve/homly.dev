import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import puppeteer from 'puppeteer-core';
import { openServer } from '../scripts/serve.mjs';
import { pages } from '../src/site.mjs';

let browser;
let server;
let origin;

before(async () => {
  const candidates = [
    process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  let executablePath;
  for (const candidate of candidates) {
    if (await access(candidate).then(() => true, () => false)) {
      executablePath = candidate;
      break;
    }
  }
  assert.ok(executablePath, 'Define CHROME_PATH con la ruta de Chromium o Chrome.');
  origin = process.env.HOMLY_TEST_ORIGIN;
  if (!origin) {
    server = await openServer();
    origin = 'http://127.0.0.1:' + server.address().port;
  }
  browser = await puppeteer.launch({ executablePath, args: process.env.CI ? ['--no-sandbox'] : [] });
});

after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function withPage(run) {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.setCacheEnabled(false);
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(request.url() + ': ' + request.failure()?.errorText));
  await page.evaluateOnNewDocument(() => {
    window.violations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.violations.push(event.violatedDirective + ': ' + event.blockedURI);
    });
    document.addEventListener('docs:hydrated', (event) => { window.hydrationResult = event.detail; });
  });
  try {
    await run(page);
    assert.deepEqual(problems, []);
    assert.deepEqual(await page.evaluate(() => window.violations), []);
  } catch (error) {
    if (problems.length) error.message += '\n' + problems.join('\n');
    throw error;
  } finally {
    await page.close();
  }
}

async function load(page, path) {
  const response = await page.goto(origin + path);
  assert.equal(response.status(), 200, path);
  const policy = response.headers()['content-security-policy'];
  for (const directive of ["default-src 'self'", "style-src 'self'", "object-src 'none'", "frame-ancestors 'none'"]) {
    assert.ok(policy.includes(directive), path + ' · ' + directive);
  }
  assert.ok(!policy.includes('unsafe-inline'), path);
  assert.match(response.headers()['cache-control'], /no-transform/);
  await page.waitForSelector('.enhanced-ui');
  assert.deepEqual(await page.evaluate(() => window.hydrationResult), { mutations: 0, changes: [] }, path);
}

function textIs(page, selector, expected) {
  return page.waitForFunction((selector, expected) => document.querySelector(selector)?.textContent.includes(expected), {},
    selector, expected);
}

async function fill(page, selector, value) {
  await page.locator(selector).fill(value);
}

test('rutas directas, OpenGraph, CSP y cero mutaciones en la hidratación', async () => {
  for (const entry of pages.filter(({ section }) => section !== '404')) {
    await withPage(async (page) => {
      await load(page, entry.path);
      assert.equal(await page.$eval('link[rel="canonical"]', (el) => el.href), 'https://homly.dev' + entry.path);
      assert.equal(await page.$eval('meta[property="og:description"]', (el) => el.content), entry.description);
      assert.ok(await page.$eval('main h1', (el) => el.textContent.trim()));
      assert.ok(await page.$eval('link[rel="modulepreload"]', (el) => el.integrity.startsWith('sha384-')));
    });
  }
});

test('HTML del servidor legible sin JavaScript y rutas desconocidas devuelven 404', async () => {
  const page = await browser.newPage();
  try {
    await page.setCacheEnabled(false);
    await page.setJavaScriptEnabled(false);
    for (const entry of pages.filter(({ section }) => section !== '404')) {
      const response = await page.goto(origin + entry.path);
      assert.equal(response.status(), 200);
      assert.ok(await page.$eval('main h1', (el) => el.innerText.trim()), entry.path);
      assert.ok(await page.$('main [data-homly-ssr] > script[data-homly-state]'));
    }
    assert.equal(await page.$$eval('property-search [data-homly-key]', (rows) => rows.length), 5);
    const notFound = await page.goto(origin + '/guia/no-existe');
    assert.equal(notFound.status(), 404);
    assert.match(await page.$eval('h1', (el) => el.innerText), /Página no encontrada/);
  } finally {
    await page.close();
  }
});

test('precarga, rutas con parámetros, head, buscador y tema persistente', async () => {
  await withPage(async (page) => {
    await load(page, '/guia/inicio');
    assert.match(await page.$eval('.snippet code', (el) => el.textContent), /homly-framework@v2\.0\.0/);
    const guide = 'doc-sidebar a[href="/guia/reactividad"]';
    const prefetch = page.waitForResponse((response) => response.url().endsWith('/fragments/reactividad.html'));
    await page.hover(guide);
    assert.equal((await prefetch).status(), 200);
    await page.click(guide);
    await page.waitForFunction(() => document.title.startsWith('Reactividad'));
    assert.equal(await page.$eval(guide, (el) => el.getAttribute('aria-current')), 'page');
    assert.equal(await page.$eval('guide-page[slug="reactividad"]', (el) => el.getAttribute('slug')), 'reactividad');
    assert.equal(await page.$eval('link[rel="canonical"]', (el) => el.href), 'https://homly.dev/guia/reactividad');
    assert.equal(await page.$eval('meta[property="og:url"]', (el) => el.content), 'https://homly.dev/guia/reactividad');

    await page.keyboard.down('Control');
    await page.keyboard.press('k');
    await page.keyboard.up('Control');
    await page.waitForSelector('dialog[open] #search-query', { visible: true });
    await fill(page, '#search-query', 'H401');
    await textIs(page, '.search-results a strong', '[homly H401]');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.hash === '#H401' && document.title.startsWith('Códigos'));
    await fill(page, 'error-reference input', 'URL');
    await textIs(page, 'error-reference [role="status"]', '1 código');

    await page.click('.theme-button');
    await page.click('.theme-button');
    assert.equal(await page.$eval('html', (el) => el.dataset.theme), 'dark');
    await load(page, '/referencia/errores');
    assert.equal(await page.$eval('html', (el) => el.dataset.theme), 'dark');
  });
});

test('catálogo con URL, latencia configurable, cancelación, respuesta obsoleta y último valor bueno', async () => {
  await withPage(async (page) => {
    await load(page, '/ejemplos?tipo=casa&tipo=apto#inmuebles');
    assert.deepEqual(await page.$$eval('property-search [name="tipo"]:checked', (nodes) => nodes.map(({ value }) => value)),
      ['casa', 'apto']);
    await page.select('property-search [name="city"]', 'Valencia');
    await page.waitForFunction(() => new URL(location.href).searchParams.get('city') === 'Valencia');
    await textIs(page, 'property-search .demo-status', '2 propiedades');
    await fill(page, 'property-search [data-model="delay"]', '520');
    await page.click('property-search [data-model="disorder"]');
    await textIs(page, 'property-search .demo-status', 'Cargando');
    await page.select('property-search [name="city"]', 'Caracas');
    await page.waitForFunction(() => Number(document.querySelector('property-search [data-bind="aborted"]').textContent) > 0);
    await page.waitForFunction(() => Number(document.querySelector('property-search [data-bind="late"]').textContent) > 0);
    await textIs(page, 'property-search .demo-list', 'Apartamento La Castellana');
    await page.click('property-search [data-model="fail"]');
    await textIs(page, 'property-search .demo-status', 'última búsqueda correcta');
    assert.match(await page.$eval('property-search .demo-list', (el) => el.innerText), /La Castellana/);
  });
});

test('formulario reactivo, conversión, bloqueo al enviar y recuperación tras fallo', async () => {
  await withPage(async (page) => {
    await load(page, '/ejemplos#reserva');
    const submit = 'reservation-form button[type="submit"]';
    await page.click(submit);
    await textIs(page, '#customer-error', 'Escribe al menos');
    await fill(page, 'reservation-form [name="customer"]', 'Ana Pérez');
    await fill(page, 'reservation-form [name="email"]', 'demo@example.test');
    const firstQuote = await page.$eval('reservation-form [data-bind="quote"]', (el) => el.textContent);
    await page.select('reservation-form [name="currency"]', 'VES');
    assert.notEqual(await page.$eval('reservation-form [data-bind="quote"]', (el) => el.textContent), firstQuote);
    await page.click('reservation-form [data-model="fail"]');
    await page.$eval('reservation-form form', (form) => form.requestSubmit());
    await page.waitForSelector(submit + ':disabled');
    await textIs(page, submit, 'Procesando...');
    await textIs(page, 'reservation-form .demo-status', 'Error de red');
    assert.equal(await page.$eval(submit, (button) => button.disabled), false);
    await page.click('reservation-form [data-model="fail"]');
    await page.click(submit);
    await textIs(page, 'reservation-form .demo-status', 'Reserva simulada confirmada');
  });
});

test('operaciones por fila, identidad de nodos, permisos heredados y borrado asíncrono', async () => {
  await withPage(async (page) => {
    await load(page, '/ejemplos#leads');
    const row = 'lead-board [data-homly-key="L-201"]';
    await page.$eval(row + ' lead-note', (element) => { window.originalNote = element; });
    await fill(page, row + ' lead-note input', 'Llamar el martes');
    await page.click(row + ' [data-action="advance"]');
    await textIs(page, row + ' [data-bind="stage"]', 'Contactado');
    await page.click('lead-board [data-action="reverse"]');
    assert.equal(await page.$eval(row + ' lead-note', (element) => element === window.originalNote), true);
    assert.equal(await page.$eval(row + ' input', (element) => element.value), 'Llamar el martes');
    await textIs(page, row + ' [data-bind="position"]', '2');
    await page.click('lead-board [data-model="esAdmin"]');
    assert.equal(await page.$eval(row + ' [data-action="remove"]', (button) => button.hidden), true);
    await page.click('lead-board [data-model="esAdmin"]');
    await page.click(row + ' [data-action="remove"]');
    await page.waitForSelector(row, { hidden: true });
    await textIs(page, 'lead-board .demo-status', 'L-201 eliminada');
  });
});

test('carrito entre islas, keepAlive, tabs con teclado y copia real', async () => {
  await withPage(async (page) => {
    const session = await page.createCDPSession();
    await session.send('Browser.grantPermissions', { origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
    await load(page, '/ejemplos#carrito');
    await page.click('product-catalog [data-action="add"]');
    await textIs(page, 'cart-summary-badge [data-bind="count"]', '1');
    await page.$eval('examples-page', (element) => { window.originalExamples = element; });
    await page.click('.top-links a[href="/guia/inicio"]');
    await page.waitForFunction(() => document.title.startsWith('Primeros pasos'));
    await textIs(page, 'cart-summary-badge [data-bind="count"]', '1');
    await page.click('cart-summary-badge a');
    await page.waitForFunction(() => document.title.startsWith('Ejemplos'));
    assert.equal(await page.$eval('examples-page', (element) => element === window.originalExamples), true);

    await page.focus('#carrito-tab-0');
    await page.keyboard.press('End');
    assert.equal(await page.$eval('#carrito-tab-3', (el) => el.getAttribute('aria-selected')), 'true');
    assert.match(await page.$eval('#carrito-code-3 code', (el) => el.textContent), /data-homly-ssr/);
    await page.click('#carrito-code-3 button');
    await textIs(page, '#announcement', 'Código copiado');
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /data-homly-state/);
    await page.click('product-catalog [data-action="clear"]');
    await textIs(page, 'cart-summary-badge [data-bind="count"]', '0');
  });
});

test('SSR en vivo adopta las filas y el inspector registra cambios del store', async () => {
  await withPage(async (page) => {
    await load(page, '/');
    await textIs(page, 'hydration-demo [data-bind="measured"]', '0');
    await textIs(page, 'hydration-demo [data-bind="count"]', '2');
    await page.click('hydration-demo [data-action="increment"]');
    await textIs(page, 'hydration-demo [data-bind="count"]', '3');
    await textIs(page, 'hydration-demo [data-bind="updates"]', '1');
    await page.click('hydration-demo [data-action="reverse"]');
    await textIs(page, 'hydration-demo [data-homly-key]:first-of-type', 'Ficha en Valencia');
    await textIs(page, 'hydration-demo [data-bind="measured"]', '0');
  });
});

test('diseño adaptable a 320, 768, 1024 y 1440 px', async () => {
  await withPage(async (page) => {
    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewport({ width, height: 900 });
      await load(page, width === 320 ? '/ejemplos' : '/');
      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(documentWidth <= width, 'Desbordamiento a ' + width + ' px: ' + documentWidth);
    }
  });
});

test('contraste de texto WCAG AA en ambos temas', async () => {
  await withPage(async (page) => {
    const pairs = [
      ['--ink', '--paper'], ['--muted', '--paper'], ['--accent', '--paper'],
      ['--ink', '--surface'], ['--muted', '--surface'], ['--accent', '--surface'],
      ['--muted', '--subtle'], ['--accent', '--tint'], ['--danger', '--surface'],
      ['--primary-text', '--primary-bg'], ['--code-ink', '--code-bg'],
      ['--code-muted', '--code-bg'], ['--code-ink', '--code-line'],
    ];
    for (const theme of ['light', 'dark']) {
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }]);
      await load(page, '/');
      const ratios = await page.evaluate((pairs) => {
        const css = getComputedStyle(document.documentElement);
        const luminance = (name) => css.getPropertyValue(name).trim().slice(1).match(/.{2}/g)
          .map((part) => parseInt(part, 16) / 255)
          .map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
          .reduce((light, channel, index) => light + channel * [.2126, .7152, .0722][index], 0);
        return pairs.map(([foreground, background]) => {
          const values = [luminance(foreground), luminance(background)];
          return (Math.max(...values) + .05) / (Math.min(...values) + .05);
        });
      }, pairs);
      for (const [index, ratio] of ratios.entries()) {
        assert.ok(ratio >= 4.5, theme + ' · ' + pairs[index].join(' / ') + ' · ' + ratio.toFixed(2));
      }
    }
  });
});
