/* Anbindung an Supabase: Anmeldung und eigene Daten. Bildschirme dazu: gate.js, Zwischenspeicher: store.js.
   Alles liegt in der Tabelle `docs` (supabase.sql); die Datenbank gibt jedem Konto nur die eigenen Zeilen. */
import { store as local, uid as newUid } from './util.js';
import { createStore, isOffline, withTimeout } from './store.js';
import { hideGate, loginFlow, newPasswordFlow, noticeScreen, readReset, resetLink, retryScreen, run, setupScreen } from './gate.js';

const CONFIG = window.KK_CONFIG || {};
const LAST = 'kk-last'; // wer hier zuletzt angemeldet war: damit startet die App auch ohne Internet
const CACHE = 'kk-daten';
let sb = null;

const remoteFor = (userId) => {
  const row = (col, id, data) => ({ user_id: userId, col, id, data, updated_at: new Date().toISOString() });
  return {
    async fetchAll() {
      const rows = []; const page = 1000;
      for (let from = 0; ; from += page) {
        const data = await run(sb.from('docs').select('col,id,data').eq('user_id', userId).order('col').order('id').range(from, from + page - 1), 20000);
        rows.push(...data.map((r) => [r.col, r.id, r.data]));
        if (data.length < page) return rows;
      }
    },
    write: (col, id, doc) => run(sb.from('docs').upsert(row(col, id, doc))),
    create: (col, id, doc) => run(sb.from('docs').upsert(row(col, id, doc), { onConflict: 'user_id,col,id', ignoreDuplicates: true })),
    remove: (col, id) => run(sb.from('docs').delete().match({ user_id: userId, col, id })),
  };
};
/** Zwischenspeicher im Browser, getrennt nach Konto. */
const cacheFor = (key) => {
  const url = `/__kk/${encodeURIComponent(key)}`;
  return {
    async read() { const r = await (await caches.open(CACHE)).match(url); return r ? r.json() : null; },
    async write(value) { await (await caches.open(CACHE)).put(url, new Response(JSON.stringify(value))); },
  };
};

/** Lädt die Seite nach einer verlorenen Anmeldung neu, aber nie zweimal kurz hintereinander. */
async function restart() {
  const before = Number(sessionStorage.getItem('kk-restart') || 0);
  sessionStorage.setItem('kk-restart', Date.now());
  if (Date.now() - before < 60000) await retryScreen('Bitte neu anmelden', 'Deine Anmeldung ist abgelaufen. Deine Daten sind sicher gespeichert.');
  location.reload();
}

export async function init({ onStatus, onError }) {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) { setupScreen('Die App ist noch nicht mit einer Datenbank verbunden.'); return new Promise(() => {}); }
  if (!window.supabase?.createClient) { await retryScreen('Keine Verbindung', 'Ein Teil der App konnte nicht geladen werden. Prüfe dein Internet und versuche es noch einmal.'); location.reload(); return new Promise(() => {}); }

  let recovery = /type=recovery/.test(location.hash); // vor createClient lesen, danach ist die Adresse aufgeräumt
  const expired = /error_code=otp_expired/.test(location.hash);
  sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  addEventListener('hashchange', () => { if (readReset(location.hash)) location.reload(); }); // Link angetippt, während die Seite schon offen ist
  let started = false; let leaving = false;
  sb.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') recovery = true;
    if (event === 'SIGNED_OUT' && started && !leaving) restart();
  });

  const last = JSON.parse(local.get(LAST) || 'null');
  let session = null; let failure = null;
  try { const { data, error } = await withTimeout(sb.auth.getSession()); session = data.session; failure = error; } catch (e) { failure = e; }
  const reset = readReset(location.hash);
  if (reset && await newPasswordFlow(sb, reset)) ({ data: { session } } = await sb.auth.getSession()); // jetzt mit diesem Konto angemeldet
  else if (recovery && session) await newPasswordFlow(sb);
  else if (expired) await noticeScreen('Link abgelaufen', 'Dieser Link gilt nicht mehr. Bitte lass dir einen neuen schicken.');
  if (/access_token|type=signup|error_code/.test(location.hash)) history.replaceState(null, '', location.pathname);

  let user = session?.user;
  if (!user && last && failure && isOffline(failure)) user = last; // Funkloch ist kein Grund zum Abmelden
  user ??= (await loginFlow(sb)).user;
  const name = user.user_metadata?.name || user.name || '';
  local.set(LAST, JSON.stringify({ id: user.id, email: user.email, name }));
  hideGate();
  try { navigator.storage?.persist?.(); } catch { /* nicht überall verfügbar */ }

  const store = createStore({ remote: remoteFor(user.id), cache: cacheFor(user.id), newId: newUid, onStatus, onError });
  const visible = () => document.visibilityState === 'visible';
  document.addEventListener('visibilitychange', () => { if (visible() && store.isStale(15000)) store.load(); });
  // Läuft noch ein Versuch aus der Zeit ohne Internet, danach gleich noch einmal
  addEventListener('online', async () => { await store.load(); if (store.pendingCount || store.isStale(15000)) store.load(); });
  setInterval(() => { if (visible() && (store.pendingCount || store.isStale(290000))) store.load(); }, 60000);
  started = true;

  const leave = async () => {
    leaving = true;
    local.set(LAST, 'null');
    try { await caches.delete(CACHE); } catch { /* nicht verfügbar */ }
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    location.reload();
  };
  return {
    store, name, email: user.email, signOut: leave,
    /** Fragt die KI, was auf dem Foto zu essen ist. @returns {Promise<{ teile?: object[], error?: string }>} */
    async look(image, hint) {
      const { data } = await sb.auth.getSession();
      const res = await fetch(CONFIG.PHOTO_URL, { method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token || ''}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ image, hint }), signal: AbortSignal.timeout?.(60000) });
      return res.json();
    },
    feedback: {
      send: ({ kind, message, details }) => run(sb.from('feedback').insert({ kind, message, details })),
      list: () => run(sb.from('feedback').select('id,kind,message,status,answer,created_at,updated_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50)),
    },
    admin: {
      check: () => run(sb.rpc('is_admin')),
      stats: () => run(sb.rpc('admin_stats')),
      reports: () => run(sb.rpc('admin_feedback')),
      answer: (id, status, text) => run(sb.rpc('admin_answer', { p_id: id, p_status: status, p_answer: text })),
      /** Link für jemanden, der sein Passwort vergessen hat. '' wenn es das Konto nicht mehr gibt. */
      async resetLink(email) {
        const { data } = await sb.auth.getSession();
        const res = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/reset-link`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${data.session?.access_token || ''}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ email }), signal: AbortSignal.timeout?.(20000) });
        if (!res.ok) throw new Error(`reset-link: ${res.status}`);
        const { token } = await res.json();
        return token ? resetLink(token) : '';
      },
      async signupOpen() {
        const res = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: CONFIG.SUPABASE_ANON_KEY } });
        return !(await res.json()).disable_signup;
      },
    },
    async deleteAccount() { await run(sb.rpc('delete_account')); await leave(); },
  };
}
