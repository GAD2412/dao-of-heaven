// Effect execution: every card, reaction and aura is a list of ops run by runOps. One lane context
// (me, lane) resolves "ally" (my unit in that lane) and "foe" (the enemy unit in that lane).
import { card, clone, damageMaster, damageUnit, draw, emit, fireTalisman, foeOf, gain, healMaster, healUnit, log, nextAscent, sweep } from './state.js';
import { LANES } from './state.js';
import { cleanse, cleanseOne } from './statuses.js';
import { reactionFor, REACTION_FALLBACK, GENERATES, OVERCOMES, ELEMENTS } from './wuxing.js';

const unitsFor = (state, me, who, lane) => {
  const mine = state.players[me].lanes;
  const theirs = state.players[foeOf(me)].lanes;
  switch (who) {
    case 'self': return [state._self].filter(Boolean);
    case 'ally': return [mine[lane]].filter(Boolean);
    case 'foe': return [theirs[lane]].filter(Boolean);
    case 'allies': return mine.filter(Boolean);
    case 'foes': return theirs.filter(Boolean);
    case 'lane': return [mine[lane], theirs[lane]].filter(Boolean);
    case 'moved': return [state._moved].filter(Boolean);
    default: return [];
  }
};

/** Run a list of ops. ctx: {me, lane, self?, surge?}. Returns true if anything happened. */
export function runOps(state, ops, ctx) {
  state._self = ctx.self ?? null;
  const surge = ctx.surge ? 2 : 0;
  for (const op of ops) {
    const targets = unitsFor(state, ctx.me, op.to, ctx.lane);
    switch (op.do) {
      case 'damage':
        if (op.to === 'foeMaster') damageMaster(state, foeOf(ctx.me), op.n);
        else if (op.to === 'selfMaster') damageMaster(state, ctx.me, op.n);
        else targets.forEach((u) => damageUnit(state, u, op.n + surge));
        break;
      case 'heal':
        if (op.to === 'selfMaster') healMaster(state, ctx.me, op.n);
        else targets.forEach((u) => healUnit(state, u, op.n + surge));
        break;
      case 'add': targets.forEach((u) => gain(state, u, op.s, op.n)); break;
      case 'clear': targets.forEach((u) => { u.st[op.s] = 0; }); break;
      case 'cleanse': targets.forEach((u) => cleanse(u)); break;
      case 'draw': draw(state, ctx.me, op.n); break;
      case 'vein': changeVein(state, ctx.me, ctx.lane, op.el); break;
      case 'unleash': {
        const u = state.players[ctx.me].lanes[ctx.lane];
        if (!u) break;
        const amount = u.st.intent * op.mult;
        u.st.intent = 0;
        const foe = state.players[foeOf(ctx.me)].lanes[ctx.lane];
        if (foe) damageUnit(state, foe, amount); else damageMaster(state, foeOf(ctx.me), amount);
        break;
      }
      case 'drain': {
        const foe = state.players[foeOf(ctx.me)].lanes[ctx.lane];
        if (foe) damageUnit(state, foe, op.n + surge); else damageMaster(state, foeOf(ctx.me), op.n + surge);
        healMaster(state, ctx.me, op.n);
        break;
      }
      case 'shatter': {
        const foeFm = state.players[foeOf(ctx.me)].fm[ctx.lane];
        if (foeFm) { state.players[foeOf(ctx.me)].disc.push(foeFm); state.players[foeOf(ctx.me)].fm[ctx.lane] = null; }
        const foe = state.players[foeOf(ctx.me)].lanes[ctx.lane];
        if (foe?.gear.artifact) { state.players[foe.owner].disc.push(foe.gear.artifact); unequip(state, foe, 'artifact'); }
        break;
      }
      case 'reveal':
        for (const t of state.players[foeOf(ctx.me)].tal) t.revealed = true;
        emit(state, 'reveal', { p: foeOf(ctx.me) });
        break;
      case 'harmony': state.players[ctx.me].pips = Math.min(2, state.players[ctx.me].pips + op.n); break;
      case 'bounce': {
        const foe = state.players[foeOf(ctx.me)].lanes[ctx.lane];
        if (foe && card(foe.id).cost <= op.maxCost) {
          state.players[foe.owner].lanes[ctx.lane] = null;
          state.players[foe.owner].hand.push(foe.id);
          for (const s of ['artifact', 'manual']) if (foe.gear[s]) state.players[foe.owner].disc.push(foe.gear[s]);
          emit(state, 'bounce', { lane: ctx.lane, owner: foe.owner });
        }
        break;
      }
      case 'move': {
        const mine = state.players[ctx.me].lanes;
        const u = mine[ctx.lane];
        const dest = [0, 1, 2].filter((l) => !mine[l]).sort((a, b) => Math.abs(a - ctx.lane) - Math.abs(b - ctx.lane))[0];
        if (u && dest !== undefined) { mine[ctx.lane] = null; mine[dest] = u; state._moved = u; emit(state, 'move', { from: ctx.lane, to: dest, owner: ctx.me }); }
        else state._moved = u ?? null;
        break;
      }
      case 'ascend': ascend(state, ctx.me, ctx.lane, !!op.force); break;
      default: break;
    }
  }
  state._self = null;
  state._moved = null;
  sweep(state);
}

