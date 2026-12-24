import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, burned, doubtful, FLOOR, nutrition, restingNeed, sum, target, weightOn } from '../js/nutrition.js';

const DAY = '2026-12-24';
const frau = { sex: 'w', birth: '1996-06-01', height: 168, activity: 'leicht', goal: 'halten', pace: 'normal' };
const mann = { sex: 'm', birth: '1995-01-10', height: 182, activity: 'leicht', goal: 'ab', pace: 'normal' };

test('Alter wechselt genau am Geburtstag', () => {
  assert.equal(ageOn('2008-12-24', DAY), 18);
  assert.equal(ageOn('2008-12-25', DAY), 17);
});
test('Grundumsatz nach Mifflin-St. Jeor, von Hand nachgerechnet', () => {
  assert.equal(restingNeed(frau, 65, DAY), 650 + 1050 - 150 - 161);
  assert.equal(restingNeed(mann, 90, DAY), 900 + 1137.5 - 155 + 5);
  const x = restingNeed({ ...frau, sex: 'x' }, 65, DAY);
  assert.equal(x, (restingNeed(frau, 65, DAY) + restingNeed({ ...frau, sex: 'm' }, 65, DAY)) / 2);
});
test('Halten entspricht dem Bedarf, Abnehmen liegt 550 kcal darunter, Aufbauen darüber', () => {
  const h = target(frau, 65, DAY); assert.equal(h.kcal, h.need); assert.equal(h.note, '');
  const a = target(mann, 90, DAY); assert.ok(Math.abs(a.need - a.kcal - 550) <= 10);
  const b = target({ ...mann, goal: 'auf' }, 75, DAY); assert.ok(Math.abs(b.kcal - b.need - 275) <= 10);
});
test('Nährwerte ergeben zusammen die Kalorien', () => {
  for (const [p, kg] of [[frau, 65], [mann, 90], [{ ...mann, goal: 'auf' }, 75], [{ ...frau, goal: 'ab' }, 120]]) {
    const t = target(p, kg, DAY);
    assert.ok(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal) <= 4);
    assert.ok(t.carbs > 0);
  }
});
test('Kein Defizit unter 18, bei niedrigem Gewicht und nie unter der Untergrenze', () => {
  const jung = target({ ...frau, birth: '2010-01-01', goal: 'ab' }, 70, DAY);
  assert.deepEqual([jung.note, jung.goal, jung.kcal], ['jung', 'halten', jung.need]);
  const leicht = target({ ...frau, goal: 'ab' }, 52, DAY);
  assert.deepEqual([leicht.note, leicht.kcal], ['leicht', leicht.need]);
  for (const sex of ['w', 'm', 'x']) for (let kg = 45; kg < 160; kg += 5) for (const height of [150, 165, 185]) for (const birth of ['2000-01-01', '1950-01-01']) {
    const t = target({ sex, birth, height, activity: 'sitzen', goal: 'ab', pace: 'normal' }, kg, DAY);
    assert.ok(t.kcal >= Math.min(FLOOR[sex], t.need) - 5, `${sex} ${kg} kg ${height} cm: ${t.kcal}`);
    assert.ok(t.need - t.kcal <= t.need * 0.25 + 10);
  }
});
test('Eigenes Ziel gilt, aber mit Untergrenze', () => {
  assert.equal(target({ ...mann, custom: 2100 }, 90, DAY).kcal, 2100);
  const low = target({ ...mann, custom: 800 }, 90, DAY); assert.deepEqual([low.kcal, low.note], [1500, 'grenze']);
  const t = target({ ...frau, goal: 'ab', birth: '2010-01-01', custom: 1300 }, 60, DAY); assert.equal(t.kcal, t.need);
});
test('Menge umrechnen und zusammenzählen', () => {
  const e = { per: { kcal: 370, protein: 13.5, carbs: 59, fat: 7 }, base: 100, amount: 50 };
  assert.deepEqual(nutrition(e), { kcal: 185, protein: 6.75, carbs: 29.5, fat: 3.5 });
  const s = sum([e, { per: { kcal: 400, protein: null }, base: 1, amount: 2 }]);
  assert.equal(s.kcal, 985); assert.equal(s.protein, 6.75);
  assert.equal(sum([]).kcal, 0);
});
test('Unstimmige Werte fallen auf, stimmige nicht', () => {
  assert.equal(doubtful({ kcal: 539, protein: 6.3, carbs: 57.5, fat: 30.9 }), false);
  assert.equal(doubtful({ kcal: 53, protein: 6.3, carbs: 57.5, fat: 30.9 }), true);
  assert.equal(doubtful({ kcal: 539, protein: 60, carbs: 57.5, fat: 30.9 }), true);
  assert.equal(doubtful({ kcal: 539, protein: null, carbs: 57.5, fat: 30.9 }), false);
});
test('Bewegung zählt ohne den Ruheverbrauch', () => { assert.equal(burned(8.5, 30, 70), 263); });
test('Gewicht am Tag: letztes davor, sonst das erste', () => {
  const w = [{ id: '2026-12-10', kg: 80 }, { id: '2026-12-01', kg: 82 }];
  assert.equal(weightOn(w, '2026-12-05'), 82); assert.equal(weightOn(w, '2026-12-24'), 80);
  assert.equal(weightOn(w, '2026-11-01'), 82); assert.equal(weightOn([], DAY), null);
});
