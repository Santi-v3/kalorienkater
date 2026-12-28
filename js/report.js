/* Problem oder Wunsch melden. Die Meldung landet im Admin-Bereich; die Antwort steht danach hier. */
import { $, $$, esc, isoDate, shortDate, store } from './util.js';
import { errorText, state, changed } from './state.js';
import { closeSheet, openSheet, sheetOpen, toast } from './ui.js';
import { device, isInstalled } from './install.js';
import { VERSION } from './version.js';

export const KINDS = { bug: 'Problem', idea: 'Wunsch', question: 'Frage' };
export const STATUS = { open: 'gemeldet', working: 'in Arbeit', done: 'erledigt', declined: 'geht nicht' };
const HINTS = { bug: 'Was ist passiert, und was hättest du erwartet?', idea: 'Was soll der Kalorienkater noch können?', question: 'Was möchtest du wissen?' };
const SEEN = 'kk-antworten'; // bis wann Antworten schon gelesen sind
let kind = 'bug'; let list = null; // null = lädt noch, false = nicht erreichbar

export const day = (iso) => shortDate(isoDate(new Date(iso)));
export const badge = (status) => `<span class="badge ${status === 'done' ? 'tint' : ''}">${STATUS[status] || STATUS.open}</span>`;
/** Hat sich seit dem letzten Blick an einer eigenen Meldung etwas getan? */
export const hasNews = () => Boolean(list && list.some((r) => r.status !== 'open' && r.updated_at > (store.get(SEEN) || '')));
export async function loadReports() {
  try { list = await state.backend.feedback.list(); } catch (e) { console.error(e); list = false; }
  changed();
}

export async function openReport() {
  kind = 'bug';
  openSheet({ id: 'edit-report', title: 'Melden', left: 'Abbrechen', right: 'Senden', rightAct: 'send-report', body: form() });
  draw();
  await loadReports(); draw();
}
const form = () => `<div class="report-cat"><img src="media/einstein-zu.webp" alt=""><p class="speech">Klappt etwas nicht, oder fehlt dir was? Ich gebe es weiter.</p></div>
  <div class="section"><div class="seg" role="group" aria-label="Worum geht es?">${Object.entries(KINDS).map(([k, l]) => `<button data-act="report-kind" data-kind="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${l}</button>`).join('')}</div>
    <div class="list" style="margin-top:12px"><label class="cell field stack"><textarea id="reportText" rows="5" maxlength="2000" placeholder="${HINTS[kind]}" aria-label="Beschreibung"></textarea></label></div>
    <p class="section-foot">Deine Meldung liest, wer den Kalorienkater eingerichtet hat. Mitgeschickt werden dein Name, die Version der App und die Art deines Geräts, nichts aus deinem Tagebuch.</p></div>
  <div class="stack-btns"><button class="btn primary wide" data-act="send-report">Senden</button></div>
  <div class="section"><div class="section-head"><h2>Meine Meldungen</h2></div><div class="list" id="reportList"></div></div>`;
export function setKind(el) {
  kind = el.dataset.kind;
  $$('[data-act=report-kind]').forEach((b) => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('#reportText').placeholder = HINTS[kind];
}
function draw() {
  const el = $('#reportList');
  if (!el || !sheetOpen('edit-report')) return;
  if (!list) { el.innerHTML = `<div class="cell"><span class="muted">${list === false ? 'Gerade nicht erreichbar.' : 'Lade …'}</span></div>`; return; }
  el.innerHTML = list.map((r) => `<div class="cell"><span class="cell-main"><span class="cell-title wrap">${esc(r.message)}</span>${r.answer ? `<span class="answer">${esc(r.answer)}</span>` : ''}<span class="cell-sub">${KINDS[r.kind] || ''} · ${day(r.created_at)}</span></span>${badge(r.status)}</div>`).join('') || '<div class="cell"><span class="muted">Noch nichts gemeldet.</span></div>';
  if (list.length) { store.set(SEEN, list.map((r) => r.updated_at).sort().pop()); changed(); }
}
export async function sendReport() {
  const field = $('#reportText'); const message = field.value.trim();
  if (message.length < 5) { field.focus(); toast('Schreib bitte kurz, worum es geht.'); return; }
  try { await state.backend.feedback.send({ kind, message, details: { version: VERSION, device: device(), installed: isInstalled() } }); } catch (e) {
    toast(e?.code === '42501' ? 'Das waren heute schon viele Meldungen. Morgen geht es weiter.' : errorText(e)); return; // der Text bleibt stehen
  }
  closeSheet(); toast('Danke! Ist unterwegs.');
}
