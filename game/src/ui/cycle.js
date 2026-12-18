// The Five Phases wheel: generation arrows around the rim, overcoming arrows across the star.
// Elements currently holding a vein glow; this is the always-visible reminder of the signature mechanic.
import { ELEMENT_INFO } from '../engine/wuxing.js';

const ORDER = ['wood', 'fire', 'earth', 'metal', 'water']; // clockwise generation order
const COL = { metal: '#dfe5ee', wood: '#6fd07a', water: '#5aa6f0', fire: '#f2623f', earth: '#e0ae48' };

export function cycleWheel(veins, size = 150) {
  const cx = 75; const cy = 76; const R = 52;
  const pos = ORDER.map((_, i) => [cx + R * Math.sin((i * 72 * Math.PI) / 180), cy - R * Math.cos((i * 72 * Math.PI) / 180)]);
  const at = (e) => pos[ORDER.indexOf(e)];
  const arrow = (a, b, col, dash, id, curve) => {
    const [x1, y1] = at(a); const [x2, y2] = at(b);
    const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
    const ux = dx / len; const uy = dy / len;
    const sx = x1 + ux * 15; const sy = y1 + uy * 15; const ex = x2 - ux * 17; const ey = y2 - uy * 17;
    const mx = (sx + ex) / 2 + (curve ? uy * -9 : 0); const my = (sy + ey) / 2 + (curve ? ux * 9 : 0);
    return `<path d="M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}" stroke="${col}" stroke-width="2" fill="none" ${dash ? 'stroke-dasharray="3 3"' : ''} marker-end="url(#${id})" opacity=".92"/>`;
  };
  const gen = ORDER.map((e, i) => arrow(e, ORDER[(i + 1) % 5], '#7fe39a', false, 'ag', true)).join('');
  const over = [['wood', 'earth'], ['earth', 'water'], ['water', 'fire'], ['fire', 'metal'], ['metal', 'wood']].map(([a, b]) => arrow(a, b, '#ff7a62', true, 'ao', false)).join('');
  const nodes = ORDER.map((e) => {
    const [x, y] = at(e);
    const lit = veins.includes(e);
    return `<g><circle cx="${x}" cy="${y}" r="13" fill="#0b1815" stroke="${COL[e]}" stroke-width="${lit ? 3.4 : 1.6}" ${lit ? `style="filter:drop-shadow(0 0 5px ${COL[e]})"` : 'opacity=".8"'}/><text x="${x}" y="${y + 6}" font-size="17" font-weight="900" text-anchor="middle" fill="${COL[e]}" font-family="serif">${ELEMENT_INFO[e].glyph}</text></g>`;
  }).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 150 152" xmlns="http://www.w3.org/2000/svg"><defs><marker id="ag" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#7fe39a"/></marker><marker id="ao" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#ff7a62"/></marker></defs>${gen}${over}${nodes}<text x="2" y="148" font-size="9.5" fill="#7fe39a">─ generates</text><text x="76" y="148" font-size="9.5" fill="#ff7a62">┄ overcomes</text></svg>`;
}
