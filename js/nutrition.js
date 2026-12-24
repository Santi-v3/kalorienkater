/* Rechenlogik: Tagesbedarf, Ziel und Nährwerte. Ohne Bildschirm, darum gut zu testen.
   Alle Ergebnisse sind Schätzungen aus üblichen Formeln, kein ärztlicher Rat. */

export const MACROS = ['protein', 'carbs', 'fat'];
export const NUTRIENTS = ['kcal', ...MACROS];
export const MACRO_NAMES = { protein: 'Eiweiß', carbs: 'Kohlenhydrate', fat: 'Fett' };

export const ACTIVITIES = [
  { id: 'sitzen', label: 'Meist sitzend', hint: 'Büro, Schule, viel Sofa', factor: 1.3 },
  { id: 'leicht', label: 'Etwas Bewegung', hint: 'Zwischendurch gehen und stehen', factor: 1.45 },
  { id: 'aktiv', label: 'Viel auf den Beinen', hint: 'Verkauf, Pflege, viele Wege', factor: 1.65 },
  { id: 'schwer', label: 'Körperliche Arbeit', hint: 'Bau, Lager, Handwerk', factor: 1.85 },
];
export const GOALS = { ab: 'Abnehmen', halten: 'Halten', auf: 'Aufbauen' };
/** Tempo in kg je Woche. Mehr bietet die App bewusst nicht an. */
export const PACES = {
  ab: [{ id: 'ruhig', label: 'Ruhig', kg: 0.25 }, { id: 'normal', label: 'Normal', kg: 0.5 }],
  auf: [{ id: 'ruhig', label: 'Ruhig', kg: 0.125 }, { id: 'normal', label: 'Normal', kg: 0.25 }],
};
const KCAL_PER_KG = 7700;
export const FLOOR = { w: 1200, m: 1500, x: 1350 }; // darunter plant die App nie

export function ageOn(birth, date) {
  const [y, m, d] = birth.split('-').map(Number); const [ty, tm, td] = date.split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}
export const bmi = (kg, cm) => kg / (cm / 100) ** 2;

/** Grundumsatz nach Mifflin-St. Jeor. Ohne Angabe zum Geschlecht die Mitte zwischen beiden Formeln. */
export const restingNeed = ({ sex, height, birth }, kg, date) => 10 * kg + 6.25 * height - 5 * ageOn(birth, date) + { m: 5, w: -161, x: -78 }[sex];

const tens = (n) => Math.round(n / 10) * 10;

/**
 * Tagesziel aus Profil und Gewicht.
 * @param {{ sex: 'w'|'m'|'x', birth: string, height: number, activity: string, goal: 'ab'|'halten'|'auf', pace: string, custom?: number }} p
 * @returns {{ kcal: number, protein: number, carbs: number, fat: number, need: number, goal: string, note: string }}
 *   note: warum das Ziel anders ist als gewünscht: '' | 'jung' | 'leicht' | 'grenze'
 */
