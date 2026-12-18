// Original Eastern ink-wash SVG illustrations with distinct backdrops by card category,
// sect-specific cultivator silhouettes/weapons/auras, high-realm halos, and layered spirit beasts.
import { ELEMENT_INFO } from '../engine/wuxing.js';

const PAL = {
  metal: { sky1: '#596b82', sky2: '#141b26', hi: '#eef3fa', mid: '#8fa1b8', glow: '#dceaff', accent: '#c5d6f0' },
  wood: { sky1: '#2d6e42', sky2: '#091f12', hi: '#b6f5b4', mid: '#48a65a', glow: '#d2ffc4', accent: '#7ce08b' },
  water: { sky1: '#245d9e', sky2: '#07172e', hi: '#bfe2ff', mid: '#478fd6', glow: '#9fe6ff', accent: '#6bc4ff' },
  fire: { sky1: '#b23b1e', sky2: '#280705', hi: '#ffdb8a', mid: '#f26230', glow: '#ffb85e', accent: '#ff8a48' },
  earth: { sky1: '#9e742b', sky2: '#261805', hi: '#ffe6a3', mid: '#c99438', glow: '#ffd978', accent: '#e8bc5c' },
  none: { sky1: '#695b45', sky2: '#1a150c', hi: '#f5ebd0', mid: '#b5a278', glow: '#fff0bf', accent: '#dbc896' },
};
const INK = '#0d0b09';
let uid = 0;
const f = (n) => Math.round(n * 10) / 10;

// Category-distinct atmospheric backdrops so cards stop sharing the same mountain template.
function backdrop(el, type, seed, realm = 1) {
  const p = PAL[el] ?? PAL.none;
  const id = `g${uid++}`;
  const s = seed % 5;
  const grad = `<defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="${type === 'technique' ? '1' : '0'}" y2="1"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>
    <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${p.glow}" stop-opacity=".95"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
  </defs><rect width="160" height="110" fill="url(#${id})"/>`;
  let scene = '';
  if (type === 'artifact') {
    scene = `<circle cx="80" cy="56" r="46" fill="url(#${id}s)" opacity=".55"/>
      <circle cx="80" cy="56" r="36" fill="none" stroke="${p.hi}" stroke-width=".7" stroke-dasharray="3 4" opacity=".5"/>
      <path d="M26 98 L42 86 H118 L134 98Z" fill="${INK}" opacity=".55"/><path d="M42 86 H118" stroke="${p.hi}" stroke-width="1" opacity=".45"/>`;
  } else if (type === 'manual') {
    scene = `<rect x="0" y="0" width="160" height="110" fill="#2a1f12" opacity=".32"/>
      <path d="M0 14 H160 M0 96 H160" stroke="${p.hi}" stroke-width=".8" opacity=".28"/>
      <circle cx="128" cy="24" r="18" fill="url(#${id}s)" opacity=".5"/>
      <path d="M12 22 V88 M148 22 V88" stroke="${p.accent}" stroke-width="1.2" opacity=".3"/>`;
  } else if (type === 'formation') {
    scene = `<circle cx="80" cy="60" r="54" fill="url(#${id}s)" opacity=".35"/>
      <path d="M0 60 H160 M80 0 V110 M20 10 L140 110 M140 10 L20 110" stroke="${p.hi}" stroke-width=".5" opacity=".2"/>`;
  } else if (type === 'talisman') {
    scene = `<circle cx="80" cy="55" r="44" fill="url(#${id}s)" opacity=".45"/>
      <path d="M16 96 Q44 74 36 42 M144 96 Q116 74 124 42" stroke="${p.hi}" stroke-width="2" fill="none" opacity=".18"/>`;
  } else if (type === 'pill') {
    scene = `<circle cx="80" cy="56" r="40" fill="url(#${id}s)" opacity=".5"/>
      <path d="M24 102 Q80 82 136 102Z" fill="${INK}" opacity=".5"/><path d="M40 76 Q32 48 56 30 M120 76 Q128 48 104 30" stroke="${p.glow}" stroke-width="2" fill="none" opacity=".2"/>`;
  } else if (type === 'technique') {
    scene = `<path d="M-10 88 Q62 ${38 - s * 5} 170 ${14 + s * 4}" stroke="${p.hi}" stroke-width="18" fill="none" opacity=".1"/>
      <path d="M-10 98 Q80 ${64 + s * 4} 170 ${32 - s * 3}" stroke="${p.accent}" stroke-width="2" fill="none" opacity=".35"/>
      <circle cx="${46 + s * 18}" cy="${30 + s * 5}" r="22" fill="url(#${id}s)" opacity=".4"/>`;
  } else if (type === 'ritual') {
    scene = `<rect x="64" y="0" width="32" height="110" fill="url(#${id}h)" opacity=".6"/>
      <path d="M0 90 Q35 72 72 86 T160 80 L160 110 L0 110Z" fill="${INK}" opacity=".55"/>
      <path d="M0 24 Q42 8 82 20 T160 14" stroke="${p.hi}" stroke-width="1.2" fill="none" opacity=".35"/>`;
  } else if (type === 'beast') {
    const ridge = s % 2 === 0
      ? `M0 84 Q34 52 68 78 Q106 38 160 72 L160 110 L0 110Z`
      : `M0 70 Q46 92 92 52 Q128 32 160 66 L160 110 L0 110Z`;
    scene = `<circle cx="${36 + s * 22}" cy="30" r="32" fill="url(#${id}s)" opacity=".65"/>
      <path d="${ridge}" fill="${INK}" opacity=".48"/>
      <path d="M0 98 Q50 86 100 96 T160 92 L160 110 L0 110Z" fill="${p.hi}" opacity=".14"/>`;
  } else {
    // Cultivator: vary between misty pavilion, bamboo grove, sword peaks, cloud dais.
    if (s === 0 || s === 3) {
      scene = `<circle cx="${118 - s * 12}" cy="28" r="24" fill="url(#${id}s)"/><circle cx="${118 - s * 12}" cy="28" r="9" fill="${p.hi}" opacity=".85"/>
        <path d="M18 110 V20 M24 110 V30 M134 110 V14 M142 110 V38" stroke="${INK}" stroke-width="2.5" opacity=".45"/>
        <path d="M18 42 L34 36 M24 58 L38 50 M134 36 L118 30 M142 54 L126 48" stroke="${p.hi}" stroke-width="1.2" opacity=".28"/>
        <path d="M0 92 Q50 80 100 92 T160 88 L160 110 L0 110Z" fill="${INK}" opacity=".55"/>`;
    } else if (s === 1) {
      scene = `<circle cx="80" cy="34" r="28" fill="url(#${id}s)" opacity=".75"/>
        <path d="M16 74 L32 64 H128 L144 74 L132 76 H28Z" fill="${INK}" opacity=".55"/>
        <path d="M26 76 V110 M134 76 V110" stroke="${INK}" stroke-width="3" opacity=".55"/>
        <path d="M0 94 Q80 82 160 94 L160 110 L0 110Z" fill="${p.hi}" opacity=".14"/>`;
    } else {
      scene = `<circle cx="${124 - s * 14}" cy="24" r="24" fill="url(#${id}s)"/><circle cx="${124 - s * 14}" cy="24" r="8" fill="${p.hi}" opacity=".85"/>
        <path d="M0 84 L28 42 L52 72 L80 28 L108 68 L138 46 L160 76 L160 110 L0 110Z" fill="${INK}" opacity=".45"/>
        <path d="M0 96 Q44 82 86 92 T160 88 L160 110 L0 110Z" fill="${p.hi}" opacity=".16"/>`;
    }
  }
  const prestige = realm >= 3
    ? `<circle cx="80" cy="54" r="${realm >= 4 ? 44 : 36}" fill="url(#${id}h)"/><circle cx="80" cy="54" r="${realm >= 4 ? 40 : 32}" fill="none" stroke="#ffe599" stroke-width="1" stroke-dasharray="4 3" opacity=".65"/>`
    : '';
  return `${grad}${scene}${prestige}`;
}

