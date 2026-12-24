/* Ziel einrichten, Gewicht und Bewegung eintragen. */
import { $, esc, parseNumber, short, toInput, today, whole, dayLabel } from './util.js';
import { ACTIVITIES, ageOn, burned, GOALS, MACROS, MACRO_NAMES, NOTES, PACES, SPORTS, target, weightOn } from './nutrition.js';
import { newId, removeWithUndo, save, state } from './state.js';
import { closeSheet, confirmBox, openSheet, toast } from './ui.js';

let p = null; // Angaben, während das Fenster offen ist
const SEX = [['w', 'Frau'], ['m', 'Mann'], ['x', 'Keine Angabe']];
const seg = (key, options, label) => `<div class="seg" role="group" aria-label="${label}">${options.map(([v, l]) => `<button data-act="goal-set" data-key="${key}" data-value="${v}" class="${p[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;

/** Prüft die Angaben. @returns {string} Fehler oder '' */
function problem() {
  if (!/^\d{4}-\d\d-\d\d$/.test(p.birth) || p.birth > today()) return 'Bitte dein Geburtsdatum eintragen.';
  const age = ageOn(p.birth, today());
  if (age < 14 || age > 110) return age < 14 ? 'Der Kalorienkater ist erst ab 14 Jahren gedacht.' : 'Bitte das Geburtsdatum prüfen.';
  if (!(p.height >= 120 && p.height <= 230)) return 'Bitte deine Größe in cm eintragen, zum Beispiel 172.';
  if (!(p.kg >= 30 && p.kg <= 300)) return 'Bitte dein Gewicht in kg eintragen, zum Beispiel 70,5.';
  return '';
}
function result() {
  if (problem()) return `<p class="section-foot center">${problem()}</p>`;
  const t = target(p, p.kg, today());
  return `<div class="list pad"><p class="big-kcal"><b>${whole(t.kcal)}</b> kcal am Tag</p><div class="facts">${MACROS.map((k) => `<div class="m-${k}"><b>${whole(t[k])} g</b><span>${MACRO_NAMES[k]}</span></div>`).join('')}</div></div>
    <p class="section-foot">${t.note ? `${NOTES[t.note]} ` : ''}Geschätzter Verbrauch: ${whole(t.need)} kcal.</p>`;
}
function body() {
  const paces = PACES[p.goal];
  return `<div class="section"><div class="section-head"><h2>Was hast du vor?</h2></div>${seg('goal', Object.entries(GOALS), 'Ziel')}
      ${paces ? `<div style="margin-top:10px">${seg('pace', paces.map((x) => [x.id, `${x.label}, ${String(x.kg).replace('.', ',')} kg`]), 'Tempo in Kilo je Woche')}</div><p class="section-foot">Ungefähre Veränderung in einer Woche.</p>` : ''}</div>
    <div class="section"><div class="section-head"><h2>Über dich</h2></div>${seg('sex', SEX, 'Geschlecht für die Berechnung')}
      <div class="list" style="margin-top:10px"><label class="cell field"><span>Geburtsdatum</span><input type="date" id="g-birth" value="${esc(p.birth)}" max="${today()}"></label>
        <label class="cell field"><span>Größe</span><input id="g-height" inputmode="decimal" autocomplete="off" value="${toInput(p.height)}" placeholder="172"><span class="muted">cm</span></label>
        <label class="cell field"><span>Gewicht</span><input id="g-kg" inputmode="decimal" autocomplete="off" value="${toInput(p.kg)}" placeholder="70,5"><span class="muted">kg</span></label></div></div>
    <div class="section"><div class="section-head"><h2>Dein Alltag</h2></div><div class="list">${ACTIVITIES.map((a) => `<button class="cell ${p.activity === a.id ? 'on' : ''}" data-act="goal-set" data-key="activity" data-value="${a.id}" aria-pressed="${p.activity === a.id}"><span class="cell-main"><span class="cell-title">${a.label}</span><span class="cell-sub">${a.hint}</span></span><span class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.500l5 5L20 6.500"/></svg></span></button>`).join('')}</div><p class="section-foot">Ohne Sport. Den trägst du im Tagebuch ein.</p></div>
    <div class="section"><div class="section-head"><h2>Dein Tagesziel</h2></div><div id="goalResult">${result()}</div>
      <div class="list" style="margin-top:12px"><label class="cell field"><span>Eigenes Ziel</span><input id="g-custom" inputmode="numeric" autocomplete="off" value="${toInput(p.custom)}" placeholder="automatisch"><span class="muted">kcal</span></label></div>
      <p class="section-foot">Alles hier sind Schätzungen, kein ärztlicher Rat. In Schwangerschaft und Stillzeit, bei Krankheit oder wenn Essen dich belastet, sprich bitte zuerst mit einer Ärztin oder einem Arzt.</p></div>
    <div class="stack-btns"><button class="btn primary wide" data-act="save-goal">Sichern</button></div>`;
}
export function openGoal() {
  p = { sex: 'x', birth: '', height: null, activity: 'leicht', goal: 'halten', pace: 'normal', custom: null, ...state.profile, kg: weightOn(state.weights, today()) };
  openSheet({ id: 'edit-goal', title: 'Dein Ziel', left: 'Abbrechen', right: 'Sichern', rightAct: 'save-goal', body: body() });
}
export function setGoal(el) {
  p[el.dataset.key] = el.dataset.value;
  const root = $('#sheetBody'); const top = root.scrollTop;
  root.innerHTML = body(); root.scrollTop = top;
}
$('#sheet').addEventListener('input', (e) => {
  const key = /^g-(\w+)$/.exec(e.target.id)?.[1];
  if (!key) return;
  const n = parseNumber(e.target.value);
  p[key] = key === 'birth' ? e.target.value : Number.isNaN(n) ? null : n;
  $('#goalResult').innerHTML = result();
});
export async function saveGoal() {
  const wrong = problem();
  if (wrong) { toast(wrong); return; }
  const { kg, id: _id, ...profile } = p;
  const old = weightOn(state.weights, today());
  if (kg !== old && !(await save('weights', today(), { kg }))) return;
  if (await save('profile', 'ich', profile)) closeSheet();
}

/* ---------- Gewicht ---------- */
export function openWeigh(date = state.date) {
  const known = state.weights.find((w) => w.id === date);
  openSheet({
    id: 'weigh', title: `Gewicht, ${dayLabel(date)}`, left: 'Abbrechen', right: 'Sichern', rightAct: 'save-weight',
    body: `<div class="amount-box"><label><input id="weight" inputmode="decimal" autocomplete="off" value="${toInput(known?.kg ?? weightOn(state.weights, date))}" aria-label="Gewicht in Kilogramm"><span>kg</span></label></div>
      <p class="section-foot center" style="margin-bottom:20px">Von Tag zu Tag schwankt es ganz normal um ein bis zwei Kilo. Wichtig ist die Linie über Wochen.</p>
      <div class="stack-btns"><button class="btn primary wide" data-act="save-weight">Sichern</button>${known && state.weights.length > 1 ? '<button class="btn danger wide" data-act="delete-weight">Löschen</button>' : ''}</div>`,
  }).dataset.date = date;
}
export async function saveWeight() {
  const kg = parseNumber($('#weight').value); const { date } = $('#sheet').dataset;
  if (!(kg >= 30 && kg <= 300)) { toast('Bitte ein Gewicht in kg eintragen, zum Beispiel 70,5.'); return; }
  const before = weightOn(state.weights, date);
  if (before && Math.abs(kg - before) > 8 && !(await confirmBox('Stimmt das?', `Zuletzt waren es ${short(before)} kg.`, 'Ja, sichern'))) return;
  if (await save('weights', date, { kg: Math.round(kg * 10) / 10 })) { closeSheet(); toast('Gewicht gesichert'); }
}
export async function deleteWeight() { const w = state.weights.find((x) => x.id === $('#sheet').dataset.date); closeSheet(); await removeWithUndo('weights', w, 'Gewicht gelöscht'); }

/* ---------- Bewegung ---------- */
let sport = null;
export function openMove() {
  sport = SPORTS[0];
  openSheet({
    id: 'move', title: 'Bewegung', left: 'Abbrechen', right: 'Sichern', rightAct: 'save-move',
    body: `<div class="chips wrap">${SPORTS.map((s, i) => `<button class="chip ${i ? '' : 'on'}" data-act="set-sport" data-i="${i}">${s.name}</button>`).join('')}</div>
      <div class="section"><div class="list"><label class="cell field"><span>Dauer</span><input id="mMin" inputmode="numeric" autocomplete="off" value="30"><span class="muted">Minuten</span></label>
        <label class="cell field"><span>Verbrauch</span><input id="mKcal" inputmode="numeric" autocomplete="off"><span class="muted">kcal</span></label></div>
        <p class="section-foot">Geschätzt nach Gewicht und Dauer. Kennt deine Uhr den Wert genauer, trag ihn einfach ein.</p></div>
      <div class="stack-btns"><button class="btn primary wide" data-act="save-move">Sichern</button></div>`,
  });
  estimate();
}
const estimate = () => { const min = parseNumber($('#mMin').value); $('#mKcal').value = min > 0 ? burned(sport.met, Math.min(min, 1440), weightOn(state.weights, state.date) || 70) : ''; };
$('#sheet').addEventListener('input', (e) => { if (e.target.id === 'mMin') estimate(); });
export function setSport(el) { sport = SPORTS[el.dataset.i]; el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el)); estimate(); }
export async function saveMove() {
  const kcal = parseNumber($('#mKcal').value); const minutes = parseNumber($('#mMin').value);
  if (!(kcal > 0 && kcal <= 5000)) { toast('Bitte den Verbrauch prüfen.'); return; }
  if (await save('moves', newId(), { name: sport.name, minutes: minutes > 0 ? Math.round(minutes) : null, kcal: Math.round(kcal), date: state.date, createdAt: new Date().toISOString() })) { closeSheet(); toast(`${sport.name} eingetragen`); }
}
export async function removeMove(id) {
  const m = state.moves.find((x) => x.id === id);
  if (m && await confirmBox(`${m.name} löschen?`, '', 'Löschen', true)) await removeWithUndo('moves', m, 'Gelöscht');
}