export function target(p, kg, date) {
  const rest = restingNeed(p, kg, date);
  const need = rest * (ACTIVITIES.find((a) => a.id === p.activity) || ACTIVITIES[0]).factor;
  const floor = Math.max(FLOOR[p.sex], Math.min(rest, need));
  let { goal } = p; let note = '';
  // Im Wachstum oder bei niedrigem Gewicht plant die App kein Defizit
  if (goal === 'ab' && ageOn(p.birth, date) < 18) { goal = 'halten'; note = 'jung'; }
  else if (goal === 'ab' && bmi(kg, p.height) < 20) { goal = 'halten'; note = 'leicht'; }
  const pace = (PACES[goal] || []).find((x) => x.id === p.pace) || PACES[goal]?.[0];
  let kcal = need;
  if (goal === 'ab') {
    kcal = need - Math.min((pace.kg * KCAL_PER_KG) / 7, need * 0.25);
    if (kcal < floor) { kcal = Math.min(floor, need); note = 'grenze'; }
  } else if (goal === 'auf') kcal = need + (pace.kg * KCAL_PER_KG) / 7;
  if (p.custom) { // selbst gewählt: gilt, aber nie unter der Untergrenze und ohne Defizit, wo die App keins plant
    const least = note === 'jung' || note === 'leicht' ? need : FLOOR[p.sex];
    kcal = Math.max(p.custom, least);
    if (least !== need) note = p.custom < least ? 'grenze' : '';
  }
  kcal = tens(kcal);
  // Eiweiß nach Körpergewicht, bei hohem Gewicht nur bis BMI 27 gerechnet
  const lean = Math.min(kg, 27 * (p.height / 100) ** 2);
  const protein = Math.round(Math.min(lean * (goal === 'halten' ? 1.2 : 1.6), (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.3) / 9);
  return { kcal, protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4), need: tens(need), goal, note };
}
export const NOTES = {
  jung: 'Unter 18 plant die App kein Defizit, denn der Körper wächst noch. Dein Ziel ist darum, dein Gewicht zu halten.',
  leicht: 'Bei deinem Gewicht plant die App kein Defizit. Dein Ziel ist darum, es zu halten.',
  grenze: 'Das ist die Untergrenze. Weniger plant die App nicht, damit dein Körper genug bekommt.',
};

/* ---------- Einträge ----------
   Ein Eintrag trägt die Werte des Lebensmittels in sich: { …, per: { kcal, protein, carbs, fat }, base: 100 | 1, amount }.
   So ändert sich der Verlauf nicht, wenn man das Lebensmittel später anpasst. */
export const nutrition = ({ per, base, amount }) => Object.fromEntries(NUTRIENTS.map((k) => [k, ((per[k] || 0) * amount) / base]));
export const sum = (entries) => entries.map(nutrition).reduce((a, b) => Object.fromEntries(NUTRIENTS.map((k) => [k, a[k] + b[k]])), Object.fromEntries(NUTRIENTS.map((k) => [k, 0])));

/**
 * Passen Kalorien und Nährwerte zusammen? Bei Open Food Facts trägt jede Person selbst ein, Zahlendreher kommen vor.
 * Ballaststoffe, Alkohol und Zuckeralkohole erklären kleinere Abweichungen.
 */
export function doubtful(per) {
  const known = MACROS.every((k) => per[k] != null);
  if (!known) return false;
  const total = MACROS.reduce((s, k) => s + per[k], 0);
  const expected = per.protein * 4 + per.carbs * 4 + per.fat * 9;
  return total > 103 || Math.abs(expected - per.kcal) > Math.max(40, per.kcal * 0.35);
}

/* ---------- Bewegung ---------- */
export const SPORTS = [
  ['Spazieren', 3.3], ['Schnelles Gehen', 4.5], ['Joggen', 8.5], ['Radfahren', 6.5], ['Schwimmen', 6.5],
  ['Krafttraining', 4.5], ['Yoga', 2.8], ['Tanzen', 5], ['Fußball', 7.5], ['Wandern', 5.8], ['Fitnesskurs', 6.5], ['Hausarbeit', 3],
].map(([name, met]) => ({ name, met }));
/** Zusätzlich verbrannt: Der Ruheverbrauch (1 MET) steckt schon im Tagesbedarf. */
export const burned = (met, minutes, kg) => Math.round(((met - 1) * kg * minutes) / 60);

/* ---------- Gewicht ---------- */
/** Letztes Gewicht bis zu diesem Tag; davor das erste bekannte. @param {{ id: string, kg: number }[]} weights  id ist das Datum */
export function weightOn(weights, date) {
  const sorted = [...weights].sort((a, b) => (a.id < b.id ? -1 : 1));
  return (sorted.filter((w) => w.id <= date).pop() || sorted[0])?.kg ?? null;
}
