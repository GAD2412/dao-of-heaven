// Random-play smoke test: every legal action must apply without throwing and matches must end.
import { createMatch, rand } from '../game/src/engine/state.js';
import { beginMatch, legalActions, applyAction } from '../game/src/engine/rules.js';
import { SECTS } from '../game/src/data/decks.js';
let ended = 0, draws = 0, rounds = 0, reactions = 0, breakthroughs = 0, traps = 0, harmonies = 0, n = 0;
for (let seed = 1; seed <= 300; seed++) {
  const a = SECTS[seed % 6], b = SECTS[(seed >> 1) % 6];
  const s = createMatch(a.cards, b.cards, { seed, first: seed & 1 });
  beginMatch(s);
  let steps = 0;
  while (s.winner === null && steps++ < 3000) {
    const acts = legalActions(s, s.active);
    const nonPass = acts.filter((x) => x.t !== 'pass');
    const act = nonPass.length && rand(s) < 0.8 ? nonPass[Math.floor(rand(s) * nonPass.length)] : { t: 'pass' };
    applyAction(s, s.active, act);
    s.events.length = 0;
  }
  if (s.winner !== null) { ended++; if (s.winner === 'draw') draws++; }
  rounds += s.round;
  for (const p of s.players) { reactions += p.stats.reactions; breakthroughs += p.stats.breakthroughs; traps += p.stats.traps; harmonies += p.stats.harmonies; }
  n++;
}
console.log({ n, ended, draws, avgRounds: (rounds / n).toFixed(1), reactions, breakthroughs, traps, harmonies });
