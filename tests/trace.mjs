import { createMatch, mulligan } from '../game/src/engine/state.js';
import { beginMatch, applyAction } from '../game/src/engine/rules.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
import { SECTS } from '../game/src/data/decks.js';
const [a, b, seed] = [process.argv[2], process.argv[3], Number(process.argv[4] ?? 1)];
const A = SECTS.find((s) => s.id === a), B = SECTS.find((s) => s.id === b);
const s = createMatch(A.cards, B.cards, { seed, first: 0 });
for (const p of [0, 1]) mulligan(s, p, chooseMulligan(s, p));
beginMatch(s);
let n = 0; let shown = 0;
while (s.winner === null && n++ < 400) {
  const p = s.active; applyAction(s, p, chooseAction(s, p, { persona: PERSONAS[p ? b : a], level: 1 })); s.events.length = 0;
  while (shown < s.log.length) { const l = s.log[s.log.length - (s.log.length - shown)]; shown++; }
}
console.log(s.log.map((l) => `R${l.round} ${l.text}`).join('\n'));
console.log('winner', s.winner, 'hp', s.players.map((p) => p.hp));