// ---------- reusable props ----------
const sword = (x, y, len, ang, col, hi) => `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M-2 0 L-1.4 ${-len} L0 ${-len - 6} L1.4 ${-len} L2 0Z" fill="${col}" stroke="${INK}" stroke-width=".4"/><line x1="0" y1="${-len - 2}" x2="0" y2="-2" stroke="${hi}" stroke-width=".9"/><rect x="-7" y="-1" width="14" height="3" rx="1.4" fill="#d9b45a" stroke="${INK}" stroke-width=".4"/><rect x="-1.6" y="2" width="3.2" height="8" fill="#5e3418"/></g>`;
const flame = (x, y, s, col, hi) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-10 -8 -7 -22 0 -32 C3 -20 12 -14 7 -5 C4 -1 2 0 0 0Z" fill="${col}"/><path d="M0 -2 C-5 -7 -2 -14 1 -20 C4 -13 6 -8 3 -3Z" fill="${hi}"/></g>`;
const lotus = (x, y, s, col, hi = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-14 -3 -18 -11 -14 -17 C-7 -14 -2 -7 0 0Z" fill="${col}" opacity=".78"/><path d="M0 0 C14 -3 18 -11 14 -17 C7 -14 2 -7 0 0Z" fill="${col}" opacity=".78"/><path d="M0 0 C-7 -7 -7 -15 0 -22 C7 -15 7 -7 0 0Z" fill="${col}"/><path d="M0 -4 C-3 -9 -2 -13 0 -17 C2 -13 3 -9 0 -4Z" fill="${hi}" opacity=".45"/></g>`;

function person(el, o = {}) {
  const p = PAL[el] ?? PAL.none;
  const robe = o.robe ?? p.mid;
  const robe2 = o.robe2 ?? p.sky2;
  const trim = o.trim ?? p.hi;
  const cx = o.x ?? 80;
  const s = o.s ?? 1;
  const lean = o.lean ?? 0;
  let out = `<g transform="translate(${cx} 102) scale(${s}) rotate(${lean}) translate(-80 -102)">`;
  if (o.aura) out += `<circle cx="80" cy="60" r="34" fill="none" stroke="${o.aura}" stroke-width="1.3" opacity=".6"/><path d="M44 82 Q34 52 54 32 M116 82 Q126 52 106 32" stroke="${o.aura}" stroke-width="2" fill="none" opacity=".55"/>`;
  out += `<ellipse cx="80" cy="103" rx="28" ry="4.5" fill="${INK}" opacity=".55"/>`;
  if (o.cape) out += `<path d="M62 60 Q40 78 36 102 H124 Q120 78 98 60Z" fill="${robe2}" opacity=".85"/>`;
  out += `<path d="M58 102 L65 60 Q80 50 95 60 L102 102Z" fill="${robe}" stroke="${INK}" stroke-width=".7"/>`;
  out += `<path d="M67 60 L80 80 L93 60" fill="${robe2}" opacity=".55"/><path d="M68 60 L80 80 L92 60" stroke="${trim}" stroke-width="1.4" fill="none"/>`;
  out += `<path d="M64 64 L48 88 L59 92 L70 74Z M96 64 L112 88 L101 92 L90 74Z" fill="${robe}" stroke="${INK}" stroke-width=".6"/>`;
  out += `<rect x="65" y="79" width="30" height="4.5" rx="1" fill="${trim}"/><path d="M75 83 L72 101 M85 83 L88 101" stroke="${trim}" stroke-width="1.8"/>`;
  if (o.hair2) out += `<path d="M71 46 Q62 72 68 92 M89 46 Q98 72 92 92" stroke="${o.hair2}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  out += `<circle cx="80" cy="45" r="8.8" fill="#f0d0ab" stroke="${INK}" stroke-width=".6"/>`;
  out += `<path d="M71 43 Q80 28 89 43 Q86 35 80 35 Q74 35 71 43Z" fill="${o.hair ?? INK}"/>`;
  if (o.hat === 'topknot' || !o.hat) out += `<circle cx="80" cy="31" r="3.8" fill="${o.hair ?? INK}"/><rect x="76" y="34" width="8" height="2.2" fill="${trim}"/>`;
  if (o.hat === 'straw') out += `<path d="M58 42 Q80 22 102 42 Q80 36 58 42Z" fill="#d9b66a" stroke="${INK}" stroke-width=".8"/><path d="M65 39 Q80 34 95 39" stroke="${trim}" stroke-width="1" fill="none" opacity=".7"/>`;
  if (o.hat === 'crown') out += `<path d="M70 38 L73 25 L80 32 L87 25 L90 38Z" fill="${trim}" stroke="${INK}" stroke-width=".6"/><circle cx="80" cy="28" r="2" fill="${p.accent}"/>`;
  if (o.hat === 'hood') out += `<path d="M67 52 Q80 20 93 52 L87 52 Q80 35 73 52Z" fill="${robe}" stroke="${INK}" stroke-width=".6"/>`;
  if (o.hat === 'bald') out += `<circle cx="77" cy="39" r=".9" fill="${trim}"/><circle cx="80" cy="38" r=".9" fill="${trim}"/><circle cx="83" cy="39" r=".9" fill="${trim}"/>`;
  if (o.hat === 'ribbon') out += `<circle cx="80" cy="31" r="3.8" fill="${o.hair ?? INK}"/><path d="M76 34 Q54 42 46 58 M84 34 Q106 42 114 58" stroke="${trim}" stroke-width="2" fill="none" opacity=".85"/>`;
  out += `<path d="M75.5 45 h2.4 M82 45 h2.4" stroke="${INK}" stroke-width="1.2"/>`;
  if (o.beard) out += `<path d="M75 51 Q80 62 85 51" fill="${o.hair2 ?? '#dcd8ce'}"/>`;
  out += o.extra ?? '';
  return `${out}</g>`;
}

function formation(cx, cy, r, col) {
  let o = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="1.8"/><circle cx="${cx}" cy="${cy}" r="${r * 0.72}" fill="none" stroke="${col}" stroke-width="1" opacity=".85"/>`;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * 45 * Math.PI) / 180;
    const x1 = f(cx + Math.cos(a) * r * 0.72), y1 = f(cy + Math.sin(a) * r * 0.72);
    const x2 = f(cx + Math.cos(a) * r), y2 = f(cy + Math.sin(a) * r);
    o += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${col}" stroke-width="2.2"/>`;
    if (i % 2 === 0) o += `<circle cx="${f(cx + Math.cos(a) * r * 0.86)}" cy="${f(cy + Math.sin(a) * r * 0.86)}" r="2" fill="${col}"/>`;
  }
  return `<g opacity=".95">${o}<polygon points="${cx},${cy - r * 0.56} ${cx + r * 0.56},${cy} ${cx},${cy + r * 0.56} ${cx - r * 0.56},${cy}" fill="none" stroke="${col}" stroke-width="1" opacity=".75"/></g>`;
}

