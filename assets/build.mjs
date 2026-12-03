/**
 * Builds the README banner, the GitHub social preview and a link-preview card
 * (og:image) for every page, from the site's own fonts, colours and KNOK digits.
 *
 *   npm run build:assets
 *
 * Commit the images in assets/ and docs/assets/img/og/ after running it.
 */

import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { serve, ROOT } from '../scripts/serve.mjs';
import { TOOLS } from '../docs/assets/js/tools.js';
import { knokNumber } from '../docs/assets/js/knok.js';
import { SHEETS } from '../docs/assets/js/sheets-list.js';

const count = async name => {
  const data = JSON.parse(await readFile(`${ROOT}/data/${name}.json`, 'utf8'));
  return data.categories.reduce((n, c) => n + c.items.length, 0);
};
const counts = Object.fromEntries(await Promise.all(TOOLS.filter(t => t.data).map(async t => [t.id, await count(t.data)])));
const entries = Object.values(counts).reduce((a, b) => a + b, 0);

const css = `
  :root { --knockout: var(--paper); }
  * { margin: 0; box-sizing: border-box; }
  body { width: var(--w); height: var(--h); overflow: hidden; background: var(--paper); color: var(--ink); font-family: var(--font-sans); }
  .card { position: relative; width: 100%; height: 100%; padding: var(--pad); display: flex; flex-direction: column;
    background: radial-gradient(110% 90% at 100% 0%, var(--glow), transparent 60%), var(--paper); }
  .eyebrow { font-family: var(--font-mono); letter-spacing: .22em; text-transform: uppercase; color: var(--accent); font-size: var(--eye); }
  h1 { font-size: var(--title); line-height: .95; letter-spacing: -.035em; font-weight: 700; margin-top: .22em; }
  h1 .dot { color: var(--tool, var(--accent)); }
  .sub { margin-top: var(--gap); font-size: var(--subsize); color: var(--ink-soft); max-width: 34ch; line-height: 1.35; }
  .chips { display: flex; gap: 8px; margin-top: auto; margin-bottom: calc(var(--stripe) + 6px); }
  .chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; font-size: 16px; font-weight: 500;
    background: var(--paper-2); border: 1px solid var(--line); white-space: nowrap; }
  .chip::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
  .stat { position: absolute; right: var(--pad); bottom: var(--stat-bottom); display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
  .knok { display: flex; height: var(--digits); }
  .knok svg { height: 100%; width: auto; margin-left: -4px; }
  .knok .knockout { fill: var(--paper); }
  .stat span { font-family: var(--font-mono); font-size: 18px; color: var(--ink-faint); letter-spacing: .08em; text-transform: uppercase; }
  .stripe { position: absolute; left: 0; right: 0; bottom: 0; height: var(--stripe);
    background: linear-gradient(to bottom right, var(--ft-a) 50%, var(--ft-b) 50%); }
  .url { position: absolute; right: var(--pad); top: var(--pad); font-family: var(--font-mono); font-size: 16px; color: var(--ink-faint); }
`;

function page({ w, h, eyebrow, title, sub, chips = true, digits, unit, tool, titleScale = 0.18 }) {
  const stripe = Math.round(h * 0.07);
  const vars = `--w:${w}px;--h:${h}px;--pad:${Math.round(w * 0.056)}px;--eye:${Math.round(w * 0.0125)}px;--title:${Math.round(h * titleScale)}px;`
    + `--subsize:${Math.round(h * 0.04)}px;--gap:${Math.round(h * 0.035)}px;--digits:${Math.round(h * 0.24)}px;--stripe:${stripe}px;`
    + `--stat-bottom:${stripe + Math.round(h * (chips ? 0.25 : 0.08))}px;`
    + (tool ? `--tool:${tool.color};` : '');
  return `<!doctype html><html data-theme="light"><head><meta charset="utf-8"><base href="${base}">
  <link rel="stylesheet" href="assets/css/decoded.css"><style>${css}</style></head>
  <body style="${vars}"><div class="card">
    <p class="eyebrow">${eyebrow}</p>
    <h1>${title}<span class="dot">.</span></h1>
    <p class="sub">${sub}</p>
    ${chips ? `<div class="chips">${TOOLS.map(t => `<span class="chip" style="--c:${t.color}">${t.short}</span>`).join('')}</div>` : ''}
    ${digits !== undefined ? `<div class="stat"><div class="knok">${knokNumber(digits)}</div><span>${unit}</span></div>` : ''}
    <p class="url">shazmoghaddam.github.io/dev-decoded</p>
    <div class="stripe"></div>
  </div></body></html>`;
}

const server = await serve();
const base = server.url;
const browser = await chromium.launch();
const shoot = async (html, w, h, path) => {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  // Open the local site first, so the fonts load from the same origin as the page
  await p.goto(`${base}404.html`);
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path });
  await p.close();
  console.log(`  ${path.replace(`${ROOT}/`, 'docs/')}`);
};

try {
  const home = { eyebrow: "A developer's field kit", title: 'dev, decoded', sub: 'Plain-English guides and tools for the things developers look up every day.', digits: entries, unit: 'entries, free and open source' };
  await shoot(page({ ...home, w: 1280, h: 560 }), 1280, 560, 'assets/banner.png');
  await shoot(page({ ...home, w: 1280, h: 640 }), 1280, 640, 'assets/social-preview.png');
  await shoot(page({ ...home, w: 1200, h: 630 }), 1200, 630, `${ROOT}/assets/img/og/home.png`);

  for (const t of TOOLS) {
    const [first, ...rest] = t.name.split(' ');
    const title = `${first}${rest.length ? ' ' + rest.join(' ') : ''},<br>decoded`;
    const digits = t.data ? counts[t.id] : t.sheets ? SHEETS.length : undefined;
    await shoot(page({ w: 1200, h: 630, eyebrow: t.kind, title, sub: t.blurb, chips: false, digits, unit: t.unit, tool: t, titleScale: 0.15 }), 1200, 630, `${ROOT}/assets/img/og/${t.id}.png`);
  }
} finally {
  await browser.close();
  await server.close();
}
