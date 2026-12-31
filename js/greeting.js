/* Begrüßung beim Öffnen: Einstein erscheint groß, miaut, setzt sich hin und erzählt, wie es um den Napf steht.
   Geöffnet wird, indem man den Knopf hält: Dann fallen Leckerlis herunter und er frisst sie (feed.js).
   Ton erlauben Browser oft erst nach einem Fingertipp. Dann wartet Einstein kurz darauf. */
import { $, store } from './util.js';
import { state } from './state.js';
import { reset, slideOut } from './swipe.js';
import { holdToFeed } from './feed.js';
import { TEASE } from './einstein.js';
import { audible, chime, crunch, meow, prepare, soundOn, speak, unlock } from './sound.js';

const NAME = 'kk-name';
const AWAY = 30 * 60000; // so lange muss die App im Hintergrund gewesen sein, um neu zu begrüßen
const box = $('#hello');
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const greetingOn = () => store.get('kk-hallo') !== 'aus';
/** Name für die nächste Begrüßung merken: Beim Öffnen sind die Daten noch nicht geladen. */
export const rememberName = (name) => store.set(NAME, name || '');

const mouth = (open) => box.classList.toggle('open', open);
let heard = false; // hat Einstein bei dieser Begrüßung schon hörbar miaut?
/** Tipp während der stummen Bewegung: das Miauen sofort nachholen. */
const catchUp = () => { if (audible() && !heard) { heard = true; meow(); } };
let tapped = catchUp;

/** Einmal miauen, mit passend geöffnetem Maul: erst brummeln, dann weit auf. */
async function meowOnce() {
  if (audible()) { heard = true; meow(); }
  await wait(330); mouth(true);
  await wait(720); mouth(false);
}
let talking = 0;
/** Maul bewegen, solange er etwas in der Sprechblase sagt. */
async function talk(length, delay = 0) {
  talking += 1; const mine = talking;
  await wait(delay);
  for (let i = 0; i < Math.max(3, Math.round(length / 4)); i += 1) {
    for (const open of [true, false]) {
      if (talking !== mine || box.hidden) return;
      mouth(open); await wait(open ? 170 : 110);
    }
  }
}
let leaving = false;
/** In die App: Die Begrüßung gleitet nach oben weg wie ein Sperrbildschirm. */
async function close() {
  if (leaving) return;
  leaving = true;
  await slideOut(box, 'up');
  box.hidden = true; reset(box); feed.reset();
  leaving = false;
}
/** Sprechblase: kleine Zeile, darunter groß. */
function say(small, big) {
  const text = $('.hello-text', box);
  text.firstChild.data = small; text.lastChild.textContent = big;
}
let teased = 0;
/** Wer nur tippt, spielt mit ihm; zwischendurch sagt er, wie es weitergeht. */
function tease() {
  const line = TEASE[teased % TEASE.length];
  say(...line);
  teased += 1;
  if (teased % 3 === 0 && audible()) meowOnce(); else talk(line.join(' ').length, 60);
}
const feed = holdToFeed(box, $('.hello-go', box), {
  hold: () => { talking += 1; mouth(false); },
  early: tease,
  bite: () => { if (audible()) crunch(); },
  mouth,
  full: () => { say('Mjam!', 'Komm rein!'); box.classList.remove('feeding'); if (audible()) meow(); mouth(true); },
  done: close,
});
for (const type of ['pointerup', 'touchend']) $('.hello-go', box).addEventListener(type, () => { unlock(); }); // Loslassen gibt den Ton frei
box.addEventListener('click', async (e) => {
  if (e.target.closest('.hello-go')) return; // der Knopf wird gehalten, siehe feed.js
  const cat = e.target.closest('.hello-cat');
  const saying = box.classList.contains('say');
  if (saying && !cat && !box.classList.contains('card')) close();
  if (heard && !cat) return;
  await unlock();
  if (saying) meowOnce(); else tapped();
});

/** Anmeldung oder Störung: Dann darf die Begrüßung nicht davor stehen. */
const blocked = () => !$('#gate').hidden || !$('#rescue').hidden;
/** Noch keine Daten, z. B. bei sehr langsamem Internet: Der Knopf ist trotzdem da. */
const LATER = { bowl: '', html: '<p class="hello-since">Ich schnuppere noch am Napf …</p>', line: null, sure: false };

/** @param {() => ({ bowl: string, html: string, line: [string, string], sure: boolean } | null)} content  liefert den Inhalt, sobald die Daten da sind */
async function perform(content) {
  const name = store.get(NAME);
  const text = name ? `Willkommen, ${name}!` : 'Willkommen!';
  say('Willkommen', name || ''); teased = 0;
  heard = false;
  if (soundOn()) {
    window.speechSynthesis?.getVoices(); // lädt die Stimmen vor
    await Promise.race([prepare(), wait(500)]);
    if (!audible()) { // Ton noch gesperrt: kurz um einen Fingertipp bitten
      box.classList.add('ask');
      await Promise.race([new Promise((r) => { tapped = r; }), wait(3000)]);
      tapped = catchUp;
      box.classList.remove('ask');
    }
  }
  await meowOnce();
  await wait(250);
  box.classList.add('say'); feed.sit(); // Einstein setzt sich hinter seinen Napf, darüber erscheint die Sprechblase
  if (audible()) { chime(); speak(text); }
  talk(text.length, 500);
  await wait(1300);

  let news = null;
  for (let i = 0; i < 40 && !news; i += 1) { // höchstens 6 Sekunden auf Daten warten
    if (blocked()) { await wait(900); close(); return; } // nicht angemeldet: weiter zur Anmeldung
    news = content();
    if (!news) await wait(150);
  }
  news ??= LATER;
  const open = () => !leaving && !box.hidden;
  const tell = () => { $('.hello-bowl', box).innerHTML = news.bowl; $('.hello-news', box).innerHTML = news.html; box.classList.add('card'); };
  tell();
  let told = '';
  const comment = () => { // nach dem Willkommen kommt das Futter
    if (!news.line || !open() || teased || news.line.join() === told || box.matches('.feeding') || $('.hello-go', box).matches('.hit')) return;
    told = news.line.join(); say(...news.line); talk(told.length, 60);
  };
  await wait(1500); comment();
  while (open() && !news.sure) { // langsames Netz: auffrischen, sobald die Daten da sind
    await wait(400);
    if (blocked()) { close(); return; }
    const next = content();
    if (next && open() && (next.sure || news === LATER)) { news = next; tell(); comment(); }
  }
}

export function greet(content) {
  if (!box.hidden) perform(content); // index.html hat entschieden, dass jetzt begrüßt wird
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    const away = hiddenAt && Date.now() - hiddenAt > AWAY;
    if (!away || !greetingOn() || !state.backend || blocked() || !box.hidden || document.querySelector('dialog[open]')) return;
    box.className = 'hello'; box.hidden = false;
    perform(content);
  });
}
