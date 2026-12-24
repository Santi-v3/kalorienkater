/* Lebensmittel zusammenführen: eigene, zuletzt gegessene und die eingebaute Liste. Reine Rechenschritte. */
import { plain } from './util.js';
import { nutrition, sum, NUTRIENTS } from './nutrition.js';

/** Woran man dasselbe Lebensmittel wiedererkennt. */
export const keyOf = (f) => f.code || `${plain(f.name)}|${plain(f.brand)}|${f.unit}`;
/** Nur, was das Lebensmittel ausmacht, ohne Menge und Tag. */
export const asFood = ({ name, brand = '', code = '', unit, base, portion = null, portionName = '', per }) => ({ name, brand, code, unit, base, portion, portionName, per });

/** Zuletzt gegessen, neueste zuerst, jedes nur einmal. `amount` ist die letzte Menge. */
export function recent(entries, limit = 40) {
  const found = new Map();
  for (const e of [...entries].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))) {
    const key = keyOf(e);
    if (!found.has(key)) found.set(key, { ...asFood(e), amount: e.amount });
    if (found.size >= limit) break;
  }
  return [...found.values()];
}
export const lastAmount = (entries, food) => recent(entries, Infinity).find((f) => keyOf(f) === keyOf(food))?.amount ?? null;

/** Menge, die beim Eintragen vorgeschlagen wird. */
export const startAmount = (food, last) => last ?? food.portion ?? food.base;

/**
 * Sucht in mehreren Listen; frühere Listen gewinnen. Jedes Wort muss vorkommen.
 * Treffer am Wortanfang stehen vorn, so kommt bei „ei“ das Ei vor dem Reis.
 */
export function find(text, ...lists) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const seen = new Set(); const hits = [];
  lists.forEach((list, order) => {
    for (const f of list) {
      const name = plain(f.name); const all = `${name} ${plain(f.brand)}`;
      if (!words.every((w) => all.includes(w)) || seen.has(keyOf(f))) continue;
      seen.add(keyOf(f));
      const rank = name === words.join(' ') ? 0 : name.startsWith(words[0]) ? 1 : all.split(/[^a-z0-9]+/).some((part) => part.startsWith(words[0])) ? 2 : 3;
      hits.push({ f, rank, order, length: name.length });
    }
  });
  return hits.sort((a, b) => a.rank - b.rank || a.order - b.order || a.length - b.length).map((h) => h.f);
}

/** Mehrere Einträge als ein eigenes Gericht: Eine Portion ist alles zusammen, geteilt durch die Anzahl. */
export function asDish(name, entries, portions = 1) {
  const total = sum(entries);
  return { name, brand: '', code: '', unit: 'Portion', base: 1, portion: 1, portionName: '', per: Object.fromEntries(NUTRIENTS.map((k) => [k, Math.round((total[k] / portions) * 10) / 10])) };
}
/** „150 g“, „1 Portion“, „2 Stück (120 g)“ */
export function amountText({ amount, unit, portion, portionName }) {
  const n = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (unit === 'Portion') return `${n(amount)} ${amount === 1 ? 'Portion' : 'Portionen'}`;
  const count = portion && portionName ? amount / portion : 0;
  if (count && Math.abs(count * 2 - Math.round(count * 2)) < 0.001) return `${n(count)} ${portionName} (${n(amount)} ${unit})`;
  return `${n(amount)} ${unit}`;
}
export const kcalOf = (food, amount) => nutrition({ ...food, amount }).kcal;
