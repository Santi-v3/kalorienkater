import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FREE_DB, fill, lastSeen, size } from '../js/limits.js';

const code = readFileSync(new URL('../supabase/functions/reset-link/index.ts', import.meta.url), 'utf8');
const { createHandler } = await import(`data:text/javascript,${encodeURIComponent(code)}`);
/** Nachgebautes Supabase: „chef“ ist Admin, „kind“ nicht. */
function setup() {
  const made = [];
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  const handler = createHandler({
    url: 'https://db', secret: 'sb_secret_x',
    fetch: async (url, init = {}) => {
      if (url.endsWith('/auth/v1/user')) { const [, who] = /^Bearer (chef|kind)$/.exec(init.headers.Authorization) || []; return who ? json({ id: who }) : json({}, 401); }
      if (url.includes('/rest/v1/admins')) return json(url.includes('user_id=eq.chef&') ? [{ user_id: 'chef' }] : []);
      const { type, email } = JSON.parse(init.body); made.push([type, email]);
      return email === 'kim@t.de' ? json({ hashed_token: 'abc123' }) : json({}, 404);
    },
  });
  const ask = async (who, body) => { const r = await handler(new Request('https://f', { method: 'POST', headers: { Authorization: `Bearer ${who}` }, body: JSON.stringify(body) })); return [r.status, await r.json()]; };
  return { ask, made };
}
test('Passwort-Link: nur für den Admin', async () => {
  const { ask, made } = setup();
  assert.equal((await ask('fremd', { email: 'kim@t.de' }))[0], 401);
  assert.equal((await ask('kind', { email: 'kim@t.de' }))[0], 403);
  assert.deepEqual(made, []);
  assert.deepEqual(await ask('chef', { email: ' Kim@T.de ' }), [200, { token: 'abc123' }]);
  assert.deepEqual(made, [['recovery', 'kim@t.de']]);
  assert.deepEqual(await ask('chef', { email: 'weg@t.de' }), [200, { token: null }]);
  assert.equal((await ask('chef', {}))[0], 400);
});
test('Speicher und zuletzt da', () => {
  assert.equal(size(FREE_DB), '500 MB'); assert.equal(fill(FREE_DB * 0.7, FREE_DB).level, 'soon'); assert.equal(fill(FREE_DB * 2, FREE_DB).percent, 100);
  const now = new Date(2026, 11, 25, 0, 30);
  assert.equal(lastSeen(null, now), 'noch nie da');
  assert.equal(lastSeen(new Date(2026, 11, 25, 0, 5).toISOString(), now), 'heute da');
  assert.equal(lastSeen(new Date(2026, 11, 24, 23, 50).toISOString(), now), 'gestern da');
  assert.equal(lastSeen(new Date(2026, 11, 20).toISOString(), now), 'vor 5 Tagen da');
});
