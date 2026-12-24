import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayLine, helloLine, quip, seedOf, stage } from '../js/einstein.js';

test('Kommentare passen zum Essen und bleiben bei gleicher Zahl gleich', () => {
  assert.match([0, 1, 2].map((i) => quip('Wiener Würstchen', i)).join(' '), /Würstchen/);
  assert.match([0, 1, 2].map((i) => quip('Lachs', i)).join(' '), /Fisch/);
  assert.match(quip('Gurke'), /GURKE/);
  assert.equal(quip('Reis', 4), quip('Reis', 4));
  assert.ok(quip('Unbekanntes', -5));
  assert.equal(seedOf('a'), seedOf('a'));
});
test('Stand des Tages', () => {
  assert.deepEqual([0, 500, 1800, 2000, 2090, 2200].map((e) => stage(e, 2000)), ['leer', 'unterwegs', 'geschafft', 'geschafft', 'geschafft', 'darueber']);
  for (const eaten of [0, 500, 1900, 3000]) for (const now of [true, false]) for (const hour of [7, 13, 20]) assert.ok(dayLine({ eaten, goal: 2000, hour, seed: 3, now }));
});
test('Einstein redet nie über Gewicht, Figur oder zu viel Essen', () => {
  const texts = readFileSync(new URL('../js/einstein.js', import.meta.url), 'utf8').split('*/').slice(1).join('');
  assert.doesNotMatch(texts, /\bdick|fett|speckig|rund bist|zugenommen|abgenommen|gewicht|figur|waage|zu viel|diät|verboten|sünde|schlecht/i);
});
test('Begrüßung: immer zwei kurze Zeilen, nichts über Gewicht, Geld oder zu viel', () => {
  for (const goal of [0, 2000]) for (const eaten of [0, 500, 1900, 3000]) for (const hour of [2, 7, 13, 20]) for (const seed of [0, 1, 2, -5]) {
    const line = helloLine({ eaten, goal, hour, seed });
    assert.equal(line.length, 2); assert.ok(line.every((t) => t && t.length <= 20), line.join());
    assert.doesNotMatch(line.join(' '), /zu viel|dick|gewicht|figur|diät|euro|geld|€/i);
  }
});
