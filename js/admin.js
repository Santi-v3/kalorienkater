/* Admin-Bereich: Wer hat ein Konto, wie voll ist die Datenbank, Links für vergessene Passwörter.
   Die Zahlen gibt die Datenbank nur Konten aus der Tabelle „admins“. Essen und Gewicht anderer sind nie dabei. */
import { chevron, esc, shortDate, isoDate, whole } from './util.js';
import { errorText, state } from './state.js';
import { FREE_DB, fill, lastSeen, size } from './limits.js';
import { alertBox, confirmBox, openSheet, refreshSheet, share, sheetOpen, toast } from './ui.js';

const SIGNUP = 'https://supabase.com/dashboard/project/_/auth/providers';
let data = null; // null = lädt noch

export function openAdmin() {
  if (!state.isAdmin) return;
  openSheet({ id: 'admin', title: 'Admin-Bereich', left: 'Fertig', right: 'Neu laden', rightAct: 'admin-refresh', body });
  refreshAdmin();
}
export async function refreshAdmin() {
  const button = document.querySelector('#sheetRight');
  if (button) button.disabled = true;
  const { admin } = state.backend;
  const [stats, signupOpen] = (await Promise.allSettled([admin.stats(), admin.signupOpen()])).map((r) => { if (r.status === 'rejected') console.error(r.reason); return r.value; });
  data = { stats, signupOpen };
  if (!sheetOpen('admin')) return;
  refreshSheet();
  if (button) button.disabled = false;
}

/** Jemand hat das Passwort vergessen: Link erstellen und selbst verschicken. */
export async function resetPassword(index) {
  const person = data?.stats?.accounts[index];
  if (!person) return;
  const who = person.name || person.email;
  if (!(await confirmBox(`Neues Passwort für ${who}?`, `Du bekommst einen Link und schickst ihn selbst an ${who}. Das alte Passwort gilt, bis ein neues gewählt ist.`, 'Link erstellen'))) return;
  let url;
  try { url = await state.backend.admin.resetLink(person.email); } catch (e) { console.error(e); toast(navigator.onLine === false ? errorText(e) : 'Der Link konnte nicht erstellt werden. Versuche es gleich noch einmal.'); return; }
  if (!url) { toast('Dieses Konto gibt es nicht mehr.'); return; }
  const text = `Hier kannst du ein neues Passwort für den Kalorienkater wählen. Melde dich danach in der App damit an. Der Link gilt eine Stunde und nur einmal:\n${url}`;
  // Teilen klappt auf dem iPhone nur direkt nach einem Fingertipp, darum der Zwischenschritt
  if (await alertBox({ title: 'Link ist fertig', message: `Schick ihn nur an ${who}: Wer ihn hat, kommt in das Konto.`, buttons: [{ label: 'Abbrechen', value: null }, { label: 'Verschicken', value: true, style: 'strong' }] })) share({ text }, text, 'Link kopiert, jetzt z. B. in WhatsApp einfügen');
}

/* ---------- Zeichnen ---------- */
const section = (title, rows, foot = '') => `<div class="section"><div class="section-head"><h2>${title}</h2></div><div class="list">${rows}</div>${foot ? `<p class="section-foot">${foot}</p>` : ''}</div>`;
const tile = (value, text) => `<div class="ad-tile"><b>${value}</b><span>${text}</span></div>`;
const account = (a, i) => `<button class="cell" data-act="admin-reset" data-i="${i}"><span class="cell-main"><span class="cell-title clamp2">${esc(a.name || 'Ohne Namen')}</span><span class="cell-sub">${esc(a.email)}</span><span class="cell-sub">${lastSeen(a.seen)} · dabei seit ${shortDate(isoDate(new Date(a.joined)))}</span></span>${chevron()}</button>`;
function body() {
  if (!data) return '<p class="scan-say" role="status"><span class="spin inline"></span> Lade …</p>';
  const { stats: s, signupOpen } = data;
  if (!s) return '<p class="scan-say" role="status">Gerade nicht erreichbar. Prüfe dein Internet und tippe auf „Neu laden“.</p>';
  const db = fill(s.dbBytes, FREE_DB);
  return `<div class="ad-tiles">${tile(whole(s.accounts.length), s.accounts.length === 1 ? 'Konto' : 'Konten')}${tile('0 €', 'Kosten im Monat')}${tile(whole(s.entries), 'Einträge von allen')}${tile(whole(s.photosToday), 'Fotos erkannt heute')}</div>
    ${section('Konten', s.accounts.map(account).join(''), 'Passwort vergessen? Tippe auf die Person und schick ihr den Link. Essen und Gewicht siehst du hier nicht.')}
    ${section('Speicher', `<div class="cell ad-meter"><p><b>Datenbank</b><span>${db.text}</span></p><div role="img" aria-label="Datenbank: ${db.text} belegt"><i class="${db.level === 'ok' ? '' : `ad-${db.level}`}" style="width:${db.percent}%"></i></div><p class="cell-sub"><span>${size(s.dbBytes)} von ${size(FREE_DB)}</span></p></div>`, 'Eine leere Datenbank belegt schon rund 25 MB.')}
    ${signupOpen === undefined ? '' : section('Neue Konten', `<a class="cell" href="${SIGNUP}" target="_blank" rel="noopener"><span class="cell-main"><span class="cell-title">Anmeldung für Neue</span><span class="cell-sub">In Supabase ändern</span></span><span class="cell-value"><span class="ad-state ${signupOpen ? 'soon' : 'good'}">${signupOpen ? 'offen' : 'geschlossen'}</span></span>${chevron()}</a>`, signupOpen ? 'Jeder mit dem Link zur App kann ein Konto anlegen. Sind alle dabei, schalte in Supabase „Allow new users to sign up“ aus.' : '')}`;
}
