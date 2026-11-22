import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leetcodeCalendar } from './fetchers.js';

test('leetcodeCalendar converts unix seconds to UTC dates and sums same-day counts', () => {
  const day = Date.UTC(2026, 0, 5) / 1000;
  const out = leetcodeCalendar(JSON.stringify({ [day]: 2, [day + 3600]: 1, [day + 86400]: 4 }));
  assert.deepEqual(out, { '2026-01-05': 3, '2026-01-06': 4 });
});

test('leetcodeCalendar tolerates empty and malformed input', () => {
  assert.deepEqual(leetcodeCalendar(null), {});
  assert.deepEqual(leetcodeCalendar('not json'), {});
});
