// Match state and the small primitives every rule shares: RNG, cloning, unit stats, damage, healing,
// drawing, death sweeps and talisman triggers. Pure data in, pure data out: no DOM, no timers.
import { CARD_BY_ID, KEYWORDS } from '../data/cards.js';
import { addStatus, emptyStatuses, STATUS } from './statuses.js';
import { ELEMENTS, hasEdge } from './wuxing.js';

export const LANES = 3;
export const START_HP = 28;
export const HAND_MAX = 8;
export const TALISMAN_SLOTS = 2;
export const FORMATION_MAX = 2;
export const QI_CAP = 8;
export const PRESSURE_FROM = 10;

/** mulberry32 stored in the state, so a cloned state continues the same sequence. */
export function rand(state) {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randInt = (state, n) => Math.floor(rand(state) * n);

export function shuffle(state, arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randInt(state, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const clone = (state) => structuredClone(state);
export const foeOf = (p) => 1 - p;
export const card = (id) => CARD_BY_ID[id];

export function makePlayer(deck, name, isAI) {
  return {
    name, isAI, hp: START_HP, maxHp: START_HP, qi: 0, maxQi: 3, deck: [...deck], hand: [], disc: [],
    lanes: [null, null, null], fm: [null, null, null], tal: [], pips: 0, lastPol: null, harmonyDone: false, surge: false, fatigue: 0,
    stats: { dealt: 0, reactions: 0, breakthroughs: 0, harmonies: 0, traps: 0, cards: 0 },
  };
}

/** Create a match. opts: {seed, first, veins, hp:[a,b], sect:[a,b], rule} */
export function createMatch(deckA, deckB, opts = {}) {
  const state = {
    rng: (opts.seed ?? 1) | 0, round: 0, active: 0, first: opts.first ?? 0, passes: 0, uid: 1,
    players: [makePlayer(deckA, opts.names?.[0] ?? 'You', false), makePlayer(deckB, opts.names?.[1] ?? 'Rival', true)],
    veins: [null, null, null], reactLeft: [1, 1, 1], log: [], events: [], winner: null, rule: opts.rule ?? null, phase: 'mulligan',
    mulliganDone: [false, false],
  };
  for (let i = 0; i < 2; i += 1) shuffle(state, state.players[i].deck);
  const pool = ['wood', 'fire', 'earth', 'metal', 'water'];
  for (let l = 0; l < LANES; l += 1) state.veins[l] = opts.veins?.[l] ?? pool.splice(randInt(state, pool.length), 1)[0];
  if (opts.hp) opts.hp.forEach((h, i) => { state.players[i].hp = h; state.players[i].maxHp = h; });
  for (let i = 0; i < 2; i += 1) for (let n = 0; n < 5; n += 1) draw(state, i, 1, true);
  return state;
}

export function log(state, text, kind = 'info', p = null) {
  state.log.push({ round: state.round, text, kind, p });
  if (state.log.length > 80) state.log.shift();
}
export const emit = (state, type, data = {}) => state.events.push({ type, ...data });

/** One mulligan: put chosen hand indexes back, shuffle, draw the same number. */
export function mulligan(state, p, indexes) {
  const pl = state.players[p];
  const keep = pl.hand.filter((_, i) => !indexes.includes(i));
  const back = pl.hand.filter((_, i) => indexes.includes(i));
  pl.hand = keep;
  pl.deck.push(...back);
  shuffle(state, pl.deck);
  draw(state, p, back.length, true);
  state.mulliganDone[p] = true;
}

export function draw(state, p, n, quiet = false) {
  const pl = state.players[p];
  for (let i = 0; i < n; i += 1) {
    if (pl.deck.length === 0) {
      pl.fatigue += 1;
      log(state, `${pl.name}'s deck is exhausted: ${pl.fatigue} damage.`, 'bad', p);
      damageMaster(state, p, pl.fatigue, 'fatigue');
      continue;
    }
    const c = pl.deck.pop();
    if (pl.hand.length >= HAND_MAX) pl.disc.push(c);
    else pl.hand.push(c);
    if (!quiet) emit(state, 'draw', { p });
  }
}

// ---------------- units ----------------
export function makeUnit(state, id, owner) {
  const c = card(id);
  const u = {
    uid: state.uid++, id, owner, name: c.name, type: c.type, el: c.el, pol: c.pol, atk: c.atk, hp: c.hp, maxHp: c.hp,
    kw: [...c.kw], st: emptyStatuses(), realm: c.realm, asc: 0, gear: { artifact: null, manual: null }, grow: 0, mirrorUsed: false,
  };
  for (const [k, v] of Object.entries(c.st)) u.st[k] = v;
  return u;
}

export const gearCards = (u) => [u.gear.artifact, u.gear.manual].filter(Boolean).map(card);
export const unitKeywords = (u) => [...new Set([...u.kw, ...gearCards(u).flatMap((g) => g.gear?.kw ?? [])])];
export const hasKw = (u, k) => unitKeywords(u).includes(k);
export const keywordText = (k) => KEYWORDS[k];
export const nextAscent = (u) => card(u.id).ascend?.[u.asc] ?? null;

/** Attack value of a unit this round (before the Wu Xing edge against a specific defender). */
export function attackOf(state, u) {
  const lane = laneOf(state, u);
  let a = u.atk + u.st.intent + u.st.empower - u.st.weak + u.grow;
  for (const g of gearCards(u)) a += g.gear?.atk ?? 0;
  if (hasKw(u, 'packBond')) a += state.players[u.owner].lanes.filter((o) => o && o !== u && o.type === 'beast').length;
  if (lane >= 0) {
    const vein = state.veins[lane];
    if (hasKw(u, 'blazing') && vein === 'fire') a += 2;
    if (u.el !== 'none' && u.el === vein) a += 1;
    const fm = state.players[1 - u.owner].fm[lane];
    if (fm) a += card(fm).aura?.foeAtk ?? 0;
  }
  return Math.max(0, a);
}

export function laneOf(state, u) {
  return state.players[u.owner].lanes.findIndex((x) => x && x.uid === u.uid);
}
export const allUnits = (state) => state.players.flatMap((pl) => pl.lanes.filter(Boolean));

// ---------------- damage and healing ----------------
/** Damage a unit. Armor Break adds 1 per instance; Shield absorbs unless pierce; Death Ward stops one lethal blow. */
export function damageUnit(state, u, n, { pierce = false } = {}) {
  if (n <= 0) return { hp: 0, total: 0 };
  let left = n + (u.st.armorBreak > 0 ? 1 : 0);
  if (!pierce && u.st.shield > 0) {
    const soak = Math.min(u.st.shield, left);
    u.st.shield -= soak;
    left -= soak;
  }
  let hpLoss = Math.min(left, Math.max(0, u.hp));
  if (u.hp - left <= 0 && u.st.ward > 0) {
    u.st.ward = 0;
    hpLoss = u.hp - 1;
    u.hp = 1;
    log(state, `${u.name}'s Death Ward shatters and saves it.`, 'good', u.owner);
    emit(state, 'ward', { uid: u.uid });
  } else u.hp -= left;
  emit(state, 'hurt', { uid: u.uid, n: hpLoss, lane: laneOf(state, u), owner: u.owner });
  return { hp: hpLoss, total: n };
}

export function damageMaster(state, p, n, why = '') {
  if (n <= 0) return 0;
  const pl = state.players[p];
  pl.hp -= n;
  state.players[1 - p].stats.dealt += why === 'fatigue' ? 0 : n;
  emit(state, 'masterHurt', { p, n, why });
  return n;
}

export function healUnit(state, u, n) {
  if (u.st.poison > 0 || n <= 0) return 0;
  const got = Math.min(n, u.maxHp - u.hp);
  u.hp += got;
  if (got > 0) emit(state, 'heal', { uid: u.uid, n: got, owner: u.owner });
  return got;
}
export function healMaster(state, p, n) {
  const pl = state.players[p];
  const got = Math.max(0, Math.min(n, pl.maxHp - pl.hp));
  pl.hp += got;
  if (got > 0) emit(state, 'masterHeal', { p, n: got });
  return got;
}

export function gain(state, u, key, n) {
  const got = addStatus(u, key, n);
  if (got !== 0) emit(state, 'status', { uid: u.uid, key, n: got, owner: u.owner });
  return got;
}

// ---------------- death sweep ----------------
export function removeGear(state, u) {
  for (const slot of ['artifact', 'manual']) {
    if (u.gear[slot]) { state.players[u.owner].disc.push(u.gear[slot]); u.gear[slot] = null; }
  }
}

/** Remove every unit at 0 HP, in lane order, and run death effects. Repeats while deaths cause deaths. */
export function sweep(state) {
  let again = true;
  while (again) {
    again = false;
    for (let lane = 0; lane < LANES; lane += 1) {
      for (let p = 0; p < 2; p += 1) {
        const u = state.players[p].lanes[lane];
        if (!u || u.hp > 0) continue;
        state.players[p].lanes[lane] = null;
        state.players[p].disc.push(u.id);
        emit(state, 'death', { uid: u.uid, lane, owner: p, name: u.name });
        log(state, `${u.name} falls.`, 'bad', p);
        const foeUnit = state.players[1 - p].lanes[lane];
        if (hasKw(u, 'deathBurn') && foeUnit) gain(state, foeUnit, 'burn', 3);
        for (const e of state.players[1 - p].lanes) if (e && hasKw(e, 'growOnKill') && e.grow < 3) e.grow += 1;
        removeGear(state, u);
        again = true;
      }
    }
  }
}

// ---------------- talismans ----------------
/**
 * An enemy of `defender` just did `trigger`. Fire the first matching talisman (one per event),
 * whether hidden or revealed. Returns the talisman's result or null.
 */
export function fireTalisman(state, defender, trigger) {
  const pl = state.players[defender];
  const idx = pl.tal.findIndex((t) => card(t.id).trigger === trigger);
  if (idx < 0) return null;
  const [t] = pl.tal.splice(idx, 1);
  pl.disc.push(t.id);
  pl.stats.traps += 1;
  emit(state, 'trap', { p: defender, id: t.id });
  log(state, `${pl.name}'s hidden ${card(t.id).name} springs!`, 'trap', defender);
  return card(t.id);
}

export const hiddenTalismans = (state, p) => state.players[p].tal.filter((t) => !t.revealed).length;
export const elementsInPlay = (state) => ELEMENTS.filter((e) => state.veins.includes(e));
export { hasEdge, STATUS };
