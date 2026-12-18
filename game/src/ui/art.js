// Original card illustrations, drawn as SVG from small reusable pieces: an ink-wash landscape tinted by the
// card's element, a spirit glow, and a subject (cultivator, beast, artifact, talisman, formation, technique).
import { ELEMENT_INFO } from '../engine/wuxing.js';

const PAL = {
  metal: { sky1: '#4a5668', sky2: '#161b24', hi: '#e8edf5', mid: '#9aa5b6', glow: '#dfe9ff' },
  wood: { sky1: '#2f6a3d', sky2: '#0b1f12', hi: '#a6f2a8', mid: '#4fae5c', glow: '#c9ffb8' },
  water: { sky1: '#2a5f9e', sky2: '#08162d', hi: '#b3dcff', mid: '#4f93d8', glow: '#9fe4ff' },
  fire: { sky1: '#a8391f', sky2: '#2a0905', hi: '#ffd37a', mid: '#ff6a3a', glow: '#ffb35c' },
  earth: { sky1: '#9a7430', sky2: '#2a1c07', hi: '#ffe39a', mid: '#cf9b3f', glow: '#ffd87a' },
  none: { sky1: '#6b5d45', sky2: '#1c170d', hi: '#f1e6c8', mid: '#b9a77f', glow: '#fff1c4' },
};
const INK = '#0d0b09';
let uid = 0;

const f = (n) => Math.round(n * 10) / 10;

