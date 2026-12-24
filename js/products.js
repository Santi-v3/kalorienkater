/* Produkte von Open Food Facts (freie Datenbank, Lizenz ODbL): Barcode nachschlagen, nach Namen suchen. */
import { doubtful } from './nutrition.js';

const HOST = 'https://world.openfoodfacts.org';
const FIELDS = 'code,product_name,product_name_de,brands,serving_quantity,serving_quantity_unit,product_quantity_unit,nutriments';

/** Prüfziffer von EAN-8, UPC-A und EAN-13. Fängt Lesefehler und Tippfehler ab. */
export function validCode(code) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const digits = [...code].map(Number); const last = digits.pop();
  return (10 - (digits.reverse().reduce((s, d, i) => s + d * (i % 2 ? 1 : 3), 0) % 10)) % 10 === last;
}
/** Amerikanische Codes mit 12 Ziffern sind EAN-13 mit führender Null. */
export const cleanCode = (text) => { const c = String(text ?? '').replace(/\D/g, ''); return c.length === 12 ? `0${c}` : c; };

const number = (v, max) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const round = (n) => (n == null ? null : Math.round(n * 10) / 10);

/**
 * Macht aus einem Produkt ein Lebensmittel der App. Fehlen die Kalorien, ist per.kcal null.
 * @returns {{ code: string, name: string, brand: string, unit: 'g'|'ml', base: 100, portion: number|null, per: object, doubtful: boolean } | null}
 */
export function readProduct(p) {
  const name = String(p?.product_name_de || p?.product_name || '').trim().slice(0, 80);
  if (!name) return null;
  const n = p.nutriments || {};
  const kj = number(n['energy-kj_100g'] ?? n.energy_100g, 4000);
  const per = {
    kcal: round(number(n['energy-kcal_100g'], 950) ?? (kj == null ? null : kj / 4.184)),
    protein: round(number(n.proteins_100g, 100)), carbs: round(number(n.carbohydrates_100g, 100)), fat: round(number(n.fat_100g, 100)),
  };
  const liquid = /^(ml|cl|l)$/i.test(p.product_quantity_unit || p.serving_quantity_unit || '');
  const portion = number(p.serving_quantity, 2000);
  return {
    code: cleanCode(p.code), name, brand: String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].trim().slice(0, 40),
    unit: liquid ? 'ml' : 'g', base: 100, portion: portion && portion >= 1 ? round(portion) : null, per, doubtful: per.kcal != null && doubtful(per),
  };
}

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout?.(12000) });
  if (res.status === 404) return null;
  if (!res.ok) throw Object.assign(new Error('Open Food Facts antwortet nicht'), { status: res.status });
  return res.json();
}
/** @returns Lebensmittel oder null, wenn es das Produkt dort nicht gibt */
export async function byCode(code) {
  const data = await get(`${HOST}/api/v2/product/${encodeURIComponent(code)}.json?lc=de&fields=${FIELDS}`);
  return data?.product ? readProduct({ code, ...data.product }) : null;
}
/** Nur auf Knopfdruck aufrufen: Erlaubt sind 10 Suchen je Minute. */
export async function byName(text) {
  const q = new URLSearchParams({ search_terms: text, search_simple: 1, action: 'process', json: 1, page_size: 30, sort_by: 'unique_scans_n', lc: 'de', cc: 'de', fields: FIELDS });
  const data = await get(`${HOST}/cgi/search.pl?${q}`);
  const seen = new Set();
  return (data?.products || []).map(readProduct).filter((f) => f && f.per.kcal != null && !seen.has(f.code) && seen.add(f.code));
}
