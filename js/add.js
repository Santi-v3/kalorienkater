/* Eintragen: suchen, scannen, Menge wählen, eigene Lebensmittel und Gerichte. */
import { $, chevron, dayLabel, debounce, esc, icon, parseNumber, plain, toInput, whole } from './util.js';
import { BASICS } from './basics.js';
import { doubtful, MACROS, MACRO_NAMES, nutrition, NUTRIENTS } from './nutrition.js';
import { amountText, asDish, asFood, find, kcalOf, keyOf, lastAmount, recent, startAmount } from './foods.js';
import { byCode, byName, cleanCode, validCode } from './products.js';
import { CODE_LINES, quip } from './einstein.js';
import { cameraError, say, scanBody, watch } from './scanner.js';
import { changed, entriesOn, mealLabel, mealNow, MEALS, newId, removeWithUndo, save, state } from './state.js';
import { actionSheet, closeSheet, confirmBox, openSheet, promptBox, sheetOpen, toast } from './ui.js';

/* Wohin gerade eingetragen wird, und die Liste, aus der man auswählt */
const now = { date: '', meal: 'frueh', tab: 'recent', query: '', online: null, busy: false, shown: [], added: 0 };
let food = null;   // gewähltes Lebensmittel
let entry = null;  // vorhandener Eintrag, der geändert wird

const mine = (f) => state.foods.find((x) => keyOf(x) === keyOf(f));

/* ---------- Suchen ---------- */
const TABS = [['recent', 'Zuletzt'], ['fav', 'Favoriten'], ['own', 'Eigene']];
function hits() {
  if (now.query.trim()) return now.online || find(now.query, state.foods, recent(state.entries), BASICS).slice(0, 40);
  if (now.tab === 'fav') return state.foods.filter((f) => f.fav);
  if (now.tab === 'own') return state.foods.filter((f) => f.own !== false);
  return recent(state.entries, 30);
}
const EMPTY = { recent: 'Was du einträgst, steht beim nächsten Mal hier.', fav: 'Tippe bei einem Lebensmittel auf den Stern, dann steht es hier.', own: 'Hier stehen Lebensmittel und Gerichte, die du selbst angelegt hast.' };
function foodCell(f, i) {
  const amount = startAmount(f, f.amount ?? lastAmount(state.entries, f));
  return `<div class="cell food"><button class="pick" data-act="pick-food" data-i="${i}"><span class="cell-main"><span class="cell-title clamp2">${esc(f.name)}</span><span class="cell-sub">${esc(amountText({ ...f, amount }))}${f.brand ? ` · ${esc(f.brand)}` : ''}</span></span><span class="cell-value">${whole(kcalOf(f, amount))}</span></button>
    <button class="round-btn" data-act="quick-food" data-i="${i}" aria-label="${esc(f.name)} sofort eintragen">${icon('plus')}</button></div>`;
}
function results() {
  now.shown = hits();
  const text = now.query.trim();
  const list = now.shown.length ? `<div class="list">${now.shown.map(foodCell).join('')}</div>` : `<p class="section-foot center">${text ? (now.online ? 'Dazu gibt es dort kein Produkt mit Kalorienangabe.' : 'Dazu ist hier nichts gespeichert.') : EMPTY[now.tab]}</p>`;
  const more = text && !now.online ? `<button class="btn wide" data-act="search-online" style="margin-top:12px" ${now.busy ? 'disabled' : ''}>${now.busy ? '<span class="spin"></span> Suche läuft …' : `${icon('search')} In Supermarkt-Produkten suchen`}</button>` : '';
  return `${list}${more}${text && !now.busy ? '<button class="btn plain wide" data-act="new-food" style="margin-top:10px">Selbst anlegen</button>' : ''}`;
}
const showResults = () => { const el = $('#results'); if (el) el.innerHTML = results(); };
const later = debounce(showResults, 120);

