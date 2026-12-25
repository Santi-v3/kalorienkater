/* Bildschirme vor der App: anmelden, Konto erstellen, neues Passwort.
   Jeder Ablauf liefert ein Promise und kehrt erst zurück, wenn der Schritt geschafft ist. */
import { $, esc } from './util.js';
import { isOffline, withTimeout } from './store.js';
import { installGuide, device, isInstalled } from './install.js';

const gate = $('#gate');

export function showGate(html) {
  gate.onclick = gate.onsubmit = null;
  gate.innerHTML = `<div class="gate-inner">
    <img class="app-icon" src="icons/icon-192.png" alt="">
    <h1>Kalorienkater</h1>
    ${html}</div>`;
  gate.hidden = false;
  gate.scrollTop = 0;
  document.body.classList.add('locked');
}
export function hideGate() {
  gate.onclick = gate.onsubmit = null;
  gate.hidden = true;
  gate.innerHTML = '';
  document.body.classList.remove('locked');
}

/** Supabase wirft nicht, sondern liefert { error }. Hier wird daraus ein Fehler, auch nach Zeitüberschreitung. */
export async function run(query, ms) {
  const { data, error, status } = await withTimeout(query, ms);
  if (error) throw Object.assign(new Error(error.message || 'Fehler'), { code: error.code, status });
  return data;
}

export function friendly(e) {
  const m = String(e?.message || e || '');
  if (/invalid login/i.test(m)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/already registered|already exists/i.test(m)) return 'Mit dieser E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if (/email not confirmed/i.test(m)) return 'Bitte zuerst die E-Mail bestätigen.';
  if (/signups? not allowed|signup is disabled/i.test(m)) return 'Neue Konten sind gerade ausgeschaltet. Frag die Person, die den Kalorienkater eingerichtet hat.';
  if (/password/i.test(m) && /(6|8|short|weak|least)/i.test(m)) return 'Das Passwort ist zu kurz, bitte mindestens 8 Zeichen.';
  if (/not authorized/i.test(m)) return 'An diese Adresse kann gerade keine E-Mail geschickt werden. Frag die Person, die den Kalorienkater eingerichtet hat.';
  if (/email address.*invalid/i.test(m)) return 'Diese E-Mail-Adresse stimmt nicht. Bitte prüfen.';
  if (/link is invalid|token has expired/i.test(m)) return 'Dieser Link gilt nicht mehr. Lass dir einen neuen schicken.';
  if (/rate limit|too many/i.test(m)) return 'Zu viele Versuche. Bitte ein paar Minuten warten.';
  if (isOffline(e)) return 'Keine Verbindung. Bitte Internet prüfen.';
  return m || 'Etwas ist schiefgelaufen.';
}

function message(text, ok = false) {
  const m = $('.gate-msg', gate);
  if (m) { m.textContent = text || ''; m.className = `gate-msg ${ok ? 'ok' : 'bad'}`; }
}
/** Führt beim Absenden `work` aus, sperrt solange alles und zeigt Fehler verständlich an. */
function onSubmit(work) {
  gate.onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const lock = (on) => form.querySelectorAll('button,input').forEach((el) => { el.disabled = on; });
    lock(true); message('');
    try { await work(form); } catch (err) { console.error(err); message(friendly(err)); } finally { if (form.isConnected) lock(false); }
  };
}

const field = (label, attrs) => `<label class="cell field"><span>${label}</span><input ${attrs}></label>`;
const EMAIL = field('E-Mail', 'type="email" id="gEmail" autocomplete="username" inputmode="email" placeholder="name@beispiel.de" required');
const submit = (label) => `<p class="gate-msg" role="alert"></p><button class="btn primary wide" style="margin-top:10px">${label}</button>`;
const installHint = () => (device() !== 'other' && !isInstalled()
  ? `<div class="section"><div class="section-head"><h2>Tipp: erst als App installieren</h2></div><div class="list">${installGuide()}</div></div>` : '');

const FORMS = {
  login: () => `<p class="lead">Melde dich an. Einstein wartet schon am Napf.</p>
    ${installHint()}
    <form class="section">
      <div class="list">${EMAIL}${field('Passwort', 'type="password" id="gPw" autocomplete="current-password" placeholder="Pflichtfeld" required')}</div>
      ${submit('Anmelden')}
    </form>
    <div class="gate-links"><button data-g="signup">Neu hier? Konto erstellen</button><button data-g="forgot">Passwort vergessen?</button></div>`,
  signup: () => `<p class="lead">Jede Person braucht ein eigenes Konto. Was du einträgst, siehst nur du.</p>
    ${installHint()}
    <form class="section">
      <div class="list">${field('Dein Name', 'id="gMe" autocomplete="given-name" maxlength="40" placeholder="So nennt dich Einstein" required')}
        ${EMAIL}${field('Passwort', 'type="password" id="gPw" autocomplete="new-password" minlength="8" placeholder="mind. 8 Zeichen" required')}</div>
      <p class="section-foot">Das iPhone schlägt ein sicheres Passwort vor und merkt es sich.</p>
      ${submit('Konto erstellen')}
    </form>
    <div class="gate-links"><button data-g="login">Ich habe schon ein Konto</button></div>`,
  forgot: () => `<div class="section center"><h2>Passwort vergessen?</h2><p class="lead">Schreib der Person, die dir den Kalorienkater gezeigt hat. Sie kann dir einen Link für ein neues Passwort schicken.</p></div>
    <div class="gate-links"><button data-g="login">Zurück zur Anmeldung</button></div>`,
};

