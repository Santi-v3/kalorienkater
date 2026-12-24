import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASICS } from '../js/basics.js';
import { amountText, asDish, find, keyOf, lastAmount, recent, startAmount } from '../js/foods.js';
import { doubtful } from '../js/nutrition.js';
import { cleanCode, readProduct, validCode } from '../js/products.js';

test('Eingebaute Liste: keine Doppelten, stimmige Werte', () => {
  assert.equal(new Set(BASICS.map(keyOf)).size, BASICS.length);
  for (const f of BASICS) {
    assert.ok(f.portion > 0 && f.portionName, f.name);
    if (!/bier|wein|sekt/i.test(f.name)) assert.equal(doubtful(f.per), false, f.name);
  }
});
test('Suche: genauer Treffer vor Wortanfang vor Wortmitte, Umlaute egal', () => {
  assert.equal(find('ei', BASICS)[0].name, 'Ei');
  assert.equal(find('hahnchen', BASICS)[0].name, 'Hähnchenbrust, roh');
  assert.ok(find('gekocht reis', BASICS).some((f) => f.name === 'Reis, gekocht'));
  assert.deepEqual(find('  ', BASICS), []);
  const mine = { ...BASICS[0], per: { kcal: 1 } };
  assert.equal(find('apfel', [mine], BASICS)[0].per.kcal, 1);
});
const entry = (name, createdAt, amount) => ({ ...BASICS.find((f) => f.name === name), amount, createdAt, date: '2026-12-24', meal: 'mittag' });
test('Zuletzt gegessen: neueste zuerst, jedes einmal, mit letzter Menge', () => {
  const list = [entry('Apfel', '1', 150), entry('Banane', '2', 120), entry('Apfel', '3', 90)];
  assert.deepEqual(recent(list).map((f) => [f.name, f.amount]), [['Apfel', 90], ['Banane', 120]]);
  assert.equal(lastAmount(list, BASICS[0]), 90);
  assert.equal(startAmount(BASICS[0], null), 150);
  assert.equal(startAmount({ base: 100, portion: null }, null), 100);
});
test('Gericht aus mehreren Einträgen, geteilt in Portionen', () => {
  const dish = asDish('Nudeln mit Soße', [entry('Nudeln, gekocht', '1', 400), entry('Tomatensoße', '2', 200)], 2);
  assert.equal(dish.per.kcal, 350); assert.equal(dish.unit, 'Portion');
});
test('Mengen lesen sich natürlich', () => {
  assert.equal(amountText({ amount: 300, unit: 'g', portion: 150, portionName: 'Stück' }), '2 Stück (300 g)');
  assert.equal(amountText({ amount: 75, unit: 'g', portion: 150, portionName: 'Stück' }), '0,5 Stück (75 g)');
  assert.equal(amountText({ amount: 40, unit: 'g', portion: 150, portionName: 'Stück' }), '40 g');
  assert.equal(amountText({ amount: 1, unit: 'Portion' }), '1 Portion');
  assert.equal(amountText({ amount: 1.5, unit: 'Portion' }), '1,5 Portionen');
});
test('Barcode: Prüfziffer', () => {
  for (const ok of ['4008400402222', '96385074', '036000291452']) assert.ok(validCode(ok), ok);
  for (const no of ['4008400402223', '123', '', 'abc']) assert.ok(!validCode(no), no);
  assert.equal(cleanCode('036000291452'), '0036000291452');
  assert.ok(validCode(cleanCode('036000291452')));
});
test('Open Food Facts: Werte übernehmen, Lücken erkennen, Unsinn verwerfen', () => {
  const n = { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 };
  const f = readProduct({ code: '4008400402222', product_name: 'Creme', brands: 'Marke, Andere', serving_quantity: '15', nutriments: n });
  assert.deepEqual([f.name, f.brand, f.portion, f.unit, f.per.kcal, f.doubtful], ['Creme', 'Marke', 15, 'g', 539, false]);
  assert.equal(readProduct({ product_name: 'Saft', product_quantity_unit: 'ml', nutriments: { energy_100g: 184 } }).per.kcal, 44);
  assert.equal(readProduct({ product_name: 'Saft', product_quantity_unit: 'ml', nutriments: {} }).per.kcal, null);
  assert.equal(readProduct({ product_name: 'Saft', product_quantity_unit: 'ml', nutriments: {} }).unit, 'ml');
  assert.equal(readProduct({ product_name: 'X', nutriments: { 'energy-kcal_100g': 99999, fat_100g: -3 } }).per.kcal, null);
  assert.equal(readProduct({ nutriments: n }), null);
  assert.equal(readProduct(null), null);
});
