// Searches seeds for a visually rich battle moment (many units, a formation, a talisman, a recent reaction). Usage: node tests/findshot.mjs [round]
import { SECTS } from '../game/src/data/decks.js';
import { applyAction, beginMatch } from '../game/src/engine/rules.js';
import { createMatch, mulligan } from '../game/src/engine/state.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
const round = Number(process.argv[2] ?? 4);
const out = [];
for (const A of SECTS) for (const B of SECTS) {
  if (A === B) continue;
  for (let seed = 1; seed <= 30; seed++) {
    const s = createMatch(A.cards, B.cards, { seed, first: 0, names: ['You', 'Rival'] });
    mulligan(s, 0, chooseMulligan(s, 0)); mulligan(s, 1, chooseMulligan(s, 1)); beginMatch(s);
    let n = 0;
    while (s.winner === null && n++ < 600 && !(s.round >= round && s.active === 0 && s.players[0].hand.length >= 4)) {
      const p = s.active; applyAction(s, p, chooseAction(s, p, { persona: PERSONAS[[A.id, B.id][p]], level: 1 })); s.events.length = 0;
    }
    if (s.winner !== null) continue;
    const [me, foe] = s.players;
    const units = (p) => p.lanes.filter(Boolean).length;
    const react = (s.lastReact ?? []).filter((r) => r && r.round >= s.round - 1).length;
    const score = units(me) * 2 + units(foe) * 2 + me.fm.filter(Boolean).length * 2 + foe.fm.filter(Boolean).length * 2 + me.tal.length * 3 + foe.tal.length * 2 + react * 3
      + (units(me) === 3 ? 3 : 0) + (units(foe) >= 2 ? 2 : 0) + (me.hp >= 12 && foe.hp >= 12 ? 3 : 0) + (me.hp < 28 && foe.hp < 28 ? 2 : 0) + me.hand.length;
    out.push({ score, a: A.id, b: B.id, seed, round: s.round, hp: [me.hp, foe.hp], u: [units(me), units(foe)], fm: [me.fm.filter(Boolean).length, foe.fm.filter(Boolean).length], tal: [me.tal.length, foe.tal.length], react, hand: me.hand.length });
  }
}
out.sort((x, y) => y.score - x.score);
for (const o of out.slice(0, 8)) console.log(JSON.stringify(o));
