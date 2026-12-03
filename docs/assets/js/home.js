/**
 * The home page: one card per tool, KNOK Matrix counts for the field guides,
 * and a search across every guide at once. Results open the guide pre-filtered.
 */

import { TOOLS, href, escapeHtml } from './shell.js';
import { knokNumber } from './knok.js';
import { SHEETS } from './sheets-list.js';

const $ = sel => document.querySelector(sel);
const grid = $('#toolGrid');
const input = $('#homeSearch');
const results = $('#homeResults');

const ARROW = '<span aria-hidden="true">&#8594;</span>';

grid.innerHTML = TOOLS.map(t => `
  <a class="tool-card" href="${href(`${t.id}/`)}" style="--tool:${t.color}" data-tool="${t.id}">
    <span class="kind">${t.kind}</span>
    <h2>${escapeHtml(t.name)}<span class="dot">.</span></h2>
    <p>${escapeHtml(t.blurb)}</p>
    <div class="meta">
      ${t.data
        ? `<span class="count-slot"><span class="knok"></span><span class="knok-unit"></span></span>`
        : t.sheets
          ? `<span class="count-slot"><span class="knok">${knokNumber(SHEETS.length)}</span><span class="knok-unit">${t.unit}</span></span>`
          : `<code class="sample">${escapeHtml(t.sample)}</code>`}
      <span class="go">Open ${ARROW}</span>
    </div>
  </a>`).join('');

/** Every entry from every guide, loaded once and shared by the counters and the search. */
const guides = TOOLS.filter(t => t.data);
const index = [];
const ready = Promise.all(guides.map(async t => {
  const res = await fetch(href(`data/${t.data}.json`));
  if (!res.ok) throw new Error(`${t.data}: ${res.status}`);
  const data = await res.json();
  const count = data.categories.reduce((n, c) => n + c.items.length, 0);
  const card = grid.querySelector(`[data-tool="${t.id}"]`);
  card.querySelector('.knok').innerHTML = knokNumber(count);
  card.querySelector('.knok-unit').textContent = t.unit;
  card.setAttribute('aria-label', `${t.name}: ${count} ${t.unit}`);
  for (const c of data.categories) {
    for (const item of c.items) index.push({ ...item, tool: t, lower: item.term.toLowerCase(), text: `${item.label} ${item.detail}`.toLowerCase() });
  }
  return count;
})).then(counts => {
  const total = counts.reduce((a, b) => a + b, 0);
  input.placeholder = `Search ${total} entries across ${guides.length} guides`;
  $('#homeTotal').textContent = total;
}).catch(() => {
  input.placeholder = 'Search is unavailable, refresh to try again';
});

/** Best first: exact term, then term starts with, then term contains, then the description. */
function rank(q) {
  const scored = [];
  for (const e of index) {
    let score = 0;
    if (e.lower === q) score = 4;
    else if (e.lower.startsWith(q)) score = 3;
    else if (e.lower.includes(q)) score = 2;
    else if (e.text.includes(q)) score = 1;
    if (score) scored.push([score, e]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].term.length - b[1].term.length);
  return scored.slice(0, 12).map(([, e]) => e);
}

let selected = -1;
function show(q) {
  if (!q) { results.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
  const hits = rank(q);
  selected = -1;
  results.innerHTML = hits.length
    ? hits.map((e, i) => `
      <a id="r${i}" role="option" aria-selected="false" href="${href(`${e.tool.id}/?q=${encodeURIComponent(e.term)}`)}" style="--tool:${e.tool.color}">
        <span class="r-term">${escapeHtml(e.term)}</span>
        <span class="r-label">${escapeHtml(e.label)}</span>
        <span class="r-tool">${escapeHtml(e.tool.name)}</span>
      </a>`).join('')
    : `<p class="r-empty">No matches for "${escapeHtml(q)}". Try a shorter word.</p>`;
  results.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}

function move(step) {
  const items = [...results.querySelectorAll('a')];
  if (!items.length) return;
  selected = (selected + step + items.length) % items.length;
  items.forEach((el, i) => el.setAttribute('aria-selected', String(i === selected)));
  items[selected].scrollIntoView({ block: 'nearest' });
  input.setAttribute('aria-activedescendant', items[selected].id);
}

input.addEventListener('input', async () => {
  await ready;
  show(input.value.trim().toLowerCase());
});
input.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
  else if (e.key === 'Enter') {
    const target = results.querySelectorAll('a')[selected < 0 ? 0 : selected];
    if (target && !results.hidden) { e.preventDefault(); location.href = target.href; }
  } else if (e.key === 'Escape') {
    input.value = '';
    show('');
  }
});
document.addEventListener('click', e => { if (!e.target.closest('.home-search')) show(''); });
input.addEventListener('focus', () => { if (input.value.trim()) show(input.value.trim().toLowerCase()); });
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (e.key === '/' && !typing) { e.preventDefault(); input.focus(); }
});
