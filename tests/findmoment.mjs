// Lists seeds where a reaction, a breakthrough and a talisman all happen close together. Usage: node tests/findmoment.mjs
import { SECTS } from '../game/src/data/decks.js';
import { applyAction, beginMatch } from '../game/src/engine/rules.js';
import { createMatch, mulligan } from '../game/src/engine/state.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
const out = [];
for (const A of SECTS) for (const B of SECTS) {
  if (A === B) continue;
  for (let seed = 1; seed <= 25; seed++) {
    const s = createMatch(A.cards, B.cards, { seed, first: 0, names: ['You', 'Rival'] });
    mulligan(s, 0, chooseMulligan(s, 0)); mulligan(s, 1, chooseMulligan(s, 1)); beginMatch(s);
    let n = 0;
    while (s.winner === null && n++ < 800) {
      const p = s.active; applyAction(s, p, chooseAction(s, p, { persona: PERSONAS[[A.id, B.id][p]], level: 1 }));
      const ev = s.events.map((e) => e.type);
      if (ev.includes(process.argv[2] ?? 'ascend')) {
        const u = (q) => q.lanes.filter(Boolean).length;
        out.push({ a: A.id, b: B.id, seed, kind: process.argv[2] ?? 'ascend', round: s.round, units: u(s.players[0]) + u(s.players[1]), tal: s.players[0].tal.length + s.players[1].tal.length, hand: s.players[0].hand.length, ev: ev.length });
        break;
      }
      s.events.length = 0;
    }
  }
}
out.sort((x, y) => (y.units + y.tal * 2 + y.hand * 3) - (x.units + x.tal * 2 + x.hand * 3));
for (const o of out.slice(0, 8)) console.log(JSON.stringify(o));
console.log('total', out.length);
