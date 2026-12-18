// Seeded AI-vs-AI round robin across the six sects: win rates, match length, first-player edge, feature frequency.
import { createMatch } from '../game/src/engine/state.js';
import { beginMatch, applyAction } from '../game/src/engine/rules.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
import { mulligan } from '../game/src/engine/state.js';
import { SECTS } from '../game/src/data/decks.js';
const GAMES = Number(process.argv[2] ?? 2);
const wins = {}, played = {};
let rounds = 0, n = 0, firstWins = 0, decided = 0, draws = 0, reactions = 0, breakthroughs = 0, traps = 0, harmonies = 0;
const t0 = Date.now();
for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let g = 0; g < GAMES; g++) {
  const swap = g & 1; const seed = 1000 * i + 100 * j + g + 1;
  const A = swap ? SECTS[j] : SECTS[i], B = swap ? SECTS[i] : SECTS[j];
  const s = createMatch(A.cards, B.cards, { seed, first: g % 2 });
  for (const p of [0, 1]) mulligan(s, p, chooseMulligan(s, p));
  beginMatch(s);
  let steps = 0;
  while (s.winner === null && steps++ < 400) {
    const p = s.active; const sect = p === 0 ? A : B;
    applyAction(s, p, chooseAction(s, p, { persona: process.env.NOPERSONA ? PERSONAS.default : PERSONAS[sect.id], level: 1 }));
    s.events.length = 0;
  }
  n++; rounds += s.round;
  for (const sct of [A, B]) played[sct.id] = (played[sct.id] ?? 0) + 1;
  if (s.winner === 'draw' || s.winner === null) draws++;
  else { const w = s.winner === 0 ? A : B; wins[w.id] = (wins[w.id] ?? 0) + 1; decided++; if (s.winner === s.first) firstWins++; }
  for (const p of s.players) { reactions += p.stats.reactions; breakthroughs += p.stats.breakthroughs; traps += p.stats.traps; harmonies += p.stats.harmonies; }
}
console.log({ games: n, avgRounds: (rounds / n).toFixed(1), draws, firstPlayerWin: (firstWins / decided).toFixed(2), secs: ((Date.now() - t0) / 1000).toFixed(0) });
console.log(SECTS.map((s) => `${s.id}: ${((wins[s.id] ?? 0) / played[s.id] * 100).toFixed(0)}% (${wins[s.id] ?? 0}/${played[s.id]})`).join('\n'));
console.log({ reactionsPerGame: (reactions / n).toFixed(1), breakthroughsPerGame: (breakthroughs / n).toFixed(1), trapsPerGame: (traps / n).toFixed(1), harmoniesPerGame: (harmonies / n).toFixed(1) });
