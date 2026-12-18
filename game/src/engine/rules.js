// Turn flow and rules: legal actions, applying an action, combat resolution, round start and end.
// Players, the AI, previews and simulations all go through these same functions.
import { card, clone, damageMaster, damageUnit, draw, emit, fireTalisman, foeOf, gain, hasEdge, hasKw, healMaster, healUnit, log, makeUnit, attackOf, sweep, unitKeywords, allUnits } from './state.js';
import { FORMATION_MAX, LANES, PRESSURE_FROM, QI_CAP, TALISMAN_SLOTS } from './state.js';
import { canAscend, runOps, unequip } from './effects.js';
import { cleanseOne, decayRoundStatuses } from './statuses.js';
import { isUnitCard } from '../data/cards.js';
import { ELEMENTS } from './wuxing.js';
import { applySetup, onRoundStart, pressureFrom } from './conditions.js';

// ---------------- legality ----------------
function ritualMet(state, p, c) {
  const me = state.players[p];
  const foe = state.players[foeOf(p)];
  switch (c.ritual.req) {
    case 'intent3': return me.lanes.some((u) => u && u.st.intent >= 3);
    case 'woodWater': return state.veins.includes('wood') && state.veins.includes('water');
    case 'shield4': return me.lanes.reduce((n, u) => n + (u ? u.st.shield : 0), 0) >= 4;
    case 'burn3': return foe.lanes.reduce((n, u) => n + (u ? u.st.burn : 0), 0) >= 3;
    default: return true;
  }
}

/** Lanes where this card may be played (talismans use [0] as a placeholder). Empty array = not playable. */
export function targetsFor(state, p, handIndex) {
  const me = state.players[p];
  const foe = state.players[foeOf(p)];
  const c = card(me.hand[handIndex]);
  if (!c || state.winner !== null) return [];
  if (me.qi < c.cost) return [];
  const lanes = [0, 1, 2];
  switch (c.need) {
    case 'emptyOwn':
      if (c.ritual && !ritualMet(state, p, c)) return [];
      return lanes.filter((l) => !me.lanes[l]);
    case 'foe': return lanes.filter((l) => foe.lanes[l]);
    case 'ally': return lanes.filter((l) => me.lanes[l]);
    case 'allyCultivator':
      if (c.type === 'ritual') return lanes.filter((l) => me.lanes[l] && me.lanes[l].type === 'cultivator');
      return lanes.filter((l) => me.lanes[l] && me.lanes[l].type === 'cultivator');
    case 'lane':
      if (c.type === 'formation') {
        const used = me.fm.filter(Boolean).length;
        return lanes.filter((l) => me.fm[l] || used < FORMATION_MAX);
      }
      return lanes;
    default:
      if (c.type === 'talisman') return me.tal.length < TALISMAN_SLOTS ? [0] : [];
      return [0];
  }
}

/** Why a card cannot be played right now, for tooltips. */
export function whyNot(state, p, handIndex) {
  const me = state.players[p];
  const c = card(me.hand[handIndex]);
  if (!c) return '';
  if (me.qi < c.cost) return `Needs ${c.cost} Qi (you have ${me.qi}).`;
  if (c.ritual && !ritualMet(state, p, c)) return c.ritual.text;
  if (c.type === 'talisman' && me.tal.length >= TALISMAN_SLOTS) return 'Both talisman slots are full.';
  if (c.need === 'emptyOwn') return 'Every lane on your side is occupied.';
  if (c.need === 'foe') return 'No enemy unit to target.';
  if (c.need === 'ally' || c.need === 'allyCultivator') return c.need === 'ally' ? 'You have no unit to target.' : 'You have no cultivator to target.';
  return 'Cannot be played now.';
}

export function legalActions(state, p) {
  if (state.winner !== null || state.active !== p || state.phase !== 'play') return [];
  const acts = [{ t: 'pass' }];
  const me = state.players[p];
  me.hand.forEach((_, i) => { for (const lane of targetsFor(state, p, i)) acts.push({ t: 'play', i, lane }); });
  return acts;
}

// ---------------- applying a card ----------------
function setAside(state, p, id) { state.players[p].disc.push(id); }

function noteHarmony(state, p, c) {
  const me = state.players[p];
  if (!c.pol) return;
  if (me.lastPol && me.lastPol !== c.pol && !me.harmonyDone) {
    me.pips += 1;
    emit(state, 'pip', { p, pips: me.pips });
  }
  me.lastPol = c.pol;
  if (me.pips >= 3 && !me.harmonyDone) triggerHarmony(state, p);
}

