/* Kleine Helfer: DOM, Zahlen, Datum, Symbole. */

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Text sicher in HTML einsetzen. Alle Daten aus der Datenbank und von Open Food Facts laufen hier durch. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Zum Vergleichen: klein, ohne Akzente und Umlautpunkte. */
export const plain = (s) => String(s ?? '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '');

/* ---------- Zahlen ---------- */
/** "12,5" → 12.5; Komma und Punkt sind beide ein Komma. NaN bei ungültiger oder negativer Eingabe. */
export function parseNumber(input) {
  const s = String(input ?? '').trim().replace(/\s/g, '').replace(',', '.');
  return /^\d+\.?\d*$|^\.\d+$/.test(s) ? Number(s) : NaN;
}
const format = (digits) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: digits });
const N0 = format(0); const N1 = format(1);
/** Ganze Zahl mit Tausenderpunkt. */
export const whole = (n) => N0.format(Math.round(n || 0) || 0);
/** Höchstens eine Stelle nach dem Komma. */
export const short = (n) => N1.format(n || 0);
/** Für Eingabefelder: ohne Tausenderpunkt. */
export const toInput = (n) => (n == null || Number.isNaN(n) ? '' : String(Math.round(n * 10) / 10).replace('.', ','));

/* ---------- Datum (immer lokale Zeit, nie UTC) ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
/** Tage weiterzählen, mittags gerechnet, damit die Zeitumstellung nicht stört. */
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + n, 12));
}
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const weekday = (iso) => DAYS[new Date(`${iso}T12:00:00`).getDay()];
export const shortDate = (iso) => `${Number(iso.slice(8))}. ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1]}`;
export function dayLabel(iso, now = today()) {
  if (iso === now) return 'Heute';
  if (iso === addDays(now, -1)) return 'Gestern';
  if (iso === addDays(now, 1)) return 'Morgen';
  return `${weekday(iso)}, ${shortDate(iso)}`;
}

/* ---------- Sonstiges ---------- */
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* privat-Modus */ } },
};
export const debounce = (fn, ms) => { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- Symbole (Linien-Stil, angelehnt an SF Symbols) ---------- */
const PATHS = {
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  chevron: '<path d="M2 2l6 6.5L2 15" />',
  chevronLeft: '<path d="M8 2 2 8.5 8 15"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
  share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M7 11H5v10h14V11h-2"/>',
  addSquare: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  barcode: '<path d="M3 8V5a1 1 0 0 1 1-1h3M17 4h3a1 1 0 0 1 1 1v3M21 16v3a1 1 0 0 1-1 1h-3M7 20H4a1 1 0 0 1-1-1v-3M7.5 8v8M10.5 8v8M13.5 8v8M16.5 8v8"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  starFull: '<path fill="currentColor" d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  sunrise: '<path d="M2.5 18.5h19M6 18.5a6 6 0 0 1 12 0M12 3.5v4M4.5 9.5l1.8 1.8M19.5 9.5l-1.8 1.8"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  apple: '<path d="M12 8c-2-1.6-6.8-1.2-6.8 4.4C5.200 17 8 20.500 10 20.500c.8 0 1.200-.4 2-.4s1.200.4 2 .4c2 0 4.800-3.500 4.800-8.100C18.800 6.800 14 6.400 12 8zM12 8c0-2 1-3.800 3-4.500"/>',
  bolt: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>',
  scale: '<rect x="3.500" y="4" width="17" height="16" rx="3.500"/><path d="M8 10.500a5 5 0 0 1 8 0zM12 10.500l1.300-2.200"/>',
};
export function icon(name, cls = '') {
  const narrow = name.startsWith('chevron');
  return `<svg class="${cls}" viewBox="${narrow ? '0 0 10 17' : '0 0 24 24'}" fill="none" stroke="currentColor" stroke-width="${narrow ? 2.4 : 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;
}
export const chevron = () => icon('chevron', 'chev');