const pill = (col, hi = '#fff') => `<ellipse cx="80" cy="94" rx="34" ry="8" fill="#593518" stroke="${INK}" stroke-width=".8"/><path d="M54 88 Q52 72 80 72 Q108 72 106 88Z" fill="#704a24" stroke="${INK}" stroke-width=".7"/><circle cx="80" cy="54" r="24" fill="${col}" stroke="${INK}" stroke-width=".8"/><circle cx="71" cy="45" r="7" fill="${hi}" opacity=".5"/><circle cx="80" cy="54" r="32" fill="none" stroke="${col}" stroke-width="1.2" opacity=".6"/><path d="M62 28 Q56 16 68 10 M98 28 Q104 16 92 10" stroke="${hi}" stroke-width="1.5" fill="none" opacity=".45"/>`;
const talisman = (glyph, col) => `<path d="M80 6 V16" stroke="#c9962c" stroke-width="2.4"/><rect x="52" y="16" width="56" height="80" rx="2" fill="#f5d96c" stroke="#7d5210" stroke-width="2"/><rect x="58" y="22" width="44" height="68" fill="none" stroke="${col}" stroke-width="1"/><path d="M64 30 H96 M64 82 H96" stroke="${col}" stroke-width="2"/><path d="M62 34 L68 38 M98 34 L92 38 M62 78 L68 74 M98 78 L92 74" stroke="${col}" stroke-width="1.2"/><text x="80" y="66" font-size="34" font-weight="900" text-anchor="middle" fill="${col}" font-family="serif">${glyph}</text><path d="M72 96 L68 108 M80 96 V109 M88 96 L92 108" stroke="#c0182e" stroke-width="2"/>`;

