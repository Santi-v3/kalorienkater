/* Einstein füttern: Hält man den Knopf, fallen Leckerlis herunter und er schnappt sie mit offenem Maul.
   Der Kater ist das echte Foto (Maul zu, Maul auf); gezeichnet sind nur die Leckerlis. */
const HOLD = 1700; // so lange muss man halten
const EVERY = 270; // Abstand zwischen zwei Leckerlis
const FALL = 560;
const MOUTH = { x: 0.49, y: 0.665 }; // Maul im Foto „auf“, gemessen an der Bildbreite (tools/draw-einstein.js)
const FACE = 0.4; // Höhe der Augen im Foto
const TREATS = [
  '<rect x="5" y="9" width="30" height="22" rx="9" fill="#b8773a" stroke="#7d4a1e" stroke-width="2"/><path d="M12 16h9M16 23h11" stroke="#7d4a1e" stroke-width="2" stroke-linecap="round" opacity=".5"/>',
  '<path d="M4 20c7-11 18-11 25-3l8-7v20l-8-7c-7 8-18 8-25-3z" fill="#f2a24a" stroke="#a85f16" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="18" r="1.8" fill="#6b3a0c"/>',
  '<path d="M12 14a5 5 0 1 0-6 6 5 5 0 1 0 6 6h16a5 5 0 1 0 6-6 5 5 0 1 0-6-6z" fill="#cf9150" stroke="#7d4a1e" stroke-width="2"/>',
];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/**
 * @param {HTMLElement} box  die Begrüßung
 * @param {HTMLElement} button  der Knopf zum Halten
 * @param {{ hold: () => void, early: () => void, bite: () => void, mouth: (open: boolean) => void, full: () => void, done: () => void }} o
 *   hold: Finger liegt auf, early: zu früh losgelassen, bite: ein Leckerli ist im Maul, full: Ring voll und alles gefressen, done: danach
 */
export function holdToFeed(box, button, { hold, early, bite, mouth, full, done }) {
  const seat = box.querySelector('.hello-seat'); // hier sitzt er, siehe styles.css
  const photo = box.querySelector('.hello-cat');
  let run = 0; // zählt hoch: Wer loslässt, macht den laufenden Durchgang ungültig
  let pointer = null; let finished = false; let began = 0; let count = 0;
  let flying = new Set();

  /** Das große Begrüßungsfoto auf den Sitzplatz schieben. */
  function sit() {
    const size = seat.offsetWidth;
    box.style.setProperty('--sit-size', size / photo.offsetWidth);
    box.style.setProperty('--sit-y', `${seat.offsetTop + size * FACE - (photo.offsetTop + photo.offsetHeight * FACE)}px`);
  }
  async function drop() {
    const n = count; count += 1;
    const size = seat.offsetWidth; const treat = document.createElement('i');
    const from = [button.offsetLeft + button.offsetWidth / 2 + [0, -26, 22, -12, 30][n % 5], button.offsetTop + button.offsetHeight * 0.7];
    const to = [seat.offsetLeft + size * MOUTH.x, seat.offsetTop + size * MOUTH.y];
    treat.className = 'treat'; treat.setAttribute('aria-hidden', 'true');
    treat.innerHTML = `<svg viewBox="0 0 40 40">${TREATS[n % TREATS.length]}</svg>`;
    box.append(treat); flying.add(treat);
    const mine = flying;
    const at = (x, y, turn, scale) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale})`;
    const turn = (n % 2 ? -1 : 1) * 200; const near = 0.9; // zuletzt verschwindet es im Maul
    const between = (a, b) => a + (b - a) * near;
    treat.animate([
      { transform: at(...from, 0, 0.5), opacity: 0 }, { transform: at(from[0], from[1] + (to[1] - from[1]) * 0.06, turn * 0.2, 1), opacity: 1, offset: 0.18 },
      { transform: at(between(from[0], to[0]), between(from[1], to[1]), turn * near, 1), opacity: 1, offset: 0.92 }, { transform: at(...to, turn, 0.35), opacity: 0 },
    ], { duration: FALL, easing: 'cubic-bezier(.45, 0, .9, .75)', fill: 'forwards' });
    await wait(FALL - 170);
    if (flying === mine) mouth(true);
    await wait(170);
    treat.remove();
    if (flying !== mine) return; // Begrüßung ist schon zu
    bite(); navigator.vibrate?.(12);
    await wait(55);
    mine.delete(treat);
    if (flying === mine) mouth(false);
  }
  const eaten = async () => { while (flying.size) await wait(30); };

  async function begin() {
    run += 1; const mine = run; const ours = () => run === mine;
    began = performance.now();
    button.classList.remove('nudge'); button.classList.add('held'); box.classList.add('feeding');
    hold();
    if (calm()) await wait(HOLD);
    else {
      for (let i = 0; i * EVERY < HOLD - 100; i += 1) { // nach der Uhr, damit es auf langsamen Geräten zum Ring passt
        await wait(began + i * EVERY - performance.now()); if (!ours()) return;
        drop();
      }
      await wait(began + HOLD - performance.now());
    }
    if (!ours()) return;
    finished = true; // ab hier geht die App auf, auch wenn der Finger schon weg ist
    button.classList.replace('held', 'hit');
    await eaten(); if (!ours()) return;
    full();
    await wait(calm() ? 0 : 650); if (!ours()) return;
    swallowClick();
    done();
  }
  /** Zu früh losgelassen: Was schon fällt, frisst er noch, dann bettelt er. */
  async function stop() {
    if (finished || !button.classList.contains('held') || performance.now() - began >= HOLD) return;
    run += 1; const mine = run;
    button.classList.remove('held'); void button.offsetWidth; button.classList.add('nudge');
    await eaten(); if (run !== mine) return;
    box.classList.remove('feeding');
    early();
  }

  button.addEventListener('pointerdown', (e) => {
    if (finished || pointer !== null || e.button) return;
    pointer = e.pointerId; button.setPointerCapture?.(pointer);
    begin();
  });
  const release = (e) => { if (e.pointerId === pointer) { pointer = null; stop(); } };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  // Sonst hält das iPhone zwei schnelle Tipps für „Text markieren“. Der Finger wird trotzdem erkannt (pointerdown).
  button.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  box.addEventListener('selectstart', (e) => e.preventDefault());
  // Tastatur und Vorlesefunktion lösen nur einen Klick aus
  button.addEventListener('click', (e) => { if (!finished && e.detail === 0 && !button.classList.contains('held')) begin(); });
  window.addEventListener('resize', () => { if (!box.hidden && box.classList.contains('say')) sit(); });

  /** Liegt der Finger beim Öffnen noch auf, drückt das Loslassen sonst auf das, was dahinter zum Vorschein kommt. */
  function swallowClick() {
    if (pointer === null) return;
    const block = (e) => { e.preventDefault(); e.stopPropagation(); };
    const free = () => window.removeEventListener('click', block, true);
    window.addEventListener('click', block, true);
    ['pointerup', 'pointercancel'].forEach((name) => window.addEventListener(name, () => setTimeout(free, 350), { capture: true, once: true }));
    window.addEventListener('pointerdown', free, { capture: true, once: true }); // der nächste Tipp zählt wieder
    setTimeout(free, 6000);
  }
  const reset = () => { // für die nächste Begrüßung zurücksetzen
    run += 1; pointer = null; finished = false; flying = new Set();
    box.querySelectorAll('.treat').forEach((t) => t.remove());
    button.classList.remove('held', 'hit', 'nudge'); box.classList.remove('feeding');
  };
  return { sit, reset };
}