export function openAdd({ meal = mealNow(), date = state.date, keep = false } = {}) {
  if (!keep) Object.assign(now, { tab: 'recent', query: '', online: null, busy: false, added: 0 });
  Object.assign(now, { meal, date });
  openSheet({
    id: 'add', title: date === state.date && dayLabel(date) === 'Heute' ? 'Eintragen' : `Eintragen, ${dayLabel(date)}`, left: 'Fertig',
    body: `<div class="seg-wrap"><div class="seg" role="group" aria-label="Mahlzeit">${MEALS.map((m) => `<button data-act="set-meal" data-meal="${m.id}" class="${m.id === meal ? 'on' : ''}">${{ mittag: 'Mittag', abend: 'Abend' }[m.id] || m.label}</button>`).join('')}</div></div>
      <label class="search">${icon('search')}<input id="foodSearch" type="search" enterkeyhint="search" autocomplete="off" placeholder="Essen oder Getränk suchen" aria-label="Essen oder Getränk suchen" value="${esc(now.query)}"></label>
      <div class="actions"><button class="btn" data-act="scan">${icon('barcode')} Barcode</button><button class="btn" data-act="photo">${icon('camera')} Foto</button><button class="btn" data-act="new-food">${icon('plusCircle')} Eigenes</button></div>
      <div class="chips" id="addTabs" ${now.query ? 'hidden' : ''}>${TABS.map(([id, label]) => `<button class="chip ${id === now.tab ? 'on' : ''}" data-act="add-tab" data-tab="${id}">${label}</button>`).join('')}</div>
      <div class="section" id="results">${results()}</div>`,
  });
}
const backToAdd = () => openAdd({ meal: now.meal, date: now.date, keep: true });
const markOn = (el) => el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
export const photoTarget = () => ({ date: now.date, meal: now.meal, back: backToAdd });
export function setMeal(el) { now.meal = el.dataset.meal; markOn(el); }
export function setTab(el) { now.tab = el.dataset.tab; markOn(el); showResults(); }
export async function searchOnline() {
  const text = now.query.trim();
  if (text.length < 2 || now.busy) return;
  now.busy = true; showResults();
  let found = null;
  try { found = await byName(text); } catch (e) { console.error(e); toast(navigator.onLine === false ? 'Keine Internetverbindung.' : 'Die Produktsuche antwortet gerade nicht. Versuche es gleich noch einmal oder scanne den Barcode.'); }
  now.busy = false;
  if (text === now.query.trim()) now.online = found;
  showResults();
}