function backdrop(el, seed) {
  const p = PAL[el] ?? PAL.none;
  const id = `g${uid++}`;
  const s = seed % 7;
  const m1 = `M0 78 L${12 + s * 3} 52 L${30 + s * 2} 66 L${52 + s} 34 L${74} 64 L${96 - s} 44 L${120} 70 L${140 + s} 50 L160 66 L160 110 L0 110Z`;
  const m2 = `M0 92 L24 70 L46 84 L70 62 L98 86 L124 68 L160 90 L160 110 L0 110Z`;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>
  <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${p.glow}" stop-opacity=".95"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient></defs>
  <rect width="160" height="110" fill="url(#${id})"/>
  <circle cx="${112 - s * 4}" cy="${26 + (s % 3) * 3}" r="22" fill="url(#${id}s)"/><circle cx="${112 - s * 4}" cy="${26 + (s % 3) * 3}" r="9" fill="${p.hi}" opacity=".85"/>
  <path d="${m1}" fill="${INK}" opacity=".5"/><path d="${m2}" fill="${INK}" opacity=".72"/>
  <path d="M0 96 Q40 86 80 94 T160 90 L160 110 L0 110Z" fill="${p.hi}" opacity=".12"/>`;
}

// ---------- subjects ----------
const sword = (x, y, len, ang, col, hi) => `<g transform="translate(${x} ${y}) rotate(${ang})"><rect x="-1.6" y="${-len}" width="3.2" height="${len}" rx="1.4" fill="${col}"/><rect x="-0.5" y="${-len}" width="1" height="${len}" fill="${hi}" opacity=".9"/><rect x="-7" y="-1" width="14" height="3" rx="1.5" fill="${hi}"/><rect x="-1.6" y="2" width="3.2" height="8" fill="#6b3e1d"/></g>`;
const flame = (x, y, s, col, hi) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-9 -8 -6 -20 0 -30 C2 -20 10 -14 6 -6 C4 -2 2 0 0 0Z" fill="${col}"/><path d="M0 -2 C-4 -7 -2 -14 1 -19 C3 -13 6 -9 3 -4Z" fill="${hi}"/></g>`;
const lotus = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${col}" opacity=".95"><path d="M0 0 C-6 -6 -6 -14 0 -20 C6 -14 6 -6 0 0Z"/><path d="M0 0 C-12 -3 -16 -10 -13 -16 C-6 -13 -2 -7 0 0Z" opacity=".8"/><path d="M0 0 C12 -3 16 -10 13 -16 C6 -13 2 -7 0 0Z" opacity=".8"/></g>`;

function person(el, o = {}) {
  const p = PAL[el] ?? PAL.none;
  const robe = o.robe ?? p.mid;
  const trim = o.trim ?? p.hi;
  const cx = o.x ?? 80;
  const s = o.s ?? 1;
  let out = `<g transform="translate(${cx} 100) scale(${s}) translate(-80 -100)">`;
  out += `<ellipse cx="80" cy="102" rx="26" ry="4" fill="${INK}" opacity=".5"/>`;
  out += `<path d="M62 100 L66 62 Q80 52 94 62 L98 100Z" fill="${robe}"/><path d="M80 56 L80 100" stroke="${INK}" stroke-width=".8" opacity=".5"/>`;
  out += `<path d="M64 66 L52 90 L60 92 L70 76Z M96 66 L108 90 L100 92 L90 76Z" fill="${robe}" opacity=".92"/>`;
  out += `<rect x="66" y="78" width="28" height="4" fill="${trim}"/><path d="M76 82 L74 98 M84 82 L86 98" stroke="${trim}" stroke-width="1.6"/>`;
  out += `<circle cx="80" cy="46" r="8.5" fill="#f1d3b0"/><path d="M71 44 Q80 30 89 44 Q86 36 80 36 Q74 36 71 44Z" fill="${o.hair ?? INK}"/>`;
  if (o.hat === 'topknot' || !o.hat) out += `<circle cx="80" cy="33" r="3.6" fill="${o.hair ?? INK}"/><rect x="77" y="35" width="6" height="2" fill="${trim}"/>`;
  if (o.hat === 'straw') out += `<path d="M62 42 Q80 26 98 42 Q80 38 62 42Z" fill="#d9b66a" stroke="${INK}" stroke-width=".6"/>`;
  if (o.hat === 'crown') out += `<path d="M71 38 L74 28 L80 34 L86 28 L89 38Z" fill="${trim}"/>`;
  if (o.hat === 'hood') out += `<path d="M69 50 Q80 24 91 50 L86 52 Q80 38 74 52Z" fill="${robe}"/>`;
  if (o.hair2) out += `<path d="M71 46 Q66 70 72 84 M89 46 Q94 70 88 84" stroke="${o.hair2}" stroke-width="3" fill="none" opacity=".9"/>`;
  out += `<circle cx="77" cy="46" r=".9" fill="${INK}"/><circle cx="83" cy="46" r=".9" fill="${INK}"/>`;
  out += o.extra ?? '';
  return `${out}</g>`;
}

const SUBJECTS = {
  iron_sleeve: (e) => person(e, { robe: '#5d6b80', extra: sword(110, 96, 38, 18, '#cfd6df', '#fff') }),
  wandering_blade: (e) => person(e, { robe: '#3d4859', hat: 'straw', extra: sword(52, 94, 44, -24, '#cfd6df', '#fff') + `<path d="M40 70 L52 60" stroke="#fff" opacity=".4"/>` }),
  cold_peak_saint: (e) => person(e, { robe: '#8fa2bd', hat: 'crown', hair2: '#e8edf5', s: 1.1, extra: sword(112, 94, 50, 10, '#dfe9ff', '#fff') + `<circle cx="80" cy="60" r="34" fill="none" stroke="#dfe9ff" stroke-width=".8" opacity=".5"/>` }),
  gale_blades: (e) => [10, 30, 52, 76, 104, 128].map((x, i) => sword(x, 90 - (i % 3) * 14, 36, 62 + i * 3, '#e0e8f2', '#fff')).join('') + `<path d="M8 40 Q60 30 150 60" stroke="#fff" stroke-width="1" opacity=".5" fill="none"/>`,
  swords_return: () => `<circle cx="80" cy="58" r="34" fill="none" stroke="#e8f1ff" stroke-width="1" opacity=".5"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g transform="rotate(${i * 45} 80 58)">${sword(80, 36, 26, 0, '#dfe9ff', '#fff')}</g>`).join(''),
  breaking_needle: () => sword(80, 96, 70, 0, '#e0e8f2', '#fff') + `<path d="M50 60 L110 60 M60 44 L100 76 M100 44 L60 76" stroke="#ffd37a" stroke-width="1" opacity=".7"/>`,
  flying_sword: () => `<g transform="rotate(-24 80 58)">${sword(80, 86, 70, 0, '#bfe4ff', '#fff')}</g><path d="M22 90 Q60 80 120 40" stroke="#bfe4ff" stroke-width="1.5" opacity=".5" fill="none" stroke-dasharray="3 4"/>`,
  sword_canon: () => `<rect x="44" y="34" width="72" height="50" rx="3" fill="#e9dcb8" stroke="#6b4a12" stroke-width="1.2"/><path d="M52 44 H108 M52 54 H108 M52 64 H100 M52 74 H92" stroke="#6b4a12" stroke-width=".9" opacity=".55"/>` + sword(80, 80, 44, 0, '#cfd6df', '#fff'),
  sword_formation: () => `<circle cx="80" cy="62" r="38" fill="none" stroke="#dfe9ff" stroke-width="1.4"/><circle cx="80" cy="62" r="26" fill="none" stroke="#dfe9ff" stroke-width=".8"/>` + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 80 62)">${sword(80, 58, 22, 0, '#dfe9ff', '#fff')}</g>`).join(''),
  white_tiger: (e) => beast(e, 'tiger'),
  valley_herbalist: (e) => person(e, { robe: '#4f9a5a', hat: 'straw', extra: `<path d="M104 86 Q112 70 108 60" stroke="#3a7a3f" stroke-width="2" fill="none"/>` + lotus(108, 62, 0.6, '#a6f2a8') }),
  thornback_boar: (e) => beast(e, 'boar'),
  moss_hermit: (e) => person(e, { robe: '#3d6b3a', hat: 'hood', hair2: '#d9e8d0', extra: `<path d="M110 100 L106 50" stroke="#6b3e1d" stroke-width="2.4"/>` + lotus(106, 52, .7, '#a6f2a8') }),
  azure_dragon: (e) => beast(e, 'dragon'),
  spring_rain: () => [20, 44, 68, 92, 116, 136].map((x, i) => `<path d="M${x} ${22 + i * 4} l-4 16 M${x + 10} ${44 + i * 3} l-4 14" stroke="#cfeaff" stroke-width="1.4" opacity=".7"/>`).join('') + lotus(80, 98, 1.6, '#a6f2a8'),
  strangling_vines: () => `<path d="M30 100 C20 70 60 70 50 40 C46 24 70 20 80 30 M90 100 C110 70 80 60 100 40 C112 28 130 34 130 50" stroke="#2f7a3a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30 100 C20 70 60 70 50 40" stroke="#8fe39a" stroke-width="1.4" fill="none"/>` + `<circle cx="100" cy="40" r="3" fill="#7a2fa8"/><circle cx="50" cy="42" r="3" fill="#7a2fa8"/>`,
  evergreen_sutra: () => `<rect x="46" y="38" width="68" height="46" rx="3" fill="#e9e1b8" stroke="#2f6a3d" stroke-width="1.4"/><path d="M80 38 V84" stroke="#2f6a3d" opacity=".6"/>` + lotus(80, 82, 1.1, '#6fd07a'),
  jade_pendant: () => `<path d="M80 18 V40" stroke="#c89a3a" stroke-width="2"/><circle cx="80" cy="64" r="24" fill="#7fd9a0" stroke="#e8c070" stroke-width="2.4"/><circle cx="80" cy="64" r="8" fill="${INK}" opacity=".5"/><circle cx="80" cy="64" r="24" fill="none" stroke="#fff" stroke-width=".6" opacity=".6"/>`,
  gathering_array: () => formation(80, 64, 38, '#a6f2a8', 'wood'),
  mist_dancer: (e) => person(e, { robe: '#3a76c4', hair2: '#cfe8ff', hair: '#16335e', extra: `<path d="M30 98 Q60 80 80 96 T140 92" stroke="#cfeaff" stroke-width="3" opacity=".5" fill="none"/>` + `<path d="M50 70 Q40 50 56 40" stroke="#cfeaff" stroke-width="2" fill="none" opacity=".7"/>` }),
  tide_warden: (e) => person(e, { robe: '#2a4f8a', hat: 'crown', extra: `<path d="M106 100 L108 44" stroke="#bcd6f2" stroke-width="2.4"/><path d="M100 46 Q108 34 116 46" stroke="#bcd6f2" stroke-width="2.4" fill="none"/>` }),
  frost_lynx: (e) => beast(e, 'lynx'),
  black_tortoise: (e) => beast(e, 'tortoise'),
  mirror_lake: () => `<ellipse cx="80" cy="76" rx="52" ry="18" fill="#9fd6ff" opacity=".7"/><ellipse cx="80" cy="76" rx="38" ry="12" fill="#e8f6ff" opacity=".6"/>` + person('water', { robe: '#2a4f8a', s: .6, x: 80 }) + `<path d="M40 96 Q60 90 80 96 T120 96" stroke="#fff" opacity=".6" fill="none"/>`,
  cloud_step: () => `<ellipse cx="62" cy="86" rx="30" ry="9" fill="#e8f6ff" opacity=".85"/><ellipse cx="94" cy="82" rx="24" ry="8" fill="#e8f6ff" opacity=".9"/><path d="M50 70 L58 54 M70 74 L76 58" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  spirit_mirror: () => `<circle cx="80" cy="58" r="30" fill="#d9ecff" stroke="#c9a14a" stroke-width="4"/><circle cx="80" cy="58" r="23" fill="#6fa8e8" opacity=".5"/><path d="M62 46 Q70 38 84 40" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/><rect x="76" y="88" width="8" height="14" fill="#c9a14a"/>`,
  ember_acolyte: (e) => person(e, { robe: '#b8402a', extra: flame(54, 92, 1, '#ff7a3a', '#ffd37a') + flame(106, 92, 1, '#ff7a3a', '#ffd37a') }),
  crimson_fist: (e) => person(e, { robe: '#8a2a1a', hair: '#7a1d0e', extra: flame(48, 90, 1.2, '#ff5a2a', '#ffe08a') + flame(112, 90, 1.2, '#ff5a2a', '#ffe08a') + `<path d="M56 70 L64 62" stroke="#ffd37a"/>` }),
  blood_lotus: (e) => person(e, { robe: '#5a1022', hair2: '#b8203a', extra: lotus(80, 104, 1.6, '#d8304a') + lotus(60, 100, 1, '#a82038') }),
  vermilion_bird: (e) => beast(e, 'bird'),
  phoenix_strike: () => beast('fire', 'bird', 0.8) + flame(40, 100, 1.4, '#ff6a3a', '#ffe08a') + flame(124, 100, 1.2, '#ff6a3a', '#ffe08a'),
  blood_sea: () => `<rect x="46" y="38" width="68" height="46" rx="3" fill="#d8b8a0" stroke="#7a1d0e" stroke-width="1.4"/><path d="M54 56 Q66 48 78 56 T102 56 M54 68 Q66 60 78 68 T102 68" stroke="#c0182e" stroke-width="2" fill="none"/>`,
  soul_banner: () => `<path d="M60 20 V100" stroke="#6b3e1d" stroke-width="3"/><path d="M62 24 H112 L100 44 L112 64 H62Z" fill="#7a1230"/><circle cx="86" cy="44" r="8" fill="none" stroke="#ffb3c0" stroke-width="1.2"/><circle cx="86" cy="44" r="2.4" fill="#ffb3c0"/>`,
  stone_gate: (e) => person(e, { robe: '#a8802c', s: 1.05, extra: `<rect x="40" y="56" width="14" height="44" fill="#6b5a3a" opacity=".8"/><rect x="106" y="56" width="14" height="44" fill="#6b5a3a" opacity=".8"/><rect x="36" y="50" width="88" height="8" fill="#6b5a3a" opacity=".8"/>` }),
  bronze_monk: (e) => person(e, { robe: '#b2761f', hair: '#b2761f', hat: 'none', extra: `<circle cx="80" cy="60" r="30" fill="none" stroke="#ffe08a" stroke-width="1.2" opacity=".7"/><rect x="46" y="82" width="12" height="10" rx="3" fill="#e0b050"/><rect x="102" y="82" width="12" height="10" rx="3" fill="#e0b050"/>` }),
  clay_golem: (e) => beast(e, 'golem'),
  rising_mountain: () => `<path d="M20 100 L64 30 L84 56 L104 36 L140 100Z" fill="#cf9b3f"/><path d="M64 30 L74 46 L58 50Z" fill="#fff" opacity=".6"/><circle cx="80" cy="64" r="12" fill="#ffd87a" opacity=".5"/>`,
  golden_bell: () => `<path d="M52 92 Q54 44 80 36 Q106 44 108 92Z" fill="#e0b050" stroke="#7a5412" stroke-width="2"/><rect x="74" y="26" width="12" height="10" fill="#7a5412"/><circle cx="80" cy="96" r="5" fill="#7a5412"/><path d="M62 58 H98 M60 72 H100" stroke="#7a5412" opacity=".6"/>`,
  suppression_array: () => formation(80, 64, 38, '#ffe39a', 'earth'),
  outer_disciple: (e) => person(e, { robe: '#a99a78', extra: `<path d="M106 100 L106 56" stroke="#6b3e1d" stroke-width="2"/>` }),
  rogue_cultivator: (e) => person(e, { robe: '#5a5a66', hat: 'straw', extra: `<rect x="102" y="76" width="9" height="14" rx="4" fill="#b88a4a"/>` + sword(54, 94, 30, -20, '#bbb', '#fff') }),
  fox_kit: (e) => beast(e, 'fox'),
  wheel_turning: () => formation(80, 62, 36, '#fff1c4', 'none') + `<path d="M80 26 A36 36 0 0 1 116 62" stroke="#fff" stroke-width="3" fill="none"/>`,
  overcoming_palm: () => `<path d="M60 96 L58 56 L66 56 L68 70 L72 48 L80 48 L80 66 L86 52 L94 54 L90 74 L100 64 L106 70 L96 96Z" fill="#f1d3b0" stroke="${INK}" stroke-width="1"/><circle cx="80" cy="64" r="34" fill="none" stroke="#fff1c4" stroke-width="1.4" opacity=".6"/>`,
  soul_siphon: () => `<path d="M30 30 Q80 60 130 30" stroke="#b97aff" stroke-width="3" fill="none"/><path d="M40 86 Q80 50 120 86" stroke="#b97aff" stroke-width="2.4" fill="none" opacity=".7"/><circle cx="80" cy="62" r="10" fill="#e8d0ff" opacity=".8"/>`,
  nether_curse: () => `<circle cx="80" cy="60" r="30" fill="none" stroke="#b97aff" stroke-width="2"/><path d="M80 30 L88 54 L112 54 L92 68 L100 92 L80 78 L60 92 L68 68 L48 54 L72 54Z" fill="#3a1050" stroke="#b97aff"/><circle cx="72" cy="58" r="2.4" fill="#e8d0ff"/><circle cx="88" cy="58" r="2.4" fill="#e8d0ff"/>`,
  piercing_eye: () => `<path d="M30 62 Q80 22 130 62 Q80 100 30 62Z" fill="#fff1c4" stroke="#6b4a12" stroke-width="2"/><circle cx="80" cy="62" r="16" fill="#c9962a"/><circle cx="80" cy="62" r="7" fill="${INK}"/><path d="M80 14 V30 M50 22 L58 34 M110 22 L102 34" stroke="#ffe08a" stroke-width="2"/>`,
  twin_fish: () => `<circle cx="80" cy="62" r="34" fill="#f1e6c8"/><path d="M80 28 A34 34 0 0 1 80 96 A17 17 0 0 1 80 62 A17 17 0 0 0 80 28Z" fill="${INK}"/><circle cx="80" cy="45" r="5" fill="${INK}"/><circle cx="80" cy="79" r="5" fill="#f1e6c8"/>`,
  taichi_formation: () => formation(80, 62, 40, '#fff1c4', 'none') + `<circle cx="80" cy="62" r="12" fill="#f1e6c8"/><path d="M80 50 A12 12 0 0 1 80 74 A6 6 0 0 1 80 62 A6 6 0 0 0 80 50Z" fill="${INK}"/>`,
  five_elements_formation: () => formation(80, 62, 40, '#fff1c4', 'none') + ['#e8edf5', '#6fd07a', '#6bb4ff', '#ff6a3a', '#e0b050'].map((c, i) => `<circle cx="${80 + 28 * Math.cos((i * 72 - 90) * Math.PI / 180)}" cy="${62 + 28 * Math.sin((i * 72 - 90) * Math.PI / 180)}" r="6" fill="${c}" stroke="${INK}"/>`).join(''),
  qi_pill: () => pill('#8fe39a'), restoration_pill: () => pill('#ffe08a'), blood_pill: () => pill('#d8304a'), foundation_pill: () => pill('#e0b050'),
  sealing_talisman: () => talisman('封', '#c0182e'), thunder_talisman: () => talisman('雷', '#c0182e') + `<path d="M104 24 L92 52 L104 52 L90 86" stroke="#bfe4ff" stroke-width="3" fill="none"/>`, ward_talisman: () => talisman('护', '#c0182e'),
  tribulation_talisman: () => talisman('劫', '#7a1230') + `<path d="M40 20 L52 46 L40 46 L56 80" stroke="#fff" stroke-width="3" fill="none"/>`, dispel_talisman: () => talisman('破', '#c0182e'),
  bottleneck: (e) => person('none', { robe: '#e8dcb0', hair2: '#fff', extra: `<circle cx="80" cy="60" r="38" fill="none" stroke="#fff1c4" stroke-width="2" opacity=".8"/><path d="M80 14 V30" stroke="#fff" stroke-width="3"/>` }),
  heavens_trial: () => `<path d="M80 6 L70 38 L88 38 L66 78 L86 78 L60 104" stroke="#e8f6ff" stroke-width="4" fill="none"/><path d="M80 6 L70 38 L88 38 L66 78 L86 78 L60 104" stroke="#b97aff" stroke-width="9" fill="none" opacity=".35"/>` + person('none', { s: .55, x: 112, robe: '#e8dcb0' }),
};

function formation(cx, cy, r, col, el) {
  let o = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="${r * 0.7}" fill="none" stroke="${col}" stroke-width=".9" opacity=".8"/>`;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * 45 * Math.PI) / 180;
    o += `<path d="M${f(cx + Math.cos(a) * r * 0.7)} ${f(cy + Math.sin(a) * r * 0.7)} L${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}" stroke="${col}" stroke-width="2"/>`;
  }
  return `<g opacity=".95">${o}<path d="M${cx - r * .5} ${cy} H${cx + r * .5} M${cx} ${cy - r * .5} V${cy + r * .5}" stroke="${col}" stroke-width=".8" opacity=".6"/></g>`;
}
const pill = (col) => `<circle cx="80" cy="64" r="26" fill="${col}"/><circle cx="72" cy="56" r="8" fill="#fff" opacity=".45"/><circle cx="80" cy="64" r="34" fill="none" stroke="${col}" stroke-width="1" opacity=".6"/><ellipse cx="80" cy="96" rx="28" ry="6" fill="#6b3e1d" opacity=".7"/>`;
const talisman = (glyph, col) => `<rect x="54" y="14" width="52" height="84" rx="2" fill="#f4d96a" stroke="#8a5a12" stroke-width="1.6"/><rect x="60" y="20" width="40" height="72" fill="none" stroke="${col}" stroke-width=".8"/><text x="80" y="66" font-size="34" font-weight="900" text-anchor="middle" fill="${col}" font-family="serif">${glyph}</text><path d="M66 28 H94 M66 84 H94" stroke="${col}" stroke-width="1.6"/>`;

