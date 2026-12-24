/* Essen fotografieren: Die KI macht einen Vorschlag, eingetragen wird erst nach dem Prüfen. */
import { $, esc, icon, parseNumber, store, toInput, whole } from './util.js';
import { asFood, kcalOf } from './foods.js';
import { PROBLEMS, readParts, shrink } from './photo.js';
import { changed, mealLabel, newId, save, state } from './state.js';
import { quip } from './einstein.js';
import { closeSheet, openSheet, toast } from './ui.js';

let photo = ''; let parts = []; let round = 0; let target = null;
const OK = 'kk-foto-ok'; // Hinweis, wohin das Foto geht, wurde gelesen

export function startPhoto(where) {
  target = where;
  if (store.get(OK)) { $('#photoInput').click(); return; }
  openSheet({
    id: 'photo-info', title: 'Essen fotografieren', left: 'Zurück', onBack: where.back,
    body: `<div class="scan-box off"><img src="media/einstein-zu.webp" alt=""></div><p class="scan-say">Zeig mir deinen Teller. Ich schnuppere und rate, was drauf ist.</p>
      <div class="section"><p class="section-foot">Zum Erkennen geht das verkleinerte Foto an Cloudflare, ohne deinen Namen. Die App speichert es nicht. Fotografiere am besten nur das Essen, keine Personen. Die Werte sind geschätzt, prüfe sie bitte kurz.</p></div>
      <div class="stack-btns"><button class="btn primary wide" data-act="photo-ok">${icon('camera')} Foto machen oder auswählen</button></div>`,
  });
}
export function photoOk() { store.set(OK, 'ja'); $('#photoInput').click(); }

const waiting = () => `<div class="snap"><img src="${photo}" alt="Dein Foto"></div><p class="scan-say" role="status"><span class="spin inline"></span> Schnupper, schnupper … Ich schaue, was das ist.</p>`;
const total = () => whole(parts.filter((p) => p.on).reduce((s, p) => s + kcalOf(p, p.amount || 0), 0));
const again = (label) => `<form class="section" id="hintForm"><div class="list"><label class="cell field"><span>Hinweis</span><input id="hint" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="z. B. das ist ein Apfel"></label></div><button class="btn plain wide" style="margin-top:10px">${label}</button></form>`;
function result() {
  if (!parts.length) return `<div class="snap"><img src="${photo}" alt="Dein Foto"></div><p class="scan-say" role="status">Hier erkenne ich nichts zu essen. Sag mir, was es ist, oder mach ein neues Foto.</p>${again('Noch einmal schauen')}<div class="stack-btns"><button class="btn wide" data-act="photo-ok">Neues Foto</button></div>`;
  return `<div class="snap"><img src="${photo}" alt="Dein Foto"></div>
    <div class="section"><div class="list">${parts.map((p, i) => `<div class="cell part ${p.on ? 'on' : ''}"><button class="pick" data-act="photo-toggle" data-i="${i}" aria-pressed="${p.on}"><span class="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span><span class="cell-main"><span class="cell-title clamp2">${esc(p.name)}</span><span class="cell-sub" id="part-${i}">${partKcal(p)}</span></span></button><label class="part-amount"><input class="money-in" inputmode="decimal" autocomplete="off" data-part="${i}" value="${toInput(p.amount)}" aria-label="Menge ${esc(p.name)}"><span>${p.unit}</span></label></div>`).join('')}</div>
      <p class="section-foot">Geschätzt vom Foto. Passe die Mengen an und tippe ab, was nicht stimmt.</p></div>
    <p class="big-kcal"><b id="photoTotal">${total()}</b> kcal</p>
    <div class="stack-btns" style="margin-top:14px"><button class="btn primary wide" data-act="save-photo">Zu ${mealLabel(target.meal)}</button></div>
    <div class="section-head" style="margin:0 20px 8px"><h2>Falsch erkannt?</h2></div>${again('Neu schätzen')}`;
}
const partKcal = (p) => `${whole(kcalOf(p, p.amount || 0))} kcal${p.unsure ? ' · bitte prüfen' : ''}`;

export async function readPhoto(file) {
  if (!file || !target) return;
  try { photo = await shrink(file); } catch (e) { console.error(e); toast('Dieses Bild lässt sich nicht öffnen.'); return; }
  await look('');
}
async function look(hint) {
  const mine = round += 1;
  openSheet({ id: 'photo', title: 'Dein Foto', left: 'Zurück', onBack: target.back, body: waiting(), onClose: () => { if (mine === round) round += 1; } });
  let answer;
  try { answer = await state.backend.look(photo, hint); } catch (e) { console.error(e); answer = { error: navigator.onLine === false ? 'offline' : 'stoerung' }; }
  if (mine !== round) return; // Fenster zu oder schon das nächste Foto
  if (answer.error) {
    $('#sheetBody').innerHTML = `<div class="snap"><img src="${photo}" alt="Dein Foto"></div><p class="scan-say" role="status">${answer.error === 'offline' ? 'Dafür brauche ich Internet.' : PROBLEMS[answer.error] || PROBLEMS.stoerung}</p>${/limit|kontingent|einrichten/.test(answer.error) ? '' : '<div class="stack-btns"><button class="btn primary wide" data-act="photo-again">Noch einmal versuchen</button></div>'}`;
    return;
  }
  parts = readParts(answer.teile).map((p) => ({ ...p, on: true }));
  $('#sheetBody').innerHTML = result();
}
export const photoAgain = () => look('');
export function togglePart(el) { const p = parts[el.dataset.i]; p.on = !p.on; el.parentElement.classList.toggle('on', p.on); el.setAttribute('aria-pressed', p.on); $('#photoTotal').textContent = total(); }
export async function savePhoto() {
  const chosen = parts.filter((p) => p.on);
  if (!chosen.length) { toast('Es ist nichts ausgewählt.'); return; }
  if (chosen.some((p) => !(p.amount > 0 && p.amount <= 5000))) { toast('Bitte prüfe die Mengen.'); return; }
  const at = Date.now();
  while (chosen.length) { // einzeln abhaken: Bricht es ab, wird beim nächsten Tippen nichts doppelt eingetragen
    const p = chosen.shift();
    if (!(await save('entries', newId(), { ...asFood(p), amount: p.amount, date: target.date, meal: target.meal, createdAt: new Date(at + parts.indexOf(p)).toISOString() }))) return;
    p.on = false;
  }
  state.said = { date: target.date, text: quip(parts[0].name, state.entries.length) };
  changed(); closeSheet(); toast('Eingetragen');
}

$('#photoInput').addEventListener('change', (e) => { const [file] = e.target.files; e.target.value = ''; readPhoto(file); });
$('#sheet').addEventListener('input', (e) => {
  const i = e.target.dataset.part;
  if (i === undefined) return;
  const n = parseNumber(e.target.value); parts[i].amount = Number.isNaN(n) ? 0 : n;
  $(`#part-${i}`).textContent = partKcal(parts[i]); $('#photoTotal').textContent = total();
});
$('#sheet').addEventListener('submit', (e) => { if (e.target.id !== 'hintForm') return; e.preventDefault(); look($('#hint').value.trim()); });
