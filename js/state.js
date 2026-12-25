/* Gemeinsamer Zustand, Auswertungen daraus und Speichern. */
import { addDays, today } from './util.js';
import { isOffline } from './store.js';
import { sum, target, weightOn } from './nutrition.js';
import { toast } from './ui.js';

export const state = { backend: null, view: 'tagebuch', date: today(), loaded: new Set(), profile: null, entries: [], foods: [], weights: [], moves: [], said: null, isAdmin: false };

const listeners = [];
export const onChange = (fn) => listeners.push(fn);
let queued = false;
/** Neu zeichnen, mehrere Änderungen auf einmal nur einmal. */
export function changed() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; listeners.forEach((fn) => fn()); }); }

/* ---------- Mahlzeiten ---------- */
export const MEALS = [
  { id: 'frueh', label: 'Frühstück', icon: 'sunrise', color: '#ff9500' }, { id: 'mittag', label: 'Mittagessen', icon: 'sun', color: '#e6a700' },
  { id: 'abend', label: 'Abendessen', icon: 'moon', color: '#5856d6' }, { id: 'snack', label: 'Snacks', icon: 'apple', color: '#ff2d55' },
];
export const mealNow = (h = new Date().getHours()) => (h >= 4 && h < 11 ? 'frueh' : h >= 11 && h < 15 ? 'mittag' : h >= 17 && h < 22 ? 'abend' : 'snack');
export const mealLabel = (id) => MEALS.find((m) => m.id === id)?.label || '';

/* ---------- Auswertung eines Tages ---------- */
const byTime = (a, b) => (a.createdAt < b.createdAt ? -1 : 1);
export const entriesOn = (date, meal) => state.entries.filter((e) => e.date === date && (!meal || e.meal === meal)).sort(byTime);
export const movesOn = (date) => state.moves.filter((m) => m.date === date).sort(byTime);
/** Ziel an diesem Tag; Bewegung kommt obendrauf. null, solange noch kein Ziel eingerichtet ist. */
export function dayTarget(date) {
  const kg = weightOn(state.weights, date);
  if (!state.profile || !kg) return null;
  const t = target(state.profile, kg, date); const extra = movesOn(date).reduce((s, m) => s + m.kcal, 0);
  return { ...t, base: t.kcal, extra, kcal: t.kcal + extra };
}
export const eatenOn = (date) => sum(entriesOn(date));
/** Die letzten `n` Tage bis `end`, älteste zuerst. */
export const lastDays = (end, n) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));

/* ---------- Speichern ---------- */
export function errorText(e) {
  console.error(e);
  if (isOffline(e)) return 'Keine Internetverbindung. Bitte später noch einmal versuchen.';
  if (e?.code === '42501') return 'Das darfst du hier nicht ändern.';
  return 'Speichern hat nicht geklappt. Bitte noch einmal versuchen.';
}
const ref = (col, id) => state.backend.store.doc(`${col}/${id}`);
export const newId = () => state.backend.store.collection('entries').doc().id;
async function attempt(work) { try { await work(); return true; } catch (e) { toast(errorText(e)); return false; } }
export const save = (col, id, doc) => attempt(() => ref(col, id).set(doc));
export const remove = (col, id) => attempt(() => ref(col, id).delete());
/** Löscht sofort und bietet „Rückgängig“ an. */
export async function removeWithUndo(col, item, message) {
  const { id, ...doc } = item;
  if (await remove(col, id)) toast(message, { undo: () => save(col, id, doc) });
}
