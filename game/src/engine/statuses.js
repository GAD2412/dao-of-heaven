// The status engine: one table says every status's cap, kind, timing and cleansing rule; the
// helpers below are the only code that adds, clears or ticks statuses.

/**
 * kind: buff | debuff | counter. cap: max stacks. tick: what end of combat does to it.
 * All statuses survive breakthrough except those marked dropOnAscend; all stay with a unit that moves.
 */
export const STATUS = {
  shield: { name: 'Shield', icon: '盾', kind: 'buff', cap: 12, text: 'Absorbs damage before HP. Persists. Piercing ignores it.' },
  intent: { name: 'Sword Intent', icon: '剑', kind: 'buff', cap: 5, text: '+1 ATK per stack. Persists (max 5).' },
  cult: { name: 'Cultivation', icon: '修', kind: 'counter', cap: 6, text: 'Progress toward breakthrough (max 6).' },
  regen: { name: 'Regeneration', icon: '生', kind: 'buff', cap: 4, text: 'Heals this much at end of combat. Poison blocks it.' },
  retal: { name: 'Retaliation', icon: '反', kind: 'buff', cap: 4, text: 'When struck in combat, deals this much back.' },
  ward: { name: 'Death Ward', icon: '护', kind: 'buff', cap: 1, text: 'Prevents one lethal blow (stays at 1 HP), then is consumed.' },
  empower: { name: 'Empower', icon: '勇', kind: 'buff', cap: 6, text: '+ATK for this round only.' },
  burn: { name: 'Burn', icon: '焚', kind: 'debuff', cap: 6, text: 'End of combat: take damage equal to stacks (Shield absorbs), then lose 1 stack.' },
  poison: { name: 'Poison', icon: '毒', kind: 'debuff', cap: 3, text: 'End of combat: lose 1 HP per stack, ignoring Shield, then lose 1 stack. Blocks healing and Regeneration while it lasts.' },
  freeze: { name: 'Freeze', icon: '冰', kind: 'debuff', cap: 1, text: 'Skips its next attack, then is immune to Freeze for a round.' },
  thaw: { name: 'Thawed', icon: '融', kind: 'counter', cap: 1, text: 'Immune to Freeze this round.' },
  seal: { name: 'Seal', icon: '封', kind: 'debuff', cap: 2, text: 'Abilities and breakthrough are disabled. Lasts N rounds. It still attacks.' },
  armorBreak: { name: 'Armor Break', icon: '破', kind: 'debuff', cap: 3, text: 'Takes +1 from each damage instance and cannot gain Shield. Lasts N rounds.' },
  weak: { name: 'Weakness', icon: '弱', kind: 'debuff', cap: 4, text: '-ATK in the next combat, then fades.' },
  demon: { name: 'Inner Demon', icon: '魔', kind: 'debuff', cap: 4, text: 'Blocks breakthrough. At 3+ stacks deals 2 damage at end of round. Fades 1 per round.' },
};

export const DEBUFFS = Object.keys(STATUS).filter((k) => STATUS[k].kind === 'debuff');

export const emptyStatuses = () => Object.fromEntries(Object.keys(STATUS).map((k) => [k, 0]));

/** Add stacks within the cap; Armor Break blocks Shield gain, Thawed blocks Freeze. Returns stacks added. */
export function addStatus(unit, key, n) {
  const s = unit.st;
  if (key === 'shield' && s.armorBreak > 0) return 0;
  if (key === 'freeze' && s.thaw > 0) return 0;
  const before = s[key];
  s[key] = Math.max(0, Math.min(STATUS[key].cap, before + n));
  return s[key] - before;
}

/** Remove every debuff (cleansing never removes buffs or counters). Returns how many kinds it cleared. */
export function cleanse(unit) {
  let cleared = 0;
  for (const k of DEBUFFS) if (unit.st[k] > 0) { unit.st[k] = 0; cleared += 1; }
  return cleared;
}

/** Remove the single heaviest debuff (used by Harmony's Balance). */
export function cleanseOne(unit) {
  let best = null;
  for (const k of DEBUFFS) if (unit.st[k] > 0 && (best === null || unit.st[k] > unit.st[best])) best = k;
  if (best) unit.st[best] = 0;
  return best;
}

/** Durations that count down once per round, after the end-of-combat ticks. */
export function decayRoundStatuses(unit) {
  const s = unit.st;
  s.empower = 0;
  s.weak = 0;
  if (s.thaw > 0 && s.freeze === 0) s.thaw = 0;
  if (s.seal > 0) s.seal -= 1;
  if (s.armorBreak > 0) s.armorBreak -= 1;
  if (s.demon > 0) s.demon -= 1;
}

export const debuffCount = (unit) => DEBUFFS.reduce((n, k) => n + (unit.st[k] > 0 ? 1 : 0), 0);
