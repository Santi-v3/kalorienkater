/* Verlauf: Kalorien der Woche und Gewichtskurve. */
import { addDays, dayLabel, esc, icon, chevron, short, shortDate, today, weekday, whole } from './util.js';
import { MACROS, MACRO_NAMES } from './nutrition.js';
import { dayTarget, eatenOn, entriesOn, lastDays, state } from './state.js';

const view = { end: '', pick: '', range: 90, weight: '' };
export const setHistory = (fields) => Object.assign(view, fields);
const RANGES = [[30, '1 Monat'], [90, '3 Monate'], [365, '1 Jahr']];

function week() {
  const end = view.end || today();
  const days = lastDays(end, 7).map((date) => ({ date, eaten: eatenOn(date), goal: dayTarget(date)?.kcal || 0, any: entriesOn(date).length > 0 }));
  const top = Math.max(1000, ...days.map((d) => Math.max(d.eaten.kcal, d.goal))) * 1.08;
  const used = days.filter((d) => d.any); const n = used.length;
  const mean = (f) => (n ? used.reduce((s, d) => s + f(d), 0) / n : 0);
  const picked = days.find((d) => d.date === view.pick);
  const label = picked ? `${dayLabel(picked.date)}: ${picked.any ? `${whole(picked.eaten.kcal)} von ${whole(picked.goal)} kcal` : 'nichts eingetragen'}` : 'Tippe auf einen Tag.';
  return `<div class="section"><div class="section-head"><h2>Kalorien</h2></div>
    <div class="chart"><div class="chart-nav"><button class="nav-btn" data-act="week" data-end="${addDays(end, -7)}" aria-label="Woche davor">${icon('chevronLeft')}</button><b>${shortDate(days[0].date)} – ${shortDate(end)}</b><button class="nav-btn" data-act="week" data-end="${addDays(end, 7)}" aria-label="Woche danach" ${end >= today() ? 'disabled' : ''}>${icon('chevron')}</button></div>
      <div class="bars">${days.map((d) => `<button class="bar ${d.date === view.pick ? 'on' : ''}" data-act="bar" data-date="${d.date}" aria-label="${dayLabel(d.date)}: ${whole(d.eaten.kcal)} kcal${d.goal ? `, Ziel ${whole(d.goal)}` : ''}"><span class="plot">${d.goal ? `<u style="bottom:${((d.goal / top) * 100).toFixed(1)}%"></u>` : ''}<i style="height:${((d.eaten.kcal / top) * 100).toFixed(1)}%"></i></span><small>${weekday(d.date)}</small></button>`).join('')}</div>
      <p class="chart-foot"><span class="dash" aria-hidden="true"></span> Tagesziel</p>
      <p class="chart-pick" role="status">${label}${picked ? ` <button class="link" data-act="open-day" data-date="${picked.date}">Ansehen</button>` : ''}</p></div>
    <div class="list" style="margin-top:12px"><div class="cell"><span class="cell-main"><span class="cell-title">Durchschnitt am Tag</span><span class="cell-sub">${n ? `aus ${n === 1 ? 'einem Tag' : `${n} Tagen`} mit Einträgen` : 'noch keine Einträge'}</span></span><span class="cell-value">${whole(mean((d) => d.eaten.kcal))} kcal</span></div>
      ${n ? MACROS.map((k) => `<div class="cell"><span class="dot m-${k}"></span><span class="cell-main"><span class="cell-title">${MACRO_NAMES[k]}</span></span><span class="cell-value">${whole(mean((d) => d.eaten[k]))} g</span></div>`).join('') : ''}</div></div>`;
}

function weight() {
  const from = addDays(today(), -view.range);
  const all = [...state.weights].sort((a, b) => (a.id < b.id ? -1 : 1)); const list = all.filter((w) => w.id >= from && w.id <= today());
  const head = `<div class="section-head"><h2>Gewicht</h2><button class="link" data-act="weigh-today">Eintragen</button></div>`;
  const seg = `<div class="seg" role="group" aria-label="Zeitraum" style="margin-bottom:14px">${RANGES.map(([d, l]) => `<button data-act="range" data-days="${d}" class="${d === view.range ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (list.length < 2) return `<div class="section">${head}<div class="chart">${all.length > 1 ? seg : ''}<p class="section-foot center">${all.length ? 'Ab zwei Einträgen erscheint hier deine Kurve.' : 'Noch kein Gewicht eingetragen.'}</p></div></div>`;
  const W = 320; const H = 150; const L = 34; const day = (iso) => Date.parse(`${iso}T12:00:00Z`) / 864e5;
  const x0 = day(list[0].id); const x1 = day(list.at(-1).id); const kgs = list.map((w) => w.kg);
  const span = Math.max(3, Math.max(...kgs) - Math.min(...kgs)); const mid = (Math.max(...kgs) + Math.min(...kgs)) / 2; // mindestens 3 kg, sonst sehen kleine Schwankungen groß aus
  const low = mid - span * 0.6; const high = mid + span * 0.6;
  const x = (w) => L + 6 + ((day(w.id) - x0) / (x1 - x0)) * (W - L - 14); const y = (kg) => 8 + ((high - kg) / (high - low)) * (H - 16);
  const step = span > 12 ? 5 : span > 5 ? 2 : 1; const lines = [];
  for (let k = Math.ceil(low / step) * step; k <= high; k += step) lines.push(k);
  const picked = list.find((w) => w.id === view.weight) || list.at(-1);
  return `<div class="section">${head}<div class="chart">${seg}
    <p class="chart-pick top" role="status"><b>${short(picked.kg)} kg</b> ${dayLabel(picked.id)}</p>
    <svg class="weight" id="weightChart" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Gewicht von ${short(list[0].kg)} kg am ${shortDate(list[0].id)} bis ${short(list.at(-1).kg)} kg am ${shortDate(list.at(-1).id)}">
      ${lines.map((k) => `<line x1="${L}" x2="${W}" y1="${y(k).toFixed(1)}" y2="${y(k).toFixed(1)}" class="grid"/><text x="${L - 6}" y="${(y(k) + 3.5).toFixed(1)}" text-anchor="end">${k}</text>`).join('')}
      <polyline points="${list.map((w) => `${x(w).toFixed(1)},${y(w.kg).toFixed(1)}`).join(' ')}"/>
      <circle cx="${x(picked).toFixed(1)}" cy="${y(picked.kg).toFixed(1)}" r="4.500"/>
      ${list.map((w) => `<rect class="hit" data-act="pick-weight" data-date="${esc(w.id)}" x="${(x(w) - 9).toFixed(1)}" y="0" width="18" height="${H}"/>`).join('')}
      <text x="${L}" y="${H + 14}">${shortDate(list[0].id)}</text><text x="${W}" y="${H + 14}" text-anchor="end">${shortDate(list.at(-1).id)}</text></svg></div>
    <div class="list" style="margin-top:12px"><button class="cell" data-act="edit-weight" data-date="${esc(picked.id)}"><span class="cell-main"><span class="cell-title">${dayLabel(picked.id)} ändern</span></span><span class="cell-value">${short(picked.kg)} kg</span>${chevron()}</button></div></div>`;
}
export const historyView = () => `<h2 class="large-title">Verlauf</h2><div class="two-col">${week()}${weight()}</div>`;
