/* Foto vom Essen: verkleinern, Vorschlag der KI prüfen. Oben die reinen Rechenschritte. */
import { plain } from './util.js';
import { doubtful } from './nutrition.js';
import { BASICS } from './basics.js';

const number = (v, max) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null; };
/**
 * Macht aus der Antwort der KI Lebensmittel der App. Unsinniges fällt weg. Kennt die eingebaute Liste
 * genau diesen Namen, gelten deren Werte statt der geschätzten.
 */
export function readParts(list) {
  return (Array.isArray(list) ? list : []).slice(0, 8).map((t) => {
    const name = String(t?.name ?? '').trim().slice(0, 80); const amount = number(t?.menge, 3000);
    if (!name || !amount) return null;
    const known = BASICS.find((f) => plain(f.name) === plain(name));
    if (known) return { ...known, amount, unsure: false };
    const kcal = number(t?.kcal, 950);
    if (kcal == null) return null;
    const per = { kcal, protein: number(t.eiweiss, 100), carbs: number(t.kohlenhydrate, 100), fat: number(t.fett, 100) };
    return { name, brand: '', code: '', unit: t.einheit === 'ml' ? 'ml' : 'g', base: 100, portion: null, portionName: '', per, amount, unsure: doubtful(per) };
  }).filter(Boolean);
}
export const PROBLEMS = {
  limit: 'Für heute sind deine 40 Fotos aufgebraucht. Suche das Essen oder scanne den Barcode.',
  kontingent: 'Die kostenlosen KI-Antworten für heute sind aufgebraucht. Morgen geht es weiter.',
  einrichten: 'Die Foto-Erkennung ist gerade nicht eingerichtet.',
  stoerung: 'Das hat gerade nicht geklappt. Versuche es gleich noch einmal.',
};

/** Verkleinert auf höchstens 800 Punkte. Dabei fallen auch Ort und Uhrzeit aus der Datei weg. */
export async function shrink(file, size = 800) {
  const url = URL.createObjectURL(file);
  try {
    const img = new window.Image(); img.src = url; await img.decode();
    const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}
