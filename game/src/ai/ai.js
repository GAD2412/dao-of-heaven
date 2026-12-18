// The opponent AI. It plays through the same legalActions/applyAction as a human, evaluates each action on a
// clone of the board it is allowed to see (no enemy hand, no hidden talismans, its own deck order shuffled),
// projects combat to spot lethal and vulnerable lanes, and passes when no action beats holding its Qi.
import { card, clone, rand, shuffle, foeOf } from '../engine/state.js';
import { applyAction, endOfRound, legalActions, previewCombat, resolveCombat } from '../engine/rules.js';
import { attackOf, hasKw } from '../engine/state.js';
import { DEBUFFS } from '../engine/statuses.js';
import { OVERCOMES } from '../engine/wuxing.js';

/** Each sect's temperament: multipliers on what it values. */
export const PERSONAS = {
  sword: { unit: 1, intent: 1.8, hp: 1, trap: 1, harmony: 0.5, react: 1.2, debuff: 1 },
  alchemy: { unit: 1, intent: 0.8, hp: 1.1, trap: 0.8, harmony: 0.6, react: 1, debuff: 0.8, cult: 1.8, heal: 1.4 },
  nether: { unit: 0.9, intent: 0.8, hp: 1, trap: 1.2, harmony: 0.8, react: 1, debuff: 1.8 },
  beasts: { unit: 1.3, intent: 0.8, hp: 1, trap: 0.8, harmony: 0.5, react: 0.9, debuff: 1 },
  mechanism: { unit: 0.9, intent: 0.8, hp: 1.1, trap: 2.2, harmony: 0.5, react: 1, debuff: 1, form: 1.6 },
  taichi: { unit: 1, intent: 0.8, hp: 1, trap: 1, harmony: 2.4, react: 1.8, debuff: 1 },
  default: { unit: 1, intent: 1, hp: 1, trap: 1, harmony: 1, react: 1, debuff: 1 },
};

/** What the AI is allowed to know about the state. */
export function aiView(state, me) {
  const v = clone(state);
  const foe = v.players[foeOf(me)];
  foe.hand = foe.hand.map(() => 'unknown');
  foe.deck = [];
  foe.tal = foe.tal.filter((t) => t.revealed);
  shuffle(v, v.players[me].deck);
  v.events = [];
  return v;
}

function unitValue(state, u, persona) {
  const atk = attackOf(state, u);
  let v = (atk * 1.5 + u.hp * 0.8 + u.st.shield * 0.7 + u.st.intent * 1.2 * persona.intent + u.st.regen + u.st.retal * 0.8 + u.st.ward * 3 + u.st.cult * 0.8 * (persona.cult ?? 1)) * persona.unit;
  if (u.type === 'beast') v += 1;
  for (const k of DEBUFFS) v -= u.st[k] * (k === 'burn' || k === 'poison' ? 0.9 : 0.7) * persona.debuff;
  if (u.st.freeze) v -= atk * 1.2;
  return v;
}