const verb = (name, s, p) => (name === 'You' ? p : s);
function triggerHarmony(state, p) {
  const me = state.players[p];
  me.pips = 0; me.harmonyDone = true; me.surge = true; me.stats.harmonies += 1;
  me.qi = Math.min(QI_CAP, me.qi + 1);
  emit(state, 'harmony', { p });
  log(state, `${me.name} ${verb(me.name, 'reaches', 'reach')} Yin-Yang Harmony: +1 Qi, debuffs cleansed, next technique or pill empowered (+2).`, 'good', p);
  for (const u of me.lanes) {
    if (!u) continue;
    cleanseOne(u);
    for (const g of [u.gear.manual, u.gear.artifact]) if (g && card(g).gear?.kw?.includes('harmonyShield')) { gain(state, u, 'shield', 1); gain(state, u, 'cult', 1); }
    if (hasKw(u, 'harmonyShield')) { gain(state, u, 'shield', 1); gain(state, u, 'cult', 1); }
  }
  for (let l = 0; l < LANES; l += 1) {
    const fm = me.fm[l];
    if (fm && card(fm).aura?.harmony) runOps(state, card(fm).aura.harmony, { me: p, lane: l });
  }
}

export function applyAction(state, p, act) {
  if (state.winner !== null) return state;
  if (act.t === 'pass') return pass(state, p);
  const me = state.players[p];
  const id = me.hand[act.i];
  const c = card(id);
  if (!c || !targetsFor(state, p, act.i).includes(act.lane ?? 0)) throw new Error('illegal action');
  me.qi -= c.cost;
  me.hand.splice(act.i, 1);
  me.stats.cards += 1;
  state.passes = 0;
  const lane = act.lane ?? 0;
  log(state, `${me.name} ${verb(me.name, 'plays', 'play')} ${c.name}.`, 'play', p);
  emit(state, 'play', { p, id, lane });
  const surge = me.surge && (c.type === 'technique' || c.type === 'pill');
  if (surge) me.surge = false;

  if (isUnitCard(c)) playUnit(state, p, c, lane);
  else if (c.type === 'talisman') me.tal.push({ id, revealed: false });
  else if (c.type === 'formation') {
    if (me.fm[lane]) setAside(state, p, me.fm[lane]);
    me.fm[lane] = id;
    emit(state, 'formation', { p, lane });
  } else if (c.type === 'artifact' || c.type === 'manual') attach(state, p, c, id, lane);
  else if (c.type === 'ritual') {
    runOps(state, c.play, { me: p, lane });
    setAside(state, p, id);
  } else {
    // technique or pill
    const foeP = foeOf(p);
    const target = c.need === 'foe' ? state.players[foeP].lanes[lane] : null;
    const sealed = c.type === 'technique' ? fireTalisman(state, foeP, 'technique') : null;
    if (sealed) log(state, `${c.name} is sealed and does nothing.`, 'bad', p);
    else if (target && !target.mirrorUsed && unitKeywords(target).includes('mirror')) {
      target.mirrorUsed = true;
      log(state, `${target.name}'s Spirit Mirror reflects ${c.name}.`, 'bad', p);
    } else runOps(state, c.play, { me: p, lane, surge });
    setAside(state, p, id);
  }
  noteHarmony(state, p, c);
  sweep(state);
  checkWinner(state);
  if (state.winner === null) state.active = foeOf(p);
  return state;
}

function playUnit(state, p, c, lane) {
  const me = state.players[p];
  const u = makeUnit(state, c.id, p);
  if (c.ritual?.req === 'intent3') {
    let need = 3;
    for (const o of me.lanes) if (o && need > 0) { const take = Math.min(o.st.intent, need); o.st.intent -= take; need -= take; }
  }
  me.lanes[lane] = u;
  emit(state, 'summon', { p, lane, uid: u.uid });
  if (c.ritual) {
    const trap = fireTalisman(state, foeOf(p), 'ascend');
    if (trap) { damageUnit(state, u, 4); gain(state, u, 'demon', 2); }
  }
  if (c.play.length) runOps(state, c.play, { me: p, lane, self: u });
  const trap2 = u.hp > 0 ? fireTalisman(state, foeOf(p), 'summon') : null;
  if (trap2) damageUnit(state, u, 4);
}

function attach(state, p, c, id, lane) {
  const me = state.players[p];
  const u = me.lanes[lane];
  const slot = c.type === 'artifact' ? 'artifact' : 'manual';
  const trap = fireTalisman(state, foeOf(p), 'attach');
  if (trap) { setAside(state, p, id); log(state, `${c.name} is dispelled.`, 'bad', p); return; }
  if (u.gear[slot]) { setAside(state, p, u.gear[slot]); unequip(state, u, slot); }
  u.gear[slot] = id;
  if (c.gear.hp) { u.maxHp += c.gear.hp; u.hp += c.gear.hp; }
  for (const [k, v] of Object.entries(c.gear.st ?? {})) gain(state, u, k, v);
  emit(state, 'equip', { uid: u.uid, p, lane });
}