function beast(el, kind, scale = 1) {
  const p = PAL[el] ?? PAL.none;
  const body = p.mid; const hi = p.hi;
  let o = '';
  switch (kind) {
    case 'dragon':
      o = `<path d="M10 90 C30 40 52 100 80 60 C104 30 120 70 140 40" stroke="${body}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M10 90 C30 40 52 100 80 60 C104 30 120 70 140 40" stroke="${hi}" stroke-width="3" fill="none" stroke-dasharray="2 6" opacity=".8"/>`
        + `<path d="M132 34 L152 26 L146 44 L136 50Z" fill="${body}"/><circle cx="141" cy="38" r="2.4" fill="#fff"/><path d="M148 30 Q160 22 156 14 M144 46 Q158 52 156 60" stroke="${hi}" stroke-width="1.6" fill="none"/><path d="M128 28 L132 12 L138 28" fill="${hi}"/>`
        + `<path d="M84 56 L92 40 L98 56M44 78 L50 64 L56 80" fill="${hi}"/>`;
      break;
    case 'tiger':
      o = `<ellipse cx="80" cy="76" rx="40" ry="20" fill="${hi}"/><circle cx="116" cy="62" r="17" fill="${hi}"/><path d="M104 50 L108 38 L116 48M122 48 L128 40 L130 54" fill="${hi}"/><path d="M56 70 l4 16 M70 64 l2 20 M84 62 l1 22 M98 64 l-1 20" stroke="${INK}" stroke-width="3.4"/><rect x="50" y="86" width="9" height="16" fill="${hi}"/><rect x="98" y="86" width="9" height="16" fill="${hi}"/><path d="M40 70 Q18 60 22 40" stroke="${hi}" stroke-width="6" fill="none"/><circle cx="121" cy="60" r="2" fill="${INK}"/><circle cx="111" cy="60" r="2" fill="${INK}"/><path d="M110 70 H122" stroke="${INK}" stroke-width="2"/>`;
      break;
    case 'bird':
      o = `<path d="M80 96 C60 70 62 46 84 36 C100 30 112 38 116 50 C100 52 98 70 80 96Z" fill="${body}"/><path d="M84 60 C50 54 20 30 10 18 C34 20 64 30 92 44Z" fill="${hi}"/><path d="M86 62 C120 56 140 36 152 22 C130 22 104 32 82 46Z" fill="${hi}" opacity=".85"/><path d="M76 94 C60 100 48 108 36 110 M82 96 C84 104 80 110 70 112" stroke="${p.glow}" stroke-width="5" fill="none"/><path d="M112 40 L128 44 L114 50Z" fill="#ffd37a"/><circle cx="106" cy="42" r="2.2" fill="${INK}"/>`;
      break;
    case 'tortoise':
      o = `<ellipse cx="78" cy="76" rx="44" ry="26" fill="${body}"/><path d="M50 76 H106 M64 54 L56 76 L64 98 M80 50 V102 M96 54 L104 76 L96 98" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".6"/><circle cx="130" cy="78" r="9" fill="${hi}"/><path d="M26 82 Q8 76 14 60 Q22 56 30 70" stroke="${hi}" stroke-width="6" fill="none"/><path d="M26 80 C20 60 36 56 38 70" stroke="${hi}" stroke-width="3" fill="none"/><rect x="50" y="94" width="12" height="9" fill="${hi}"/><rect x="96" y="94" width="12" height="9" fill="${hi}"/>`;
      break;
    case 'boar':
      o = `<ellipse cx="76" cy="76" rx="38" ry="22" fill="${body}"/><circle cx="112" cy="72" r="16" fill="${body}"/><path d="M108 82 L122 90 L112 90M102 66 L106 54 L112 64" fill="${hi}"/><path d="M40 64 L48 50 L56 62 L64 46 L72 60 L82 44 L90 60" stroke="${hi}" stroke-width="3" fill="none"/><circle cx="114" cy="68" r="2" fill="${INK}"/><rect x="48" y="90" width="9" height="14" fill="${body}"/><rect x="92" y="90" width="9" height="14" fill="${body}"/>`;
      break;
    case 'lynx':
      o = `<ellipse cx="78" cy="78" rx="34" ry="18" fill="#cfe6ff"/><circle cx="110" cy="64" r="15" fill="#e8f4ff"/><path d="M99 54 L102 38 L110 50M114 50 L120 38 L122 54" fill="#e8f4ff"/><path d="M99 54 L97 42 M122 54 L124 44" stroke="${INK}" stroke-width="2"/><path d="M46 70 Q22 56 28 36" stroke="#cfe6ff" stroke-width="7" fill="none"/><circle cx="115" cy="62" r="2" fill="#2a5f9e"/><circle cx="105" cy="62" r="2" fill="#2a5f9e"/><rect x="54" y="90" width="8" height="14" fill="#cfe6ff"/><rect x="92" y="90" width="8" height="14" fill="#cfe6ff"/>`;
      break;
    case 'golem':
      o = `<rect x="52" y="44" width="56" height="52" rx="5" fill="${body}"/><rect x="62" y="20" width="36" height="28" rx="4" fill="${hi}"/><rect x="30" y="50" width="20" height="38" rx="4" fill="${body}"/><rect x="110" y="50" width="20" height="38" rx="4" fill="${body}"/><circle cx="72" cy="34" r="4" fill="#ffb35c"/><circle cx="88" cy="34" r="4" fill="#ffb35c"/><path d="M60 58 H100 M60 72 H100" stroke="${INK}" opacity=".4"/>`;
      break;
    case 'fox':
      o = `<ellipse cx="74" cy="82" rx="26" ry="16" fill="#f1ead8"/><circle cx="98" cy="68" r="13" fill="#f1ead8"/><path d="M90 58 L92 44 L99 54M102 54 L110 44 L110 60" fill="#f1ead8"/><path d="M98 76 L112 76" stroke="${INK}"/><circle cx="102" cy="66" r="2" fill="${INK}"/>`
        + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M52 82 Q${20 + i * 5} ${70 - i * 6} ${14 + i * 8} ${36 + (i % 3) * 6}" stroke="#f1ead8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".92"/><circle cx="${14 + i * 8}" cy="${36 + (i % 3) * 6}" r="2" fill="#b97aff"/>`).join('');
      break;
    default: break;
  }
  return scale === 1 ? o : `<g transform="translate(${80 * (1 - scale)} ${30 * (1 - scale)}) scale(${scale})">${o}</g>`;
}

