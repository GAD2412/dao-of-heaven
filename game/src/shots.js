// Screenshot scenes behind ?shot=title|battle|win|lose. Each plays the real engine and the real AI forward
// from a seed to a representative moment, so a frame is what a real duel looks like; nothing is composited.
import { SECTS } from './data/decks.js';
import { applyAction, beginMatch } from './engine/rules.js';
import { createMatch, mulligan } from './engine/state.js';
import { chooseAction, chooseMulligan, PERSONAS } from './ai/ai.js';
import { mountBattle } from './ui/battle.js';
import { resultScreen } from './ui/result_screen.js';
import { titleScreen } from './ui/title_screen.js';
import { cardFace } from './ui/cards.js';
import { CARDS, CARD_BY_ID } from './data/cards.js';

const sectOf = (id) => SECTS.find((s) => s.id === id);

/** Play both sides with the AI until `stop(state)` is true (or the match ends or the step limit passes). */
function autoplay(state, ids, stop, levelOf = [1, 1]) {
  let steps = 0;
  while (state.winner === null && steps < 600 && !stop(state)) {
    steps += 1;
    const p = state.active;
    applyAction(state, p, chooseAction(state, p, { persona: PERSONAS[ids[p]], level: levelOf[p] }));
    state.events.length = 0;
  }
  return state;
}

function build(a, b, seed, first = 0) {
  const state = createMatch(sectOf(a).cards, sectOf(b).cards, { seed, first, names: ['You', 'Rival'] });
  mulligan(state, 0, chooseMulligan(state, 0));
  mulligan(state, 1, chooseMulligan(state, 1));
  beginMatch(state);
  return state;
}

/** Play forward until the first `kind` event ('reaction' | 'ascend' | 'trap'); returns the events of that step. */
export function untilEvent(state, ids, kind, skip = 0) {
  let steps = 0; let seen = 0;
  while (state.winner === null && steps < 800) {
    steps += 1;
    const p = state.active;
    applyAction(state, p, chooseAction(state, p, { persona: PERSONAS[ids[p]], level: 1 }));
    const hit = state.events.filter((e) => e.type === kind);
    if (hit.length && seen++ >= skip) return [...state.events];
    state.events.length = 0;
  }
  return [];
}

export function runShot(name, params, app) {
  const seed = Number(params.get('seed') ?? 1);
  const a = params.get('a') ?? 'taichi';
  const b = params.get('b') ?? 'mechanism';
  const round = Number(params.get('round') ?? 4);
  if (name === 'title') { app.show(titleScreen({ onDuel() {}, onRules() {}, onCampaign() {}, onDeck() {}, onTutorial() {} })); return; }
  if (name === 'cards') { // art review sheet: ?shot=cards&from=0&n=14
    const from = Number(params.get('from') ?? 0); const n = Number(params.get('n') ?? 14);
    app.show(null);
    const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:#10201c;align-content:flex-start';
    CARDS.slice(from, from + n).forEach((c) => { const f = cardFace(CARD_BY_ID[c.id]); f.style.position = 'relative'; f.style.left = '0'; f.style.top = '0'; wrap.appendChild(f); });
    app.stage.appendChild(wrap); return;
  }
  const ids = [a, b];
  if (name === 'battle') {
    const state = build(a, b, seed);
    autoplay(state, ids, (s) => s.round >= round && s.active === 0 && s.players[0].hand.length >= 4);
    app.show(null);
    mountBattle(app.stage, { state, sects: ids, sectNames: [sectOf(a).name, sectOf(b).name], level: 1, showRules() {}, onMenu() {}, onEnd() {}, speed: 0.01 });
    return;
  }
  if (name === 'moment') {
    const kind = params.get('kind') ?? 'reaction';
    const state = build(a, b, seed);
    const evs = untilEvent(state, ids, kind, Number(params.get('skip') ?? 0));
    app.show(null);
    const bt = mountBattle(app.stage, { state, sects: ids, sectNames: [sectOf(a).name, sectOf(b).name], level: 1, showRules() {}, onMenu() {}, onEnd() {}, speed: 0.01 });
    // Hold the same toasts the live game flashes for these engine events, so a still frame shows them.
    const col = { generate: '#9cf0b4', overcome: '#ff9a82' };
    setTimeout(() => {
      for (const e of evs) {
        if (e.type === 'reaction') bt.toast(e.name, e.text, col[e.rel] ?? '#ffe39a', 600000);
        else if (e.type === 'ascend') bt.toast('BREAKTHROUGH', e.name, '#f3cf72', 600000);
      }
      app.stage.querySelectorAll('.toast .t').forEach((t, i) => { t.style.animation = 'none'; t.style.opacity = '1'; t.parentElement.style.top = `${250 + i * 78}px`; });
    }, 300);
    return;
  }
  if (name === 'win' || name === 'lose') {
    const want = name === 'win' ? 0 : 1;
    const state = build(a, b, seed);
    autoplay(state, ids, () => false, want === 0 ? [2, 0] : [0, 2]);
    app.show(null);
    mountBattle(app.stage, { state, sects: ids, sectNames: [sectOf(a).name, sectOf(b).name], level: 1, showRules() {}, onMenu() {}, onEnd() {}, speed: 0.01 });
    app.stage.appendChild(resultScreen({ winner: state.winner, state, sects: ids, onRematch() {}, onMenu() {} }));
  }
}
