// Battlefield conditions for campaign encounters. Each is disclosed in the briefing; the AI plays under the same
// rule. Hooks are called by rules.js; a match with no rule runs none of them.
import { card, emit, foeOf, log } from './state.js';
import { runOps } from './effects.js';
import { GENERATES, reactionFor } from './wuxing.js';

export const CONDITIONS = {
  qiSurge: { name: 'Surging Qi', text: 'Both sects gain +1 maximum Qi every round.' },
  lightning: { name: 'Gathering Lightning', text: "Heaven's Pressure starts at round 4 instead of round 10." },
  rotation: { name: 'Heavenly Rotation', text: 'At the start of every round each vein advances along the generation cycle, and the reaction helps units of BOTH sects there. The order is fixed: Wood→Fire→Earth→Metal→Water.' },
  ambush: { name: 'Ambush', text: 'The rival begins with a face-down Heaven-Sealing Talisman. Reveal it or bait it with a cheap technique.' },
  array: { name: 'Standing Array', text: 'The rival begins with a Five Elements Formation on the middle vein: that vein reacts twice per round.' },
  verdant: { name: 'Verdant Valley', text: 'All veins begin as Wood. Water and Fire reactions are your friends.' },
  tribulation: { name: 'Heavenly Tribulation', text: "Lightning strikes early (round 4) and Qi surges (+1 maximum Qi)." },
};

export const pressureFrom = (state, fallback) => (state.rule === 'lightning' || state.rule === 'tribulation' ? 4 : fallback);

/** Called once after the match is created. */
export function applySetup(state) {
  if (state.rule === 'ambush') state.players[1].tal.push({ id: 'sealing_talisman', revealed: false });
  if (state.rule === 'array') state.players[1].fm[1] = 'five_elements_formation';
  if (state.rule === 'verdant') state.veins = ['wood', 'wood', 'wood'];
}

/** Called after Qi and round bookkeeping at the start of each round. */
export function onRoundStart(state) {
  if (state.rule === 'qiSurge' || state.rule === 'tribulation') for (const pl of state.players) { pl.maxQi += 1; pl.qi += 1; }
  if (state.rule === 'rotation' && state.round > 1) {
    for (let lane = 0; lane < 3; lane += 1) {
      const old = state.veins[lane];
      const to = GENERATES[old];
      state.veins[lane] = to;
      const r = reactionFor(old, to);
      emit(state, 'vein', { lane, from: old, to, p: 0 });
      emit(state, 'reaction', { lane, name: r.name, rel: r.rel, from: old, to, p: 0, text: r.text });
      log(state, `Rotation: vein ${lane + 1} ${old} → ${to}: ${r.name}.`, 'vein');
      (state.lastReact ??= [null, null, null])[lane] = { name: r.name, rel: r.rel, from: old, to, round: state.round, p: 0 };
      for (const p of [0, 1]) runOps(state, r.ops, { me: p, lane });
    }
  }
}

export { card, foeOf };
