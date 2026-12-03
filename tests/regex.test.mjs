/**
 * Unit tests for the regex explainer in docs/assets/js/regex.js.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { tokenize, describeSet } from '../docs/assets/js/regex.js';

const titles = pattern => tokenize(pattern).map(t => t.title);
const descs = pattern => tokenize(pattern).map(t => t.desc);

const CORPUS = [
  String.raw`(\d{4})-(\d{2})-(\d{2})`,
  String.raw`[\w.+-]+@[\w-]+\.[\w.-]+`,
  String.raw`https?:\/\/[^\s]+`,
  String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`,
  String.raw`(?<first>\w+)\s(?<last>\w+)`,
  String.raw`^(?=.*\d)(?!.*\s).{8,}$`,
  String.raw`(?<=\$)\d+(?<!0)`,
  String.raw`<(.+?)>|\k<tag>|\1`,
  String.raw`\p{L}+\P{Script=Greek}\cJ\x41\u{1F600}A`,
  String.raw`[]|[^]|(?i:abc)|(?-s:.)`,
  String.raw`a{2}b{2,}c{2,5}?d*?e+?f??`,
  '\\',
  String.raw`[abc`,
  String.raw`((a)`,
  '{}x{,3}',
];

describe('tokenize', () => {
  test('never loses or adds a character: the tokens join back into the pattern', () => {
    for (const pattern of CORPUS) assert.equal(tokenize(pattern).map(t => t.raw).join(''), pattern, pattern);
  });

  test('explains a date pattern', () => {
    assert.deepEqual(titles(String.raw`(\d{4})-`), ['Capturing group', 'Character class', 'Quantifier', 'Group end', 'Literal text']);
    assert.equal(descs(String.raw`\d{4}`)[1], 'exactly 4 of the preceding');
  });

  test('groups, lookarounds and named groups', () => {
    assert.deepEqual(titles('(?:a)(?=b)(?!c)(?<=d)(?<!e)(?<n>f)').filter(t => t !== 'Literal text' && t !== 'Group end'),
      ['Non-capturing group', 'Lookahead', 'Negative lookahead', 'Lookbehind', 'Negative lookbehind', 'Named group']);
    assert.match(descs('(?<year>x)')[0], /named "year"/);
  });

  test('nesting depth drives the indent', () => {
    assert.deepEqual(tokenize('(a(b))').map(t => t.depth), [0, 1, 1, 2, 1, 0]);
  });

  test('quantifiers, greedy and lazy', () => {
    assert.equal(descs('a+?')[1], 'one or more of the preceding, as few as possible (lazy)');
    assert.equal(descs('a{2,}')[1], '2 or more of the preceding');
    assert.equal(descs('a{2,5}')[1], 'between 2 and 5 of the preceding');
  });

  test('fixed: [] matches nothing and [^] matches anything in JavaScript', () => {
    assert.equal(titles('[]')[0], 'Empty set');
    assert.equal(titles('[^]')[0], 'Any character');
    assert.equal(new RegExp('[]').test('anything'), false);
    assert.equal(new RegExp('[^]').test('\n'), true);
  });

  test('fixed: Unicode property escapes are explained, not read as a literal "p"', () => {
    assert.equal(titles(String.raw`\p{L}`)[0], 'Unicode property');
    assert.match(descs(String.raw`\p{Lu}`)[0], /^any uppercase letter/);
    assert.match(descs(String.raw`\P{Script=Greek}`)[0], /^any character that is not a Greek script character/);
    assert.match(descs(String.raw`\P{Emoji}`)[0], /not an emoji/);
  });

  test('fixed: control characters and modifier groups', () => {
    assert.equal(descs(String.raw`\cJ`)[0], 'the control character Ctrl+J');
    assert.equal(titles('(?i:a)')[0], 'Modifier group');
    assert.match(descs('(?i-s:a)')[0], /turns on ignore case and turns off dot matches newlines/);
  });

  test('broken patterns still tokenise without throwing', () => {
    assert.equal(titles('\\')[0], 'Dangling escape');
    assert.doesNotThrow(() => tokenize('[abc'));
    assert.doesNotThrow(() => tokenize('((a'));
  });
});

describe('describeSet', () => {
  test('ranges, classes and single characters', () => {
    assert.equal(describeSet('a-z0-9_'), 'a–z, 0–9 or "_"');
    assert.equal(describeSet(String.raw`\d\s`), 'digits or whitespace');
    assert.equal(describeSet('x'), '"x"');
  });
});
