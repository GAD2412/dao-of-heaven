// Finds seeds whose scripted duel (sect a vs b) ends as a close win or loss for player 0, for the result screenshots.
import { SECTS } from '../game/src/data/decks.js';
import { applyAction, beginMatch } from '../game/src/engine/rules.js';
import { createMatch, mulligan } from '../game/src/engine/state.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
const want = Number(process.argv[2] ?? 0);
const res = [];
for (const A of SECTS) for (const B of SECTS) {
  if (A === B) continue;
  for (let seed = 1; seed <= 15; seed++) {
    const s = createMatch(A.cards, B.cards, { seed, first: 0, names: ['You', B.short] });
    mulligan(s, 0, chooseMulligan(s, 0)); mulligan(s, 1, chooseMulligan(s, 1)); beginMatch(s);
    const lv = want === 0 ? [2, 0] : [0, 2]; let n = 0;
    while (s.winner === null && n++ < 600) { const p = s.active; applyAction(s, p, chooseAction(s, p, { persona: PERSONAS[[A.id, B.id][p]], level: lv[p] })); s.events.length = 0; }
    if (s.winner !== want) continue;
    const st = s.players[0].stats;
    res.push({ score: (want === 0 ? s.players[0].hp : s.players[1].hp) * 1 + st.reactions * 2 + st.harmonies * 2 + st.breakthroughs * 6 + st.traps * 2 - Math.abs(s.round - 8) * 2, a: A.id, b: B.id, seed, round: s.round, hp: s.players.map((p) => p.hp), react: st.reactions, harm: st.harmonies, bt: st.breakthroughs });
  }
}
res.sort((x, y) => y.score - x.score);
for (const r of res.slice(0, 6)) console.log(JSON.stringify(r));
