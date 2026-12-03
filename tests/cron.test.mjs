/**
 * Unit tests for the cron logic in docs/assets/js/cron.js.
 * Next-run tests use a fixed starting time in local time, so they pass in any time zone.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseCron, nextRuns, summarise, describeField } from '../docs/assets/js/cron.js';

// Thursday 3 December 2026, 19:00 local time
const FROM = new Date(2026, 11, 3, 19, 0, 0);
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
const runs = (expr, n = 3, from = FROM) => {
  const parsed = parseCron(expr);
  assert.ok(parsed.ok, `${expr}: ${parsed.error}`);
  return nextRuns(parsed, n, from).map(fmt);
};
const sentence = expr => summarise(parseCron(expr)).main;
const error = expr => {
  const parsed = parseCron(expr);
  assert.equal(parsed.ok, false, `${expr} should be invalid`);
  return parsed.error;
};

describe('parsing', () => {
  test('accepts five and six fields, names and shortcuts', () => {
    assert.equal(parseCron('*/15 9-17 * * 1-5').hasSeconds, false);
    assert.equal(parseCron('*/5 * * * * *').hasSeconds, true);
    assert.equal(parseCron('0 9 * JAN,JUL MON-FRI').ok, true);
    assert.equal(parseCron('  0   9 * * *  ').raw, '0 9 * * *');
    const daily = parseCron('@daily');
    assert.equal(daily.raw, '0 0 * * *');
    assert.equal(daily.shortcutOf, '@daily');
    assert.equal(parseCron('@reboot').reboot, true);
  });

  test('rejects bad input with a helpful message', () => {
    assert.match(error(''), /Enter a cron expression/);
    assert.match(error('* * *'), /Expected 5 fields .* got 3/);
    assert.match(error('60 * * * *'), /out of range for "Minute"/);
    assert.match(error('*/0 * * * *'), /bad step/i);
    assert.match(error('1,,2 * * * *'), /empty value/i);
    assert.match(error('0 0 L * *'), /Quartz/);
    assert.match(error('0 0 * * 8'), /out of range for "Day of week" \(0.7\)/);
  });

  test('fixed: 7 is Sunday inside ranges too, so 5-7 is Friday to Sunday', () => {
    assert.deepEqual([...parseCron('0 0 * * 5-7').fields[4].set].sort(), [0, 5, 6]);
    assert.deepEqual([...parseCron('0 0 * * fri-sun').fields[4].set].sort(), [0, 5, 6]);
    assert.deepEqual([...parseCron('0 0 * * 7').fields[4].set], [0]);
    assert.equal(sentence('0 0 * * 6-7'), 'At 00:00, on weekends.');
  });

  test('fixed: JUL and WED are names, not the Quartz L and W operators', () => {
    assert.equal(parseCron('0 9 * JUL WED').ok, true);
    assert.deepEqual([...parseCron('0 9 * JUL WED').fields[3].set], [7]);
    assert.match(error('0 0 15W * *'), /"W" operator/);
  });

  test('fixed: only exact three-letter names count, so "monkey" is not Monday', () => {
    assert.match(error('0 0 * * monkey'), /unknown value "monkey"/i);
    assert.match(error('0 0 * janet *'), /unknown value "janet"/i);
    assert.equal(parseCron('0 0 * jan mon').ok, true);
  });
});

describe('next runs', () => {
  test('every 15 minutes in office hours on weekdays', () => {
    assert.deepEqual(runs('*/15 9-17 * * 1-5'), ['2026-12-04 09:00:00', '2026-12-04 09:15:00', '2026-12-04 09:30:00']);
  });

  test('skips the weekend', () => {
    assert.deepEqual(runs('0 9 * * 1-5', 2, new Date(2026, 11, 4, 10, 0)), ['2026-12-07 09:00:00', '2026-12-08 09:00:00']);
  });

  test('seconds field', () => {
    assert.deepEqual(runs('*/20 * * * * *'), ['2026-12-03 19:00:20', '2026-12-03 19:00:40', '2026-12-03 19:01:00']);
  });

  test('both day fields restricted: either one matching is enough', () => {
    // the 1st of the month OR any Monday
    assert.deepEqual(runs('0 0 1 * 1', 3), ['2026-12-07 00:00:00', '2026-12-14 00:00:00', '2026-12-21 00:00:00']);
  });

  test('fixed: a day field starting with * means both must match, as in real cron', () => {
    // odd dates (*/2 starts at 1) that are also Mondays: 7, 21 Dec, then 11, 25 Jan
    assert.deepEqual(runs('0 0 */2 * 1', 4), ['2026-12-07 00:00:00', '2026-12-21 00:00:00', '2027-01-11 00:00:00', '2027-01-25 00:00:00']);
    assert.equal(sentence('0 0 */2 * 1'), 'At 00:00, on every 2nd day, but only on Mondays.');
  });

  test('29 February comes round in a leap year', () => {
    assert.deepEqual(runs('0 12 29 2 *', 2), ['2028-02-29 12:00:00', '2032-02-29 12:00:00']);
  });

  test('fixed: a date that never exists returns no runs, instantly', () => {
    for (const expr of ['0 0 30 2 *', '0 0 31 4,6,9,11 *', '0 0 31 2 *']) {
      const start = performance.now();
      assert.deepEqual(runs(expr), [], expr);
      assert.ok(performance.now() - start < 50, `${expr} took ${Math.round(performance.now() - start)} ms`);
    }
  });
});

describe('plain-English summaries', () => {
  const cases = {
    '*/15 9-17 * * 1-5': 'Every 15 minutes, at hours 9–17, on weekdays.',
    '0 9 * * *': 'At 09:00, every day.',
    '* * * * *': 'Every minute, every day.',
    '0 0 1 1 *': 'At 00:00, on the 1st, in January.',
    '30 8 * * 0,6': 'At 08:30, on weekends.',
    '0 0 1,15 * *': 'At 00:00, on the 1st, 15th.',
    '0 18 * * 5': 'At 18:00, on Fridays.',
    '0 7 * * 1,3,5': 'At 07:00, on Mondays, Wednesdays and Fridays.',
  };
  for (const [expr, expected] of Object.entries(cases)) {
    test(expr, () => assert.equal(sentence(expr), expected));
  }

  test('field descriptions', () => {
    const [minute, hour, dom] = parseCron('*/15 9 */2 * *').fields;
    assert.equal(describeField(minute), 'every 15 minutes');
    assert.equal(describeField(hour), 'at hour 9');
    assert.equal(describeField(dom), 'every 2 days');
  });
});
