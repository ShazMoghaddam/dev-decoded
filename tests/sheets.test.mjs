/**
 * Guards the cheat sheets: every sheet in sheets-list.js has a valid data file,
 * a page and a built PDF, written in house style.
 * (tests/site.test.mjs checks that each one still prints onto a single A4 page.)
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { SHEETS } from '../docs/assets/js/sheets-list.js';

const docs = new URL('../docs/', import.meta.url);
const load = id => JSON.parse(readFileSync(new URL(`data/cheat-sheets/${id}.json`, docs), 'utf8'));

test('the list and the data folder agree', () => {
  const files = readdirSync(new URL('data/cheat-sheets/', docs)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
  assert.deepEqual([...files].sort(), [...SHEETS].sort());
  assert.equal(new Set(SHEETS).size, SHEETS.length, 'a sheet is listed twice');
});

for (const id of SHEETS) {
  describe(`${id}`, () => {
    const sheet = load(id);

    test('has a page and a PDF', () => {
      assert.ok(existsSync(new URL(`cheat-sheets/${id}/index.html`, docs)), 'page missing');
      const pdf = new URL(`cheat-sheets/pdf/${id}.pdf`, docs);
      assert.ok(existsSync(pdf), 'PDF missing: run npm run build:pdfs');
      assert.match(readFileSync(pdf).subarray(0, 5).toString(), /^%PDF-/);
    });

    test('has the expected fields', () => {
      const keys = Object.keys(sheet).filter(k => k !== 'note').sort();
      assert.deepEqual(keys, ['color', 'reviewed', 'sections', 'style', 'subtitle', 'title']);
      assert.match(sheet.reviewed, /^\d{4}-(0[1-9]|1[0-2])$/);
      assert.ok(sheet.reviewed <= new Date().toISOString().slice(0, 7), 'reviewed is in the future');
      assert.match(sheet.color, /^#[0-9A-F]{6}$/i);
      assert.ok(['code', 'text'].includes(sheet.style));
      assert.ok(sheet.sections.length >= 4, 'too few sections');
    });

    test('every line is complete and in house style', () => {
      const titles = new Set();
      for (const section of sheet.sections) {
        assert.ok(section.title.trim(), 'empty section title');
        assert.ok(!titles.has(section.title), `section "${section.title}" appears twice`);
        titles.add(section.title);
        assert.ok(section.rows.length >= 2, `"${section.title}" has fewer than 2 lines`);
        for (const row of section.rows) {
          const where = `${section.title} / ${row[0]}`;
          assert.equal(row.length, 2, where);
          for (const cell of row) {
            assert.equal(typeof cell, 'string', where);
            assert.ok(cell.length > 0, `${where}: empty cell`);
            assert.equal(cell, cell.trim(), `${where}: spaces at the ends`);
            assert.doesNotMatch(cell, /[–—]/, `${where}: en or em dash`);
          }
          assert.doesNotMatch(row[1], /\.$/, `${where}: note ends with a full stop`);
          assert.ok(row[1].length <= 60, `${where}: note is ${row[1].length} characters, keep it under 60`);
        }
      }
    });
  });
}