/** The illustration for one card as an SVG string. */
export function cardArt(c) {
  const el = c.el ?? 'none';
  const subject = (SUBJECTS[c.id] ?? (() => person(el)))(el);
  let seed = 0;
  for (const ch of c.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  return `<svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${backdrop(el, seed)}${subject}</svg>`;
}

/** The vein tile illustration: an element sigil on a mist background. */
export function veinSigil(el) {
  const p = PAL[el] ?? PAL.none;
  const info = ELEMENT_INFO[el];
  return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><circle cx="40" cy="40" r="34" fill="${p.sky2}" stroke="${p.hi}" stroke-width="2"/><circle cx="40" cy="40" r="28" fill="none" stroke="${p.mid}" stroke-width="1"/>${shapeFor(info.shape, p)}<text x="40" y="52" font-size="30" font-weight="900" text-anchor="middle" fill="${p.hi}" font-family="serif">${info.glyph}</text></svg>`;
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

/** Small element badge (shape + glyph, so colour is never the only cue). */
export function elementBadge(el, size = 22) {
  const p = PAL[el] ?? PAL.none;
  const info = ELEMENT_INFO[el];
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="18" fill="${p.sky2}" stroke="${p.hi}" stroke-width="2.4"/><text x="20" y="28" font-size="22" font-weight="900" text-anchor="middle" fill="${p.hi}" font-family="serif">${info.glyph}</text></svg>`;
}

/** Master portrait: a stylised cultivator bust in the sect's element. */
export function masterArt(el, flip = false) {
  const p = PAL[el] ?? PAL.none;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" ${flip ? 'style="transform:scaleX(-1)"' : ''}><defs><radialGradient id="mg${el}${flip ? 1 : 0}"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></radialGradient></defs><rect width="100" height="100" fill="url(#mg${el}${flip ? 1 : 0})"/><circle cx="50" cy="44" r="38" fill="${p.glow}" opacity=".18"/><path d="M14 100 Q16 66 50 62 Q84 66 86 100Z" fill="${p.mid}"/><path d="M38 66 L50 84 L62 66" fill="none" stroke="${p.hi}" stroke-width="2.4"/><circle cx="50" cy="42" r="15" fill="#f1d3b0"/><path d="M34 40 Q50 14 66 40 Q60 28 50 28 Q40 28 34 40Z" fill="${INK}"/><circle cx="50" cy="22" r="6" fill="${INK}"/><rect x="45" y="26" width="10" height="3" fill="${p.hi}"/><circle cx="44" cy="43" r="1.6" fill="${INK}"/><circle cx="56" cy="43" r="1.6" fill="${INK}"/><path d="M46 52 Q50 54 54 52" stroke="${INK}" fill="none" stroke-width="1.2"/><path d="M34 40 Q28 64 36 80 M66 40 Q72 64 64 80" stroke="${INK}" stroke-width="3" fill="none" opacity=".6"/></svg>`;
}

/** Full-screen ink-wash backdrop used behind every screen. */
export function inkBackdrop() {
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16312e"/><stop offset=".6" stop-color="#0b1816"/><stop offset="1" stop-color="#060c0b"/></linearGradient><radialGradient id="moon"><stop offset="0" stop-color="#f1e6c8" stop-opacity=".9"/><stop offset="1" stop-color="#f1e6c8" stop-opacity="0"/></radialGradient></defs>
<rect width="1280" height="720" fill="url(#bk)"/><circle cx="980" cy="150" r="130" fill="url(#moon)"/><circle cx="980" cy="150" r="46" fill="#f1e6c8" opacity=".85"/>
<path d="M0 470 L90 380 L170 440 L280 320 L380 430 L470 360 L580 450 L680 340 L790 440 L900 370 L1010 450 L1120 350 L1280 450 V720 H0Z" fill="#05100e" opacity=".55"/>
<path d="M0 560 L120 480 L220 540 L340 440 L460 540 L560 470 L700 560 L840 470 L960 550 L1100 480 L1280 560 V720 H0Z" fill="#030a09" opacity=".8"/>
<path d="M0 640 Q320 600 640 640 T1280 630 V720 H0Z" fill="#f1e6c8" opacity=".05"/></svg>`;
}
