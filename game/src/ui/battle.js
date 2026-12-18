// The duel screen: renders engine state, turns clicks and keys into actions, runs the AI's turns and
// plays each engine event as a short animation. All rules live in engine/; this file only shows and asks.
import { applyAction, beginMatch, previewCombat, targetsFor, whyNot } from '../engine/rules.js';
import { card, clone, createMatch, mulligan } from '../engine/state.js';
import { chooseAction, chooseMulligan, PERSONAS } from '../ai/ai.js';
import { cardFace, cardBack, el, esc, unitInspect, unitTile } from './cards.js';
import { cardArt, masterArt, veinSigil } from './art.js';
import { cycleWheel } from './cycle.js';
import { ELEMENT_INFO, reactionFor } from '../engine/wuxing.js';
import { REALMS } from '../data/cards.js';
import { sfx } from './audio.js';
import { nextHint } from './tutorial.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FOE = 1;

/**
 * Mount a duel. opts: {state?, names, sects:[a,b], onEnd(result), onMenu(), showRules(), speed}
 * Returns {destroy, state}.
 */
export function mountBattle(root, opts) {
  const state = opts.state;
  const ui = { sel: null, busy: false, over: false, hover: null, destroyed: false };
  const view = el('div', 'screen battle');
  root.appendChild(view);
  const persona = PERSONAS[opts.sects[FOE]] ?? PERSONAS.default;
  const level = opts.level ?? 1;
  const delay = (ms) => sleep(ms * (opts.speed ?? 1));
  const seenHints = new Set();
  let hint = null;

  // ---------- rendering ----------
  function laneSlotKind(lane) {
    if (ui.sel === null) return null;
    const t = targetsFor(state, 0, ui.sel);
    if (!t.includes(lane)) return null;
    const c = card(state.players[0].hand[ui.sel]);
    return { emptyOwn: 'mine-empty', foe: 'foe', ally: 'mine', allyCultivator: 'mine', lane: 'wide' }[c.need] ?? null;
  }

  function masterPanel(p, x, y) {
    const pl = state.players[p];
    const d = el('div', 'master');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    const pct = Math.max(0, (pl.hp / pl.maxHp) * 100);
    const sectEl = { sword: 'metal', alchemy: 'wood', nether: 'fire', beasts: 'earth', mechanism: 'water', taichi: 'water' }[opts.sects[p]] ?? 'none';
    let orbs = '';
    for (let i = 0; i < pl.maxQi; i += 1) orbs += `<span class="orb ${i < pl.qi ? '' : 'off'}"></span>`;
    d.innerHTML = `<div class="portrait">${masterArt(sectEl, p === 1)}</div>
      <div><div class="mname">${esc(pl.name)}</div><div style="font-size:11px;color:var(--parch2)">${esc(opts.sectNames?.[p] ?? '')}</div></div>
      <div class="hpbar"><i style="width:${pct}%"></i><b>♥ ${Math.max(0, pl.hp)} / ${pl.maxHp}</b></div>
      <div class="qi" title="Qi: spent to play cards. Up to 2 unspent Qi carry to the next round.">${orbs}<span style="margin-left:2px;font-weight:800;font-size:12px">${pl.qi}</span></div>
      <div class="tags"><span class="pips" title="Yin-Yang Harmony: play Yin then Yang (or the reverse) to fill 3 pips">☯ ${[0, 1, 2].map((i) => `<span class="pip ${i < pl.pips ? 'on' : ''}"></span>`).join('')}</span>${pl.surge ? '<b style="color:var(--gold)" title="Your next technique or pill gets +2">✦ +2</b>' : ''}</div>`;
    d.dataset.master = p;
    return d;
  }

  function talismanSlots(p, x, y) {
    const pl = state.players[p];
    const wrap = el('div');
    for (let i = 0; i < 2; i += 1) {
      const t = pl.tal[i];
      const d = el('div', `tal ${t ? (t.revealed || p === 0 ? (t.revealed ? 'revealed' : 'hidden mine') : 'hidden') : 'empty'} ${p === 0 ? 'mine' : ''}`);
      d.style.left = `${x + i * 64}px`; d.style.top = `${y}px`;
      if (!t) d.textContent = 'Talisman';
      else if (t.revealed || p === 0) {
        const c = card(t.id);
        d.innerHTML = `<b>符</b>${esc(c.name.split(' ').slice(0, 2).join(' '))}`;
        if (t.revealed) d.classList.add('revealed');
        d.title = `${c.name}: ${c.text}${t.revealed ? ' (revealed)' : ''}`;
      } else { d.innerHTML = '<b>符</b>Hidden'; d.title = 'A face-down talisman. You cannot see which one it is, but you know it is armed.'; }
      d.dataset.tal = `${p}-${i}`;
      wrap.appendChild(d);
    }
    return wrap;
  }

  function veinHint(lane) {
    if (ui.sel === null) return '';
    const c = card(state.players[0].hand[ui.sel]);
    const op = c.play?.find((o) => o.do === 'vein');
    if (!op || !targetsFor(state, 0, ui.sel).includes(lane)) return '';
    const old = state.veins[lane];
    const target = op.el === 'gen' ? { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' }[old] : op.el === 'over' ? { wood: 'metal', earth: 'wood', water: 'earth', fire: 'water', metal: 'fire' }[old] : op.el;
    const r = reactionFor(old, target);
    const left = state.reactLeft[lane] > 0;
    return `<div class="hint">→ ${ELEMENT_INFO[target].name}<br><b style="color:${r.ops.length && left ? '#ffe39a' : '#aaa'}">${r.ops.length ? (left ? r.name : 'spent') : 'no reaction'}</b></div>`;
  }

  function render(s = state, { sel = ui.sel } = {}) {
    const keepSel = ui.sel;
    ui.sel = sel;
    view.innerHTML = '';
    const pre = (() => { try { return s.winner === null && s.phase === 'play' ? previewCombat(s) : null; } catch { return null; } })();
    // lanes
    const lanes = el('div', 'lanes');
    for (let l = 0; l < 3; l += 1) {
      const kind = laneSlotKind(l);
      const lane = el('div', `lane${kind ? ' legal' : ''}${kind === 'wide' ? ' lanewide' : ''}`);
      lane.dataset.lane = l;
      
      const v = s.veins[l];
      const info = ELEMENT_INFO[v];
      const lr = s.lastReact?.[l];
      const vein = el('div', 'vein');
      vein.style.setProperty('--vc', info.color);
      vein.dataset.vein = l;
      vein.innerHTML = `${veinSigil(v)}<div class="vt"><b>${l + 1} · ${info.name} Vein</b><span>${lr && lr.round === s.round ? `⚡ ${esc(lr.name)} (${ELEMENT_INFO[lr.from].name}→${ELEMENT_INFO[lr.to].name})` : `Shared: both sides profit`}</span><span>${s.reactLeft[l] > 0 ? 'Reaction ready' : 'Reacted this round'}</span></div>${veinHint(l)}`;
      lane.appendChild(vein);
      for (let p = 0; p < 2; p += 1) {
        const fm = s.players[p].fm[l];
        const f = el('div', `fm ${p === 0 ? 'mine' : 'foe'}`);
        if (fm) { const c = card(fm); f.innerHTML = `<div class="fmart">${cardArt(c)}</div><small>${esc(c.name.replace(' Formation', '').replace(' Array', '').slice(0, 14))}</small>`; f.title = `${c.name}: ${c.text}`; f.dataset.fm = `${p}-${l}`; } else { f.style.opacity = '.35'; f.innerHTML = '<span style="font-size:11px">阵<br>Formation</span>'; }
        lane.appendChild(f);
      }
      for (const p of [1, 0]) {
        const u = s.players[p].lanes[l];
        const slotCls = `slot ${p === 0 ? 'mine' : 'foe'}${u ? ' occupied' : ' empty'}${(kind === 'foe' && p === 1) || ((kind === 'mine' || kind === 'mine-empty') && p === 0) ? ' target' : ''}`;
        const slot = el('div', slotCls);
        slot.dataset.slot = `${p}-${l}`;
        lane.appendChild(slot);
        if (u) {
          const tile = unitTile(s, u);
          tile.dataset.uid = u.uid;
          if (p === 0) { tile.style.bottom = '10px'; } else { tile.style.top = '10px'; }
          lane.appendChild(tile);
          if (pre?.lanes[l]) {
            const other = pre.lanes[l][1 - p];
            const mine = pre.lanes[l][p];
            const dmg = other && !other.frozen ? other.amount : 0;
            const b = el('div', 'preview');
            b.classList.add(p === 0 ? 'mine' : 'foe');
            if (pre.dies[p][l]) { b.classList.add('dmg'); b.textContent = `☠ dies (−${dmg})`; } else if (dmg > 0) { b.classList.add('dmg'); b.textContent = `−${dmg}`; } else if (mine?.frozen) { b.classList.add('frz'); b.textContent = '❄ skips attack'; } else { b.classList.add('safe'); b.textContent = '✓'; }
            b.title = 'Combat preview: damage this unit will take if both players pass now.';
            lane.appendChild(b);
          }
        } else if (pre?.lanes[l]?.[1 - p] && !pre.lanes[l][1 - p].frozen) {
          const b = el('div', 'preview');
          b.classList.add(p === 0 ? 'mine' : 'foe', 'dmg');
          b.textContent = `${p === 0 ? 'You' : 'Foe'} take −${pre.lanes[l][1 - p].amount}`;
          b.title = 'Open lane: the enemy unit strikes your master.';
          lane.appendChild(b);
        }
      }
      lanes.appendChild(lane);
    }
    view.appendChild(lanes);

    // masters, talismans, wheel
    view.appendChild(masterPanel(FOE, 8, 8));
    view.appendChild(talismanSlots(FOE, 8, 134));
    const wheel = el('div'); wheel.style.cssText = 'position:absolute;left:6px;top:226px;width:156px;';
    wheel.innerHTML = cycleWheel(s.veins, 156);
    wheel.title = 'Wu Xing: a new element set on a vein reacts by how it relates to the old one. Green: generation (boon). Red: overcoming (strike).';
    view.appendChild(wheel);
    view.appendChild(talismanSlots(0, 8, 432));
    view.appendChild(masterPanel(0, 8, 520));
    const lbl = el('div'); lbl.style.cssText = 'position:absolute;left:8px;top:410px;font-size:11px;color:var(--parch2)'; lbl.textContent = `Your talismans · deck ${s.players[0].deck.length}`;
    view.appendChild(lbl);
    const lbl2 = el('div'); lbl2.style.cssText = 'position:absolute;left:8px;top:210px;font-size:11px;color:var(--parch2)'; lbl2.textContent = `Their deck ${s.players[1].deck.length}`;
    view.appendChild(lbl2);

    // enemy hand
    const eh = el('div', 'enemyhand');
    const n = s.players[1].hand.length;
    for (let i = 0; i < n; i += 1) {
      const b = cardBack();
      const a = (i - (n - 1) / 2) * 7;
      b.style.left = `${260 + (i - (n - 1) / 2) * 44 - 27}px`; b.style.transform = `rotate(${a}deg)`;
      eh.appendChild(b);
    }
    view.appendChild(eh);
    const ehl = el('div'); ehl.style.cssText = 'position:absolute;left:860px;top:6px;font-size:12px;color:var(--parch2);width:140px'; ehl.textContent = `Foe hand ${n}`;
    view.appendChild(ehl);

    // my hand
    const hand = el('div', 'hand');
    const hs = s.players[0].hand;
    const step = Math.min(104, (690 - 132) / Math.max(1, hs.length - 1));
    const startX = (690 - (132 + step * (hs.length - 1))) / 2;
    hs.forEach((id, i) => {
      const c = card(id);
      const can = s.active === 0 && s.winner === null && targetsFor(s, 0, i).length > 0 && !ui.busy;
      const f = cardFace(c, { disabled: !can });
      f.style.left = `${startX + i * step}px`;
      f.style.zIndex = i + 1;
      f.style.transform = `rotate(${(i - (hs.length - 1) / 2) * 1.6}deg)`;
      f.dataset.hand = i;
      if (ui.sel === i) f.classList.add('sel');
      if (opts.dealNext) f.classList.add('deal'), f.style.animationDelay = `${i * 70}ms`;
      const key = el('span', 'nokey', String(i + 1)); f.appendChild(key);
      hand.appendChild(f);
    });
    view.appendChild(hand);

    // right column
    const side = el('div', 'side');
    const mine = s.active === 0;
    side.innerHTML = `<div class="round">Round ${s.round}${s.round >= 10 ? ' · Heaven\'s Pressure' : ''}</div>
      <div class="turn ${mine ? 'you' : 'foe'}">${s.winner !== null ? 'Duel over' : mine ? (ui.busy ? 'Resolving…' : 'Your move') : 'Rival is thinking…'}</div>
      <div class="log">${s.log.slice(-13).map((l) => `<div class="${l.kind}">${esc(l.text)}</div>`).join('')}</div>`;
    if (pre && (pre.masterDamage[0] || pre.masterDamage[1])) {
      const cp = el('div', 'combatsum');
      cp.textContent = `If both pass: you −${pre.masterDamage[0]} · foe −${pre.masterDamage[1]}${pre.lethal[0] ? ' · LETHAL for you!' : pre.lethal[1] ? ' · LETHAL for foe!' : ''}`;
      side.appendChild(cp);
    }
    const btns = el('div', 'btns');
    const passBtn = el('button', 'btn pass', `Pass <span class="kbd">[Space]</span>`);
    passBtn.disabled = !mine || ui.busy || s.winner !== null;
    passBtn.title = 'Pass priority. Two passes in a row resolve combat.';
    passBtn.onclick = () => humanAct({ t: 'pass' });
    btns.appendChild(passBtn);
    const row = el('div', 'row');
    const rb = el('button', 'btn small alt', 'Rules [?]'); rb.onclick = () => opts.showRules?.();
    const mb = el('button', 'btn small alt', 'Menu'); mb.onclick = () => { if (confirm('Leave this duel?')) { destroy(); opts.onMenu?.(); } };
    row.append(rb, mb);
    btns.appendChild(row);
    side.appendChild(btns);
    view.appendChild(side);
    if (opts.tutorial && s === state && s.winner === null) {
      const h = hint ?? (hint = nextHint(state, ui, seenHints));
      if (h) {
        const b = el('div', 'hintbubble', `<b>Tutorial</b> ${esc(h.text)} <button class="btn small">Got it</button>`);
        b.querySelector('button').onclick = () => { seenHints.add(h.id); hint = null; render(); };
        view.appendChild(b);
      }
    }
    ui.sel = keepSel === sel ? ui.sel : sel;
    bindHover();
  }

  // ---------- hover inspector ----------
  let tip = null;
  function showTip(html, x, y, cardEl) {
    hideTip();
    tip = el('div', 'inspect');
    if (cardEl) tip.appendChild(cardEl);
    const body = el('div'); body.innerHTML = html; tip.appendChild(body);
    const stage = view.parentElement;
    stage.appendChild(tip);
    const th = tip.offsetHeight;
    tip.style.left = `${Math.max(6, Math.min(1280 - 262, x))}px`;
    tip.style.top = `${Math.max(6, Math.min(720 - th - 6, y))}px`;
  }
  function hideTip() { tip?.remove(); tip = null; }
  function bindHover() {
    view.querySelectorAll('.hand .card').forEach((c) => {
      c.onmouseenter = (e) => {
        const i = Number(c.dataset.hand);
        const cd = card(state.players[0].hand[i]);
        let extra = '';
        const need = cd.need;
        if (cd.ritual) extra += `<p class="rt">⚑ ${esc(cd.ritual.text)}</p>`;
        if (cd.ascend) extra += cd.ascend.map((a) => `<p class="bt">⇧ ${esc(a.name)}: needs ${a.need} Cultivation. ${esc(a.text)}</p>`).join('');
        if (cd.type === 'talisman') extra += '<p class="rt">Set face-down; the enemy sees a filled slot, not which talisman. It springs once, automatically.</p>';
        const why = targetsFor(state, 0, i).length ? '' : `<p style="color:#ffa08c">${esc(whyNot(state, 0, i))}</p>`;
        showTip(`${extra}${why}<p class="sub">Target: ${{ emptyOwn: 'an empty lane of yours', foe: 'an enemy unit', ally: 'your unit', allyCultivator: 'your cultivator', lane: 'a vein', none: 'none' }[need]}</p>`, Math.min(760, c.getBoundingClientRect().left / (view.getBoundingClientRect().width / 1280) - 60), 150, null);
      };
      c.onmouseleave = hideTip;
    });
    view.querySelectorAll('.unit').forEach((u) => {
      u.onmouseenter = () => {
        const uid = Number(u.dataset.uid);
        const unit = [...state.players[0].lanes, ...state.players[1].lanes].find((x) => x && x.uid === uid);
        if (!unit) return;
        const r = u.getBoundingClientRect(); const sc = view.getBoundingClientRect().width / 1280;
        showTip(unitInspect(state, unit), (r.left - view.getBoundingClientRect().left) / sc + 160, (r.top - view.getBoundingClientRect().top) / sc);
      };
      u.onmouseleave = hideTip;
    });
    view.querySelectorAll('.vein').forEach((v) => {
      v.onmouseenter = () => {
        const l = Number(v.dataset.vein); const el0 = state.veins[l];
        const rows = ['wood', 'fire', 'earth', 'metal', 'water'].filter((e) => e !== el0).map((e) => { const r = reactionFor(el0, e); return `<p style="font-size:12px"><b style="color:${ELEMENT_INFO[e].color}">${ELEMENT_INFO[e].glyph} → ${ELEMENT_INFO[e].name}</b>: ${r.ops.length ? esc(r.name) + ' — ' + esc(r.text) : 'no reaction'}</p>`; }).join('');
        const r0 = v.getBoundingClientRect(); const sc = view.getBoundingClientRect().width / 1280;
        showTip(`<h3>${ELEMENT_INFO[el0].name} Vein</h3><p class="sub">Whoever sets a new element here triggers one reaction by old→new. Either side can profit.</p>${rows}`, (r0.left - view.getBoundingClientRect().left) / sc + 270, 90);
      };
      v.onmouseleave = hideTip;
    });
    view.querySelectorAll('.tal.hidden, .tal.revealed, .fm[data-fm]').forEach((t) => { t.onmouseenter = (e) => showTip(`<p>${esc(t.title)}</p>`, 8 + 160, parseFloat(t.style.top) || 200); t.onmouseleave = hideTip; });
  }

  // ---------- input ----------
  async function humanAct(act) {
    if (ui.busy || state.active !== 0 || state.winner !== null) return;
    ui.sel = null;
    await perform(0, act);
  }

  function pickHand(i) {
    if (ui.busy || state.active !== 0 || state.winner !== null) return;
    const t = targetsFor(state, 0, i);
    if (!t.length) { toast('Cannot play', whyNot(state, 0, i), '#ffa08c'); return; }
    sfx.click();
    const c = card(state.players[0].hand[i]);
    if (c.need === 'none' && ui.sel === i) { humanAct({ t: 'play', i, lane: 0 }); return; }
    ui.sel = ui.sel === i ? null : i;
    if (ui.sel !== null && t.length === 1 && c.need !== 'none' && c.type !== 'talisman') { /* one legal lane: still wait for the click so nothing happens by surprise */ }
    render();
    if (ui.sel !== null && c.need === 'none') toast(c.name, 'Click the card again (or press Enter) to play it.', '#ffe39a', 1200);
  }

  function onClick(e) {
    const h = e.target.closest('.hand .card');
    if (h) { pickHand(Number(h.dataset.hand)); return; }
    if (ui.sel === null) return;
    const laneEl = e.target.closest('.lane');
    if (!laneEl) { ui.sel = null; render(); return; }
    const lane = Number(laneEl.dataset.lane);
    if (!targetsFor(state, 0, ui.sel).includes(lane)) return;
    const c = card(state.players[0].hand[ui.sel]);
    const inFoeHalf = e.target.closest('.slot.foe, .unit.own1') !== null;
    const inMineHalf = e.target.closest('.slot.mine, .unit.own0') !== null;
    if ((c.need === 'foe' && !inFoeHalf) || ((c.need === 'ally' || c.need === 'allyCultivator' || c.need === 'emptyOwn') && !inMineHalf)) return;
    humanAct({ t: 'play', i: ui.sel, lane });
  }

  function onKey(e) {
    if (ui.destroyed || document.querySelector('.modal')) return;
    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); humanAct({ t: 'pass' }); return; }
    if (e.key === 'Escape') { ui.sel = null; render(); return; }
    if (e.key === '?' || e.key === '/') { opts.showRules?.(); return; }
    if (/^[1-8]$/.test(e.key)) { const i = Number(e.key) - 1; if (i < state.players[0].hand.length) pickHand(i); return; }
    if (e.key === 'Enter' && ui.sel !== null && card(state.players[0].hand[ui.sel]).need === 'none') { humanAct({ t: 'play', i: ui.sel, lane: 0 }); return; }
    const lk = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
    if (lk !== undefined && ui.sel !== null && targetsFor(state, 0, ui.sel).includes(lk)) humanAct({ t: 'play', i: ui.sel, lane: lk });
  }
  view.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  // ---------- feedback ----------
  function toast(title, sub = '', color = 'var(--gold)', ms = 1700) {
    const t = el('div', 'toast');
    t.innerHTML = `<div class="t" style="color:${color}">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
    t.firstChild.style.animationDuration = `${ms}ms`;
    view.appendChild(t);
    setTimeout(() => t.remove(), ms + 50);
  }
  const laneRect = (lane) => { const l = view.querySelector(`.lane[data-lane="${lane}"]`); return l ? { x: l.offsetLeft + 168, y: l.offsetTop + 64 } : { x: 400, y: 300 }; };
  function floatText(text, cls, x, y) { const f = el('div', `float ${cls}`, esc(text)); f.style.left = `${x}px`; f.style.top = `${y}px`; view.appendChild(f); setTimeout(() => f.remove(), 1200); }
  function confetti() {
    const cols = ['#f3cf72', '#e0503a', '#62d484', '#5aa6f0', '#efe2c0'];
    for (let i = 0; i < 60; i += 1) { const c = el('div', 'confetti'); c.style.left = `${Math.random() * 1280}px`; c.style.top = `${-20 - Math.random() * 120}px`; c.style.background = cols[i % 5]; c.style.animationDelay = `${Math.random() * 0.8}s`; view.appendChild(c); setTimeout(() => c.remove(), 4500); }
  }

  async function playEvents(events) {
    for (const ev of events) {
      switch (ev.type) {
        case 'play': sfx.play(); break;
        case 'summon': { sfx.summon(); const u = view.querySelector(`.unit[data-uid="${ev.uid}"]`); u?.classList.add('arrive'); break; }
        case 'hurt': if (ev.n > 0) { const r = laneRect(ev.lane); floatText(`−${ev.n}`, 'dmg', r.x + 100, r.y + (ev.owner === 0 ? 290 : 40)); sfx.hit(); view.querySelector(`.unit[data-uid="${ev.uid}"]`)?.classList.add('shake'); } break;
        case 'heal': { const u = view.querySelector(`.unit[data-uid="${ev.uid}"]`); if (u) { const lr = u.closest('.lane'); floatText(`+${ev.n}`, 'heal', lr.offsetLeft + 168 + 90, lr.offsetTop + 64 + (ev.owner === 0 ? 290 : 40)); } break; }
        case 'masterHurt': floatText(`−${ev.n}`, 'dmg', 70, ev.p === 0 ? 520 : 20); break;
        case 'masterHeal': floatText(`+${ev.n}`, 'heal', 70, ev.p === 0 ? 520 : 20); break;
        case 'vein': { sfx.click(); view.querySelector(`.vein[data-vein="${ev.lane}"]`)?.classList.add('flash'); break; }
        case 'reaction': sfx.reaction(); toast(ev.name, ev.text, ev.rel === 'generate' ? '#9cf0b4' : ev.rel === 'overcome' ? '#ff9a82' : '#ffe39a', 1900); await delay(650); break;
        case 'trap': sfx.trap(); toast('Hidden Talisman!', `${card(ev.id).name} springs`, '#ff9a82', 1800); await delay(600); break;
        case 'reveal': toast('Talismans revealed', 'Their hidden traps are now known.', '#bfe4ff', 1400); break;
        case 'harmony': sfx.harmony(); toast('Yin-Yang Harmony', '+1 Qi, debuff cleansed, next technique or pill +2.', '#ffe39a', 1900); await delay(500); break;
        case 'ascend': sfx.ascend(); toast('BREAKTHROUGH', ev.name, '#f3cf72', 2000); await delay(700); break;
        case 'ward': toast('Death Ward', 'A lethal blow is prevented.', '#9cf0b4', 1400); break;
        case 'death': { break; }
        case 'round': break;
        default: break;
      }
    }
  }

  async function animateCombat(prev, events) {
    render(prev);
    const strikes = events.filter((e) => e.type === 'strike');
    if (!strikes.length) return;
    toast('COMBAT', 'Opposing units fight simultaneously', '#ffd9a0', 900);
    await delay(450);
    for (const s of strikes) {
      const u = view.querySelector(`.unit[data-uid="${s.uid}"]`);
      u?.classList.add(s.p === 0 ? 'lunge-up' : 'lunge-down');
      const r = laneRect(s.lane);
      const sl = el('div', 'slash'); sl.style.left = `${r.x + 110}px`; sl.style.top = `${r.y + (s.p === 0 ? 290 : 90)}px`; sl.style.width = '120px'; sl.style.transform = `rotate(${s.p === 0 ? -64 : 64}deg)`; view.appendChild(sl); setTimeout(() => sl.remove(), 450);
    }
    sfx.slash();
    await delay(520);
  }

  async function perform(p, act) {
    ui.busy = true;
    const prev = clone(state);
    applyAction(state, p, act);
    const events = state.events.splice(0);
    const combat = events.some((e) => e.type === 'combat');
    if (combat) { await animateCombat(prev, events); }
    if (act.t === 'pass' && !combat) sfx.pass();
    render();
    await playEvents(events);
    if (events.some((e) => e.type === 'death')) await delay(250);
    if (events.some((e) => e.type === 'round')) { opts.dealNext = true; render(); opts.dealNext = false; sfx.deal(); }
    ui.busy = false;
    if (state.winner !== null) { finish(); return; }
    render();
    if (state.active === FOE) setTimeout(aiTurn, 400 * (opts.speed ?? 1));
  }

  async function aiTurn() {
    if (ui.destroyed || ui.busy || state.winner !== null || state.active !== FOE) return;
    await delay(500);
    if (ui.destroyed) return;
    const act = chooseAction(state, FOE, { persona, level });
    await perform(FOE, act);
  }

  async function finish() {
    if (ui.over) return;
    ui.over = true;
    render();
    const w = state.winner;
    if (w === 0) { sfx.win(); confetti(); } else if (w === 1) sfx.lose();
    await delay(1500);
    if (ui.destroyed) return;
    opts.onEnd?.({ winner: w, state });
  }

  function destroy() { ui.destroyed = true; window.removeEventListener('keydown', onKey); hideTip(); view.remove(); }

  // ---------- start ----------
  render();
  if (state.winner !== null) finish();
  else if (state.active === FOE) setTimeout(aiTurn, 600 * (opts.speed ?? 1));
  return { destroy, state, render, perform, toast };
}

/** Build a fresh match, offer the mulligan, and return it ready for mountBattle. */
export function setupMatch(deckA, deckB, o = {}) {
  const state = createMatch(deckA, deckB, { seed: o.seed ?? 1, first: o.first ?? 0, names: o.names, hp: o.hp, veins: o.veins, rule: o.rule });
  mulligan(state, 1, chooseMulligan(state, 1));
  return state;
}

/** Mulligan screen: click cards to mark them, then confirm. Resolves with the final state, begun. */
export function runMulligan(root, state, opts = {}) {
  return new Promise((resolve) => {
    const v = el('div', 'screen');
    const picked = new Set();
    const draw = () => {
      v.innerHTML = `<div class="mullig"><h2 class="ph">Opening Hand — Mulligan</h2><p style="font-size:18px">Click cards to swap them (up to 3). You may mulligan once. Cheap cards early, one or two power cards later.</p><div class="cards"></div><button class="btn big">${picked.size ? `Swap ${picked.size} and begin` : 'Keep this hand'}</button></div>`;
      const row = v.querySelector('.cards');
      state.players[0].hand.forEach((id, i) => {
        const f = cardFace(card(id));
        if (picked.has(i)) f.classList.add('swap');
        f.onclick = () => { if (picked.has(i)) picked.delete(i); else if (picked.size < 3) picked.add(i); sfx.click(); draw(); };
        row.appendChild(f);
      });
      v.querySelector('button').onclick = () => { mulligan(state, 0, [...picked]); v.remove(); beginMatch(state); resolve(state); };
    };
    root.appendChild(v);
    draw();
    if (opts.auto) { v.remove(); beginMatch(state); resolve(state); }
  });
}

export { REALMS };
