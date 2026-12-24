import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readParts } from '../js/photo.js';

const code = readFileSync(new URL('../supabase/functions/essen/index.ts', import.meta.url), 'utf8');
const { createHandler, MODELS, parts } = await import(`data:text/javascript,${encodeURIComponent(code)}`);
const IMAGE = 'data:image/jpeg;base64,AAAA';
const answer = (content) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
function setup({ may = () => new Response('true'), ai }) {
  const asked = [];
  const handle = createHandler({ account: 'a', token: 't', fetch: async (url, o) => { if (url.includes('may_scan')) return may(o); asked.push(JSON.parse(o.body)); return ai(asked.length); } });
  const send = async (body) => { const r = await handle(new Request('https://x', { method: 'POST', headers: { Authorization: 'Bearer nutzer' }, body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; };
  return { send, asked };
}
test('Antwort lesen, auch mit Text drumherum', () => {
  assert.deepEqual(parts('Gern! ```json\n{"teile":[{"name":"Reis"}]}\n```'), [{ name: 'Reis' }]);
  for (const bad of ['', 'nein', '{"teile":3}', '{"teile":[']) assert.equal(parts(bad), null);
});
test('Funktion: ohne Anmeldung, über dem Limit oder mit falschem Bild wird die KI nie gefragt', async () => {
  const ai = () => answer('{"teile":[]}');
  const out = setup({ may: () => new Response('{}', { status: 401 }), ai }); assert.equal((await out.send({ image: IMAGE })).status, 401); assert.equal(out.asked.length, 0);
  const full = setup({ may: () => new Response('false'), ai }); assert.equal((await full.send({ image: IMAGE })).error, 'limit'); assert.equal(full.asked.length, 0);
  const odd = setup({ ai });
  for (const body of [{}, null, { image: 'https://boese.example/x.jpg' }, { image: IMAGE, hint: 'x'.repeat(300) }, { image: `data:image/jpeg;base64,${'A'.repeat(600000)}` }]) assert.equal((await odd.send(body)).status, 400);
  assert.equal(odd.asked.length, 0);
});
test('Funktion: zweites Modell springt ein, leeres Kontingent wird gemeldet', async () => {
  const s = setup({ ai: (n) => (n === 1 ? answer('keine Ahnung') : answer('{"teile":[{"name":"Reis"}]}')) });
  assert.deepEqual((await s.send({ image: IMAGE, hint: 'Reis' })).teile, [{ name: 'Reis' }]);
  assert.deepEqual(s.asked.map((a) => a.model), MODELS); assert.match(s.asked[0].messages[0].content[0].text, /"Reis"/);
  const q = setup({ ai: () => new Response('{"errors":[{"code":4006}]}', { status: 429 }) });
  assert.equal((await q.send({ image: IMAGE })).error, 'kontingent'); assert.equal(q.asked.length, 1);
});
test('Vorschläge prüfen: Unsinn fällt weg, Bekanntes nimmt die eingebauten Werte', () => {
  const list = readParts([{ name: 'reis, gekocht', menge: 180, kcal: 999 }, { name: 'Curry', menge: 300, einheit: 'g', kcal: 110, eiweiss: 5, kohlenhydrate: 13, fett: 4 },
    { name: '', menge: 1, kcal: 1 }, { name: 'X', menge: 99999, kcal: 1 }, { name: 'Y', menge: 10, kcal: 5000 }, null, { name: 'Z', menge: 100, kcal: 20, eiweiss: 50, kohlenhydrate: 40, fett: 5 }]);
  assert.deepEqual(list.map((p) => [p.name, p.per.kcal, p.unsure]), [['Reis, gekocht', 130, false], ['Curry', 110, false], ['Z', 20, true]]);
  assert.deepEqual(readParts('quatsch'), []);
});
