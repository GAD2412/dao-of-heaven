// Per-card impact: how often a card is played and how often its player wins that game.
import { createMatch, mulligan, card } from '../game/src/engine/state.js';
import { beginMatch, applyAction } from '../game/src/engine/rules.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
import { SECTS } from '../game/src/data/decks.js';
import { CARDS } from '../game/src/data/cards.js';
const GAMES = Number(process.argv[2] ?? 4);
const stat = Object.fromEntries(CARDS.map((c) => [c.id, { played: 0, won: 0 }]));
for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let g = 0; g < GAMES; g++) {
  const swap = g & 1; const A = swap ? SECTS[j] : SECTS[i], B = swap ? SECTS[i] : SECTS[j];
  const s = createMatch(A.cards, B.cards, { seed: 7000 + 100 * i + 10 * j + g, first: g % 2 });
  for (const p of [0, 1]) mulligan(s, p, chooseMulligan(s, p));
  beginMatch(s);
  const played = [new Set(), new Set()];
  let steps = 0;
  while (s.winner === null && steps++ < 400) {
    const p = s.active; const sect = p === 0 ? A : B;
    const act = chooseAction(s, p, { persona: PERSONAS[sect.id], level: 1 });
    if (act.t === 'play') played[p].add(s.players[p].hand[act.i]);
    applyAction(s, p, act); s.events.length = 0;
  }
  for (const p of [0, 1]) for (const id of played[p]) { stat[id].played++; if (s.winner === p) stat[id].won++; }
}
const rows = Object.entries(stat).map(([id, v]) => ({ id, played: v.played, wr: v.played ? v.won / v.played : 0 })).sort((a, b) => b.wr - a.wr);
for (const r of rows) console.log(r.id.padEnd(26), String(r.played).padStart(4), (r.wr * 100).toFixed(0) + '%');
