/**
 * The field guide engine shared by acronyms, status codes, headers and exceptions.
 * Each guide page describes itself with data attributes on <main class="guide">:
 *
 *   data-guide   the data file in docs/data/ (without .json)
 *   data-unit    what one entry is called in the plural, e.g. "terms"
 *   data-group   what a category is called in the plural, e.g. "fields"
 *   data-hint    example searches for the placeholder, comma separated
 *
 * Links can open the guide pre-filtered: ?q=cache searches, #security picks a category.
 */

import { share, escapeHtml, monthName, prefersReducedMotion } from './shell.js';

const $ = sel => document.querySelector(sel);
const main = $('main.guide');
const cfg = main.dataset;
const root = document.documentElement.dataset.root || './';

const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.7 1.4 6.8L12 17.8 5.9 20.5l1.4-6.8L2.2 9l6.9-.7z"/></svg>';

const sectionsEl = $('#sections');
const countEl = $('#count');
const noResults = $('#noresults');
const chipsEl = $('#chips');
const searchEl = $('#q');

let data, total, sections, catIds;
let activeCat = 'all';
let query = '';

/** Lower-case and drop punctuation, so "cicd" finds "CI/CD" and "xff" stays literal. */
const compact = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function highlight(text, q) {
  const safe = escapeHtml(text);
  if (!q) return safe;
  return safe.replace(new RegExp(`(${escapeRegExp(escapeHtml(q))})`, 'ig'), '<mark>$1</mark>');
}

function buildChips() {
  const chip = (id, html, color) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.cat = id;
    b.setAttribute('aria-pressed', 'false');
    if (color) b.style.setProperty('--c', color);
    b.innerHTML = html;
    chipsEl.append(b);
  };
  chip('all', 'All');
  chip(data.featured.id, `${STAR}${escapeHtml(data.featured.label)}`);
  for (const c of data.categories) chip(c.id, `<span class="cdot"></span>${escapeHtml(c.short)}`, c.color);
}

function buildSections() {
  const frag = document.createDocumentFragment();
  sections = data.categories.map(cat => {
    const sec = document.createElement('section');
    sec.className = 'cat';
    sec.id = cat.id;
    sec.style.setProperty('--c', cat.color);
    sec.setAttribute('aria-labelledby', `h-${cat.id}`);
    sec.innerHTML = `<div class="cat-head"><span class="dot"></span><h2 id="h-${cat.id}">${escapeHtml(cat.name)}</h2><span class="n"></span></div><div class="grid"></div>`;
    const grid = sec.querySelector('.grid');
    const entries = cat.items.map(item => {
      const el = document.createElement('article');
      el.className = 'entry';
      el.innerHTML = '<h3 class="term"><span class="cdot"></span><span class="ac"></span></h3><p class="mean"></p><p class="exp"></p>';
      const parts = { term: el.querySelector('.ac'), label: el.querySelector('.mean'), detail: el.querySelector('.exp') };
      for (const k in parts) parts[k].textContent = item[k];
      grid.append(el);
      const text = `${item.term} ${item.label} ${item.detail}`;
      return { el, item, parts, blob: text.toLowerCase(), compact: compact(text), lit: false };
    });
    frag.append(sec);
    return { id: cat.id, sec, n: sec.querySelector('.n'), entries };
  });
  sectionsEl.replaceChildren(frag);
}

function apply() {
  const q = query.trim().toLowerCase();
  const qc = compact(q);
  const featured = activeCat === data.featured.id ? new Set(data.featured.terms) : null;
  const seen = new Set();
  let shown = 0;

  for (const s of sections) {
    let visible = 0;
    for (const en of s.entries) {
      let inScope = activeCat === 'all' || activeCat === s.id;
      if (featured) {
        inScope = featured.has(en.item.term) && !seen.has(en.item.term);
        if (inScope) seen.add(en.item.term);
      }
      const direct = q !== '' && en.blob.includes(q);
      const match = inScope && (q === '' || direct || (qc.length > 1 && en.compact.includes(qc)));
      en.el.hidden = !match;
      if (match) { visible++; shown++; }
      if (match && direct) {
        for (const k in en.parts) en.parts[k].innerHTML = highlight(en.item[k], q);
        en.lit = true;
      } else if (en.lit) {
        for (const k in en.parts) en.parts[k].textContent = en.item[k];
        en.lit = false;
      }
    }
    s.sec.hidden = visible === 0;
    s.n.textContent = visible;
  }

  noResults.hidden = shown > 0;
  const filtering = q !== '' || activeCat !== 'all';
  countEl.hidden = !filtering;
  countEl.textContent = filtering ? `Showing ${shown} of ${total} ${cfg.unit}` : '';
}