function pass(state, p) {
  const n = state.players[p].name;
  log(state, `${n} ${verb(n, 'passes', 'pass')}.`, 'pass', p);
  state.passes += 1;
  if (state.passes >= 2) { endRound(state); return state; }
  state.active = foeOf(p);
  return state;
}

// ---------------- combat ----------------
/** Everything combat will do, computed first from a snapshot so damage is truly simultaneous. */
export function planCombat(state) {
  const plan = [];
  for (let lane = 0; lane < LANES; lane += 1) {
    for (let p = 0; p < 2; p += 1) {
      const u = state.players[p].lanes[lane];
      if (!u) continue;
      const foe = state.players[foeOf(p)].lanes[lane];
      const frozen = u.st.freeze > 0;
      let amount = attackOf(state, u);
      let edge = false;
      if (foe && foe.el !== 'none' && u.el !== 'none' && hasEdge(u.el, foe.el)) { amount += 1; edge = true; }
      if (foe && hasKw(u, 'quench') && foe.st.burn > 0) amount += 2;
      plan.push({ u, p, lane, foe, amount, frozen, edge });
    }
  }
  return plan;
}

function guardianCut(state, target, lane) {
  let cut = 0;
  for (const dl of [-1, 1]) {
    const g = state.players[target.owner].lanes[lane + dl];
    if (g && g !== target && hasKw(g, 'guardian')) cut = 1;
  }
  return cut;
}

export function resolveCombat(state) {
  const plan = planCombat(state);
  const hits = [];
  for (const a of plan) {
    if (a.frozen) {
      a.u.st.freeze = 0; gain(state, a.u, 'thaw', 1);
      log(state, `${a.u.name} is Frozen and skips its attack.`, 'status', a.p);
      emit(state, 'frozen', { uid: a.u.uid });
      continue;
    }
    if (a.amount <= 0) continue;
    emit(state, 'strike', { lane: a.lane, p: a.p, uid: a.u.uid, amount: a.amount });
    if (a.foe) {
      let n = a.amount - guardianCut(state, a.foe, a.lane);
      if (hasKw(a.u, 'quench') && a.foe.st.burn > 0) a.foe.st.burn = 0;
      n = Math.max(0, n);
      const before = a.foe.st.shield + a.foe.hp;
      const r = damageUnit(state, a.foe, n, { pierce: hasKw(a.u, 'pierce') });
      hits.push({ lane: a.lane, from: a.p, to: 'unit', n, hp: r.hp });
      state.players[a.p].stats.dealt += r.hp;
      if (r.hp > 0 || n > 0) {
        if (hasKw(a.u, 'intentOnHit')) gain(state, a.u, 'intent', 1);
        if (hasKw(a.u, 'poisonHit')) gain(state, a.foe, 'poison', 1);
        if (hasKw(a.u, 'burnHit')) gain(state, a.foe, 'burn', 2);
        if (hasKw(a.u, 'lifesteal')) healMaster(state, a.p, r.hp);
      }
      if (hasKw(a.u, 'overrun') && a.foe.hp <= 0) damageMaster(state, foeOf(a.p), Math.max(0, n - before));
      if (a.foe.st.retal > 0 && n > 0) damageUnit(state, a.u, a.foe.st.retal);
    } else {
      const trap = fireTalisman(state, foeOf(a.p), 'masterHit');
      if (trap) { damageUnit(state, a.u, 3); hits.push({ lane: a.lane, from: a.p, to: 'warded', n: 0 }); continue; }
      damageMaster(state, foeOf(a.p), a.amount);
      hits.push({ lane: a.lane, from: a.p, to: 'master', n: a.amount });
      if (hasKw(a.u, 'lifesteal')) healMaster(state, a.p, a.amount);
    }
  }
  sweep(state);
  return hits;
}

