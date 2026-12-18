// Plays every campaign encounter AI-vs-AI (the player's side is the AI with the sect deck): all rules, boss rotation included, must run to a result.
import { ENCOUNTERS, encounterDeck } from '../game/src/data/campaign.js';
import { SECTS } from '../game/src/data/decks.js';
import { createMatch, mulligan } from '../game/src/engine/state.js';
import { beginMatch, applyAction } from '../game/src/engine/rules.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../game/src/ai/ai.js';
for (const enc of ENCOUNTERS) {
  const wins = [0, 0, 0]; const rounds = [];
  for (let g = 0; g < 6; g++) {
    const mine = SECTS[g % 6];
    const s = createMatch(mine.cards, encounterDeck(enc), { seed: 50 + g, first: g & 1, hp: [28, enc.hp], veins: enc.veins, rule: enc.rule });
    for (const p of [0, 1]) mulligan(s, p, chooseMulligan(s, p));
    beginMatch(s);
    let n = 0;
    while (s.winner === null && n++ < 500) { const p = s.active; applyAction(s, p, chooseAction(s, p, { persona: PERSONAS[p ? enc.sect : mine.id], level: p ? enc.level : 1 })); s.events.length = 0; }
    wins[s.winner === 0 ? 0 : s.winner === 1 ? 1 : 2]++; rounds.push(s.round);
  }
  console.log(enc.id.padEnd(12), `player wins ${wins[0]} / foe ${wins[1]} / draw ${wins[2]}`, 'rounds', rounds.join(','));
}
