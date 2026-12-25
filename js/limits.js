/* Admin-Bereich, rechnender Teil: Wie voll ist was, wann war jemand da? Rein und getestet. */
const MB = 1024 ** 2;
const GB = 1024 ** 3;

/** Grenze des kostenlosen Tarifs von Supabase, geprüft am 23.12.2026. */
export const FREE_DB = 500 * MB;

const number = (n, digits) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });
export function size(bytes) {
  if (bytes >= GB) return `${number(bytes / GB, 1)} GB`;
  if (bytes >= MB) return `${number(bytes / MB, bytes < 10 * MB ? 1 : 0)} MB`;
  return `${number(Math.ceil(bytes / 1024), 0)} KB`;
}
/** @returns {{ percent: number, text: string, level: 'ok'|'soon'|'now' }} ab 70 % bald, ab 90 % jetzt */
export function fill(used, limit) {
  const percent = (used / limit) * 100;
  return { percent: Math.min(100, percent), text: percent > 0 && percent < 1 ? 'unter 1 %' : `${Math.floor(percent)} %`, level: percent >= 90 ? 'now' : percent >= 70 ? 'soon' : 'ok' };
}
/** Wann war jemand zuletzt da? Auf Tage genau, das reicht. */
export function lastSeen(iso, now = new Date()) {
  if (!iso) return 'noch nie da';
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
  const days = Math.round((day(now) - day(new Date(iso))) / 864e5);
  return days <= 0 ? 'heute da' : days === 1 ? 'gestern da' : `vor ${days} Tagen da`;
}
