/* Barcode mit der Kamera lesen. Das Bild bleibt auf dem Gerät: Gelesen wird im Browser,
   entweder mit dessen eigener Erkennung oder mit ZXing von jsDelivr. */
import { $ } from './util.js';
import { cleanCode, validCode } from './products.js';

const LIBRARY = 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/iife/ponyfill.min.js';
const WASM = 'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/reader/';
const formats = ['ean_13', 'ean_8', 'upc_a'];

const loadScript = (src) => new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = src; s.onload = resolve; s.onerror = () => { s.remove(); reject(new Error('Die Barcode-Erkennung konnte nicht geladen werden.')); };
  document.head.append(s);
});
let detector = null;
export function getDetector() {
  detector ??= (async () => {
    const known = await window.BarcodeDetector?.getSupportedFormats?.().catch(() => []);
    if (known?.includes('ean_13')) return new window.BarcodeDetector({ formats: formats.filter((f) => known.includes(f)) });
    if (!window.BarcodeDetectionAPI) await loadScript(LIBRARY);
    const { BarcodeDetector, prepareZXingModule } = window.BarcodeDetectionAPI;
    prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? WASM + path : prefix + path) } });
    return new BarcodeDetector({ formats });
  })().catch((e) => { detector = null; throw e; });
  return detector;
}
/** Erster gültiger Barcode im Bild oder ''. */
export async function readCode(source) {
  for (const { rawValue } of await (await getDetector()).detect(source)) { const code = cleanCode(rawValue); if (validCode(code)) return code; }
  return '';
}

/**
 * Zeigt die Kamera in `video` und meldet den ersten Barcode, der zweimal hintereinander gleich gelesen wurde.
 * @returns {Promise<() => void>}  beendet Kamera und Suche
 */
export async function watch(video, found) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  let on = true; let before = '';
  const stop = () => { on = false; stream.getTracks().forEach((t) => t.stop()); };
  if (!video.isConnected) { stop(); return stop; } // Fenster schon wieder zu
  video.srcObject = stream;
  try { await video.play(); await getDetector(); } catch (e) { stop(); throw e; }
  const look = async () => {
    if (!on) return;
    if (!video.isConnected) { stop(); return; }
    let code = '';
    try { if (video.readyState >= 2) code = await readCode(video); } catch { /* einzelnes Bild unlesbar */ }
    if (!on) return;
    if (code && code === before) { stop(); navigator.vibrate?.(60); found(code); return; }
    before = code || before;
    setTimeout(look, 120);
  };
  look();
  return stop;
}
export const cameraError = (e) => (e?.name === 'NotAllowedError' ? 'Die Kamera ist für diese App gesperrt. Erlaube sie in den Einstellungen des iPhones, oder tippe die Nummer ein.'
  : /geladen/.test(e?.message || '') ? 'Ohne Internet klappt die Erkennung noch nicht. Tippe die Nummer unter dem Barcode ein.' : 'Die Kamera ist gerade nicht erreichbar. Tippe die Nummer unter dem Barcode ein.');
export const scanBody = (line) => `<div class="scan-box"><video id="scanVideo" playsinline muted></video><span class="scan-line" aria-hidden="true"></span><img src="media/einstein-zu.webp" alt=""></div>
  <p class="scan-say" id="scanSay" role="status">${line}</p>
  <form class="section" id="codeForm"><div class="list"><label class="cell field"><span>Nummer</span><input id="codeInput" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="steht unter dem Barcode"></label></div>
  <button class="btn wide" style="margin-top:12px">Nachschlagen</button></form>`;
export const say = (text) => { const el = $('#scanSay'); if (el) el.textContent = text; };
