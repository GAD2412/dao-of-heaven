// Rules unit tests (node --test tests/). They build small, hand-set boards and check one rule each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_BY_ID } from '../game/src/data/cards.js';
import { SECTS, validateDeck } from '../game/src/data/decks.js';
import { ENCOUNTERS, encounterDeck, newCampaign, campaignDeckProblems, rewardChoices, claimReward, recordWin } from '../game/src/data/campaign.js';
import { ELEMENTS, GENERATES, OVERCOMES, veinRelation, reactionFor } from '../game/src/engine/wuxing.js';
import { createMatch, makeUnit, mulligan, draw, damageUnit } from '../game/src/engine/state.js';
import { addStatus, cleanse, STATUS } from '../game/src/engine/statuses.js';
import { applyAction, beginMatch, endOfRound, legalActions, planCombat, previewCombat, resolveCombat, startRound } from '../game/src/engine/rules.js';
import { changeVein, ascend, canAscend } from '../game/src/engine/effects.js';
import { aiView, chooseAction, chooseMulligan } from '../game/src/ai/ai.js';

const DECK = SECTS[0].cards;
/** A running match, round 1, player 0 to act, veins fixed, empty hands. */
function board({ veins = ['wood', 'fire', 'earth'], seed = 7, deckB = DECK } = {}) {
  const s = createMatch(DECK, deckB, { seed, first: 0, veins });
  beginMatch(s);
  s.players.forEach((p) => { p.hand = []; });
  return s;
}
const put = (s, p, lane, id) => { const u = makeUnit(s, id, p); s.players[p].lanes[lane] = u; return u; };
const give = (s, p, ...ids) => s.players[p].hand.push(...ids);

test('content: at least 60 unique cards across all nine categories, no duplicate ids', () => {
  assert.ok(CARDS.length >= 60);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  const types = new Set(CARDS.map((c) => c.type));
  for (const t of ['cultivator', 'beast', 'technique', 'manual', 'artifact', 'pill', 'talisman', 'formation', 'ritual']) assert.ok(types.has(t), t);
});

test('deck validation: six sects legal; size, copies and element limits enforced', () => {
  assert.equal(SECTS.length, 6);
  for (const s of SECTS) assert.deepEqual(validateDeck(s.cards), [], s.id);
  const d = SECTS[0].cards;
  assert.ok(validateDeck(d.slice(1)).length, '23 cards');
  assert.ok(validateDeck([...d, 'qi_pill']).length, '25 cards');
  assert.ok(validateDeck([...d.slice(0, 21), 'qi_pill', 'qi_pill', 'qi_pill']).some((m) => /copies/.test(m)), 'three copies');
  const four = ['wood', 'fire', 'water', 'metal'].map((e) => CARDS.find((c) => c.el === e).id);
  assert.ok(validateDeck([...four, ...d.slice(0, 20)]).some((m) => /elements/.test(m)), 'four elements');
});

test('wu xing: five generates, five overcomes, every ordered pair has one relation', () => {
  for (const e of ELEMENTS) { assert.ok(GENERATES[e]); assert.ok(OVERCOMES[e]); assert.notEqual(GENERATES[e], OVERCOMES[e]); }
  const rel = { resonance: 0, generate: 0, overcome: 0, drain: 0, resist: 0 };
  for (const a of ELEMENTS) for (const b of ELEMENTS) rel[veinRelation(a, b)] += 1;
  assert.deepEqual(rel, { resonance: 5, generate: 5, overcome: 5, drain: 5, resist: 5 });
  for (const a of ELEMENTS) for (const b of ELEMENTS) {
    const r = reactionFor(a, b);
    assert.ok(Array.isArray(r.ops));
    if (['generate', 'overcome'].includes(veinRelation(a, b))) assert.ok(r.ops.length > 0, `${a}->${b}`);
    if (['drain', 'resist'].includes(veinRelation(a, b))) assert.equal(r.ops.length, 0);
  }
});

test('reaction text names the elements that actually changed (new element acts on old)', () => {
  const cap = (e) => e[0].toUpperCase() + e.slice(1);
  for (const o of ELEMENTS) for (const n of ELEMENTS) {
    const rel = veinRelation(o, n);
    if (rel === 'overcome' || rel === 'generate') assert.match(reactionFor(o, n).text, new RegExp(`^${cap(rel === 'overcome' ? n : o)} \\w+ ${cap(rel === 'overcome' ? o : n)}`), `${o}->${n}`);
  }
});

