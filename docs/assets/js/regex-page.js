/**
 * The regex tool page: validates the pattern, shows the token breakdown and
 * highlights matches in the test text. Tokenising lives in regex.js.
 * Pattern, flags and test text are kept in the address bar so they can be shared.
 */

import { tokenize, CAT } from './regex.js';
import { share, copy, escapeHtml } from './shell.js';

const $ = sel => document.querySelector(sel);
const patternEl = $('#pattern');
const flagsEl = $('#flags');
const rowEl = $('#reRow');
const summary = $('#summary');
const summaryTxt = $('#summaryTxt');
const toksEl = $('#toks');
const testEl = $('#test');
const renderEl = $('#render');
const countEl = $('#count');
const groupsEl = $('#groups');

const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const FLAG_NAMES = { d: 'indices', g: 'global', i: 'ignore case', m: 'multiline', s: 'dot matches newlines', u: 'unicode', v: 'unicode sets', y: 'sticky' };

// Flags this browser understands. Anything else is ignored and reported, never fatal.
const SUPPORTED_FLAGS = 'dgimsuvy'.split('').filter(f => { try { new RegExp('', f); return true; } catch { return false; } });
const TIME_LIMIT_MS = 750;

let current = null;

function setSummary(ok, html) {
  summary.className = `summary ${ok ? 'ok' : 'err'}`;
  $('#summaryMark').innerHTML = ok ? CHECK : CROSS;
  summaryTxt.innerHTML = html;
}

function buildRegex() {
  const pattern = patternEl.value;
  const typed = [...new Set(flagsEl.value.replace(/\s+/g, '').split(''))];
  const flags = typed.filter(f => SUPPORTED_FLAGS.includes(f)).join('');
  const badFlags = typed.filter(f => !SUPPORTED_FLAGS.includes(f));
  try {
    return { ok: true, re: new RegExp(pattern, flags), pattern, flags, badFlags };
  } catch (e) {
    return { ok: false, error: e.message, pattern, flags, badFlags };
  }
}

function render() {
  const r = buildRegex();
  renderTokens(patternEl.value);

  if (!r.ok) {
    rowEl.classList.add('invalid');
    patternEl.setAttribute('aria-invalid', 'true');
    setSummary(false, escapeHtml(r.error.replace(/^Invalid regular expression:?\s*/i, 'Invalid regular expression: ')));
    countEl.textContent = '';
    renderEl.innerHTML = '';
    groupsEl.innerHTML = '';
    current = null;
    return;
  }
  rowEl.classList.remove('invalid');
  patternEl.removeAttribute('aria-invalid');
  current = r;

  const flagList = r.flags ? r.flags.split('').map(f => FLAG_NAMES[f] || f).join(', ') : 'no flags';
  let sub = `flags: ${flagList}`;
  if (r.badFlags.length) sub += ` · ignored unknown flag${r.badFlags.length > 1 ? 's' : ''}: ${r.badFlags.join('')}`;
  setSummary(true, `Valid pattern.<span class="sub">${escapeHtml(sub)}</span>`);
  runTest();
}

function renderTokens(pattern) {
  if (pattern === '') {
    toksEl.innerHTML = '<p class="empty-note">Type a pattern above to see it broken down.</p>';
    return;
  }
  toksEl.replaceChildren(...tokenize(pattern).map(t => {
    const cat = CAT[t.cat] || CAT.literal;
    const el = document.createElement('div');
    el.className = 'tok';
    el.style.setProperty('--c', cat.c);
    el.style.marginLeft = `${Math.min(t.depth, 6) * 16}px`;
    el.innerHTML = '<div class="traw"></div><div class="tinfo"><div class="ttitle"></div><div class="tdesc"></div></div>';
    el.querySelector('.traw').textContent = t.raw;
    el.querySelector('.ttitle').textContent = t.title;
    el.querySelector('.tdesc').textContent = t.desc;
    return el;
  }));
}

/* Matching runs in a worker with a time limit, so a runaway pattern can't freeze the page */
let worker = null;
let runId = 0;
let timer = null;

function startWorker() {
  worker = new Worker(new URL('./regex-worker.js', import.meta.url));
  worker.onmessage = ({ data }) => {
    if (data.id !== runId) return;
    clearTimeout(timer);
    if (data.error) return;
    showMatches(testEl.value, data.matches, data.capped);
  };
}

function runTest() {
  if (!current) return;
  // Scan the whole text: always global, never sticky
  const flags = `${current.flags.replace(/[gy]/g, '')}g`;
  const id = ++runId;
  if (!worker) startWorker();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (id !== runId) return;
    worker.terminate();
    worker = null;
    countEl.className = 'test-count warn';
    countEl.textContent = `Stopped after ${TIME_LIMIT_MS / 1000} seconds: this pattern backtracks too much on this text`;
    renderEl.textContent = testEl.value;
    groupsEl.innerHTML = '<p class="empty-note">Look for nested quantifiers such as (a+)+ or (.*)*. They can take exponential time when a match fails, and are a known way to slow down or crash servers (ReDoS).</p>';
  }, TIME_LIMIT_MS);
  worker.postMessage({ id, pattern: current.pattern, flags, text: testEl.value });
}