function beast(el, kind, scale = 1) {
  const p = PAL[el] ?? PAL.none;
  const body = p.mid, hi = p.hi, dk = p.sky2;
  let o = `<ellipse cx="80" cy="100" rx="44" ry="6" fill="${INK}" opacity=".45"/>`;
  switch (kind) {
    case 'dragon':
      o += `<path d="M8 86 C26 30 56 98 84 54 C106 20 124 68 142 36" stroke="${dk}" stroke-width="19" fill="none" stroke-linecap="round"/>
        <path d="M8 86 C26 30 56 98 84 54 C106 20 124 68 142 36" stroke="${body}" stroke-width="14" fill="none" stroke-linecap="round"/>
        <path d="M10 86 C28 32 56 96 84 54 C106 22 124 66 142 36" stroke="${hi}" stroke-width="2.6" fill="none" stroke-dasharray="3 5"/>
        <path d="M126 30 L154 22 L146 44 L132 50Z" fill="${body}" stroke="${INK}" stroke-width=".7"/>
        <path d="M124 26 L128 8 L136 24 M134 26 L142 10 L146 24" fill="${hi}" stroke="${INK}" stroke-width=".5"/>
        <path d="M148 30 Q160 18 158 10 M144 46 Q158 56 154 64" stroke="${hi}" stroke-width="1.8" fill="none"/>
        <circle cx="141" cy="36" r="2.8" fill="#ffe68a"/><circle cx="141" cy="36" r="1" fill="${INK}"/>
        <path d="M82 56 L92 38 L100 54 M42 74 L50 56 L58 76" fill="${hi}" opacity=".85"/>`;
      break;
    case 'tiger':
      o += `<path d="M36 68 Q12 52 18 30" stroke="${hi}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="78" cy="76" rx="42" ry="20" fill="${hi}" stroke="${INK}" stroke-width=".8"/>
        <path d="M52 66 l4 18 M66 60 l2 22 M80 58 l1 24 M94 62 l-1 20" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="118" cy="60" r="18" fill="${hi}" stroke="${INK}" stroke-width=".8"/>
        <path d="M104 46 L108 33 L116 45 M122 45 L130 34 L134 49" fill="${hi}" stroke="${INK}" stroke-width=".7"/>
        <path d="M113 48 H123 M115 53 H121 M118 46 V57" stroke="${INK}" stroke-width="1.8"/>
        <rect x="46" y="86" width="10" height="16" rx="2" fill="${hi}" stroke="${INK}" stroke-width=".6"/>
        <rect x="96" y="86" width="10" height="16" rx="2" fill="${hi}" stroke="${INK}" stroke-width=".6"/>
        <circle cx="112" cy="59" r="2.2" fill="#ffd970"/><circle cx="124" cy="59" r="2.2" fill="#ffd970"/>
        <path d="M113 70 H123 L118 75Z" fill="#a83020"/>`;
      break;
    case 'bird':
      o += `<path d="M84 58 C46 50 18 24 8 14 C32 16 64 26 92 44Z" fill="${hi}" stroke="${INK}" stroke-width=".7"/>
        <path d="M86 60 C122 50 144 30 156 16 C132 18 106 28 84 46Z" fill="${hi}" stroke="${INK}" stroke-width=".7"/>
        <path d="M74 96 C58 70 60 44 84 34 C102 28 114 38 118 52 C100 54 94 72 74 96Z" fill="${body}" stroke="${INK}" stroke-width=".7"/>
        <path d="M74 92 C54 102 38 106 24 108 M80 94 C72 104 60 108 48 110 M84 94 C86 104 82 109 74 110" stroke="${p.glow}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M114 38 L130 44 L114 50Z" fill="#ffe17a" stroke="${INK}" stroke-width=".5"/><path d="M104 34 L112 20 L114 36" fill="${hi}"/><circle cx="107" cy="40" r="2.3" fill="${INK}"/>`;
      break;
    case 'tortoise':
      o += `<path d="M26 84 Q4 76 12 56 Q22 50 32 68" stroke="${hi}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
        <path d="M24 80 C16 58 34 50 38 68" stroke="${p.accent}" stroke-width="2.5" fill="none"/>
        <ellipse cx="78" cy="74" rx="46" ry="28" fill="${body}" stroke="${INK}" stroke-width="1"/>
        <path d="M46 74 H110 M62 50 L54 74 L62 98 M78 46 V102 M94 50 L102 74 L94 98" stroke="${INK}" stroke-width="1.8" fill="none" opacity=".65"/>
        <circle cx="132" cy="78" r="10" fill="${hi}" stroke="${INK}" stroke-width=".7"/><circle cx="135" cy="76" r="1.8" fill="${INK}"/>
        <rect x="46" y="92" width="13" height="10" rx="2" fill="${hi}" stroke="${INK}" stroke-width=".6"/><rect x="96" y="92" width="13" height="10" rx="2" fill="${hi}" stroke="${INK}" stroke-width=".6"/>`;
      break;
    case 'boar':
      o += `<path d="M36 62 L46 44 L54 60 L64 42 L74 58 L84 42 L94 60" fill="${hi}" stroke="${INK}" stroke-width=".7"/>
        <ellipse cx="76" cy="76" rx="40" ry="22" fill="${body}" stroke="${INK}" stroke-width=".8"/>
        <circle cx="114" cy="72" r="16" fill="${body}" stroke="${INK}" stroke-width=".8"/>
        <path d="M108 82 L128 86 L118 92Z" fill="#f6ebd0" stroke="${INK}" stroke-width=".6"/>
        <circle cx="116" cy="67" r="2.2" fill="#ffd970"/><circle cx="116" cy="67" r=".9" fill="${INK}"/>
        <rect x="46" y="90" width="10" height="14" rx="2" fill="${dk}"/><rect x="92" y="90" width="10" height="14" rx="2" fill="${dk}"/>`;
      break;
    case 'lynx':
      o += `<path d="M44 70 Q18 52 26 30" stroke="#cfe8ff" stroke-width="7.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="78" cy="78" rx="36" ry="18" fill="#d8ecff" stroke="${INK}" stroke-width=".8"/>
        <circle cx="112" cy="62" r="15" fill="#eef6ff" stroke="${INK}" stroke-width=".8"/>
        <path d="M100 50 L102 32 L111 47 M114 47 L122 33 L124 50" fill="#eef6ff" stroke="${INK}" stroke-width=".7"/>
        <path d="M102 32 L100 22 M122 33 L125 23" stroke="${INK}" stroke-width="2"/>
        <circle cx="107" cy="61" r="2.2" fill="#2a72c4"/><circle cx="118" cy="61" r="2.2" fill="#2a72c4"/>
        <rect x="52" y="90" width="8" height="14" rx="2" fill="#d8ecff"/><rect x="92" y="90" width="8" height="14" rx="2" fill="#d8ecff"/>`;
      break;
    case 'golem':
      o += `<rect x="48" y="42" width="64" height="54" rx="6" fill="${body}" stroke="${INK}" stroke-width="1"/>
        <rect x="60" y="18" width="40" height="28" rx="4" fill="${hi}" stroke="${INK}" stroke-width=".9"/>
        <rect x="24" y="48" width="22" height="40" rx="5" fill="${body}" stroke="${INK}" stroke-width=".9"/>
        <rect x="114" y="48" width="22" height="40" rx="5" fill="${body}" stroke="${INK}" stroke-width=".9"/>
        <circle cx="72" cy="32" r="4.5" fill="#ffcf66"/><circle cx="88" cy="32" r="4.5" fill="#ffcf66"/>
        <path d="M58 58 H102 M58 72 H102 M80 46 V94" stroke="${INK}" stroke-width="1.4" opacity=".5"/>
        <text x="80" y="69" font-size="14" text-anchor="middle" fill="#ffe6a3" font-family="serif">镇</text>`;
      break;
    case 'fox':
      o += [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M54 82 Q${16 + i * 5} ${68 - i * 6} ${12 + i * 9} ${32 + (i % 3) * 6}" stroke="#f3ecdb" stroke-width="5.2" fill="none" stroke-linecap="round"/><circle cx="${12 + i * 9}" cy="${32 + (i % 3) * 6}" r="2.2" fill="#c080ff"/>`).join('')
        + `<ellipse cx="74" cy="82" rx="28" ry="16" fill="#f3ecdb" stroke="${INK}" stroke-width=".7"/>
        <circle cx="100" cy="66" r="13.5" fill="#f3ecdb" stroke="${INK}" stroke-width=".7"/>
        <path d="M90 56 L92 40 L100 52 M103 52 L112 41 L112 58" fill="#f3ecdb" stroke="${INK}" stroke-width=".7"/>
        <circle cx="96" cy="65" r="2" fill="#8a3ab8"/><circle cx="106" cy="65" r="2" fill="#8a3ab8"/><path d="M99 73 H114" stroke="${INK}" stroke-width="1.2"/>`;
      break;
    default: break;
  }
  return scale === 1 ? o : `<g transform="translate(${80 * (1 - scale)} ${30 * (1 - scale)}) scale(${scale})">${o}</g>`;
}

const SUBJECTS = {
  iron_sleeve: (e) => person(e, { robe: '#526580', robe2: '#2a374a', lean: -3, extra: sword(114, 96, 44, 16, '#dbe3ee', '#fff') }),
  wandering_blade: (e) => person(e, { robe: '#394657', robe2: '#1f2833', hat: 'straw', cape: true, lean: 4, extra: sword(48, 94, 48, -26, '#d4dde8', '#fff') + `<path d="M30 58 Q56 44 82 54" stroke="#eef5ff" stroke-width="1.2" opacity=".55" fill="none"/>` }),
  cold_peak_saint: (e) => person(e, { robe: '#8ea6c7', robe2: '#3f536e', hat: 'crown', hair2: '#f0f5fc', cape: true, aura: '#dceaff', s: 1.08, extra: sword(116, 94, 54, 10, '#e8f1ff', '#fff') + sword(42, 76, 34, -22, '#cfe0f7', '#fff') }),
  gale_blades: () => [8, 28, 52, 78, 104, 130].map((x, i) => sword(x, 88 - (i % 3) * 14, 38, 60 + i * 4, '#e3ebf5', '#fff')).join('') + `<path d="M4 38 Q68 24 156 58" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none"/>`,
  swords_return: () => `<circle cx="80" cy="56" r="36" fill="none" stroke="#eef5ff" stroke-width="1.4" opacity=".6"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g transform="rotate(${i * 45} 80 56)">${sword(80, 34, 28, 0, '#e0e9f5', '#fff')}</g>`).join(''),
  breaking_needle: () => sword(80, 98, 76, 0, '#e6edf7', '#fff') + `<path d="M42 58 L118 58 M54 38 L106 78 M106 38 L54 78" stroke="#ffd870" stroke-width="1.6" opacity=".8"/>`,
  flying_sword: () => `<g transform="rotate(-26 80 58)">${sword(80, 88, 74, 0, '#c2e6ff', '#fff')}</g><path d="M18 92 Q58 80 128 36" stroke="#c2e6ff" stroke-width="2" opacity=".65" fill="none" stroke-dasharray="4 4"/>`,
  sword_canon: () => `<rect x="40" y="30" width="80" height="52" rx="3" fill="#f0e2be" stroke="#5f4210" stroke-width="1.8"/><path d="M48 42 H112 M48 52 H112 M48 62 H102 M48 72 H92" stroke="#5f4210" stroke-width="1" opacity=".55"/>` + sword(80, 82, 46, 0, '#d2dce8', '#fff'),
  sword_formation: () => formation(80, 58, 38, '#dceaff') + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 80 58)">${sword(80, 54, 22, 0, '#e6efff', '#fff')}</g>`).join(''),
  white_tiger: (e) => beast(e, 'tiger'),
  valley_herbalist: (e) => person(e, { robe: '#479455', robe2: '#23522b', hat: 'straw', extra: `<path d="M106 90 Q116 68 110 52" stroke="#367a3e" stroke-width="2.4" fill="none"/>` + lotus(110, 54, 0.72, '#a8f2aa') + `<ellipse cx="52" cy="88" rx="8" ry="6" fill="#9a6b32" stroke="${INK}" stroke-width=".6"/>` }),
  thornback_boar: (e) => beast(e, 'boar'),
  moss_hermit: (e) => person(e, { robe: '#356b38', robe2: '#1a381d', hat: 'hood', hair2: '#dcebd3', beard: true, extra: `<path d="M112 102 L106 46" stroke="#633a1a" stroke-width="2.8"/>` + lotus(106, 48, 0.8, '#a8f2aa') }),
  azure_dragon: (e) => beast(e, 'dragon'),
  spring_rain: () => [18, 42, 68, 92, 116, 138].map((x, i) => `<path d="M${x} ${18 + i * 4} l-5 20 M${x + 12} ${42 + i * 3} l-5 16" stroke="#d2edff" stroke-width="1.6" opacity=".75"/>`).join('') + lotus(80, 98, 1.75, '#a2f2a6'),
  strangling_vines: () => `<path d="M24 102 C18 68 62 68 50 38 C46 22 72 18 82 30 M92 102 C114 68 78 58 102 36 C114 24 134 32 134 48" stroke="#2c7c38" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M24 102 C18 68 62 68 50 38" stroke="#8ff09c" stroke-width="1.6" fill="none"/><circle cx="102" cy="36" r="4" fill="#9c40d4"/><circle cx="50" cy="40" r="4" fill="#9c40d4"/>`,
  evergreen_sutra: () => `<rect x="42" y="34" width="76" height="48" rx="3" fill="#efe6bd" stroke="#2c6b3b" stroke-width="1.8"/><path d="M80 34 V82" stroke="#2c6b3b" stroke-width="1.2" opacity=".65"/>` + lotus(80, 82, 1.2, '#62d474'),
  jade_pendant: () => `<path d="M80 12 V38" stroke="#d49e38" stroke-width="2.4"/><circle cx="80" cy="62" r="26" fill="#7be0a2" stroke="#ebca70" stroke-width="3"/><circle cx="80" cy="62" r="9" fill="${INK}" opacity=".55"/><path d="M68 48 Q80 42 92 48" stroke="#fff" stroke-width="1.6" fill="none" opacity=".65"/><path d="M80 88 V104" stroke="#c02820" stroke-width="3"/>`,
  gathering_array: () => formation(80, 58, 38, '#a6f2a8') + lotus(80, 68, 0.9, '#7fe090'),
  mist_dancer: (e) => person(e, { robe: '#3272c4', robe2: '#153a6e', hat: 'ribbon', hair2: '#d8eeff', hair: '#122b52', lean: 5, extra: `<path d="M26 98 Q62 78 82 96 T144 88" stroke="#d8eeff" stroke-width="3.2" opacity=".65" fill="none"/><path d="M46 66 Q32 44 54 34" stroke="#d8eeff" stroke-width="2" fill="none" opacity=".75"/>` }),
  tide_warden: (e) => person(e, { robe: '#264d8c', robe2: '#10254a', hat: 'crown', aura: '#8acbff', cape: true, extra: `<path d="M108 102 L110 38" stroke="#cfe4f7" stroke-width="2.8"/><path d="M100 42 Q110 26 120 42" stroke="#cfe4f7" stroke-width="2.8" fill="none"/>` }),
  frost_lynx: (e) => beast(e, 'lynx'),
  black_tortoise: (e) => beast(e, 'tortoise'),
  mirror_lake: () => `<ellipse cx="80" cy="76" rx="58" ry="20" fill="#9bd4ff" opacity=".75"/><ellipse cx="80" cy="76" rx="40" ry="13" fill="#edf8ff" opacity=".65"/>` + person('water', { robe: '#264c8a', s: 0.58, x: 80 }) + `<path d="M36 96 Q60 88 84 96 T128 96" stroke="#fff" stroke-width="1.2" opacity=".7" fill="none"/>`,
  cloud_step: () => `<ellipse cx="58" cy="84" rx="34" ry="10" fill="#eaf6ff" opacity=".9"/><ellipse cx="100" cy="78" rx="28" ry="9" fill="#eaf6ff" opacity=".92"/><path d="M46 68 L58 46 M72 72 L84 50 M96 66 L108 44" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  spirit_mirror: () => `<circle cx="80" cy="54" r="30" fill="#d9ecff" stroke="#d4a644" stroke-width="4.5"/><circle cx="80" cy="54" r="22" fill="#64a2ea" opacity=".55"/><path d="M62 44 Q72 34 88 38" stroke="#fff" stroke-width="2.8" fill="none" opacity=".85"/><rect x="76" y="84" width="8" height="16" fill="#d4a644"/>`,
  ember_acolyte: (e) => person(e, { robe: '#bd4028', robe2: '#5c150c', extra: flame(50, 92, 1.05, '#ff7232', '#ffda78') + flame(110, 92, 1.05, '#ff7232', '#ffda78') }),
  crimson_fist: (e) => person(e, { robe: '#8c2818', robe2: '#400e08', hair: '#69180a', lean: -5, extra: flame(46, 90, 1.25, '#ff5624', '#ffe28a') + flame(114, 90, 1.25, '#ff5624', '#ffe28a') }),
  blood_lotus: (e) => person(e, { robe: '#5e1024', robe2: '#2e0510', hat: 'ribbon', hair2: '#c92440', aura: '#ff6478', extra: lotus(80, 104, 1.6, '#e0304c') + lotus(54, 100, 1.0, '#b21e38') }),
  vermilion_bird: (e) => beast(e, 'bird'),
  phoenix_strike: () => beast('fire', 'bird', 0.84) + flame(36, 102, 1.4, '#ff6836', '#ffe48a') + flame(126, 102, 1.2, '#ff6836', '#ffe48a'),
  blood_sea: () => `<rect x="42" y="34" width="76" height="48" rx="3" fill="#e0bfa6" stroke="#7d1c0c" stroke-width="1.8"/><path d="M50 54 Q64 44 78 54 T106 54 M50 66 Q64 56 78 66 T106 66" stroke="#c4162c" stroke-width="2.4" fill="none"/>`,
  soul_banner: () => `<path d="M58 14 V102" stroke="#663a18" stroke-width="3.5"/><path d="M60 18 H118 L104 42 L118 68 H60Z" fill="#7d1230" stroke="${INK}" stroke-width=".8"/><circle cx="88" cy="43" r="10" fill="none" stroke="#ffbdcc" stroke-width="1.6"/><circle cx="88" cy="43" r="3" fill="#ffbdcc"/>`,
  stone_gate: (e) => person(e, { robe: '#a87f2a', robe2: '#594212', s: 1.05, extra: `<rect x="34" y="54" width="16" height="48" fill="#6b5938" stroke="${INK}" stroke-width=".7" opacity=".85"/><rect x="110" y="54" width="16" height="48" fill="#6b5938" stroke="${INK}" stroke-width=".7" opacity=".85"/><rect x="28" y="46" width="104" height="10" fill="#7c6842" stroke="${INK}" stroke-width=".7" opacity=".9"/>` }),
  bronze_monk: (e) => person(e, { robe: '#c28020', robe2: '#6e450c', hat: 'bald', aura: '#ffe18a', extra: `<rect x="42" y="80" width="13" height="12" rx="3" fill="#eab850" stroke="${INK}" stroke-width=".6"/><rect x="105" y="80" width="13" height="12" rx="3" fill="#eab850" stroke="${INK}" stroke-width=".6"/>` }),
  clay_golem: (e) => beast(e, 'golem'),
  rising_mountain: () => `<path d="M16 104 L62 24 L86 56 L108 32 L144 104Z" fill="#cf9b3f" stroke="${INK}" stroke-width=".8"/><path d="M62 24 L74 44 L54 48Z" fill="#fff" opacity=".65"/><circle cx="80" cy="60" r="14" fill="#ffdc7a" opacity=".55"/>`,
  golden_bell: () => `<path d="M48 92 Q50 40 80 30 Q110 40 112 92Z" fill="#e8b44c" stroke="#6e4a0c" stroke-width="2.4"/><rect x="73" y="18" width="14" height="12" rx="2" fill="#7a5410"/><circle cx="80" cy="96" r="5" fill="#7a5410"/><path d="M58 56 H102 M56 72 H104" stroke="#7a5410" stroke-width="1.4" opacity=".65"/>`,
  suppression_array: () => formation(80, 58, 38, '#ffe69e') + `<text x="80" y="64" font-size="22" font-weight="900" text-anchor="middle" fill="#ffe69e" font-family="serif">镇</text>`,
  outer_disciple: (e) => person(e, { robe: '#ad9d78', robe2: '#5c523c', extra: `<path d="M108 102 L108 50" stroke="#6b3e1d" stroke-width="2.4"/>` }),
  rogue_cultivator: (e) => person(e, { robe: '#525260', robe2: '#25252e', hat: 'straw', cape: true, extra: `<rect x="104" y="76" width="10" height="15" rx="4" fill="#c29248" stroke="${INK}" stroke-width=".6"/>` + sword(52, 94, 34, -22, '#ccd4e0', '#fff') }),
  fox_kit: (e) => beast(e, 'fox'),
  wheel_turning: () => formation(80, 58, 36, '#fff2c8') + `<path d="M80 22 A36 36 0 0 1 116 58" stroke="#fff" stroke-width="3.5" fill="none"/>`,
  overcoming_palm: () => `<path d="M58 98 L56 54 L66 54 L68 68 L72 44 L80 44 L80 64 L86 48 L96 50 L92 72 L104 62 L110 70 L98 98Z" fill="#f1d3b0" stroke="${INK}" stroke-width="1.2"/><circle cx="80" cy="60" r="36" fill="none" stroke="#fff1c4" stroke-width="1.6" opacity=".65"/>`,
  soul_siphon: () => `<path d="M22 26 Q80 60 138 26" stroke="#c080ff" stroke-width="3.5" fill="none"/><path d="M34 90 Q80 48 126 90" stroke="#c080ff" stroke-width="2.8" fill="none" opacity=".75"/><circle cx="80" cy="58" r="12" fill="#f0dbff" opacity=".85"/>`,
  nether_curse: () => `<circle cx="80" cy="58" r="32" fill="none" stroke="#c080ff" stroke-width="2.2"/><path d="M80 24 L89 52 L116 52 L94 68 L102 94 L80 78 L58 94 L66 68 L44 52 L71 52Z" fill="#3a0f52" stroke="#c080ff" stroke-width="1"/><circle cx="72" cy="56" r="2.6" fill="#f0dbff"/><circle cx="88" cy="56" r="2.6" fill="#f0dbff"/>`,
  piercing_eye: () => `<path d="M24 58 Q80 18 136 58 Q80 98 24 58Z" fill="#fff2c8" stroke="#6b4a12" stroke-width="2.4"/><circle cx="80" cy="58" r="17" fill="#d49e2c"/><circle cx="80" cy="58" r="7.5" fill="${INK}"/><path d="M80 10 V28 M48 20 L56 32 M112 20 L104 32" stroke="#ffe08a" stroke-width="2.2"/>`,
  twin_fish: () => `<circle cx="80" cy="58" r="34" fill="#f3e8ca" stroke="${INK}" stroke-width="1"/><path d="M80 24 A34 34 0 0 1 80 92 A17 17 0 0 1 80 58 A17 17 0 0 0 80 24Z" fill="${INK}"/><circle cx="80" cy="41" r="5" fill="${INK}"/><circle cx="80" cy="75" r="5" fill="#f3e8ca"/>`,
  taichi_formation: () => formation(80, 58, 40, '#fff2c8') + `<circle cx="80" cy="58" r="13" fill="#f3e8ca"/><path d="M80 45 A13 13 0 0 1 80 71 A6.5 6.5 0 0 1 80 58 A6.5 6.5 0 0 0 80 45Z" fill="${INK}"/>`,
  five_elements_formation: () => formation(80, 58, 40, '#fff2c8') + ['#e8edf5', '#6fd07a', '#6bb4ff', '#ff6a3a', '#e0b050'].map((c, i) => `<circle cx="${80 + 28 * Math.cos((i * 72 - 90) * Math.PI / 180)}" cy="${58 + 28 * Math.sin((i * 72 - 90) * Math.PI / 180)}" r="6.5" fill="${c}" stroke="${INK}"/>`).join(''),
  qi_pill: () => pill('#8ff09c'), restoration_pill: () => pill('#ffe28a'), blood_pill: () => pill('#e0304c', '#ffccd4'), foundation_pill: () => pill('#e8b44c'),
  sealing_talisman: () => talisman('封', '#c0182e'), thunder_talisman: () => talisman('雷', '#c0182e') + `<path d="M112 18 L98 48 L112 48 L96 86" stroke="#c8ecff" stroke-width="3.2" fill="none"/>`, ward_talisman: () => talisman('护', '#c0182e'),
  tribulation_talisman: () => talisman('劫', '#7a1230') + `<path d="M38 18 L52 46 L38 46 L54 84" stroke="#fff" stroke-width="3" fill="none"/>`, dispel_talisman: () => talisman('破', '#c0182e'),
  bottleneck: () => person('none', { robe: '#ebe0b8', robe2: '#a89460', hair2: '#fff', aura: '#fff1c4', extra: `<path d="M80 4 V28" stroke="#fff7dc" stroke-width="3.5"/>` }),
  heavens_trial: () => `<path d="M80 4 L68 38 L88 38 L64 78 L86 78 L58 106" stroke="#edf8ff" stroke-width="4.5" fill="none"/><path d="M80 4 L68 38 L88 38 L64 78 L86 78 L58 106" stroke="#c080ff" stroke-width="10" fill="none" opacity=".38"/>` + person('none', { s: 0.56, x: 114, robe: '#ebe0b8' }),
};

export function cardArt(c) {
  const el = c.el ?? 'none';
  const subject = (SUBJECTS[c.id] ?? (() => person(el)))(el);
  let seed = 0;
  for (const ch of c.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  return `<svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${backdrop(el, c.type, seed, c.realm ?? 1)}${subject}</svg>`;
}

export function veinSigil(el) {
  const p = PAL[el] ?? PAL.none;
  const info = ELEMENT_INFO[el];
  return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><circle cx="40" cy="40" r="34" fill="${p.sky2}" stroke="${p.hi}" stroke-width="2.2"/><circle cx="40" cy="40" r="28" fill="none" stroke="${p.mid}" stroke-width="1.2"/>${shapeFor(info.shape, p)}<text x="40" y="52" font-size="30" font-weight="900" text-anchor="middle" fill="${p.hi}" font-family="serif">${info.glyph}</text></svg>`;
}
function shapeFor(shape, p) {
  const c = p.mid;
  switch (shape) {
    case 'circle': return `<circle cx="40" cy="40" r="16" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>`;
    case 'pillar': return `<rect x="34" y="14" width="12" height="52" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>`;
    case 'wave': return `<path d="M12 40 Q22 28 32 40 T52 40 T68 40" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>`;
    case 'triangle': return `<path d="M40 12 L66 60 L14 60Z" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>`;
    case 'square': return `<rect x="16" y="16" width="48" height="48" fill="none" stroke="${c}" stroke-width="2" opacity=".6"/>`;
    default: return '';
  }
}

