/**
 * Guards the content of the four field guides in docs/data/.
 * If an edit breaks the shape, the house style or a fact we can check
 * mechanically, these tests fail before it reaches the live site.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const GUIDES = ['acronyms', 'status-codes', 'headers', 'exceptions'];
const load = name => JSON.parse(readFileSync(new URL(`../docs/data/${name}.json`, import.meta.url), 'utf8'));
const allItems = guide => guide.categories.flatMap(c => c.items.map(item => ({ ...item, category: c.id })));

for (const name of GUIDES) {
  describe(`${name}.json`, () => {
    const guide = load(name);
    const items = allItems(guide);
    const terms = new Set(items.map(i => i.term));

    test('has exactly the expected top-level keys', () => {
      assert.deepEqual(Object.keys(guide).sort(), ['categories', 'demo', 'featured', 'reviewed']);
    });

    test('has a valid "reviewed" month that is not in the future', () => {
      assert.match(guide.reviewed, /^\d{4}-(0[1-9]|1[0-2])$/);
      const now = new Date().toISOString().slice(0, 7);
      assert.ok(guide.reviewed <= now, `reviewed ${guide.reviewed} is after ${now}`);
    });

    test('categories have unique ids, names, colours and at least one item', () => {
      const ids = guide.categories.map(c => c.id);
      assert.equal(new Set(ids).size, ids.length, 'duplicate category id');
      const colours = guide.categories.map(c => c.color.toUpperCase());
      assert.equal(new Set(colours).size, colours.length, 'two categories share a colour');
      for (const c of guide.categories) {
        assert.match(c.id, /^[a-z]+$/, `category id "${c.id}"`);
        assert.ok(c.name.trim() && c.short.trim(), `category ${c.id} needs a name and a short name`);
        assert.match(c.color, /^#[0-9A-F]{6}$/i, `category ${c.id} colour`);
        assert.ok(c.items.length > 0, `category ${c.id} is empty`);
      }
    });

    test('every entry has a term, label and detail written in house style', () => {
      for (const item of items) {
        const where = `${item.category} / ${item.term}`;
        assert.deepEqual(Object.keys(item).sort(), ['category', 'detail', 'label', 'term'], where);
        for (const field of ['term', 'label', 'detail']) {
          const value = item[field];
          assert.equal(typeof value, 'string', `${where}: ${field}`);
          assert.ok(value.length > 0, `${where}: empty ${field}`);
          assert.equal(value, value.trim(), `${where}: ${field} has spaces at the ends`);
          assert.doesNotMatch(value, / {2}/, `${where}: ${field} has a double space`);
          assert.doesNotMatch(value, /[–—]/, `${where}: ${field} uses an en or em dash`);
        }
        assert.doesNotMatch(item.label, /\.$/, `${where}: label ends with a full stop`);
        assert.doesNotMatch(item.detail, /\.$/, `${where}: detail ends with a full stop`);
        assert.ok(item.detail.length <= 220, `${where}: detail is ${item.detail.length} characters, keep it under 220`);
      }
    });

    test('a term appears twice only when it means two different things', () => {
      const seen = new Map();
      for (const item of items) {
        const key = item.term.toLowerCase();
        if (seen.has(key)) {
          const first = seen.get(key);
          assert.notEqual(first.label, item.label, `"${item.term}" is listed twice with the same meaning`);
          assert.notEqual(first.category, item.category, `"${item.term}" is listed twice in ${item.category}`);
        }
        seen.set(key, item);
      }
    });

    test('featured terms and hero demo terms all exist in the guide', () => {
      assert.ok(guide.featured.label.trim());
      assert.ok(!guide.categories.some(c => c.id === guide.featured.id), 'featured id clashes with a category id');
      for (const term of guide.featured.terms) assert.ok(terms.has(term), `featured term "${term}" is missing`);
      assert.ok(guide.demo.length >= 3, 'the hero needs at least three demo terms');
      for (const { term, gloss } of guide.demo) {
        assert.ok(terms.has(term), `demo term "${term}" is missing`);
        assert.ok(gloss.trim(), `demo term "${term}" needs a gloss`);
      }
    });
  });
}

describe('facts we can check mechanically', () => {
  test('status codes are three digits, sorted, and filed under the right class', () => {
    const guide = load('status-codes');
    const classOf = { info: '1', success: '2', redirect: '3', client: '4', server: '5' };
    for (const c of guide.categories) {
      const codes = c.items.map(i => i.term);
      for (const code of codes) assert.match(code, /^[1-5]\d\d$/, `${c.id}: "${code}"`);
      assert.deepEqual(codes, [...codes].sort(), `${c.id} is out of order`);
      if (classOf[c.id]) for (const code of codes) assert.equal(code[0], classOf[c.id], `${code} is filed under ${c.id}`);
    }
    const all = allItems(guide).map(i => i.term);
    assert.equal(new Set(all).size, all.length, 'a status code is listed twice');
  });

  test('header names use only the characters HTTP allows', () => {
    for (const item of allItems(load('headers'))) assert.match(item.term, /^[A-Za-z0-9-]+$/, item.term);
  });

  test('every Python exception is a real built-in, and warnings are warnings', t => {
    let python;
    for (const candidate of ['python3', 'python']) {
      try {
        execFileSync(candidate, ['--version'], { stdio: 'ignore' });
        python = candidate;
        break;
      } catch { /* try the next one */ }
    }
    if (!python) return t.skip('Python is not installed');

    const version = execFileSync(python, ['-c', 'import sys; print(sys.version_info[:2] >= (3, 13))']).toString().trim();
    const items = allItems(load('exceptions'));
    // PythonFinalizationError only exists from Python 3.13
    const names = items.map(i => i.term).filter(n => version === 'True' || n !== 'PythonFinalizationError');
    const warnings = items.filter(i => i.category === 'warnings').map(i => i.term);
    const script = [
      'import builtins, json, sys',
      'names, warns = json.loads(sys.argv[1]), json.loads(sys.argv[2])',
      'bad = [n for n in names if not (isinstance(getattr(builtins, n, None), type) and issubclass(getattr(builtins, n), BaseException))]',
      'bad += [n + " (not a Warning)" for n in warns if not issubclass(getattr(builtins, n), Warning)]',
      'print(json.dumps(bad))',
    ].join('\n');
    const bad = JSON.parse(execFileSync(python, ['-c', script, JSON.stringify(names), JSON.stringify(warnings)]).toString());
    assert.deepEqual(bad, [], `not real built-in exceptions: ${bad.join(', ')}`);
  });
});