export function unequip(state, u, slot) {
  const g = u.gear[slot] ? card(u.gear[slot]) : null;
  if (g?.gear?.hp) { u.maxHp -= g.gear.hp; u.hp = Math.min(u.hp, u.maxHp); }
  u.gear[slot] = null;
}

/**
 * Change a vein's affinity. The old→new relation decides ONE bounded reaction per lane per round
 * (two with a Five Elements Formation); both players can profit from it. The reaction never changes veins.
 */
export function changeVein(state, me, lane, el) {
  const old = state.veins[lane];
  let target = el;
  if (el === 'gen') target = GENERATES[old];
  else if (el === 'over') target = ELEMENTS.find((e) => OVERCOMES[e] === old);
  state.veins[lane] = target;
  emit(state, 'vein', { lane, from: old, to: target, p: me });
  const r = reactionFor(old, target);
  if (!r.ops.length || state.reactLeft[lane] <= 0) {
    log(state, `Vein ${lane + 1}: ${old} → ${target}. ${r.ops.length ? 'It has already reacted this round.' : r.text}`, 'vein', me);
    return null;
  }
  state.reactLeft[lane] -= 1;
  const ally = state.players[me].lanes[lane];
  const foe = state.players[foeOf(me)].lanes[lane];
  const needsAlly = r.ops.some((o) => o.to === 'ally');
  const needsFoe = r.ops.some((o) => o.to === 'foe' || o.to === 'lane');
  let ops = r.ops;
  let text = r.text;
  if ((needsAlly && !ally) || (needsFoe && !foe && r.rel === 'overcome')) {
    const fb = REACTION_FALLBACK[r.rel];
    ops = fb.ops; text = fb.text;
  }
  state.players[me].stats.reactions += 1;
  (state.lastReact ??= [null, null, null])[lane] = { name: r.name, rel: r.rel, from: old, to: target, round: state.round, p: me };
  emit(state, 'reaction', { lane, name: r.name, rel: r.rel, from: old, to: target, p: me, text });
  log(state, `Vein ${lane + 1} ${old} → ${target}: ${r.name}. ${text}`, 'vein', me);
  runOps(state, ops, { me, lane });
  return r;
}

/** Break through one realm if allowed; returns true on success. */
export function canAscend(u, force = false) {
  const step = nextAscent(u);
  if (!step) return { ok: false, why: 'Already at its highest realm.' };
  if (u.st.seal > 0) return { ok: false, why: 'Sealed: cannot break through.' };
  if (u.st.demon > 0) return { ok: false, why: 'Inner Demon blocks the breakthrough.' };
  if (!force && u.st.cult < step.need) return { ok: false, why: `Needs ${step.need} Cultivation (has ${u.st.cult}).` };
  return { ok: true, step };
}

export function ascend(state, me, lane, force) {
  const u = state.players[me].lanes[lane];
  if (!u) return false;
  const chk = canAscend(u, force);
  if (!chk.ok) { log(state, `${u.name} cannot break through: ${chk.why}`, 'info', me); return false; }
  const trap = fireTalisman(state, foeOf(me), 'ascend');
  if (trap) { damageUnit(state, u, 4); gain(state, u, 'demon', 2); }
  if (u.hp <= 0) { sweep(state); return false; }
  const s = chk.step;
  if (!force) u.st.cult -= s.need; else u.st.cult = 0;
  u.asc += 1; u.realm += 1;
  u.atk += s.atk ?? 0; u.maxHp += s.hp ?? 0; u.hp += s.hp ?? 0;
  u.name = s.name ?? u.name;
  for (const k of s.kw ?? []) if (!u.kw.includes(k)) u.kw.push(k);
  for (const [k, v] of Object.entries(s.st ?? {})) gain(state, u, k, v);
  state.players[me].stats.breakthroughs += 1;
  emit(state, 'ascend', { uid: u.uid, lane, p: me, name: u.name });
  log(state, `${u.name} breaks through to a higher realm!`, 'good', me);
  return true;
}

export { cleanseOne, clone, healUnit, LANES };