/** Anmelden oder Konto erstellen. @returns {Promise<object>} die Sitzung */
export function loginFlow(sb) {
  return new Promise((resolve) => {
    const home = location.origin + location.pathname;
    const draw = (name) => {
      showGate(FORMS[name]());
      gate.onclick = (e) => { const b = e.target.closest('button[data-g]'); if (b) draw(b.dataset.g); };
      onSubmit(async () => {
        const email = $('#gEmail', gate).value.trim();
        const password = $('#gPw', gate)?.value || '';
        if (name === 'login') resolve((await run(sb.auth.signInWithPassword({ email, password }))).session);
        else if (name === 'signup') {
          const data = await run(sb.auth.signUp({ email, password, options: { emailRedirectTo: home, data: { name: $('#gMe', gate).value.trim().slice(0, 40) } } }));
          if (data.session) { resolve(data.session); return; }
          draw('login');
          $('#gEmail', gate).value = email;
          message('Fast geschafft: Bitte die E-Mail bestätigen und dann hier anmelden.', true);
        }
      });
    };
    draw('login');
  });
}

/** Link zum Zurücksetzen, den der Admin verschickt. Der Schlüssel steht hinter dem #, so landet er in keinem Protokoll. */
export const resetLink = (token) => `${location.origin}${location.pathname}#passwort=${token}`;
export const readReset = (hash) => /passwort=([\w-]{8,})/.exec(hash)?.[1] || '';

/**
 * Neues Passwort wählen, nach einem Link zum Zurücksetzen.
 * @param {string} [token]  aus resetLink(); wird erst beim Speichern eingelöst, damit eine Link-Vorschau ihn nicht verbraucht
 * @returns {Promise<boolean>}  false, wenn man lieber ohne neues Passwort weitermacht
 */
export function newPasswordFlow(sb, token = '') {
  return new Promise((resolve) => {
    showGate(`<p class="lead">Wähle ein neues Passwort. Damit meldest du dich ab jetzt überall an.</p>
      <form class="section"><div class="list">${field('Passwort', 'type="password" id="gPw" autocomplete="new-password" minlength="8" placeholder="mind. 8 Zeichen" required')}</div>${submit('Speichern')}</form>
      <div class="gate-links"><button data-skip>Abbrechen</button></div>`);
    let open = Boolean(token);
    const done = (saved) => { history.replaceState(null, '', location.pathname); resolve(saved); };
    gate.onclick = (e) => { if (e.target.closest('[data-skip]')) done(false); };
    onSubmit(async () => {
      if (open) { await run(sb.auth.verifyOtp({ token_hash: token, type: 'recovery' })); open = false; } // gilt nur einmal
      await run(sb.auth.updateUser({ password: $('#gPw', gate).value }));
      done(true);
    });
  });
}

export const noticeScreen = (title, text) => new Promise((resolve) => {
  showGate(`<div class="section center"><h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><button class="btn primary wide" data-ok>Weiter</button></div>`);
  gate.onclick = (e) => { if (e.target.closest('[data-ok]')) { gate.onclick = null; resolve(); } };
});

/** Hinweis mit „Erneut versuchen“; kehrt erst nach dem Antippen zurück. */
export const retryScreen = (title, text) => new Promise((resolve) => {
  showGate(`<div class="section center"><h2>${esc(title)}</h2><p class="lead">${esc(text)}</p>
    <button class="btn primary wide" data-retry>Erneut versuchen</button></div>`);
  gate.onclick = (e) => { if (e.target.closest('[data-retry]')) { gate.onclick = null; resolve(); } };
});

export function setupScreen(text) {
  showGate(`<p class="lead">${esc(text)}</p>
    <div class="section"><div class="list"><div class="cell"><span class="cell-main"><span class="cell-title wrap">Trage in <b>config.js</b> die Projekt-URL und den öffentlichen Schlüssel deines Supabase-Projekts ein (Anleitung in der README) und lade die Seite neu.</span></span></div></div></div>`);
}
