/**
 * The cron tool page: reads the expression, shows the summary, the field-by-field
 * breakdown and the next runs. All parsing lives in cron.js.
 * The expression is kept in the address bar (#expression) so it can be shared.
 */

import { parseCron, summarise, describeField, valuesLine, nextRuns, relative } from './cron.js';
import { share, copy, escapeHtml } from './shell.js';

const $ = sel => document.querySelector(sel);
const input = $('#cron');
const row = $('#cronRow');
const pill = $('#modePill');
const summary = $('#summary');
const summaryTxt = $('#summaryTxt');
const fieldsEl = $('#fields');
const runsEl = $('#runs');
const tzEl = $('#tz');

const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const fmt = {
  seconds: new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
  minutes: new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }),
};

function setSummary(ok, html) {
  summary.className = `summary ${ok ? 'ok' : 'err'}`;
  $('#summaryMark').innerHTML = ok ? CHECK : CROSS;
  summaryTxt.innerHTML = html;
}

function render() {
  const parsed = parseCron(input.value);

  if (!parsed.ok) {
    row.classList.add('invalid');
    input.setAttribute('aria-invalid', 'true');
    pill.textContent = 'invalid';
    pill.classList.add('err');
    setSummary(false, escapeHtml(parsed.error));
    fieldsEl.innerHTML = '<p class="empty-note">Fix the expression to see the breakdown.</p>';
    runsEl.innerHTML = '';
    tzEl.textContent = '';
    return;
  }

  row.classList.remove('invalid');
  input.removeAttribute('aria-invalid');
  pill.classList.remove('err');

  if (parsed.reboot) {
    pill.textContent = '@reboot';
    setSummary(true, 'Runs once each time the system starts up.');
    fieldsEl.innerHTML = '<p class="empty-note">@reboot fires at startup, so there are no clock fields to break down.</p>';
    runsEl.innerHTML = '';
    tzEl.textContent = 'The next run depends on the next restart, not the clock.';
    return;
  }

  pill.textContent = parsed.hasSeconds ? '6 fields · seconds' : '5 fields';
  let html = escapeHtml(summarise(parsed).main);
  if (parsed.shortcutOf) html += `<span class="sub">${escapeHtml(parsed.shortcutOf)} = ${escapeHtml(parsed.raw)}</span>`;
  setSummary(true, html);

  fieldsEl.replaceChildren(...parsed.fields.map(f => {
    const el = document.createElement('div');
    el.className = 'field';
    el.style.setProperty('--c', f.spec.c);
    el.innerHTML = '<div class="fname"><span class="fdot"></span><span></span></div><div class="ftok"></div><div class="fdesc"></div><div class="fvals"></div>';
    el.querySelector('.fname span:last-child').textContent = f.spec.label;
    el.querySelector('.ftok').textContent = f.tok;
    el.querySelector('.fdesc').textContent = describeField(f);
    el.querySelector('.fvals').textContent = valuesLine(f);
    return el;
  }));

  const now = new Date();
  const runs = nextRuns(parsed, 6, now);
  if (runs.length === 0) {
    runsEl.innerHTML = '<li><p class="empty-note">No upcoming runs found. This schedule may never match a real date, such as 30 February.</p></li>';
    tzEl.textContent = '';
    return;
  }
  const format = parsed.hasSeconds ? fmt.seconds : fmt.minutes;
  runsEl.replaceChildren(...runs.map(r => {
    const li = document.createElement('li');
    li.innerHTML = '<span class="when"></span><span class="rel"></span>';
    li.firstChild.textContent = format.format(r);
    li.lastChild.textContent = relative(r, now);
    return li;
  }));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time';
  tzEl.textContent = `Times shown in your time zone (${zone}).`;
}

function syncHash() {
  try { history.replaceState(null, '', `#${encodeURIComponent(input.value.trim())}`); } catch { /* sandboxed previews */ }
}

const PRESETS = [
  ['Every minute', '* * * * *'],
  ['Every 15 minutes', '*/15 * * * *'],
  ['Every hour', '0 * * * *'],
  ['Every day at 9am', '0 9 * * *'],
  ['Weekdays at 9am', '0 9 * * 1-5'],
  ['Office hours, every 30 min', '*/30 9-17 * * 1-5'],
  ['Midnight every day', '0 0 * * *'],
  ['First of the month', '0 0 1 * *'],
  ['Every Sunday', '0 0 * * 0'],
  ['Weekdays at 10pm', '0 22 * * 1-5'],
  ['Every 5 seconds', '*/5 * * * * *'],
  ['New Year at midnight', '0 0 1 1 *'],
  ['Shortcut: @daily', '@daily'],
  ['Shortcut: @hourly', '@hourly'],
];
$('#presets').replaceChildren(...PRESETS.map(([label, expr]) => {
  const b = document.createElement('button');
  b.className = 'chip';
  b.type = 'button';
  b.innerHTML = `${escapeHtml(label)} <code>${escapeHtml(expr)}</code>`;
  b.addEventListener('click', () => { input.value = expr; render(); syncHash(); input.focus(); });
  return b;
}));

const REF_FIELDS = [
  ['Minute', '0-59', ''], ['Hour', '0-23', ''], ['Day of month', '1-31', ''],
  ['Month', '1-12', 'JAN-DEC'], ['Day of week', '0-6 (7 is also Sunday)', 'SUN-SAT'], ['Second (6 fields)', '0-59', ''],
];
$('#refFields').innerHTML = REF_FIELDS.map(([f, r, n]) => `<tr><td>${f}</td><td><code>${r}</code></td><td>${n ? `<code>${n}</code>` : ''}</td></tr>`).join('');

$('#shareBtn').addEventListener('click', () => { syncHash(); share({ title: 'Cron expressions, decoded', text: `Cron: ${input.value.trim()}` }); });
$('#copyBtn').addEventListener('click', () => copy(input.value.trim(), 'Expression copied'));
input.addEventListener('input', () => { render(); syncHash(); });

try {
  const fromHash = decodeURIComponent(location.hash.slice(1)).trim();
  if (fromHash) input.value = fromHash;
} catch { /* a malformed hash: keep the default */ }
render();
