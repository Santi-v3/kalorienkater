/* Start, Ansichten wechseln, Aktionen verteilen. */
import { init } from './backend.js';
import { $, $$, addDays, store, today, uid, whole } from './util.js';
import { COLLECTIONS } from './store.js';
import { changed, dayTarget, eatenOn, errorText, onChange, state } from './state.js';
import { diaryView } from './diary.js';
import { historyView, setHistory } from './history.js';
import { openData, openInstall, setTheme, settingsView } from './settings.js';
import * as add from './add.js';
import * as goal from './goal.js';
import * as snap from './snap.js';
import { answerReport, openAdmin, refreshAdmin, resetPassword } from './admin.js';
import { loadReports, openReport, sendReport, setKind } from './report.js';
import { bowl } from './bowl.js';
import { helloLine, quip, seedOf, stage } from './einstein.js';
import { greet, rememberName } from './greeting.js';
import { meow, soundOn } from './sound.js';
import { reset, slideOut, swipe } from './swipe.js';
import { confirmBox, promptBox, refreshSheet, sheetOpen, toast } from './ui.js';

const VIEWS = { tagebuch: ['Tagebuch', diaryView], verlauf: ['Verlauf', historyView], einstellungen: ['Einstellungen', settingsView] };

/* ---------- Zeichnen ---------- */
const drawn = {};
function draw() {
  if (state.loaded.size < COLLECTIONS.length) return; // sonst blitzt „Ziel einrichten“ auf
  const [title, render] = VIEWS[state.view];
  $$('.tab').forEach((t) => { const on = t.dataset.view === state.view; t.classList.toggle('on', on); if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  $$('.view').forEach((s) => s.classList.toggle('on', s.id === `v-${state.view}`));
  $('#navTitle').textContent = title;
  for (const id of ['#navScan', '#navAdd']) $(id).hidden = state.view !== 'tagebuch';
  const html = render();
  if (drawn[state.view] !== html) { drawn[state.view] = html; $(`#v-${state.view}`).innerHTML = html; }
  refreshSheet();
}
onChange(draw);
onChange(celebrate);
function route() {
  const h = location.hash.slice(1);
  state.view = VIEWS[h] ? h : 'tagebuch';
  draw(); window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
addEventListener('scroll', () => $('#nav').classList.toggle('compact', scrollY > 24), { passive: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') document.documentElement.classList.add('keys'); });
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'));

function goDay(date) { if (!date) return; state.date = date; state.said = null; changed(); }
const diary = $('#v-tagebuch');
swipe(diary, { ready: () => state.date <= today(), right: async () => { await slideOut(diary, 'right'); goDay(addDays(state.date, -1)); draw(); reset(diary); } });

/* ---------- Einstein ---------- */
function speak(loud) {
  const cat = $('.cat', diary);
  if (!cat) return;
  cat.classList.add('talking'); setTimeout(() => cat.classList.remove('talking'), 700);
  if (loud && soundOn()) meow();
}
let taps = 0;
function pet() { taps += 1; const el = $('#speech', diary); if (el) el.textContent = quip(uid(), taps + new Date().getMinutes()); speak(true); }

/** Einmal am Tag, wenn das Ziel erreicht wird, solange man zusieht. */
let before = '';
function celebrate() {
  if (state.loaded.size < COLLECTIONS.length) return;
  const date = today(); const t = dayTarget(date);
  const at = t ? stage(eatenOn(date).kcal, t.kcal) : '';
  const reached = at === 'geschafft' && before === 'unterwegs' && store.get('kk-gefeiert') !== date;
  before = at;
  if (!reached) return;
  store.set('kk-gefeiert', date);
  state.said = null; changed();
  setTimeout(party, 400); // erst wechselt noch das Fenster nach dem Sichern
}
function party() {
  const el = document.createElement('div');
  el.className = 'party'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<img src="media/einstein-auf.webp" alt="">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${((i * 13) % 20) / 25}s;--turn:${(i * 71) % 360}deg"></i>`).join('')}<b>Napf voll!</b>`;
  (document.querySelector('dialog.sheet[open]') || document.body).append(el);
  if (soundOn()) meow();
  setTimeout(() => el.remove(), 2800);
}

/* ---------- Konto ---------- */
async function logout() {
  if (!(await confirmBox('Abmelden?', 'Deine Daten bleiben gespeichert. Du kannst dich jederzeit wieder anmelden.', 'Abmelden'))) return;
  const data = state.backend.store;
  if (data.pendingCount) await data.load();
  if (data.pendingCount && !(await confirmBox('Noch nicht alles gesichert', 'Einige Änderungen warten auf Internet. Beim Abmelden gehen sie verloren.', 'Trotzdem abmelden', true))) return;
  rememberName('');
  state.backend.signOut();
}
async function deleteAccount() {
  const word = await promptBox('Konto löschen?', '', 'Löschen', 'LÖSCHEN', 'Dein Konto und alle Einträge werden sofort und für immer gelöscht. Tippe LÖSCHEN ein, um das zu bestätigen.');
  if (word === null) return;
  if (word.toUpperCase() !== 'LÖSCHEN') { toast('Nichts gelöscht.'); return; }
  try { await state.backend.deleteAccount(); rememberName(''); } catch (e) { toast(errorText(e)); }
}

/* ---------- Aktionen (data-act="…") ---------- */
const actions = {
  day: (el) => goDay(el.dataset.date),
  'open-day': (el) => { goDay(el.dataset.date); location.hash = '#tagebuch'; },
  cat: pet,
  add: (el) => add.openAdd({ meal: el.dataset.meal }),
  scan: () => add.openScan(),
  'set-meal': add.setMeal, 'add-tab': add.setTab, 'search-online': add.searchOnline, 'pick-food': add.pickFood, 'quick-food': add.quickFood,
  'new-food': () => add.openFood(), 'food-unit': add.foodUnit, 'save-food': add.saveFood, 'fix-food': add.fixFood, star: add.star,
  'set-amount': (el) => add.setAmount(el.dataset.n), 'save-amount': add.saveAmount, 'edit-entry': (el) => add.editEntry(el.dataset.id), 'delete-entry': add.deleteEntry,
  photo: () => snap.startPhoto(add.photoTarget()), 'photo-ok': snap.photoOk, 'photo-again': snap.photoAgain, 'photo-toggle': snap.togglePart, 'save-photo': snap.savePhoto,
  'meal-menu': (el) => add.mealMenu(el.dataset.meal), 'copy-meal': add.copyMeal, mine: add.openMine, 'mine-menu': (el) => add.mineMenu(el.dataset.id),
  goal: goal.openGoal, 'goal-set': goal.setGoal, 'save-goal': goal.saveGoal,
  weigh: () => goal.openWeigh(), 'weigh-today': () => goal.openWeigh(today()), 'edit-weight': (el) => goal.openWeigh(el.dataset.date), 'save-weight': goal.saveWeight, 'delete-weight': goal.deleteWeight,
  'add-move': goal.openMove, 'set-sport': goal.setSport, 'save-move': goal.saveMove, 'remove-move': (el) => goal.removeMove(el.dataset.id),
  week: (el) => { setHistory({ end: el.dataset.end, pick: '' }); draw(); }, bar: (el) => { setHistory({ pick: el.dataset.date }); draw(); },
  range: (el) => { setHistory({ range: Number(el.dataset.days), weight: '' }); draw(); }, 'pick-weight': (el) => { setHistory({ weight: el.dataset.date }); draw(); },
  theme: (el) => { setTheme(el.dataset.theme); draw(); }, install: openInstall, data: openData, admin: openAdmin, 'admin-refresh': refreshAdmin, 'admin-reset': (el) => resetPassword(el.dataset.i), 'admin-report': (el) => answerReport(el.dataset.id),
  report: openReport, 'report-kind': setKind, 'send-report': sendReport, logout, 'delete-account': deleteAccount,
};
const SLOW = new Set(['save-food', 'save-amount', 'save-goal', 'save-weight', 'save-move', 'copy-meal', 'save-photo', 'send-report']);
let working = false; // ein doppelter Tipp soll nichts doppelt eintragen
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  const act = el && actions[el.dataset.act];
  if (!act || el.disabled) return;
  if (!SLOW.has(el.dataset.act)) { act(el); return; }
  if (working) return;
  working = true;
  try { await act(el); } finally { working = false; }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'dayPick') goDay(e.target.value);
  if (e.target.id === 'sound') store.set('kk-ton', e.target.checked ? 'an' : 'aus');
  if (e.target.id === 'hallo') store.set('kk-hallo', e.target.checked ? 'an' : 'aus');
});

/* ---------- Start ---------- */
window.kkAlive = true; // alle Module geladen, siehe Rettungsschirm in index.html
let shownOn = today();
document.addEventListener('visibilitychange', () => { // blieb die App über Nacht offen, den neuen Tag zeigen
  if (document.visibilityState !== 'visible' || today() === shownOn) return;
  if (state.date === shownOn && !sheetOpen()) goDay(today());
  shownOn = today(); changed();
});
/** Was Einstein beim Öffnen erzählt: der Napf von heute. Über dem Ziel steht nur, was gegessen wurde. */
greet(() => {
  if (state.loaded.size < COLLECTIONS.length) return null;
  const date = today(); const goal = dayTarget(date); const { kcal } = eatenOn(date); const left = goal ? goal.kcal - kcal : 0;
  const text = !goal ? '<p class="hello-since">Richte gleich dein Ziel ein, dann füllen wir den Napf.</p>'
    : `<p class="hero-amount">${whole(left > 0 ? left : kcal)}</p><p class="hero-label">${left > 0 ? 'kcal passen heute noch in den Napf' : 'kcal heute gegessen'}</p>${left > 0 && kcal ? `<p class="hero-sub">${whole(kcal)} sind schon drin</p>` : ''}`;
  return { bowl: bowl(goal ? kcal / goal.kcal : 0, 'hallo'), html: text, line: helloLine({ eaten: kcal, goal: goal?.kcal || 0, hour: new Date().getHours(), seed: seedOf(date) + new Date().getHours() }), sure: state.backend.store.isFresh() };
});
async function start() {
  state.backend = await init({
    onStatus: (text) => { const n = $('#note'); n.hidden = !text; n.textContent = text || ''; },
    onError: (e) => toast(errorText(e)),
  });
  rememberName(state.backend.name);
  state.backend.admin.check().then((yes) => { state.isAdmin = yes === true; changed(); }, () => {}); // offline: kein Admin-Bereich
  loadReports(); // gibt es Antworten auf eigene Meldungen?
  for (const col of COLLECTIONS) {
    state.backend.store.collection(col).onSnapshot((snap) => {
      const docs = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      state[col] = col === 'profile' ? docs[0] || null : docs;
      state.loaded.add(col); changed();
    });
  }
  route();
  await state.backend.store.start();
}
start().catch((e) => { console.error(e); window.kkFailed?.(); });
