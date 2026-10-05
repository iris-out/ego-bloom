import test from 'node:test';
import assert from 'node:assert/strict';
import { compassMarks, tapeMarks } from '../../src/world/ui/hudInstruments.js';
import { groundReloadStatus, GROUND_GUNS, createGroundArsenal, stepGroundWeapons } from '../../src/world/groundWeapons.js';

test('heading ticks wrap through north without jumping to the other end', () => {
  const marks = compassMarks(359);
  const north = marks.find(mark => mark.label === 'N');
  assert.equal(north.offset, 1);
  assert.equal(compassMarks(1).find(mark => mark.label === 'N').offset, -1);
  assert.ok(marks.every(mark => Math.abs(mark.offset) <= 45));
});

test('instrument tapes stay centered on actual readings without negative altitude', () => {
  const marks = tapeMarks(462, 50);
  assert.equal(marks.find(mark => mark.value === 450).offset, 12);
  assert.equal(tapeMarks(0, 50).some(mark => mark.value < 0), false);
  assert.deepEqual(tapeMarks(undefined, 50), []);
  assert.deepEqual(tapeMarks(50, 0), []);
});

test('ground reload display follows the same cooldown that gates shell firing', () => {
  let arsenal = createGroundArsenal();
  assert.deepEqual(groundReloadStatus(arsenal, 'tank'), { reloadRemaining: 0, reloadProgress: 1 });
  arsenal = stepGroundWeapons(arsenal, { vehicle: 'tank', fire: true, dt: 0.01 });
  const fired = groundReloadStatus(arsenal, 'tank');
  assert.equal(fired.reloadRemaining, GROUND_GUNS.tank.cooldown);
  assert.equal(fired.reloadProgress, 0);
  assert.equal(groundReloadStatus({ cooldown: GROUND_GUNS.tank.cooldown / 2 }, 'tank').reloadProgress, 0.5);
  assert.equal(groundReloadStatus({ cooldown: -1 }, 'tank').reloadRemaining, 0);
  assert.equal(groundReloadStatus(arsenal, 'sedan'), null);
});