/* ---------- Menge ---------- */
const typed = () => parseNumber($('#amount')?.value);
const facts = (f, amount) => { const n = nutrition({ ...f, amount }); return `<p class="big-kcal"><b>${whole(n.kcal)}</b> kcal</p><div class="facts">${MACROS.map((k) => `<div class="m-${k}"><b>${f.per[k] == null ? '?' : `${toInput(n[k])} g`}</b><span>${MACRO_NAMES[k]}</span></div>`).join('')}</div>`; };
function quickAmounts(f) {
  if (f.unit === 'Portion') return [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2']];
  const name = f.portionName || 'Portion'; const p = f.portion;
  const list = p ? [[p / 2, `½ ${name}`], [p, `1 ${name}`], [p * 2, `2 ${name === 'Portion' ? 'Portionen' : `× ${name}`}`]] : [[50, `50 ${f.unit}`], [200, `200 ${f.unit}`]];
  return [...list, [100, `100 ${f.unit}`]];
}
function openAmount(f, { amount, existing = null, back = backToAdd } = {}) {
  food = f; entry = existing;
  const start = amount ?? startAmount(f, lastAmount(state.entries, f));
  const fav = mine(f)?.fav;
  openSheet({
    id: 'amount', title: existing ? 'Eintrag' : 'Menge', left: existing ? 'Abbrechen' : 'Zurück', onBack: existing ? undefined : back, right: 'Sichern', rightAct: 'save-amount',
    body: `<div class="food-head"><div><h2>${esc(f.name)}</h2>${f.brand ? `<p class="muted">${esc(f.brand)}</p>` : ''}</div><button class="star ${fav ? 'on' : ''}" data-act="star" aria-pressed="${Boolean(fav)}" aria-label="Favorit">${icon(fav ? 'starFull' : 'star')}</button></div>
      <div class="amount-box"><label><input id="amount" inputmode="decimal" autocomplete="off" value="${toInput(start)}" aria-label="Menge"><span>${f.unit === 'Portion' ? 'Portionen' : f.unit}</span></label></div>
      <div class="chips wrap center-row">${quickAmounts(f).map(([n, label]) => `<button class="chip" data-act="set-amount" data-n="${n}">${esc(label)}</button>`).join('')}</div>
      <div class="section"><div class="list pad" id="facts">${facts(f, start)}</div>
        ${doubtful(f.per) ? '<p class="section-foot warn-foot">Die Werte passen nicht gut zusammen. Vergleiche sie bitte mit der Packung.</p>' : ''}</div>
      ${existing ? `<div class="seg-wrap"><div class="seg" role="group" aria-label="Mahlzeit">${MEALS.map((m) => `<button data-act="set-meal" data-meal="${m.id}" class="${m.id === now.meal ? 'on' : ''}">${{ mittag: 'Mittag', abend: 'Abend' }[m.id] || m.label}</button>`).join('')}</div></div>` : ''}
      <div class="stack-btns"><button class="btn primary wide" data-act="save-amount">${existing ? 'Sichern' : `Zu ${mealLabel(now.meal)}`}</button>
        <button class="btn plain wide" data-act="fix-food">Nährwerte anpassen</button>
        ${existing ? '<button class="btn danger wide" data-act="delete-entry">Eintrag löschen</button>' : ''}</div>`,
  });
}
export const pickFood = (el) => { const f = now.shown[el.dataset.i]; openAmount(asFood(f), { amount: f.amount }); };
export function editEntry(id) {
  const e = state.entries.find((x) => x.id === id);
  if (!e) return;
  Object.assign(now, { meal: e.meal, date: e.date });
  openAmount(asFood(e), { amount: e.amount, existing: e });
}
export function setAmount(n) { $('#amount').value = toInput(Number(n)); refreshFacts(); }
function refreshFacts() { const n = typed(); $('#facts').innerHTML = facts(food, Number.isNaN(n) ? 0 : n); }

async function put(f, amount) {
  const doc = { ...asFood(f), amount, date: now.date, meal: now.meal, createdAt: new Date().toISOString() };
  if (!(await save('entries', newId(), doc))) return false;
  now.added += 1;
  state.said = { date: now.date, text: quip(f.name, state.entries.length) };
  changed();
  return true;
}
export async function quickFood(el) {
  const f = now.shown[el.dataset.i]; const amount = startAmount(f, f.amount ?? lastAmount(state.entries, f));
  el.disabled = true;
  if (await put(f, amount)) toast(`${f.name}: ${amountText({ ...f, amount })} eingetragen`);
  el.disabled = false;
}
export async function saveAmount() {
  const amount = typed(); const limit = food.unit === 'Portion' ? 20 : 5000;
  if (!(amount > 0) || amount > limit) { toast(amount > limit ? 'Diese Menge ist zu groß. Bitte prüfen.' : 'Bitte eine Menge eintragen.'); $('#amount').focus(); return; }
  if (entry) {
    const { id, ...old } = entry;
    if (await save('entries', id, { ...old, ...asFood(food), amount, meal: now.meal })) closeSheet();
    return;
  }
  const { name } = food;
  if (!(await put(food, amount))) return;
  now.query = ''; now.online = null;
  backToAdd(); toast(`${name} eingetragen`);
}
export async function deleteEntry() { const e = entry; closeSheet(); await removeWithUndo('entries', e, 'Eintrag gelöscht'); }

/* ---------- Favoriten und eigene Lebensmittel ---------- */
/** `own: false`: nur gemerkt, nicht selbst angelegt; ohne Stern verschwindet es wieder. */
export async function star(el) {
  const known = mine(food); const fav = !known?.fav;
  const { id = newId(), ...doc } = known || { ...food, own: false };
  if (!(await save('foods', id, { ...doc, fav }))) return;
  el.classList.toggle('on', fav); el.setAttribute('aria-pressed', fav); el.innerHTML = icon(fav ? 'starFull' : 'star');
}
let draft = null;
/** Neues Lebensmittel oder Nährwerte anpassen. @param {object} [f]  Vorlage, z. B. ein Produkt ohne Kalorien */
export function openFood(f = {}, { note = '', back = backToAdd } = {}) {
  const portion = f.unit === 'Portion';
  draft = { code: f.code || '', unit: f.unit || 'g', portion: f.portion ?? null, portionName: f.portionName || '', back };
  const row = (id, label, value, unit) => `<label class="cell field"><span>${label}</span><input id="${id}" inputmode="decimal" autocomplete="off" value="${toInput(value)}" placeholder="0"><span class="muted">${unit}</span></label>`;
  openSheet({
    id: 'edit-food', title: f.name ? 'Nährwerte' : 'Selbst anlegen', left: 'Zurück', onBack: back, right: 'Weiter', rightAct: 'save-food',
    body: `${note ? `<p class="note-bar">${esc(note)}</p>` : ''}
      <div class="section"><div class="list"><label class="cell field"><span>Name</span><input id="fName" maxlength="80" autocomplete="off" value="${esc(f.name || now.query.trim())}" placeholder="z. B. Omas Suppe"></label>
        <label class="cell field"><span>Marke</span><input id="fBrand" maxlength="40" autocomplete="off" value="${esc(f.brand || '')}" placeholder="wenn du magst"></label></div></div>
      <div class="seg-wrap"><div class="seg" role="group" aria-label="Werte gelten für">${[['g', 'je 100 g'], ['ml', 'je 100 ml'], ['Portion', 'je Portion']].map(([u, l]) => `<button data-act="food-unit" data-unit="${u}" class="${u === draft.unit ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="section"><div class="list">${row('f-kcal', 'Kalorien', f.per?.kcal, 'kcal')}${MACROS.map((k) => row(`f-${k}`, MACRO_NAMES[k], f.per?.[k], 'g')).join('')}</div>
        <p class="section-foot">Auf der Packung steht das in der Nährwerttabelle. Kalorien reichen, der Rest ist freiwillig.</p></div>
      <div class="section" id="portionRow" ${portion ? 'hidden' : ''}><div class="list">${row('fPortion', 'Eine Portion', portion ? null : f.portion, 'g / ml')}</div></div>
      <div class="stack-btns"><button class="btn primary wide" data-act="save-food">Weiter zur Menge</button></div>`,
  });
}
export function foodUnit(el) { draft.unit = el.dataset.unit; markOn(el); $('#portionRow').hidden = draft.unit === 'Portion'; }
export async function saveFood() {
  const name = $('#fName').value.trim(); const base = draft.unit === 'Portion' ? 1 : 100;
  const per = Object.fromEntries(NUTRIENTS.map((k) => { const raw = $(`#f-${k}`).value.trim(); return [k, raw ? parseNumber(raw) : null]; }));
  const wrong = (text, id) => { toast(text); $(id).focus(); };
  if (!name) { wrong('Bitte einen Namen eintragen.', '#fName'); return; }
  if (per.kcal == null || Number.isNaN(per.kcal)) { wrong('Bitte die Kalorien eintragen.', '#f-kcal'); return; }
  const bad = NUTRIENTS.find((k) => Number.isNaN(per[k]) || per[k] > (base === 1 ? 6000 : k === 'kcal' ? 950 : 100));
  if (bad) { wrong(`Dieser Wert kann nicht stimmen: ${bad === 'kcal' ? 'Kalorien' : MACRO_NAMES[bad]}.`, `#f-${bad}`); return; }
  if (base === 100 && doubtful(per) && !(await confirmBox('Stimmen die Werte?', 'Kalorien und Nährwerte passen nicht gut zusammen.', 'Trotzdem weiter'))) return;
  const p = parseNumber($('#fPortion').value);
  const f = { name, brand: $('#fBrand').value.trim(), code: draft.code, unit: draft.unit, base, portion: base === 1 ? 1 : p > 0 && p <= 5000 ? p : null, portionName: base === 1 ? '' : draft.portionName, per };
  const known = mine(f); const { id = newId(), ...old } = known || {};
  if (!(await save('foods', id, { ...old, ...f, own: true }))) return;
  now.query = ''; now.online = null;
  openAmount(f, draft.existing ? { amount: draft.amount, existing: draft.existing } : { amount: draft.amount });
}
/** Aus der Mengen-Ansicht. Frühere Einträge behalten ihre Werte. */
export function fixFood() {
  const f = food; const e = entry; const amount = typed();
  openFood(f, { back: () => openAmount(f, e ? { amount, existing: e } : { amount }) });
  Object.assign(draft, { existing: e, amount: amount > 0 ? amount : undefined });
}

/* ---------- Barcode ---------- */
let stopCamera = null;
export async function openScan({ meal = mealNow(), date = state.date } = {}) {
  if (!sheetOpen()) Object.assign(now, { meal, date, tab: 'recent', query: '', online: null, added: 0 });
  let busy = false; let closed = false;
  const lookup = async (code) => {
    if (busy) return;
    busy = true; say('Gefunden! Ich schaue nach, was das ist …');
    try { await openCode(code, () => closed); } catch (e) {
      console.error(e); busy = false;
      if (!closed) say(navigator.onLine === false ? 'Kein Internet. Versuche es später oder lege es selbst an.' : 'Die Produktliste antwortet gerade nicht. Versuche es gleich noch einmal.');
    }
  };
  const el = openSheet({ id: 'scan', title: 'Barcode', left: 'Zurück', onBack: backToAdd, body: scanBody(CODE_LINES[state.entries.length % 2]), onClose: () => { closed = true; stopCamera?.(); stopCamera = null; } });
  $('#codeForm', el).onsubmit = (e) => {
    e.preventDefault();
    const code = cleanCode($('#codeInput').value);
    if (validCode(code)) lookup(code); else say('Diese Nummer stimmt noch nicht. Es sind 8 oder 13 Ziffern.');
  };
  try {
    const stop = await watch($('#scanVideo', el), lookup);
    if (closed) stop(); else stopCamera = stop;
  } catch (e) { console.error(e); if (!closed) { $('.scan-box', el)?.classList.add('off'); say(cameraError(e)); } }
}
async function openCode(code, closed) {
  const own = state.foods.find((f) => f.code === code) || recent(state.entries, Infinity).find((f) => f.code === code);
  if (own) { openAmount(asFood(own)); return; }
  const f = await byCode(code);
  if (closed()) return;
  if (!f) openFood({ code }, { note: 'Dieses Produkt kennt die Liste noch nicht. Tippe es einmal von der Packung ab, dann findet es der Barcode nächstes Mal.' });
  else if (f.per.kcal == null) openFood(f, { note: 'Zu diesem Produkt fehlen die Kalorien. Tippe sie einmal von der Packung ab.' });
  else openAmount(asFood(f));
}

/* ---------- Ganze Mahlzeit ---------- */
export async function mealMenu(meal) {
  const { date } = state; const list = entriesOn(date, meal);
  const choice = await actionSheet(mealLabel(meal), [{ label: 'Als Gericht speichern', value: 'dish' }, { label: 'Auf einen anderen Tag kopieren', value: 'copy' }]);
  if (choice === 'dish') {
    const name = await promptBox('Als Gericht speichern', list.length === 1 ? list[0].name : '', 'Sichern', 'Name', 'Alles aus dieser Mahlzeit zusammen ist dann eine Portion.');
    if (!name) return;
    if (state.foods.some((f) => plain(f.name) === plain(name) && f.unit === 'Portion') && !(await confirmBox('Gibt es schon', `„${name}“ ersetzen?`, 'Ersetzen'))) return;
    const f = { ...asDish(name.slice(0, 80), list), own: true }; const { id = newId(), fav = false } = mine(f) || {};
    if (await save('foods', id, { ...f, fav })) toast('Gespeichert. Du findest es unter „Eigene“.');
  } else if (choice === 'copy') openCopy(list, meal);
}
function openCopy(list, meal) {
  openSheet({
    id: 'copy', title: 'Kopieren', left: 'Abbrechen', right: 'Kopieren', rightAct: 'copy-meal',
    body: `<div class="section"><div class="list"><label class="cell field"><span>Tag</span><input type="date" id="copyDate" value="${dayLabel(state.date) === 'Heute' ? '' : new Date().toLocaleDateString('sv')}"></label></div><p class="section-foot">${list.length === 1 ? 'Ein Eintrag wird' : `${list.length} Einträge werden`} als ${mealLabel(meal)} eingetragen.</p></div>`,
  }).dataset.meal = meal;
}
export async function copyMeal() {
  const date = $('#copyDate').value; const { meal } = $('#sheet').dataset;
  if (!date) { toast('Bitte einen Tag wählen.'); return; }
  let n = 0;
  for (const { id: _id, ...e } of entriesOn(state.date, meal)) { if (!(await save('entries', newId(), { ...e, date, createdAt: new Date().toISOString() }))) return; n += 1; }
  closeSheet(); toast(`${n === 1 ? 'Ein Eintrag' : `${n} Einträge`} kopiert: ${dayLabel(date)}`);
}

/* ---------- Eigene Lebensmittel verwalten (Einstellungen) ---------- */
export function openMine() {
  openSheet({
    id: 'mine', title: 'Eigene Lebensmittel', left: 'Fertig',
    body: () => { const list = [...state.foods].sort((a, b) => a.name.localeCompare(b.name, 'de')); return list.length ? `<div class="section"><div class="list">${list.map((f) => `<button class="cell" data-act="mine-menu" data-id="${esc(f.id)}"><span class="cell-main"><span class="cell-title clamp2">${esc(f.name)}</span><span class="cell-sub">${whole(f.per.kcal)} kcal je ${f.base === 1 ? 'Portion' : `100 ${f.unit}`}${f.fav ? ' · Favorit' : ''}</span></span>${chevron()}</button>`).join('')}</div><p class="section-foot">Bereits Eingetragenes bleibt, wie es ist, wenn du hier etwas löschst.</p></div>` : `<p class="section-foot center">${EMPTY.own}</p>`; },
  });
}
export async function mineMenu(id) {
  const f = state.foods.find((x) => x.id === id);
  const choice = await actionSheet(f.name, [{ label: f.fav ? 'Aus Favoriten nehmen' : 'Zu Favoriten', value: 'fav' }, { label: 'Löschen', value: 'delete', danger: true }]);
  if (choice === 'fav') { const { id: _id, ...doc } = f; await save('foods', id, { ...doc, fav: !f.fav }); } else if (choice === 'delete') await removeWithUndo('foods', f, 'Gelöscht');
}

$('#sheet').addEventListener('input', (e) => {
  if (e.target.id === 'foodSearch') { now.query = e.target.value; now.online = null; $('#addTabs').hidden = Boolean(now.query.trim()); later(); }
  if (e.target.id === 'amount') refreshFacts();
});
$('#sheet').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'foodSearch') { e.preventDefault(); if (hits().length) e.target.blur(); else searchOnline(); }
  if (e.target.id === 'amount') { e.preventDefault(); saveAmount(); }
});
