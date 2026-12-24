/* Einsteins Napf: füllt sich über den Tag. Gezeichnet, der Kater dahinter ist echt. */

/** Feste Plätze der Futterstücke, von unten nach oben; so wächst der Haufen ruhig statt zu springen. */
const PIECES = (() => {
  const list = [];
  for (let row = 0; row < 6; row += 1) {
    const count = 13 - row * 2;
    for (let i = 0; i < count; i += 1) list.push([120 + (i - (count - 1) / 2) * 13.5 + ((row * 7 + i * 5) % 5) - 2, 45 - row * 7.5 + ((i * 3 + row) % 4), (i * 47 + row * 31) % 180, (i + row) % 3]);
  }
  return list;
})();
const COLORS = ['#b8773a', '#9a5b28', '#cf9150'];

/** @param {number} part  0 leer, 1 voll. @param {string} id  eigener Name für die Farbverläufe, wenn zwei Näpfe auf der Seite stehen */
export function bowl(part, id = 'bowl') {
  const count = Math.round(Math.max(0, Math.min(1, part)) * PIECES.length);
  return `<svg class="bowl" viewBox="0 0 240 112" aria-hidden="true">
    <defs><linearGradient id="${id}Side" x1="0" x2="1"><stop offset="0" stop-color="#2c9b4c"/><stop offset=".35" stop-color="#4cc870"/><stop offset="1" stop-color="#1c7a38"/></linearGradient>
      <linearGradient id="${id}In" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f4a21"/><stop offset="1" stop-color="#1c7a38"/></linearGradient></defs>
    <ellipse cx="120" cy="106" rx="92" ry="5" fill="rgba(0,0,0,.18)"/>
    <ellipse cx="120" cy="46" rx="104" ry="15" fill="url(#${id}In)"/>
    <g>${PIECES.slice(0, count).map(([x, y, turn, c]) => `<rect x="${(x - 7).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="14" height="10" rx="4.500" fill="${COLORS[c]}" stroke="#7d4a1e" stroke-width=".8" transform="rotate(${turn} ${x.toFixed(1)} ${y.toFixed(1)})"/>`).join('')}</g>
    <path d="M16 46a104 15 0 0 0 208 0l-20 50a12 12 0 0 1-11 8H47a12 12 0 0 1-11-8z" fill="url(#${id}Side)"/>
    <path d="M16 46a104 15 0 0 0 208 0" fill="none" stroke="#8be3a5" stroke-width="3" stroke-linecap="round"/>
    <text x="120" y="89" text-anchor="middle" font-size="21" font-weight="800" letter-spacing="1.500" fill="#fff" font-family="-apple-system,Inter,Helvetica,Arial,sans-serif">EINSTEIN</text></svg>`;
}
