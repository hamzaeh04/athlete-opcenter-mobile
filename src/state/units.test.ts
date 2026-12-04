import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dobProblem, formatHeightInput, formatWeightInput, parseHeight, parseWeight, type Units } from './units.ts';

const now = new Date(2026, 11, 4);

test('says what is wrong with the month or day as soon as it can', () => {
  assert.match(dobProblem('15', now) ?? '', /Month must be 01–12/);
  assert.match(dobProblem('25 / 12 / 2010', now) ?? '', /Month must be 01–12/);
  assert.match(dobProblem('00', now) ?? '', /Month/);
  assert.match(dobProblem('04 / 31', now) ?? '', /30 days/);
  assert.match(dobProblem('02 / 29 / 2011', now) ?? '', /leap year/);
  assert.match(dobProblem('01 / 05 / 2090', now) ?? '', /real year/);
});

test('stays quiet while the date is fine or unfinished', () => {
  for (const dob of ['', '1', '12', '12 / 3', '02 / 29', '02 / 29 / 2012', '01 / 15 / 2010', '12 / 31 / 201'])
    assert.equal(dobProblem(dob, now), null, dob);
});

/** Types one key at a time at the end of the field, like the keypad does. */
function type(format: typeof formatHeightInput, keys: string, units: Units, start = '') {
  return [...keys].reduce((value, key) => format(key === '<' ? value.slice(0, -1) : value + key, value, units), start);
}

test('formats a height as it is typed', () => {
  assert.equal(type(formatHeightInput, '5', 'imperial'), '5 ft');
  assert.equal(type(formatHeightInput, '58', 'imperial'), '5 ft 8 in');
  assert.equal(type(formatHeightInput, '510', 'imperial'), '5 ft 10 in');
  assert.equal(type(formatHeightInput, '60', 'imperial'), '6 ft 0 in');
  assert.equal(type(formatHeightInput, '585', 'imperial'), '5 ft 8 in');
  assert.equal(type(formatHeightInput, '1734', 'metric'), '173 cm');
  assert.equal(parseHeight(type(formatHeightInput, '510', 'imperial'), 'imperial'), 70);
});

test('formats a weight as it is typed', () => {
  assert.equal(type(formatWeightInput, '150', 'imperial'), '150 lb');
  assert.equal(type(formatWeightInput, '68,55', 'metric'), '68.5 kg');
  assert.equal(type(formatWeightInput, '1509', 'imperial'), '150 lb');
  assert.equal(parseWeight(type(formatWeightInput, '150', 'imperial'), 'imperial'), 150);
});

test('backspace removes digits, not just the unit', () => {
  assert.equal(type(formatHeightInput, '510<', 'imperial'), '5 ft 1 in');
  assert.equal(type(formatHeightInput, '58<', 'imperial'), '5 ft');
  assert.equal(type(formatHeightInput, '58<<', 'imperial'), '');
  assert.equal(type(formatHeightInput, '173<', 'metric'), '17 cm');
  assert.equal(type(formatWeightInput, '150<<<', 'imperial'), '');
  assert.equal(type(formatWeightInput, '68.5<', 'metric'), '68. kg');
  assert.equal(type(formatWeightInput, '68.5<<', 'metric'), '68 kg');
  assert.equal(formatWeightInput('', '150 lb', 'imperial'), '');
});
