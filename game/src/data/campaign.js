// The cultivation campaign: eight encounters that differ by rule, rival sect and skill, the starting
// collection, card rewards, and the progress record. Pure data and functions; the screens live in ui/.
import { CARDS, CARD_BY_ID } from './cards.js';
import { SECTS, validateDeck, MAX_COPIES } from './decks.js';

const D = (s) => s.trim().split(/\s+/).flatMap((tok) => { const [id, n] = tok.split('*'); return Array(Number(n ?? 1)).fill(id); });

/** The Heavenly Sovereign breaks the three-element limit: his deck draws on all five phases. */
const SOVEREIGN_DECK = D('iron_sleeve cold_peak_saint moss_hermit thornback_boar crimson_fist ember_acolyte stone_gate bronze_monk mist_dancer*2 frost_lynx white_tiger azure_dragon black_tortoise gale_blades phoenix_strike spring_rain rising_mountain mirror_lake thunder_talisman sealing_talisman taichi_formation overcoming_palm jade_pendant');

export const ENCOUNTERS = [
  { id: 'trial', name: 'Outer Disciple Trial', foe: 'Outer Disciple Bo', sect: 'alchemy', level: 0, hp: 20, rule: null, veins: ['wood', 'fire', 'earth'],
    blurb: 'Your first test at the sect gate. Learn to read the three veins and strike open lanes.', tip: 'Tip: an enemy with an empty lane across from yours cannot block you, so your unit hits their master.' },
  { id: 'forest', name: 'Spirit Beast Forest', foe: 'Beastmaster Gu', sect: 'beasts', level: 0, hp: 21, rule: 'verdant',
    blurb: 'Wild beasts guard the forest. Every vein starts as Wood.', tip: 'Tip: Fire overcomes nothing here, but Water nourishes Wood and Metal severs it.' },
  { id: 'pavilion', name: 'Sword Pavilion Tournament', foe: 'Sword Saint Han', sect: 'sword', level: 1, hp: 19, rule: 'qiSurge',
    blurb: 'Swordsmen duel at a frantic pace: everyone gains extra Qi each round.', tip: 'Tip: Earth shields blunt Sword Intent, but Pierce ignores Shield.' },
  { id: 'alchemy', name: 'Alchemy Valley', foe: 'Elder Mu', sect: 'alchemy', level: 1, hp: 22, rule: 'verdant',
    blurb: 'The Crimson Alchemists out-heal most sects. Burst through their regeneration.', tip: 'Tip: Poison blocks healing and Regeneration. Metal reactions strip Regeneration.' },
  { id: 'ambush', name: 'Demon Cult Ambush', foe: 'Cult Whisperer Yin', sect: 'nether', level: 1, hp: 20, rule: 'ambush',
    blurb: 'The Nine Nether lie in wait: they begin with a hidden Heaven-Sealing Talisman.', tip: 'Tip: A cheap technique baits the seal. Rogue Cultivator and Heaven-Piercing Eye reveal it.' },
  { id: 'array', name: 'Five Elements Formation Trial', foe: 'Array Warden Lei', sect: 'mechanism', level: 1, hp: 24, rule: 'array',
    blurb: 'The Pavilion guards a standing array on the middle vein: it reacts twice per round.', tip: 'Tip: Formation-Breaking Needle destroys a formation on a vein.' },
  { id: 'tribulation', name: 'Heavenly Tribulation', foe: 'Tribulation Monk Ao', sect: 'taichi', level: 2, hp: 25, rule: 'tribulation',
    blurb: 'Lightning gathers early and Qi surges. Win before heaven strikes you both.', tip: 'Tip: Pressure begins at round 4 and grows each round. Aggression is rewarded.' },
  { id: 'sovereign', name: 'The Heavenly Sovereign', foe: 'Heavenly Sovereign', deck: SOVEREIGN_DECK, sect: 'taichi', level: 2, hp: 28, rule: 'rotation', boss: true,
    blurb: 'The final duel. At the start of every round each vein advances one step along the generation cycle, and its reaction helps both sects.', tip: 'Signature: Heavenly Rotation is predictable. Wood→Fire→Earth→Metal→Water. Stand a strong unit where the next reaction helps you, and break the rotation by setting a vein yourself first.' },
];

export const encounterDeck = (e) => e.deck ?? SECTS.find((s) => s.id === e.sect).cards;

// ---------------- collection and progress ----------------
const countOf = (ids) => ids.reduce((m, id) => { m[id] = (m[id] ?? 0) + 1; return m; }, {});

export function newCampaign(sectId) {
  const deck = [...SECTS.find((s) => s.id === sectId).cards];
  return { sect: sectId, collection: countOf(deck), deck, progress: 0, cleared: [], wins: 0, losses: 0, seed: Math.floor(Math.random() * 1e9), pendingReward: null };
}

/** Deck legality inside the campaign: the standard rules, and only cards you own. */
export function campaignDeckProblems(c, deck) {
  const problems = validateDeck(deck);
  for (const [id, n] of Object.entries(countOf(deck))) if (n > (c.collection[id] ?? 0)) problems.push(`${CARD_BY_ID[id]?.name ?? id}: you own ${c.collection[id] ?? 0}.`);
  return problems;
}

/** Three reward cards, seeded so a retry shows the same offer; favours the rival's elements and what you lack. */
export function rewardChoices(c, enc) {
  let h = (c.seed + c.progress * 7919) | 0;
  const rnd = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rivalEls = new Set(encounterDeck(enc).map((id) => CARD_BY_ID[id].el));
  const pool = CARDS.filter((card) => (c.collection[card.id] ?? 0) < MAX_COPIES);
  const weight = (card) => 1 + (rivalEls.has(card.el) ? 1.5 : 0) + (card.cost >= 4 ? 0.3 : 0) + (c.collection[card.id] ? 0 : 1);
  const out = [];
  while (out.length < 3 && pool.length) {
    const total = pool.reduce((s, x) => s + weight(x), 0);
    let r = rnd() * total;
    const i = pool.findIndex((x) => (r -= weight(x)) <= 0);
    out.push(pool.splice(i < 0 ? 0 : i, 1)[0].id);
  }
  return out;
}

export function claimReward(c, id) {
  c.collection[id] = Math.min(MAX_COPIES, (c.collection[id] ?? 0) + 1);
  c.pendingReward = null;
}

export function recordWin(c, enc) {
  if (!c.cleared.includes(enc.id)) c.cleared.push(enc.id);
  c.wins += 1;
  const idx = ENCOUNTERS.indexOf(enc);
  c.progress = Math.max(c.progress, idx + 1);
  if (!enc.boss) c.pendingReward = { encId: enc.id, choices: rewardChoices({ ...c, progress: idx }, enc) };
}
