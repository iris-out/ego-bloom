import test from 'node:test';
import assert from 'node:assert/strict';
import { createHudReporter } from '../../src/world/hudReporting.js';

test('continuous instruments report at 40Hz without throttling the first sample', () => {
  const report = createHudReporter();
  const accepted = [];
  for (let frame = 0; frame < 120; frame++) {
    if (report({ speed: frame }, frame / 120)) accepted.push(frame);
  }
  assert.equal(accepted.length, 40);
  assert.deepEqual(accepted.slice(0, 3), [0, 3, 6]);
});

test('combat, input and weapon changes bypass the continuous instrument interval', () => {
  for (const [field, from, to] of [
    ['mag', 12, 11], ['weapon', 'pistol', 'smg'], ['aiming', false, true],
    ['throttle', 0, 1], ['hp', 200, 190], ['hull', 1, .8], ['gear', 1, 2],
    ['reloadRemaining', 0, 1.2], ['reloadRemaining', .01, 0],
  ]) {
    const report = createHudReporter();
    assert.equal(report({ [field]: from }, 1), true);
    assert.equal(report({ [field]: to }, 1.001), true, field);
  }
});

test('holding throttle does not make the HUD render at the physics frame rate', () => {
  const report = createHudReporter();
  let updates = 0;
  for (let frame = 0; frame < 120; frame++) {
    if (report({ throttle: .1 + frame / 120 * .35, speed: frame }, frame / 120)) updates++;
  }
  assert.equal(updates, 40);
});

test('stationary HUD skips repeated snapshots and resumes with current values', () => {
  const report = createHudReporter();
  const sample = () => ({ speed: 0, aim: { yaw: 0, pitch: 0 } });
  assert.equal(report(sample(), 0), true);
  assert.equal(report(sample(), 1), false);
  assert.equal(report({ ...sample(), speed: 10 }, 1.001), true);
  assert.equal(report({ ...sample(), speed: 11 }, 1.002), false);
  assert.equal(report({ ...sample(), speed: 12 }, 1.04), true);
  assert.equal(report(sample(), 0), true, 'reset simulation clock must not freeze the HUD');
});

test('60Hz physics frames retain the 40Hz schedule instead of falling back to 30Hz', () => {
  const report = createHudReporter();
  let updates = 0;
  for (let frame = 0; frame < 60; frame++) {
    if (report({ speed: frame }, frame / 60)) updates++;
  }
  assert.equal(updates, 40);
});