test('qi: round 1 has 3, cost is paid, unaffordable plays are illegal, 2 unspent carry', () => {
  const s = board();
  assert.equal(s.players[0].qi, 3);
  give(s, 0, 'frost_lynx', 'outer_disciple');
  applyAction(s, 0, { t: 'play', i: 0, lane: 0 });
  assert.equal(s.players[0].qi, 0);
  s.active = 0;
  assert.throws(() => applyAction(s, 0, { t: 'play', i: 0, lane: 1 }), /illegal/);
  s.players[0].qi = 2; s.players[1].qi = 0;
  endOfRound(s); startRound(s);
  assert.equal(s.players[0].qi, 4 + 2);
  assert.equal(s.players[1].qi, 4);
});

test('turn order: only the active player has actions; two passes resolve combat and start the next round', () => {
  const s = board();
  assert.equal(legalActions(s, 1).length, 0);
  assert.ok(legalActions(s, 0).some((a) => a.t === 'pass'));
  applyAction(s, 0, { t: 'pass' });
  assert.equal(s.active, 1);
  applyAction(s, 1, { t: 'pass' });
  assert.equal(s.round, 2);
  assert.equal(s.active, 1, 'the other player starts round 2');
});

test('combat: unopposed unit hits the master; element edge adds 1; blocked units trade', () => {
  const s = board();
  const a = put(s, 0, 0, 'outer_disciple');
  a.el = 'metal';
  const hp = s.players[1].hp;
  resolveCombat(s);
  assert.equal(s.players[1].hp, hp - a.atk);
  const s2 = board();
  const x = put(s2, 0, 1, 'outer_disciple'); x.el = 'metal';
  const y = put(s2, 1, 1, 'outer_disciple'); y.el = 'wood';
  const plan = planCombat(s2);
  assert.equal(plan.find((q) => q.u === x).edge, true);
  assert.equal(plan.find((q) => q.u === x).amount, x.atk + 1);
  assert.equal(plan.find((q) => q.u === y).edge, false);
});

test('combat is simultaneous: both units in a lane deal damage even if both die', () => {
  const s = board();
  const a = put(s, 0, 0, 'outer_disciple'); const b = put(s, 1, 0, 'outer_disciple');
  a.hp = 1; b.hp = 1; a.el = b.el = 'none';
  resolveCombat(s);
  assert.equal(s.players[0].lanes[0], null);
  assert.equal(s.players[1].lanes[0], null);
});

test('previewCombat never mutates the real state', () => {
  const s = board(); put(s, 0, 0, 'outer_disciple');
  const before = JSON.stringify(s);
  previewCombat(s);
  assert.equal(JSON.stringify(s), before);
});

test('veins: a changing vein reacts once per lane per round and not for drain/resist', () => {
  const s = board({ veins: ['wood', 'fire', 'earth'] });
  put(s, 0, 0, 'outer_disciple'); put(s, 1, 0, 'outer_disciple');
  const r1 = changeVein(s, 0, 0, 'fire');   // wood -> fire = generate
  assert.equal(r1?.rel, 'generate');
  assert.equal(s.reactLeft[0], 0);
  const r2 = changeVein(s, 0, 0, 'earth');  // would react, but already used this round
  assert.equal(r2, null);
  assert.equal(s.veins[0], 'earth');
  const r3 = changeVein(s, 0, 1, 'wood');   // fire -> wood = drain: no reaction
  assert.equal(r3, null);
  assert.equal(s.reactLeft[1], 1);
});

test('veins: reaction refills each round', () => {
  const s = board({ veins: ['wood', 'fire', 'earth'] });
  changeVein(s, 0, 0, 'fire');
  endOfRound(s); startRound(s);
  assert.deepEqual(s.reactLeft, [1, 1, 1]);
});

