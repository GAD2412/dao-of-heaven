// Wu Xing (Five Phases): the generation and overcoming cycles and the spiritual-vein reaction table.
// Every lane is a shared spiritual vein with one affinity. When a card sets a vein to a new element,
// the relation FROM the old affinity TO the new one decides a single, bounded reaction.

export const ELEMENTS = ['metal', 'wood', 'water', 'fire', 'earth'];

/** Generation: Wood → Fire → Earth → Metal → Water → Wood. */
export const GENERATES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
/** Overcoming: Wood → Earth → Water → Fire → Metal → Wood. */
export const OVERCOMES = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };

export const ELEMENT_INFO = {
  metal: { name: 'Metal', glyph: '金', color: '#d9dde4', ink: '#5c6470', shape: 'circle' },
  wood: { name: 'Wood', glyph: '木', color: '#5fbf6a', ink: '#1f5a2a', shape: 'pillar' },
  water: { name: 'Water', glyph: '水', color: '#4f9be8', ink: '#163e6e', shape: 'wave' },
  fire: { name: 'Fire', glyph: '火', color: '#ef5a3c', ink: '#7a1d0e', shape: 'triangle' },
  earth: { name: 'Earth', glyph: '土', color: '#d9a441', ink: '#6b4a12', shape: 'square' },
  none: { name: 'Neutral', glyph: '道', color: '#b9a98a', ink: '#4a4030', shape: 'ring' },
};

/**
 * The deterministic relation from the existing affinity to the incoming one.
 * generate: old generates new (bounded boon for the caster's unit in that lane)
 * overcome: new overcomes old (bounded strike on the enemy unit in that lane)
 * resonance: same element (small capped boon)
 * drain / resist: the reverse pairs; the vein shifts quietly with no reaction
 */
export function veinRelation(oldEl, newEl) {
  if (oldEl === newEl) return 'resonance';
  if (GENERATES[oldEl] === newEl) return 'generate';
  if (OVERCOMES[newEl] === oldEl) return 'overcome';
  if (GENERATES[newEl] === oldEl) return 'drain';
  return 'resist';
}

/** Reaction table, keyed by relation then by the incoming element. Ops run through effects.js. */
export const REACTIONS = {
  generate: {
    fire: { name: 'Kindling Blaze', text: 'Wood feeds Fire: your unit here gains +2 ATK this round.', ops: [{ do: 'add', to: 'ally', s: 'empower', n: 2 }] },
    earth: { name: 'Ash Bulwark', text: 'Fire makes Earth: your unit here gains 3 Shield.', ops: [{ do: 'add', to: 'ally', s: 'shield', n: 3 }] },
    metal: { name: 'Ore Sharpening', text: 'Earth bears Metal: your unit here gains 2 Sword Intent.', ops: [{ do: 'add', to: 'ally', s: 'intent', n: 2 }] },
    water: { name: 'Clear Spring', text: 'Metal gathers Water: cleanse your unit here and draw 1.', ops: [{ do: 'cleanse', to: 'ally' }, { do: 'draw', n: 1 }] },
    wood: { name: 'Verdant Spring', text: 'Water nourishes Wood: heal your unit here 3, +1 Cultivation.', ops: [{ do: 'heal', to: 'ally', n: 3 }, { do: 'add', to: 'ally', s: 'cult', n: 1 }] },
  },
  overcome: {
    wood: { name: 'Severing Edge', text: 'Metal cuts Wood: enemy unit here loses Regeneration and takes 2.', ops: [{ do: 'clear', to: 'foe', s: 'regen' }, { do: 'damage', to: 'foe', n: 2 }] },
    earth: { name: 'Root Rupture', text: 'Wood breaks Earth: enemy unit here loses all Shield and takes 1.', ops: [{ do: 'clear', to: 'foe', s: 'shield' }, { do: 'damage', to: 'foe', n: 1 }] },
    water: { name: 'Dam Binding', text: 'Earth dams Water: enemy unit here gets Weakness 2.', ops: [{ do: 'add', to: 'foe', s: 'weak', n: 2 }] },
    fire: { name: 'Quench', text: 'Water quenches Fire: all Burn here is extinguished; enemy unit is Frozen.', ops: [{ do: 'clear', to: 'lane', s: 'burn' }, { do: 'add', to: 'foe', s: 'freeze', n: 1 }] },
    metal: { name: 'Smelting', text: 'Fire melts Metal: enemy unit here loses Shield and gets Armor Break 2.', ops: [{ do: 'clear', to: 'foe', s: 'shield' }, { do: 'add', to: 'foe', s: 'armorBreak', n: 2 }] },
  },
  resonance: { name: 'Resonance', text: 'Same element: your unit here gains 1 Shield and +1 Cultivation.', ops: [{ do: 'add', to: 'ally', s: 'shield', n: 1 }, { do: 'add', to: 'ally', s: 'cult', n: 1 }] },
};

/** Fallbacks when the lane holds no unit to receive the reaction. */
export const REACTION_FALLBACK = {
  generate: { text: 'No unit here: your master heals 2.', ops: [{ do: 'heal', to: 'selfMaster', n: 2 }] },
  overcome: { text: 'No enemy here: the enemy master takes 1.', ops: [{ do: 'damage', to: 'foeMaster', n: 1 }] },
  resonance: { text: 'No unit here: your master heals 1.', ops: [{ do: 'heal', to: 'selfMaster', n: 1 }] },
};

/** Look up the reaction for a vein change; null for drain and resist. */
export function reactionFor(oldEl, newEl) {
  const rel = veinRelation(oldEl, newEl);
  if (rel === 'resonance') return { rel, ...REACTIONS.resonance };
  if (rel === 'generate' || rel === 'overcome') return { rel, ...REACTIONS[rel][newEl] };
  return { rel, name: rel === 'drain' ? 'Backflow' : 'Rebuff', text: 'The vein shifts quietly: no reaction.', ops: [] };
}

/** The element a generation step leads to, and the element that overcomes a given one. */
export const nextGenerated = (el) => GENERATES[el];
export const overcomerOf = (el) => ELEMENTS.find((e) => OVERCOMES[e] === el);

/** Combat edge: an attacker whose element overcomes the defender's deals +1. */
export const hasEdge = (atkEl, defEl) => OVERCOMES[atkEl] === defEl;
