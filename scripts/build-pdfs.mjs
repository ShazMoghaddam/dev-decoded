/**
 * Builds the cheat sheet PDFs from the sheet pages, so the PDF always matches the data.
 * Each sheet is printed by headless Chromium using the print styles in decoded.css.
 *
 *   npm run build:pdfs              every sheet
 *   npm run build:pdfs -- git sql   just these
 *
 * Commit the PDFs in docs/cheat-sheets/pdf/ after running it.
 */

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { SHEETS } from '../docs/assets/js/sheets-list.js';

const only = process.argv.slice(2);
const ids = only.length ? only : SHEETS;
const outDir = join(ROOT, 'cheat-sheets', 'pdf');
await mkdir(outDir, { recursive: true });

const server = await serve();
const browser = await chromium.launch();
try {
  for (const id of ids) {
    if (!SHEETS.includes(id)) throw new Error(`Unknown sheet "${id}". Add it to sheets-list.js first.`);
    const page = await browser.newPage();
    await page.emulateMedia({ media: 'print', colorScheme: 'light' });
    await page.goto(`${server.url}cheat-sheets/${id}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.sheet-card');
    await page.evaluate(() => document.fonts.ready);
    const title = await page.title();
    await page.pdf({
      path: join(outDir, `${id}.pdf`),
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
      outline: false,
    });
    await page.close();
    console.log(`  ${id}.pdf  (${title})`);
  }
} finally {
  await browser.close();
  await server.close();
}
