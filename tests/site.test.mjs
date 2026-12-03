/**
 * Browser tests: every page in headless Chromium, served exactly as GitHub Pages serves it.
 * Checks that pages load cleanly at phone, tablet and desktop widths, that the
 * main features work, and that every internal link resolves.
 * External requests (Google Fonts) are blocked so the tests never depend on the network.
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';
import { SHEETS } from '../docs/assets/js/sheets-list.js';
import { TOOLS_COUNT } from './helpers.mjs';

const PAGES = ['', 'acronyms/', 'status-codes/', 'headers/', 'exceptions/', 'cron/', 'regex/', 'cheat-sheets/', 'cheat-sheets/git/'];
const SHEET_PAGES = SHEETS.map(id => `cheat-sheets/${id}/`);
const WIDTHS = [320, 390, 768, 1280];

let server, browser;
before(async () => {
  server = await serve();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

/** A fresh page that records errors and never touches the network outside our server. */
async function open(path, { width = 1280, colorScheme = 'light' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
  // Answer outside requests (Google Fonts) with an empty response, so the page falls back to system fonts
  await page.route(url => !url.href.startsWith(server.url.replace(/dev-decoded\/$/, '')), route =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  const response = await page.goto(server.url + path, { waitUntil: 'networkidle' });
  return { page, errors, response, close: () => context.close() };
}

const visible = (page, sel) => page.$$eval(sel, els => els.filter(e => !e.closest('[hidden]')).length);

describe('every page, at every width', () => {
  for (const path of PAGES) {
    for (const width of WIDTHS) {
      test(`/${path} at ${width}px`, async () => {
        const { page, errors, response, close } = await open(path, { width });
        try {
          assert.equal(response.status(), 200);
          assert.deepEqual(errors, [], 'no JavaScript errors');
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(overflow <= 0, `the page scrolls sideways by ${overflow}px`);
          assert.equal(await page.locator('h1').count(), 1, 'one h1');
          assert.equal(await page.locator('.nav-links a').count(), TOOLS_COUNT, 'nav links');
          assert.equal(await page.locator('.site-footer .ft-legal').first().isVisible(), true, 'footer');
          assert.ok((await page.title()).includes('decoded'), 'page title');
        } finally {
          await close();
        }
      });
    }
  }
});

describe('site-wide', () => {
  test('every internal link on every page resolves', async () => {
    const seen = new Set();
    for (const path of [...PAGES, ...SHEET_PAGES]) {
      const { page, close } = await open(path);
      const links = await page.$$eval('a[href]', as => as.map(a => a.href));
      await close();
      for (const link of links) {
        if (!link.startsWith(server.url) || seen.has(link.split('#')[0])) continue;
        seen.add(link.split('#')[0]);
        const res = await fetch(link);
        assert.equal(res.status, 200, link);
      }
    }
    assert.ok(seen.size >= PAGES.length, `checked ${seen.size} links`);
  });

  test('every page has a link-preview image that exists', async () => {
    for (const path of [...PAGES, ...SHEET_PAGES]) {
      const { page, close } = await open(path);
      const image = await page.getAttribute('meta[property="og:image"]', 'content');
      await close();
      assert.ok(image?.startsWith('https://shazmoghaddam.github.io/dev-decoded/'), `${path}: ${image}`);
      const res = await fetch(image.replace('https://shazmoghaddam.github.io/dev-decoded/', server.url));
      assert.equal(res.status, 200, `${path}: ${image}`);
    }
  });

  test('unknown pages get the 404 page', async () => {
    const { response, page, close } = await open('no-such-page/');
    assert.equal(response.status(), 404);
    assert.match(await page.textContent('h1'), /Nothing here/);
    await close();
  });

  test('the theme follows the device, and the toggle choice sticks', async () => {
    const { page, close } = await open('', { colorScheme: 'dark' });
    assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
    await page.click('.theme-toggle');
    assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
    await close();
  });
});

describe('home', () => {
  test('shows a count for each guide and searches across all of them', async () => {
    const { page, close } = await open('');
    assert.equal(await page.locator('.tool-card .knok svg').count() > 0, true, 'KNOK digits');
    await page.fill('#homeSearch', '404');
    const first = page.locator('#homeResults a').first();
    assert.match(await first.textContent(), /Not Found/);
    await Promise.all([page.waitForURL(/status-codes\/\?q=404/), page.keyboard.press('Enter')]);
    await page.waitForLoadState('networkidle');
    assert.equal(await visible(page, '.entry'), 1);
    await close();
  });
});

describe('field guides', () => {
  test('search filters and highlights, and the address bar keeps the query', async () => {
    const { page, close } = await open('status-codes/');
    await page.fill('#q', 'teapot');
    assert.equal(await visible(page, '.entry'), 1);
    assert.match(await page.innerHTML('.entry:not([hidden]) .mean'), /<mark>teapot<\/mark>/);
    await page.waitForURL(/\?q=teapot/);
    await page.fill('#q', 'zzzz');
    assert.equal(await page.isVisible('#noresults'), true);
    await close();
  });

  test('links open a guide already filtered by query and group', async () => {
    const { page, close } = await open('acronyms/?q=cicd#prog');
    assert.equal(await visible(page, '.entry'), 1, '"cicd" finds CI/CD');
    assert.equal(await page.getAttribute('.chip[data-cat="prog"]', 'aria-pressed'), 'true');
    await close();
  });

  test('the featured chip shows each featured term once', async () => {
    const { page, close } = await open('acronyms/');
    await page.click('.chip[data-cat="interview"]');
    assert.equal(await visible(page, '.entry'), 12);
    await close();
  });

  test('each guide shows when it was last reviewed', async () => {
    for (const path of ['acronyms/', 'status-codes/', 'headers/', 'exceptions/']) {
      const { page, close } = await open(path);
      assert.match(await page.textContent('#reviewed'), /^Last reviewed [A-Z][a-z]+ \d{4}$/, path);
      await close();
    }
  });
});

describe('cron tool', () => {
  test('explains a shared expression and lists the next runs', async () => {
    const { page, close } = await open(`cron/#${encodeURIComponent('0 9 * * 1-5')}`);
    assert.equal(await page.textContent('#summaryTxt'), 'At 09:00, on weekdays.');
    assert.equal(await page.locator('#runs li').count(), 6);
    await close();
  });

  test('shows an error for an invalid expression', async () => {
    const { page, close } = await open('cron/');
    await page.fill('#cron', '61 * * * *');
    assert.match(await page.textContent('#summaryTxt'), /out of range/);
    assert.equal(await page.getAttribute('#cron', 'aria-invalid'), 'true');
    await close();
  });
});

describe('regex tool', () => {
  test('matches the default pattern and shows its groups', async () => {
    const { page, close } = await open('regex/');
    await page.waitForSelector('#count .n');
    assert.equal(await page.textContent('#count'), '2 matches');
    assert.equal(await page.locator('.grow').count(), 3);
    await close();
  });

  test('ignores unknown flags instead of failing', async () => {
    const { page, close } = await open('regex/');
    await page.fill('#flags', 'gq');
    assert.match(await page.textContent('#summaryTxt'), /ignored unknown flag: q/);
    await page.waitForSelector('#count .n');
    await close();
  });

  test('stops a runaway pattern without freezing the page', async () => {
    const { page, close } = await open('regex/');
    await page.fill('#test', `${'a'.repeat(40)}!`);
    await page.fill('#pattern', '(a+)+$');
    await page.waitForSelector('#count.warn', { timeout: 3000 });
    assert.match(await page.textContent('#count'), /Stopped after/);
    // The page still responds, and a normal pattern works again straight away
    await page.fill('#pattern', 'a+');
    await page.waitForSelector('#count .n', { timeout: 2000 });
    await close();
  });
});

describe('cheat sheets', () => {
  test('the gallery lists every sheet with a working PDF link', async () => {
    const { page, close } = await open('cheat-sheets/');
    assert.equal(await page.locator('.sheet-tile').count(), SHEETS.length);
    const pdfs = await page.$$eval('.sheet-tile .pdf', as => as.map(a => a.href));
    for (const pdf of pdfs) {
      const res = await fetch(pdf);
      assert.equal(res.status, 200, pdf);
      assert.match(res.headers.get('content-type'), /application\/pdf/);
    }
    await close();
  });

  test('the filter narrows a sheet down', async () => {
    const { page, close } = await open('cheat-sheets/git/');
    const all = await visible(page, '.sheet-card li');
    await page.fill('#filter', 'stash');
    const some = await visible(page, '.sheet-card li');
    assert.ok(some > 0 && some < all, `${some} of ${all} lines`);
    await page.fill('#filter', 'zzzz');
    assert.equal(await page.isVisible('#noresults'), true);
    await close();
  });

  for (const id of SHEETS) {
    test(`${id} prints onto one A4 page with nothing cut off`, async () => {
      const { page, errors, close } = await open(`cheat-sheets/${id}/`, { width: 390 });
      assert.deepEqual(errors, []);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 0, `the page scrolls sideways by ${overflow}px on a phone`);
      await page.emulateMedia({ media: 'print' });
      const clipped = await page.$$eval('.sheet-code, .sheet-text, .sheet-note',
        els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
      assert.deepEqual(clipped, [], 'lines wider than their cell');
      const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      assert.equal(pages, 1, `${id} prints onto ${pages} pages`);
      await close();
    });
  }
});
