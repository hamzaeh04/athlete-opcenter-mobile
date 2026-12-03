import assert from 'node:assert/strict';
import { test } from 'node:test';

import { singleFlight } from './singleFlight.ts';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('a task that finishes at once (nothing to send) does not block the next call', async () => {
  let runs = 0;
  const gate = singleFlight<void>();
  const task = async () => {
    runs += 1; // no await: finishes before the caller gets the promise back
  };
  await gate(task);
  await tick();
  await gate(task);
  assert.equal(runs, 2);
});

test('calls made while a task runs join it instead of starting another', async () => {
  let runs = 0;
  let release!: () => void;
  const gate = singleFlight<void>();
  const slow = () =>
    new Promise<void>((resolve) => {
      runs += 1;
      release = resolve;
    });
  const first = gate(slow);
  const second = gate(slow);
  assert.equal(first, second);
  assert.equal(runs, 1);
  release();
  await first;
  await tick();
  await gate(async () => {
    runs += 1;
  });
  assert.equal(runs, 2);
});

test('a task that fails does not block later calls', async () => {
  let runs = 0;
  const gate = singleFlight<void>();
  const task = async () => {
    runs += 1;
    if (runs === 1) throw new Error('offline');
  };
  await assert.rejects(gate(task), /offline/);
  await tick();
  await gate(task);
  assert.equal(runs, 2);
});

test('a task that throws before its first await is a rejected promise, and does not block either', async () => {
  let runs = 0;
  const gate = singleFlight<void>();
  const task = (): Promise<void> => {
    runs += 1;
    if (runs === 1) throw new Error('boom');
    return Promise.resolve();
  };
  await assert.rejects(gate(task), /boom/);
  await tick();
  await gate(task);
  assert.equal(runs, 2);
});