test('statuses: poison ignores shield and blocks regen; shield absorbs; armor break blocks shield', () => {
  const s = board(); const u = put(s, 0, 0, 'stone_gate');
  u.st.shield = 5; u.st.poison = 2; const hp = u.hp;
  endOfRound(s);
  assert.equal(u.hp, hp - 2, 'poison pierces shield');
  assert.equal(u.st.shield, 5);
  assert.equal(u.st.poison, 1);
  damageUnit(s, u, 3);
  assert.equal(u.st.shield, 2);
  u.st.armorBreak = 1;
  assert.equal(addStatus(u, 'shield', 3), 0);
});

test('statuses: freeze skips the next attack then grants Thawed, which blocks a new freeze; cleanse removes debuffs only', () => {
  const s = board(); const a = put(s, 0, 0, 'outer_disciple'); a.st.freeze = 1;
  const hp = s.players[1].hp;
  resolveCombat(s);
  assert.equal(s.players[1].hp, hp);
  assert.equal(a.st.freeze, 0); assert.equal(a.st.thaw, 1);
  assert.equal(addStatus(a, 'freeze', 1), 0);
  a.st.burn = 2; a.st.shield = 3;
  cleanse(a);
  assert.equal(a.st.burn, 0); assert.equal(a.st.shield, 3);
  for (const k of ['shield', 'intent', 'cult', 'regen', 'retal', 'ward', 'empower', 'burn', 'poison', 'freeze', 'thaw', 'seal', 'armorBreak', 'weak', 'demon']) assert.ok(k in STATUS, k);
});

test('Death Ward saves a lethal hit once', () => {
  const s = board(); const u = put(s, 0, 0, 'outer_disciple'); u.st.ward = 1;
  damageUnit(s, u, 99);
  assert.equal(u.hp, 1); assert.equal(u.st.ward, 0);
});

test('harmony: alternating Yin and Yang fills pips; three pips give +1 Qi and a surge, once per round', () => {
  const s = board(); s.players[0].qi = 8; put(s, 0, 0, 'stone_gate'); put(s, 0, 1, 'stone_gate'); put(s, 0, 2, 'stone_gate');
  give(s, 0, 'blood_pill', 'cloud_step', 'blood_pill', 'cloud_step');
  const qi0 = s.players[0].qi;
  for (let i = 0; i < 4; i += 1) { s.active = 0; applyAction(s, 0, legalActions(s, 0).find((a) => a.i === 0)); }
  assert.equal(s.players[0].stats.harmonies, 1);
  assert.equal(s.players[0].qi, qi0 - 4 + 1, '4 spent, 1 gained');
  assert.equal(s.players[0].harmonyDone, true);
  assert.equal(s.players[0].surge, true);
});

test('talismans: a hidden one is invisible to the AI view until revealed', () => {
  const s = board();
  s.players[1].tal.push({ id: 'thunder_talisman', revealed: false });
  assert.equal(aiView(s, 0).players[1].tal.length, 0);
  s.players[1].tal[0].revealed = true;
  assert.equal(aiView(s, 0).players[1].tal.length, 1);
});

test('talisman: masterHit ward springs when an unblocked unit attacks, damaging the attacker', () => {
  const s = board();
  s.players[1].tal.push({ id: 'ward_talisman', revealed: false });
  assert.equal(CARD_BY_ID.ward_talisman.trigger, 'masterHit');
  const a = put(s, 0, 0, 'stone_gate'); const hp = s.players[1].hp; const ahp = a.hp;
  resolveCombat(s);
  assert.equal(s.players[1].hp, hp, 'attack prevented');
  assert.ok(a.hp < ahp);
  assert.equal(s.players[1].tal.length, 0);
});

test('AI view hides the opponent hand and cannot read the deck order', () => {
  const s = board(); give(s, 1, 'frost_lynx', 'qi_pill');
  const v = aiView(s, 0);
  assert.deepEqual(v.players[1].hand, ['unknown', 'unknown']);
  assert.equal(v.players[1].deck.length, 0);
});

test('AI always picks a legal action and a legal mulligan, across many seeded positions', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const s = createMatch(SECTS[seed % 6].cards, SECTS[(seed + 2) % 6].cards, { seed, first: seed & 1 });
    for (const p of [0, 1]) { const m = chooseMulligan(s, p); assert.ok(m.every((i) => i >= 0 && i < 5)); mulligan(s, p, m); }
    beginMatch(s);
    for (let n = 0; n < 200 && s.winner === null; n += 1) {
      const p = s.active; const act = chooseAction(s, p, { level: seed % 3 });
      const legal = legalActions(s, p);
      assert.ok(legal.some((l) => l.t === act.t && l.i === act.i && l.lane === act.lane), JSON.stringify(act));
      applyAction(s, p, act); s.events.length = 0;
    }
  }
});

