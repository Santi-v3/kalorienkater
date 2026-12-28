/**
 * Ersatz für js/backend.js, nur zum Ausprobieren und Testen (siehe server.js): dieselbe
 * Schnittstelle mit erfundenen Daten, rein im Browser. Nichts wird gespeichert.
 * ?admin: mit Admin-Bereich.
 * ?neu: frisches Konto ohne Ziel. ?voll und ?drueber: heute ist das Ziel erreicht oder überschritten.
 */
import { addDays, today, uid } from './util.js';
import { createStore } from './store.js';
import { BASICS } from './basics.js';

const params = new URL(location.href).searchParams;
const DAYS = [
  { frueh: [['Haferflocken', 60], ['Milch 1,5 %', 200], ['Banane', 120]], mittag: [['Hähnchenbrust, gebraten', 150], ['Reis, gekocht', 200], ['Brokkoli', 200]], abend: [['Vollkornbrot', 100], ['Gouda', 60], ['Gurke', 100]], snack: [['Skyr', 150], ['Mandeln', 25]] },
  { frueh: [['Brötchen', 110], ['Marmelade', 40], ['Butter', 20]], mittag: [['Spaghetti Bolognese', 400]], abend: [['Pizza Margherita', 350]], snack: [['Apfel', 150]] },
  { frueh: [['Müsli', 60], ['Joghurt 3,5 %', 150]], mittag: [['Linseneintopf', 400], ['Vollkornbrötchen', 60]], abend: [['Lachs', 125], ['Kartoffeln, gekocht', 250], ['Spinat', 150]], snack: [['Vollmilchschokolade', 40], ['Cappuccino', 180]] },
];
function seed() {
  if (params.has('neu')) return [];
  const now = today(); const rows = [];
  rows.push(['profile', 'ich', { sex: 'x', birth: '1997-05-14', height: 175, activity: 'leicht', goal: 'ab', pace: 'normal' }]);
  for (let back = 0; back < 40; back += 1) {
    const date = addDays(now, -back);
    if (back % 11 === 6) continue; // Tage ohne Einträge kommen vor
    const plan = DAYS[back % 3];
    const meals = back || params.has('voll') || params.has('drueber') ? Object.keys(plan) : ['frueh', 'mittag'];
    meals.forEach((meal, m) => plan[meal].forEach(([name, amount], i) => {
      const food = BASICS.find((f) => f.name === name);
      if (!food) throw new Error(name);
      rows.push(['entries', `${date}-${m}-${i}`, { ...food, amount, date, meal, createdAt: `${date}T${10 + m * 3}:0${i}:00.000Z` }]);
    }));
    if (back % 4 === 0) rows.push(['weights', date, { kg: Math.round((78 + back * 0.07 + Math.sin(back) * 0.4) * 10) / 10 }]);
  }
  if (params.has('drueber')) rows.push(['entries', 'extra', { ...BASICS.find((f) => f.name === 'Pizza Salami'), amount: 350, date: now, meal: 'abend', createdAt: `${now}T20:00:00.000Z` }]);
  rows.push(['moves', 'm1', { name: 'Radfahren', minutes: 30, kcal: 215, date: addDays(now, -1), createdAt: now }]);
  rows.push(['foods', 'f1', { name: 'Omas Kartoffelsuppe', brand: '', code: '', unit: 'Portion', base: 1, portion: 1, portionName: '', per: { kcal: 320, protein: 9, carbs: 41, fat: 12 }, fav: true }]);
  return rows;
}
/** Nachgebaute KI. ?ki=limit (stoerung, kontingent …) meldet Fehler, ?ki=leer erkennt nichts. */
async function look(image, hint) {
  await new Promise((r) => { setTimeout(r, 600); });
  const mode = params.get('ki');
  if (mode === 'leer' && !hint) return { teile: [] };
  if (mode && mode !== 'leer') return { error: mode };
  if (hint) return { teile: [{ name: 'Apfel', menge: 130, einheit: 'g', kcal: 60, eiweiss: 0, kohlenhydrate: 14, fett: 0 }] };
  return { teile: [{ name: 'Linsencurry <b>', menge: 300, einheit: 'g', kcal: 110, eiweiss: 5, kohlenhydrate: 13, fett: 4 }, { name: 'Reis, gekocht', menge: 180, einheit: 'g', kcal: 999, eiweiss: 1, kohlenhydrate: 1, fett: 1 }, { name: 'Mangolassi', menge: 250, einheit: 'ml', kcal: 75, eiweiss: 2, kohlenhydrate: 12, fett: 2 }] };
}
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();
const reports = [{ id: 'r1', kind: 'idea', name: 'Kim <b>', message: 'Können wir <i>Rezepte</i> teilen?', details: { version: '1.4.0', device: 'iphone' }, status: 'open', answer: '', created_at: ago(1), updated_at: ago(1) }];
const feedback = {
  send: async (r) => { if (params.get('melden') === 'fehler') throw new Error('Failed to fetch'); const now = ago(0); reports.unshift({ ...r, id: uid(), name: 'Alex', status: 'open', answer: '', created_at: now, updated_at: now }); },
  list: async () => reports.filter((r) => r.name === 'Alex').concat(params.has('antwort') ? [{ id: 'a1', kind: 'bug', message: 'Napf zu klein', status: 'done', answer: 'Ist jetzt größer.', created_at: ago(2), updated_at: ago(1) }] : []),
};
const admin = {
  reports: async () => reports.map((r) => ({ ...r })),
  answer: async (id, status, answer) => { Object.assign(reports.find((r) => r.id === id), { status, answer, updated_at: new Date().toISOString() }); },
  check: async () => params.has('admin'),
  stats: async () => ({ dbBytes: 31e6, photosToday: 7, entries: 260, accounts: [{ email: 'alex@beispiel.de', name: 'Alex', joined: ago(30), seen: ago(0) }, { email: 'kim@beispiel.de', name: 'Kim <b>', joined: ago(9), seen: ago(1) }, { email: 'ohne-namen-aber-mit-langer-adresse@beispiel.de', name: '', joined: ago(3), seen: null }] }),
  resetLink: async (email) => (email.startsWith('kim') ? `${location.origin}/#passwort=beispiel-schluessel` : ''),
  signupOpen: async () => true,
};
export async function init({ onStatus, onError }) {
  const rows = new Map(seed().map(([c, id, d]) => [`${c}/${id}`, [c, id, d]]));
  const store = createStore({
    remote: { fetchAll: async () => [...rows.values()], write: async (c, id, d) => { rows.set(`${c}/${id}`, [c, id, d]); }, create: async (c, id, d) => { rows.set(`${c}/${id}`, [c, id, d]); }, remove: async (c, id) => { rows.delete(`${c}/${id}`); } },
    cache: { read: async () => null, write: async () => {} }, newId: uid, onStatus, onError,
  });
  document.body.classList.remove('locked');
  return { store, name: 'Alex', email: 'alex@beispiel.de', signOut: async () => location.reload(), look, admin, feedback, deleteAccount: async () => location.reload() };
}