export function evaluate(state, me, persona = PERSONAS.default) {
  const foe = foeOf(me);
  const proj = clone(state);
  proj.events = [];
  resolveCombat(proj);
  if (proj.players[0].hp > 0 && proj.players[1].hp > 0) endOfRound(proj);
  const my = proj.players[me];
  const their = proj.players[foe];
  if (their.hp <= 0 && my.hp > 0) return 1e6;
  if (my.hp <= 0) return -1e6;
  let s = (my.hp - their.hp) * 2.6 * persona.hp;
  // Board after combat (units that die are already gone).
  for (const u of my.lanes) if (u) s += unitValue(proj, u, persona);
  for (const u of their.lanes) if (u) s -= unitValue(proj, u, persona);
  // Present board and hand (what I hold now counts a little: cards are potential).
  const cur = state.players[me];
  const opp = state.players[foe];
  s += cur.hand.length * 0.5 + cur.tal.length * 2.6 * persona.trap + cur.pips * 0.95 * persona.harmony;
  if (cur.surge) s += 1.6 * persona.harmony;
  for (const u of cur.lanes) {
    if (!u) continue;
    const asc = card(u.id).ascend?.[u.asc];
    if (asc && u.st.cult >= asc.need && !u.st.seal && !u.st.demon) s += 1.6;
  }
  s -= opp.tal.length * 2.2;
  s += cur.fm.filter(Boolean).length * 1.8 * (persona.form ?? 1);
  s -= opp.fm.filter(Boolean).length * 1.8;
  s += cur.qi * 0.15;
  s += cur.stats.reactions * 0.4 * persona.react;
  // Lane exposure: an open lane lets the enemy hit my master.
  for (let l = 0; l < 3; l += 1) {
    if (!cur.lanes[l] && opp.lanes[l]) s -= attackOf(state, opp.lanes[l]) * 0.5;
    if (cur.lanes[l] && !opp.lanes[l]) s += attackOf(state, cur.lanes[l]) * 0.5;
  }
  return s;
}

function scoreAction(state, me, act, persona) {
  const sim = clone(state);
  try { applyAction(sim, me, act); } catch { return -Infinity; }
  let s = evaluate(sim, me, persona);
  if (act.t === 'play') {
    const c = card(state.players[me].hand[act.i]);
    // Hidden talismans on the other side make big arrivals riskier: prefer to bait with cheap cards.
    if ((c.type === 'cultivator' || c.type === 'beast' || c.type === 'technique') && state.players[foeOf(me)].tal.filter((t) => !t.revealed).length > 0) s -= c.cost * 0.35;
    if (c.type === 'talisman') s += 1.5 * persona.trap;
    if (c.type === 'formation') s += 1.0 * (persona.form ?? 1);
  }
  return s;
}

/** Pick an action. level: 0 careless, 1 steady, 2 sharp (two-step lookahead). */
export function chooseAction(realState, me, { persona = PERSONAS.default, level = 1 } = {}) {
  const state = aiView(realState, me);
  const acts = legalActions(state, me);
  if (acts.length <= 1) return { t: 'pass' };
  const base = evaluate(state, me, persona);
  const scored = acts.map((a) => ({ a, v: a.t === 'pass' ? base : scoreAction(state, me, a, persona) }));
  scored.sort((x, y) => y.v - x.v);
  if (level >= 2) {
    for (const cand of scored.slice(0, 5)) {
      if (cand.a.t === 'pass' || cand.v > 9e5) continue;
      const sim = clone(state);
      applyAction(sim, me, cand.a);
      if (sim.winner !== null) continue;
      sim.active = me;
      const next = legalActions(sim, me).filter((x) => x.t !== 'pass').map((x) => scoreAction(sim, me, x, persona));
      cand.v = Math.max(cand.v, ...next) * 0.6 + cand.v * 0.4;
    }
    scored.sort((x, y) => y.v - x.v);
  }
  if (level === 0 && scored.length > 2 && rand(state) < 0.35) return scored[Math.min(scored.length - 1, 1 + Math.floor(rand(state) * 2))].a;
  const top = scored[0];
  // Hold Qi for talismans next round unless the action clearly helps.
  if (top.a.t !== 'pass' && top.v < base + 0.1) return { t: 'pass' };
  return top.a;
}

/** Mulligan: swap away expensive cards when the opening hand is top-heavy. */
export function chooseMulligan(state, me) {
  const hand = state.players[me].hand;
  const pricey = hand.map((id, i) => ({ i, cost: card(id).cost })).filter((x) => x.cost >= 5).sort((a, b) => b.cost - a.cost);
  const cheap = hand.filter((id) => card(id).cost <= 2).length;
  if (cheap >= 2 && pricey.length <= 1) return [];
  return pricey.slice(0, 2).map((x) => x.i);
}

export { previewCombat, hasKw, OVERCOMES };