function selectCat(id, scroll) {
  activeCat = id === data.featured.id || catIds.includes(id) ? id : 'all';
  for (const c of chipsEl.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c.dataset.cat === activeCat));
  apply();
  if (scroll) window.scrollTo({ top: $('.controls').offsetTop - 1, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

/** Keep ?q= and #category in the address bar, so the current view can be shared. */
function syncUrl() {
  const url = new URL(location.href);
  if (query.trim()) url.searchParams.set('q', query.trim()); else url.searchParams.delete('q');
  url.hash = activeCat === 'all' ? '' : activeCat;
  try { history.replaceState(null, '', url); } catch { /* sandboxed previews */ }
}

function startDemo() {
  const box = $('#decoder');
  const tok = $('#dTok');
  const exp = $('#dExp');
  let i = 0;
  const show = () => { tok.textContent = data.demo[i].term; exp.textContent = data.demo[i].gloss; };
  show();
  if (prefersReducedMotion()) return;
  setInterval(() => {
    if (document.hidden || box.matches(':hover')) return;
    box.classList.add('swap');
    setTimeout(() => {
      i = (i + 1) % data.demo.length;
      show();
      box.classList.remove('swap');
    }, 300);
  }, 2800);
}

function resetForPrint() {
  if (query || activeCat !== 'all') {
    searchEl.value = '';
    query = '';
    selectCat('all', false);
  }
}

async function init() {
  try {
    const res = await fetch(`${root}data/${cfg.guide}.json`);
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch {
    sectionsEl.innerHTML = '<p class="loading">Could not load this guide. Check your connection and refresh the page.</p>';
    return;
  }

  catIds = data.categories.map(c => c.id);
  total = data.categories.reduce((n, c) => n + c.items.length, 0);
  $('#heroCount').textContent = `${total} ${cfg.unit} across ${data.categories.length} ${cfg.group}`;
  $('#reviewed').textContent = `Last reviewed ${monthName(data.reviewed)}`;
  const hints = cfg.hint.split(',').map(h => `'${h.trim()}'`).join(', ');
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  searchEl.placeholder = narrow ? `Search ${total} ${cfg.unit}` : `Search ${total} ${cfg.unit}, try ${hints}`;

  buildChips();
  buildSections();
  startDemo();

  const params = new URLSearchParams(location.search);
  query = params.get('q') || '';
  searchEl.value = query;
  selectCat(location.hash.slice(1) || 'all', false);
  if (query) $('.controls').scrollIntoView();

  let urlTimer;
  searchEl.addEventListener('input', () => {
    query = searchEl.value;
    apply();
    clearTimeout(urlTimer);
    urlTimer = setTimeout(syncUrl, 300);
  });
  chipsEl.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    selectCat(chip.dataset.cat, true);
    syncUrl();
  });
  window.addEventListener('hashchange', () => selectCat(location.hash.slice(1) || 'all', false));

  // "/" jumps to search, Esc clears it
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); searchEl.focus(); }
    else if (e.key === 'Escape' && document.activeElement === searchEl) {
      searchEl.value = ''; query = ''; apply(); syncUrl(); searchEl.blur();
    }
  });

  $('#shareBtn').addEventListener('click', () => share({ title: document.title, text: cfg.shareText }));
  $('#pdfBtn').addEventListener('click', () => { resetForPrint(); window.print(); });
  window.addEventListener('beforeprint', resetForPrint);
}

init();