/** Tick statuses, gear and Heaven's Pressure after combat; then decay round-length statuses. */
export function endOfRound(state) {
  for (let p = 0; p < 2; p += 1) {
    for (const u of state.players[p].lanes) {
      if (!u) continue;
      if (u.st.burn > 0) { damageUnit(state, u, u.st.burn); u.st.burn -= 1; }
      if (u.st.poison > 0) { damageUnit(state, u, u.st.poison, { pierce: true }); u.st.poison -= 1; }
      if (u.st.regen > 0 && u.st.poison === 0) healUnit(state, u, u.st.regen);
      if (u.st.demon >= 3) damageUnit(state, u, 2);
    }
  }
  sweep(state);
  for (let p = 0; p < 2; p += 1) {
    const lanes = state.players[p].lanes;
    for (let l = 0; l < LANES; l += 1) {
      const u = lanes[l];
      if (!u) continue;
      if (hasKw(u, 'mend')) {
        for (const o of lanes) if (o && o !== u) healUnit(state, o, 1);
        healMaster(state, p, 1);
      }
      for (const g of [u.gear.manual, u.gear.artifact]) if (g && card(g).gear?.round) runOps(state, card(g).gear.round, { me: p, lane: l, self: u });
    }
  }
  sweep(state);
  for (const u of allUnits(state)) decayRoundStatuses(u);
  const from = pressureFrom(state, PRESSURE_FROM);
  if (state.round >= from) {
    const n = state.round - from + 1;
    log(state, `Heaven's Pressure: both masters take ${n}.`, 'bad');
    damageMaster(state, 0, n, 'pressure'); damageMaster(state, 1, n, 'pressure');
  }
}

export function checkWinner(state) {
  const [a, b] = state.players;
  if (a.hp <= 0 && b.hp <= 0) state.winner = 'draw';
  else if (a.hp <= 0) state.winner = 1;
  else if (b.hp <= 0) state.winner = 0;
  if (state.winner !== null) emit(state, 'over', { winner: state.winner });
}

function endRound(state) {
  state.events.push({ type: 'combat' });
  log(state, `— Round ${state.round}: combat —`, 'round');
  resolveCombat(state);
  checkWinner(state);
  if (state.winner !== null) return;
  endOfRound(state);
  checkWinner(state);
  if (state.winner !== null) return;
  startRound(state);
}

export function startRound(state) {
  state.round += 1;
  state.passes = 0;
  state.phase = 'play';
  state.reactLeft = [0, 1, 2].map((l) => (state.players[0].fm[l] && card(state.players[0].fm[l]).aura?.reactions) || (state.players[1].fm[l] && card(state.players[1].fm[l]).aura?.reactions) || 1);
  const first = state.round === 1 ? state.first : foeOf(state.firstLast ?? state.first);
  state.firstLast = first;
  state.active = first;
  for (let p = 0; p < 2; p += 1) {
    const pl = state.players[p];
    pl.maxQi = Math.min(QI_CAP, 2 + state.round);
    pl.qi = Math.min(pl.maxQi + Math.min(2, pl.qi), QI_CAP);
    pl.harmonyDone = false;
    pl.surge = false;
    if (state.round > 1) draw(state, p, 1);
    for (const u of pl.lanes) if (u && hasKw(u, 'bulwark')) gain(state, u, 'shield', 1);
    for (let l = 0; l < LANES; l += 1) {
      const fm = pl.fm[l];
      if (fm && card(fm).aura?.start) runOps(state, card(fm).aura.start, { me: p, lane: l });
    }
  }
  onRoundStart(state);
  const fn = state.players[first].name;
  log(state, `Round ${state.round} begins. ${fn} ${verb(fn, 'acts', 'act')} first.`, 'round');
  emit(state, 'round', { round: state.round });
  sweep(state);
  checkWinner(state);
}

export function beginMatch(state) {
  applySetup(state);
  state.firstLast = state.first;
  state.round = 0;
  state.phase = 'play';
  startRound(state);
}

/** What combat would do right now, per lane, for the preview overlay (runs on a clone, never the real state). */
export function previewCombat(state) {
  const sim = clone(state);
  sim.events = [];
  const plan = planCombat(sim);
  const lanes = plan.reduce((acc, a) => {
    acc[a.lane] ??= {};
    acc[a.lane][a.p] = { amount: a.frozen ? 0 : a.amount, frozen: a.frozen, edge: a.edge, uid: a.u.uid, toMaster: !a.foe };
    return acc;
  }, {});
  const before = [sim.players[0].hp, sim.players[1].hp];
  const units = sim.players.map((pl) => pl.lanes.map((u) => (u ? { uid: u.uid, hp: u.hp + u.st.shield } : null)));
  resolveCombat(sim);
  const dies = sim.players.map((pl, p) => pl.lanes.map((u, l) => (units[p][l] && !u ? 'dies' : null)));
  return { lanes, masterDamage: [before[0] - sim.players[0].hp, before[1] - sim.players[1].hp], dies, lethal: [sim.players[0].hp <= 0, sim.players[1].hp <= 0] };
}

export { canAscend, ELEMENTS };