function showMatches(text, matches, capped = false) {
  if (matches.length === 0) {
    countEl.className = 'test-count none';
    countEl.textContent = 'No matches';
  } else {
    countEl.className = 'test-count';
    countEl.innerHTML = `<span class="n">${matches.length}${capped ? '+' : ''}</span> match${matches.length === 1 ? '' : 'es'}${capped ? ', showing the first 10,000' : ''}`;
  }

  let html = '';
  let pos = 0;
  let alt = false;
  for (const mm of matches) {
    html += escapeHtml(text.slice(pos, mm.index));
    html += `<mark${alt ? ' class="alt"' : ''}>${escapeHtml(mm.str) || '​'}</mark>`;
    pos = mm.index + mm.str.length;
    alt = !alt;
  }
  html += escapeHtml(text.slice(pos));
  renderEl.innerHTML = html || '<span class="empty-note">(empty test text)</span>';

  groupsEl.innerHTML = '';
  const first = matches[0];
  if (first && (first.groups.length || first.named)) {
    const h = document.createElement('h3');
    h.textContent = 'Groups in the first match';
    groupsEl.append(h);
    first.groups.forEach((g, i) => groupsEl.append(groupRow(`Group ${i + 1}`, g)));
    if (first.named) for (const [name, val] of Object.entries(first.named)) groupsEl.append(groupRow(`"${name}"`, val));
  }
}

function groupRow(label, val) {
  const row = document.createElement('div');
  row.className = 'grow';
  row.innerHTML = '<div class="glabel"></div><div class="gval"></div>';
  row.firstChild.textContent = label;
  const v = row.lastChild;
  if (val === undefined || val === '') {
    v.classList.add('empty');
    v.textContent = val === '' ? '(empty)' : '(no match)';
  } else {
    v.textContent = val;
  }
  return row;
}

const PRESETS = [
  ['Date (YYYY-MM-DD)', String.raw`(\d{4})-(\d{2})-(\d{2})`, 'g', 'Invoice dated 2026-08-13 and paid 2026-09-01.'],
  ['Email', String.raw`[\w.+-]+@[\w-]+\.[\w.-]+`, 'g', 'Contact ada@example.com or team@shaz.dev for details.'],
  ['URL', String.raw`https?:\/\/[^\s]+`, 'g', 'See https://shazmoghaddam.github.io and http://example.org/path.'],
  ['Hex colour', String.raw`#[0-9a-fA-F]{6}\b`, 'g', 'Palette: #4338E8, #EFEFE9 and #16A34A.'],
  ['IPv4-ish', String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`, 'g', 'Hosts 192.168.0.1 and 10.0.0.255 responded.'],
  ['Word boundary', String.raw`\bcat\b`, 'gi', 'The cat sat; concatenate is not a cat.'],
  ['Named groups', String.raw`(?<first>\w+)\s(?<last>\w+)`, '', 'Ada Lovelace'],
  ['Digits only', String.raw`^\d+$`, '', '100249'],
  ['Lazy vs greedy', String.raw`<(.+?)>`, 'g', '<a> then <b> then <c>'],
  ['Unicode letters', String.raw`\p{L}+`, 'gu', 'Café, naïve, Zürich and Αθήνα.'],
  ['UK postcode-ish', String.raw`[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}`, 'gi', 'Send to SW1A 1AA or EC1A1BB please.'],
];
$('#presets').replaceChildren(...PRESETS.map(([label, pattern, flags, sample]) => {
  const b = document.createElement('button');
  b.className = 'chip';
  b.type = 'button';
  b.innerHTML = `${escapeHtml(label)} <code>/${escapeHtml(pattern)}/${escapeHtml(flags)}</code>`;
  b.addEventListener('click', () => {
    patternEl.value = pattern;
    flagsEl.value = flags;
    testEl.value = sample;
    render();
    syncHash();
    patternEl.focus();
  });
  return b;
}));

const REF = [
  ['Character classes', [[String.raw`\d`, 'digit'], [String.raw`\w`, 'word character'], [String.raw`\s`, 'whitespace'], ['.', 'any character'], ['[abc]', 'one of a, b or c'], ['[^abc]', 'not a, b or c'], ['[a-z]', 'a range']]],
  ['Quantifiers', [['*', '0 or more'], ['+', '1 or more'], ['?', '0 or 1'], ['{3}', 'exactly 3'], ['{2,}', '2 or more'], ['{2,5}', '2 to 5'], ['*?', 'lazy: as few as possible']]],
  ['Anchors and groups', [['^', 'start'], ['$', 'end'], [String.raw`\b`, 'word boundary'], ['(…)', 'capture'], ['(?:…)', 'group without capturing'], ['(?=…)', 'lookahead'], ['a|b', 'a or b']]],
];
$('#refGrid').innerHTML = REF.map(([title, rows]) => `<div><h3>${title}</h3><ul>${
  rows.map(([code, desc]) => `<li><code>${escapeHtml(code)}</code><span>${escapeHtml(desc)}</span></li>`).join('')
}</ul></div>`).join('');

function syncHash() {
  try {
    const payload = JSON.stringify({ p: patternEl.value, f: flagsEl.value, t: testEl.value });
    history.replaceState(null, '', `#${encodeURIComponent(payload)}`);
  } catch { /* sandboxed previews */ }
}

$('#shareBtn').addEventListener('click', () => { syncHash(); share({ title: 'Regular expressions, decoded', text: `/${patternEl.value}/${flagsEl.value}` }); });
$('#copyBtn').addEventListener('click', () => copy(`/${patternEl.value}/${flagsEl.value}`, 'Regex copied'));
patternEl.addEventListener('input', () => { render(); syncHash(); });
flagsEl.addEventListener('input', () => { render(); syncHash(); });
testEl.addEventListener('input', () => { runTest(); syncHash(); });

try {
  const saved = JSON.parse(decodeURIComponent(location.hash.slice(1)) || 'null');
  if (saved) {
    if (typeof saved.p === 'string') patternEl.value = saved.p;
    if (typeof saved.f === 'string') flagsEl.value = saved.f;
    if (typeof saved.t === 'string') testEl.value = saved.t;
  }
} catch { /* a malformed hash: keep the defaults */ }
render();
