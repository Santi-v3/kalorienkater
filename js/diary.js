/* Tagebuch: Napf mit dem Rest des Tages, Mahlzeiten, Bewegung. */
import { addDays, dayLabel, esc, icon, chevron, short, today, whole } from './util.js';
import { MACROS, MACRO_NAMES, nutrition, weightOn } from './nutrition.js';
import { amountText } from './foods.js';
import { dayLine, seedOf } from './einstein.js';
import { bowl } from './bowl.js';
import { dayTarget, eatenOn, entriesOn, MEALS, movesOn, state } from './state.js';

const cat = (talking) => `<button class="cat${talking ? ' talking' : ''}" data-act="cat" aria-label="Einstein antippen"><img src="media/einstein-zu.webp" alt="Einstein, der Kater" draggable="false"><img src="media/einstein-auf.webp" alt="" draggable="false"></button>`;

function hero(goal, eaten) {
  const left = goal.kcal - eaten.kcal; const over = left < 0;
  const hour = new Date().getHours(); const now = state.date === today();
  const said = state.said?.date === state.date ? state.said.text : dayLine({ eaten: eaten.kcal, goal: goal.kcal, hour, seed: seedOf(state.date), now });
  const macro = (k) => { const part = Math.min(1, eaten[k] / goal[k]); return `<div class="macro m-${k}"><span>${MACRO_NAMES[k]}</span><i><b style="width:${(part * 100).toFixed(1)}%"></b></i><small>${whole(eaten[k])} / ${whole(goal[k])} g</small></div>`; };
  return `<div class="day-hero">
    <p class="speech" id="speech" role="status">${esc(said)}</p>
    <div class="cat-stage">${cat(false)}${bowl(eaten.kcal / goal.kcal)}</div>
    <p class="hero-amount">${whole(Math.abs(left))}</p>
    <p class="hero-label">${over ? 'kcal über dem Tagesziel' : 'kcal übrig'}</p>
    <p class="hero-sub">${whole(eaten.kcal)} gegessen · Ziel ${whole(goal.base)}${goal.extra ? ` + ${whole(goal.extra)} Bewegung` : ''}</p>
    <div class="macros">${MACROS.map(macro).join('')}</div></div>`;
}
const welcome = () => `<div class="day-hero">
    <p class="speech">${esc(state.backend.name ? `Hallo ${state.backend.name}!` : 'Hallo!')} Ich bin Einstein. Sag mir kurz, was du vorhast, dann fülle ich unseren Napf.</p>
    <div class="cat-stage">${cat(false)}${bowl(0)}</div>
    <button class="btn primary wide" data-act="goal">Ziel einrichten</button></div>`;

const entryCell = (e) => `<button class="cell" data-act="edit-entry" data-id="${esc(e.id)}"><span class="cell-main"><span class="cell-title clamp2">${esc(e.name)}</span><span class="cell-sub">${esc(amountText(e))}${e.brand ? ` · ${esc(e.brand)}` : ''}</span></span><span class="cell-value">${whole(nutrition(e).kcal)}</span></button>`;

function mealSection({ id, label, icon: sign, color }) {
  const list = entriesOn(state.date, id);
  const kcal = list.reduce((s, e) => s + nutrition(e).kcal, 0);
  return `<div class="section meal"><div class="list">
    <div class="cell meal-head"><span class="icon" style="background:${color}">${icon(sign)}</span><span class="cell-main"><span class="cell-title">${label}</span>${list.length ? `<span class="cell-sub">${whole(kcal)} kcal</span>` : ''}</span>
      ${list.length ? `<button class="round-btn plain" data-act="meal-menu" data-meal="${id}" aria-label="${label}: mehr">···</button>` : ''}<button class="round-btn" data-act="add" data-meal="${id}" aria-label="${label} eintragen">${icon('plus')}</button></div>
    ${list.map(entryCell).join('')}</div></div>`;
}
function moveSection() {
  const list = movesOn(state.date);
  return `<div class="section meal"><div class="list">
    <div class="cell meal-head"><span class="icon" style="background:#34c759">${icon('bolt')}</span><span class="cell-main"><span class="cell-title">Bewegung</span>${list.length ? `<span class="cell-sub">${whole(list.reduce((s, m) => s + m.kcal, 0))} kcal zusätzlich</span>` : ''}</span><button class="round-btn" data-act="add-move" aria-label="Bewegung eintragen">${icon('plus')}</button></div>
    ${list.map((m) => `<button class="cell" data-act="remove-move" data-id="${esc(m.id)}"><span class="cell-main"><span class="cell-title">${esc(m.name)}</span>${m.minutes ? `<span class="cell-sub">${whole(m.minutes)} Minuten</span>` : ''}</span><span class="cell-value">+${whole(m.kcal)}</span></button>`).join('')}</div></div>`;
}
export function diaryView() {
  const { date } = state; const goal = dayTarget(date);
  const kg = weightOn(state.weights, date); const measured = state.weights.some((w) => w.id === date);
  return `<div class="day-nav"><button class="nav-btn" data-act="day" data-date="${addDays(date, -1)}" aria-label="Tag davor">${icon('chevronLeft')}</button>
      <label class="day-name"><h2>${dayLabel(date)}</h2><input type="date" id="dayPick" value="${date}" aria-label="Tag wählen"></label>
      <button class="nav-btn" data-act="day" data-date="${addDays(date, 1)}" aria-label="Tag danach">${icon('chevron')}</button></div>
    ${goal ? hero(goal, eatenOn(date)) : welcome()}
    ${MEALS.map(mealSection).join('')}${moveSection()}
    ${kg ? `<div class="section"><div class="list"><button class="cell" data-act="weigh"><span class="icon" style="background:#5ac8fa">${icon('scale')}</span><span class="cell-main"><span class="cell-title">Gewicht</span><span class="cell-sub">${measured ? 'an diesem Tag gewogen' : 'zuletzt bekannt'}</span></span><span class="cell-value">${short(kg)} kg</span>${chevron()}</button></div></div>` : ''}`;
}