export function elementBadge(el, size = 22) {
  const p = PAL[el] ?? PAL.none;
  const info = ELEMENT_INFO[el];
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="18" fill="${p.sky2}" stroke="${p.hi}" stroke-width="2.4"/><text x="20" y="28" font-size="22" font-weight="900" text-anchor="middle" fill="${p.hi}" font-family="serif">${info.glyph}</text></svg>`;
}

export function masterArt(el, flip = false) {
  const p = PAL[el] ?? PAL.none;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" ${flip ? 'style="transform:scaleX(-1)"' : ''}><defs><radialGradient id="mg${el}${flip ? 1 : 0}"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></radialGradient></defs><rect width="100" height="100" fill="url(#mg${el}${flip ? 1 : 0})"/><circle cx="50" cy="44" r="38" fill="${p.glow}" opacity=".18"/><path d="M14 100 Q16 66 50 62 Q84 66 86 100Z" fill="${p.mid}"/><path d="M38 66 L50 84 L62 66" fill="none" stroke="${p.hi}" stroke-width="2.4"/><circle cx="50" cy="42" r="15" fill="#f1d3b0"/><path d="M34 40 Q50 14 66 40 Q60 28 50 28 Q40 28 34 40Z" fill="${INK}"/><circle cx="50" cy="22" r="6" fill="${INK}"/><rect x="45" y="26" width="10" height="3" fill="${p.hi}"/><circle cx="44" cy="43" r="1.6" fill="${INK}"/><circle cx="56" cy="43" r="1.6" fill="${INK}"/><path d="M46 52 Q50 54 54 52" stroke="${INK}" fill="none" stroke-width="1.2"/><path d="M34 40 Q28 64 36 80 M66 40 Q72 64 64 80" stroke="${INK}" stroke-width="3" fill="none" opacity=".6"/></svg>`;
}

export function inkBackdrop() {
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16332f"/><stop offset=".6" stop-color="#0b1816"/><stop offset="1" stop-color="#060c0b"/></linearGradient><radialGradient id="moon"><stop offset="0" stop-color="#f3e9ce" stop-opacity=".75"/><stop offset="1" stop-color="#f3e9ce" stop-opacity="0"/></radialGradient></defs>
  <rect width="1280" height="720" fill="url(#bk)"/><circle cx="1170" cy="250" r="110" fill="url(#moon)"/><circle cx="1170" cy="250" r="34" fill="#f3e9ce" opacity=".72"/>
  <path d="M0 520 L160 360 L300 450 L500 300 L700 460 L920 320 L1100 430 L1280 340 L1280 720 L0 720Z" fill="#06100e" opacity=".7"/>
  <path d="M0 600 Q240 520 520 580 T1040 540 T1280 560 L1280 720 L0 720Z" fill="#091814" opacity=".9"/></svg>`;
}