test('same seed + same choices = same match (deterministic)', () => {
  const run = () => {
    const s = createMatch(SECTS[1].cards, SECTS[3].cards, { seed: 99, first: 0 });
    beginMatch(s);
    for (let n = 0; n < 300 && s.winner === null; n += 1) { const p = s.active; applyAction(s, p, chooseAction(s, p, { level: 1 })); s.events.length = 0; }
    return JSON.stringify([s.winner, s.round, s.players.map((p) => p.hp)]);
  };
  assert.equal(run(), run());
});

test('breakthrough: needs Cultivation; sealed or demon-troubled units cannot; success raises realm and stats', () => {
  const s = board(); const id = CARDS.find((c) => c.ascend)?.id;
  const u = put(s, 0, 0, id);
  assert.equal(canAscend(u).ok, false);
  u.st.cult = 9; u.st.seal = 1;
  assert.equal(canAscend(u).ok, false);
  u.st.seal = 0;
  const atk = u.atk, realm = u.realm;
  assert.equal(ascend(s, 0, 0), true);
  assert.equal(u.realm, realm + 1);
  assert.ok(u.atk >= atk);
});

test('anti-stalemate: Heaven\'s Pressure from round 10 hurts both masters; empty decks take fatigue damage', () => {
  const s = board(); s.round = 10;
  const h = s.players.map((p) => p.hp);
  endOfRound(s);
  assert.deepEqual(s.players.map((p) => p.hp), h.map((x) => x - 1));
  const t = board(); t.players[0].deck = [];
  const hp = t.players[0].hp;
  draw(t, 0, 2);
  assert.equal(t.players[0].hp, hp - 3, '1 + 2 fatigue');
});

test('every match ends: 120 random-ish AI matches finish before round 40', () => {
  for (let seed = 1; seed <= 120; seed += 1) {
    const s = createMatch(SECTS[seed % 6].cards, SECTS[(seed * 5) % 6].cards, { seed, first: seed & 1 });
    beginMatch(s);
    for (let n = 0; n < 3000 && s.winner === null; n += 1) { const p = s.active; applyAction(s, p, chooseAction(s, p, { level: 0 })); s.events.length = 0; }
    assert.notEqual(s.winner, null, `seed ${seed}`);
  }
});

test('campaign: 6-8 encounters, 24-card decks, rewards are seeded and claimable; deck problems reported', () => {
  assert.ok(ENCOUNTERS.length >= 6 && ENCOUNTERS.length <= 8);
  for (const e of ENCOUNTERS) assert.equal(encounterDeck(e).length, 24, e.id);
  const c = newCampaign('sword');
  assert.deepEqual(campaignDeckProblems(c, c.deck), []);
  const a = rewardChoices(c, ENCOUNTERS[0]), b = rewardChoices(c, ENCOUNTERS[0]);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  recordWin(c, ENCOUNTERS[0]);
  claimReward(c, a[0]);
  assert.ok(c.collection[a[0]] >= 1);
  assert.ok(campaignDeckProblems(c, c.deck.slice(1)).length > 0);
});

test('save/load: round-trips, survives corrupt and old records', async () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const { loadSave, updateSave, writeSave } = await import('../game/src/save.js');
  assert.equal(loadSave().campaign, null);
  updateSave((x) => { x.campaign = newCampaign('taichi'); x.decks.push({ name: 'a', cards: ['qi_pill'] }); });
  assert.equal(loadSave().campaign.sect, 'taichi');
  assert.equal(loadSave().decks[0].name, 'a');
  store['dao.save.v1'] = '{not json';
  assert.equal(loadSave().campaign, null);
  store['dao.save.v1'] = JSON.stringify({ v: 0, campaign: 5 });
  assert.equal(loadSave().campaign, null);
  assert.equal(writeSave({ v: 1, campaign: null, decks: [] }), true);
});
