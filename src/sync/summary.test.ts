import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Session } from '../api/workoutTypes';
import { breakBefore, canContinue, trainingMinutes } from './summary.ts';

const today = '2026-12-03';

function session(over: Partial<Session> = {}, done = ['warmup:a']): Session {
  return {
    id: 's1',
    date: today,
    bonus: false,
    status: 'completed',
    environment: 'full',
    plan: {
      sections: [
        {
          key: 'warmup',
          title: 'Warm-up',
          minutes: 8,
          items: [{ key: 'warmup:a' }, { key: 'warmup:b' }],
        },
      ],
    } as unknown as Session['plan'],
    items: Object.fromEntries(done.map((key) => [key, { status: 'done', skipReason: null, swappedTo: null, sets: [] }])),
    startedAt: '2026-12-03T17:00:00Z',
    lastActivityAt: '2026-12-03T17:40:00Z',
    completedAt: '2026-12-03T17:45:00Z',
    summary: null,
    ...over,
  };
}

test('a workout finished today can be continued, with exercises left or all done', () => {
  const evening = new Date('2026-12-03T20:00:00Z');
  assert.equal(canContinue(session(), today, evening), true);
  assert.equal(canContinue(session({}, ['warmup:a', 'warmup:b']), today, evening), true);
});

test('not on another day, and not while it is still open', () => {
  assert.equal(canContinue(session(), '2026-12-04', new Date('2026-12-04T09:00:00Z')), false);
  assert.equal(canContinue(session({ status: 'in_progress', completedAt: null }), today), false);
});

test('the break before continuing is not counted as training', () => {
  const first = session();
  const breakMs = breakBefore(first, '2026-12-03T20:00:00Z');
  assert.equal(breakMs, 135 * 60_000); // stopped at the 17:45 finish
  const later = { ...first, breakMs, lastActivityAt: '2026-12-03T20:20:00Z' };
  assert.equal(trainingMinutes(later, new Date('2026-12-03T20:25:00Z')), 70); // 45 + 25
});
