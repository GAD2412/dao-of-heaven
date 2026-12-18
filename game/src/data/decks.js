// Six sect preset decks (24 cards, at most two copies, at most three elements) and deck validation.
import { CARD_BY_ID } from './cards.js';

export const DECK_SIZE = 24;
export const MAX_COPIES = 2;
export const MAX_ELEMENTS = 3;

const D = (s) => s.trim().split(/\s+/).flatMap((tok) => { const [id, n] = tok.split('*'); return Array(Number(n ?? 1)).fill(id); });

export const SECTS = [
  { id: 'sword', short: 'Sword Sect', name: 'Heavenly Sword Sect', glyph: '剑', el: 'metal', blurb: 'Stack Sword Intent, equip flying swords, pierce armor and finish with burst damage.',
    plan: 'Strong: fast pressure, piercing. Weak: Water freezes, Earth shields stall it.',
    cards: D('iron_sleeve*2 wandering_blade*2 cold_peak_saint*2 white_tiger stone_gate*2 outer_disciple*2 gale_blades*2 swords_return flying_sword*2 sword_canon sword_formation rising_mountain golden_bell thunder_talisman bottleneck breaking_needle ward_talisman') },
  { id: 'alchemy', short: 'Alchemy Sect', name: 'Crimson Alchemy Sect', glyph: '丹', el: 'wood', blurb: 'Pills, regeneration and cultivation: keep a fragile cultivator alive until it breaks through.',
    plan: 'Strong: sustain, breakthroughs. Weak: Poison and Metal shut healing down.',
    cards: D('valley_herbalist*2 moss_hermit*2 thornback_boar*2 bronze_monk*2 ember_acolyte*2 blood_lotus stone_gate*2 qi_pill clay_golem restoration_pill spring_rain*2 evergreen_sutra jade_pendant bottleneck heavens_trial gathering_array foundation_pill') },
  { id: 'nether', short: 'Nether Sect', name: 'Nine Nether Sect', glyph: '冥', el: 'fire', blurb: 'Yin curses: poison, burn, inner demons and life drain. Wear the enemy down.',
    plan: 'Strong: attrition, control. Weak: cleansing, fast aggression.',
    cards: D('strangling_vines*2 moss_hermit*2 blood_lotus*2 ember_acolyte*2 crimson_fist*2 phoenix_strike*2 blood_sea soul_banner nether_curse*2 soul_siphon mist_dancer rogue_cultivator vermilion_bird sealing_talisman dispel_talisman blood_pill fox_kit') },
  { id: 'beasts', short: 'Beast Mountain', name: 'Mountain of Myriad Beasts', glyph: '兽', el: 'earth', blurb: 'A pack of spirit beasts that grow stronger together; summon the Four Symbols by ritual.',
    plan: 'Strong: wide board, ritual titans. Weak: Fire burst and sealing.',
    cards: D('thornback_boar*2 frost_lynx*2 clay_golem*2 fox_kit*2 azure_dragon black_tortoise spring_rain*2 mirror_lake cloud_step rising_mountain*2 golden_bell jade_pendant qi_pill outer_disciple valley_herbalist stone_gate*2 restoration_pill') },
  { id: 'mechanism', short: 'Mechanism Pavilion', name: 'Heavenly Mechanism Pavilion', glyph: '机', el: 'water', blurb: 'Formations and hidden talismans: bait the enemy, then spring the trap.',
    plan: 'Strong: counterplay, defense. Weak: reveal effects, slow starts.',
    cards: D('stone_gate*2 bronze_monk*2 clay_golem tide_warden*2 mist_dancer*2 iron_sleeve*2 wandering_blade suppression_array*2 taichi_formation thunder_talisman ward_talisman sealing_talisman mirror_lake outer_disciple spirit_mirror piercing_eye golden_bell sword_formation') },
  { id: 'taichi', short: 'Tai Chi Sect', name: 'Tai Chi Sect', glyph: '太', el: 'water', blurb: 'Alternate Yin and Yang for Harmony and ride elemental transitions between veins.',
    plan: 'Strong: tempo, vein reactions. Weak: little raw power.',
    cards: D('mist_dancer*2 bronze_monk*2 ember_acolyte stone_gate*2 frost_lynx*2 crimson_fist*2 tide_warden*2 phoenix_strike mirror_lake*2 cloud_step wheel_turning overcoming_palm twin_fish taichi_formation five_elements_formation soul_siphon tribulation_talisman') },
];

/** Returns a list of problems; empty when the deck is legal. */
export function validateDeck(ids) {
  const problems = [];
  if (ids.length !== DECK_SIZE) problems.push(`Deck has ${ids.length} cards; it needs exactly ${DECK_SIZE}.`);
  const counts = {};
  for (const id of ids) counts[id] = (counts[id] ?? 0) + 1;
  for (const [id, n] of Object.entries(counts)) {
    if (!CARD_BY_ID[id]) problems.push(`Unknown card ${id}.`);
    else if (n > MAX_COPIES) problems.push(`${CARD_BY_ID[id].name}: at most ${MAX_COPIES} copies.`);
  }
  const els = new Set(ids.map((id) => CARD_BY_ID[id]?.el).filter((e) => e && e !== 'none'));
  if (els.size > MAX_ELEMENTS) problems.push(`Uses ${els.size} elements (${[...els].join(', ')}); the limit is ${MAX_ELEMENTS}.`);
  return problems;
}

export const sectDeck = (id) => SECTS.find((s) => s.id === id).cards;
