/**
 * The cheat sheet gallery: one card per sheet, read from each sheet's data file.
 */

import { escapeHtml, href } from './shell.js';
import { SHEETS } from './sheets-list.js';

const grid = document.getElementById('sheetGallery');

const sheets = await Promise.all(SHEETS.map(async id => {
  const res = await fetch(href(`data/cheat-sheets/${id}.json`));
  return { id, ...(await res.json()) };
})).catch(() => null);

if (!sheets) {
  grid.innerHTML = '<p class="loading">Could not load the cheat sheets. Check your connection and refresh the page.</p>';
} else {
  grid.innerHTML = sheets.map(s => {
    const lines = s.sections.reduce((n, sec) => n + sec.rows.length, 0);
    return `
    <article class="tool-card sheet-tile" style="--tool:${s.color}">
      <span class="kind">${s.sections.length} sections · ${lines} lines</span>
      <h2><a href="${href(`cheat-sheets/${s.id}/`)}">${escapeHtml(s.title)}<span class="dot">.</span></a></h2>
      <p>${escapeHtml(s.subtitle)}</p>
      <p class="topics">${s.sections.slice(0, 6).map(sec => escapeHtml(sec.title)).join(' · ')}</p>
      <div class="meta">
        <a class="go" href="${href(`cheat-sheets/${s.id}/`)}" aria-hidden="true" tabindex="-1">View &#8594;</a>
        <a class="pdf" href="${href(`cheat-sheets/pdf/${s.id}.pdf`)}" download>PDF</a>
      </div>
    </article>`;
  }).join('');
}
