/* Baut Einstein und die App-Symbole aus zwei freigestellten Fotos des echten Katers (tools/einstein/).
   Die Fotos bleiben unverändert; gezeichnet ist nur der Napf auf den App-Symbolen.

   node tools/draw-einstein.js      (braucht Playwright) */
import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { bowl } from '../js/bowl.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..');
/* Lage der Augen in Bildpunkten: Darüber liegen beide Fotos deckungsgleich, damit beim Miauen nur das Maul springt. */
const EYES = { zu: [[334, 417], [557, 412]], auf: [[329, 300], [532, 294]] };

/** Läuft im Browser. face: Punkt zwischen den Augen, unit: Bildbreite, auf die sich die Größe bezieht */
async function draw(o) {
  const load = async (src) => { const img = new window.Image(); img.src = src; await img.decode(); return img; };
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = o.size;
  const c = canvas.getContext('2d'); c.imageSmoothingQuality = 'high';
  if (o.bowl) { const g = c.createLinearGradient(0, 0, 0, o.size); g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#f59a23'); c.fillStyle = g; c.fillRect(0, 0, o.size, o.size); }
  const layer = document.createElement('canvas'); layer.width = layer.height = 2048;
  const l = layer.getContext('2d'); l.scale(2, 2); l.imageSmoothingQuality = 'high';
  const [[ax, ay], [bx, by]] = o.eyes; const scale = 252 / Math.hypot(bx - ax, by - ay);
  l.save(); l.translate(512, 410); l.rotate(-Math.atan2(by - ay, bx - ax)); l.scale(scale, scale); l.drawImage(await load(o.src), -(ax + bx) / 2, -(ay + by) / 2); l.restore();
  if (!o.bowl) { // unten und an den Seiten weich auslaufen
    l.globalCompositeOperation = 'destination-out';
    for (const [x0, y0, x1, y1] of [[0, 890, 0, 1012], [60, 0, 0, 0], [964, 0, 1024, 0]]) { const g = l.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); l.fillStyle = g; l.fillRect(0, 0, 1024, 1024); }
  }
  const s = o.unit / 1024;
  c.drawImage(layer, o.face[0] - 512 * s, o.face[1] - 410 * s, o.unit, o.unit);
  if (o.bowl) { const w = o.unit * 0.74; c.drawImage(await load(o.bowl), (o.size - w) / 2, o.size * o.floor - (w * 112) / 240, w, (w * 112) / 240); }
  return canvas.toDataURL(o.type, 0.88);
}
const svg = `data:image/svg+xml;base64,${Buffer.from(bowl(1).replace('<svg class="bowl"', '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="672"')).toString('base64')}`;
const icon = (size, zoom, floor) => ({ photo: 'zu', size, unit: size * zoom, face: [size / 2, size * 0.395], bowl: svg, floor, type: 'image/png' });
const figure = (photo) => ({ photo, size: 720, unit: 720, face: [360, 288], type: 'image/webp' });
const JOBS = {
  'icons/icon-512.png': icon(512, 0.98, 0.98), 'icons/icon-192.png': icon(192, 0.98, 0.98), 'icons/apple-touch-icon.png': icon(180, 0.98, 0.98), 'icons/icon-maskable-512.png': icon(512, 0.86, 0.9),
  'media/einstein-zu.webp': figure('zu'), 'media/einstein-auf.webp': figure('auf'),
};
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, { photo, ...job }] of Object.entries(JOBS)) {
  const src = `data:image/webp;base64,${fs.readFileSync(path.join(root, 'tools/einstein', `${photo}.webp`)).toString('base64')}`;
  const data = await page.evaluate(draw, { ...job, src, eyes: EYES[photo] });
  fs.writeFileSync(path.join(root, file), Buffer.from(data.split(',')[1], 'base64'));
}
await browser.close();
