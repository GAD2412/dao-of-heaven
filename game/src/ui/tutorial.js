// Contextual teaching hints for the tutorial duel: each fires once, when the situation it explains appears.
import { card, nextAscent } from '../engine/state.js';
import { targetsFor } from '../engine/rules.js';

const HINTS = [
  { id: 'deploy', when: (s, ui) => mineUnits(s) === 0 && s.players[0].hand.some((_, i) => isUnit(s, i) && targetsFor(s, 0, i).length),
    text: ui => (ui.sel !== null ? 'Now click a glowing empty lane on YOUR side to deploy it.' : 'Welcome! Click a Cultivator or Spirit Beast in your hand (its cost must be at most your Qi), then click a glowing lane.') },
  { id: 'pass', when: (s) => mineUnits(s) >= 1 && s.round <= 2 && s.active === 0 && s.players[0].qi <= 1,
    text: () => 'Out of Qi? Press Pass [Space]. When both players pass in a row, combat resolves. The red tags under units preview the damage.' },
  { id: 'openlane', when: (s) => s.round >= 2 && s.players[1].lanes.some((u, l) => u && !s.players[0].lanes[l]),
    text: () => 'An enemy in a lane you left empty will strike YOUR master. Fill lanes, or kill that unit first.' },
  { id: 'vein', when: (s) => s.round >= 2 && s.players[0].hand.some((id) => card(id).play?.some((o) => o.do === 'vein' || o.do === 'harmony')),
    text: () => 'Techniques with a Vein effect set a lane\'s element. The old→new relation on the wheel decides ONE reaction: green arrows are boons for you, red arrows hurt the enemy unit. Both sides can use the vein afterwards.' },
  { id: 'harmony', when: (s) => s.players[0].lastPol !== null && s.round >= 2,
    text: () => 'Yin 陰 and Yang 陽 cards alternate to fill the ☯ pips on your panel. Three pips: +1 Qi, cleanse, and a +2 boost to your next technique.' },
  { id: 'talisman', when: (s) => s.players[0].hand.some((id) => card(id).type === 'talisman'),
    text: () => 'Talismans are set face-down. Your rival sees a filled slot but not which talisman. It springs by itself when its trigger happens.' },
  { id: 'rogue', when: (s) => s.players[1].tal.some((t) => !t.revealed),
    text: () => 'The foe has a hidden talisman! Bait it with a cheap card, or reveal it (Heaven-Piercing Eye, Rogue Cultivator).' },
  { id: 'break', when: (s) => s.players[0].lanes.some((u) => u && nextAscent(u) && u.st.cult >= nextAscent(u).need),
    text: () => 'A cultivator has enough Cultivation (⇧ ready). Play a Breakthrough ritual on it to advance a realm.' },
];

const mineUnits = (s) => s.players[0].lanes.filter(Boolean).length;
const isUnit = (s, i) => ['cultivator', 'beast'].includes(card(s.players[0].hand[i]).type);

/** The first hint whose moment has come and that has not been shown yet; `seen` is the caller's set. */
export function nextHint(state, ui, seen) {
  for (const h of HINTS) if (!seen.has(h.id) && h.when(state, ui)) return { id: h.id, text: h.text(ui) };
  return null;
}
