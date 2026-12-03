/**
 * One cheat sheet page. Reads docs/data/cheat-sheets/<id>.json, named by
 * <main data-sheet="id">, and lays its sections out as cards.
 * On screen: a filter box, and code lines copy when clicked.
 * In print and in the PDF: a dense, single A4 page (see "Cheat sheets: print" in decoded.css).
 */

import { share, copy, escapeHtml, monthName } from './shell.js';

const $ = sel => document.querySelector(sel);
const main = $('main.sheet');
const id = main.dataset.sheet;
const root = document.documentElement.dataset.root || './';
const grid = $('#sheetGrid');
const filter = $('#filter');

let rows = [];

function render(data) {
  document.body.style.setProperty('--sheet', data.color);
  $('#reviewed').textContent = `Last reviewed ${monthName(data.reviewed)}`;
  $('#printReviewed').textContent = `Reviewed ${monthName(data.reviewed)}`;
  const lines = data.sections.reduce((n, s) => n + s.rows.length, 0);
  $('#sheetCount').textContent = `${data.sections.length} sections, ${lines} lines`;
  if (data.note) {
    const note = $('#sheetCallout');
    note.textContent = data.note;
    note.hidden = false;
    const printNote = $('#printNote');
    printNote.textContent = data.note;
    printNote.hidden = false;
  }

  const code = data.style === 'code';
  grid.dataset.style = data.style;
  grid.innerHTML = data.sections.map(section => `
    <section class="sheet-card">
      <h2>${escapeHtml(section.title)}</h2>
      <ul>${section.rows.map(([main, note]) => `
        <li>${code
          ? `<button type="button" class="sheet-code" title="Copy">${escapeHtml(main)}</button>`
          : `<span class="sheet-text">${escapeHtml(main)}</span>`}<span class="sheet-note">${escapeHtml(note)}</span></li>`).join('')}
      </ul>
    </section>`).join('');

  rows = [...grid.querySelectorAll('li')].map(li => ({ li, text: li.textContent.toLowerCase(), card: li.closest('.sheet-card') }));
  if (code) grid.addEventListener('click', e => {
    const btn = e.target.closest('.sheet-code');
    if (btn) copy(btn.textContent, 'Copied');
  });
}

function applyFilter() {
  const q = filter.value.trim().toLowerCase();
  for (const r of rows) r.li.hidden = q !== '' && !r.text.includes(q);
  let shown = 0;
  for (const card of grid.querySelectorAll('.sheet-card')) {
    const visible = card.querySelectorAll('li:not([hidden])').length;
    card.hidden = visible === 0;
    shown += visible;
  }
  $('#noresults').hidden = shown > 0;
}

async function init() {
  try {
    const res = await fetch(`${root}data/cheat-sheets/${id}.json`);
    if (!res.ok) throw new Error(res.status);
    render(await res.json());
  } catch {
    grid.innerHTML = '<p class="loading">Could not load this cheat sheet. Check your connection and refresh the page.</p>';
    return;
  }
  filter.addEventListener('input', applyFilter);
  window.addEventListener('beforeprint', () => { filter.value = ''; applyFilter(); });
  $('#printBtn').addEventListener('click', () => { filter.value = ''; applyFilter(); window.print(); });
  $('#shareBtn').addEventListener('click', () => share({ title: document.title, text: `${document.title}: a free, printable cheat sheet.` }));
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); filter.focus(); }
  });
}

init();
