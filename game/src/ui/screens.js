// Non-battle screens: title, sect selection, victory/defeat, the rules reference and sound controls.
import { SECTS } from '../data/decks.js';
import { cardFace, el, esc } from './cards.js';
import { elementBadge, inkBackdrop } from './art.js';
import { ELEMENT_INFO, ELEMENTS, REACTIONS } from '../engine/wuxing.js';
import { CARD_BY_ID } from '../data/cards.js';
import { STATUS } from '../engine/statuses.js';
import { getAudio, setMuted, setVolume, sfx } from './audio.js';

export function backdrop() { const b = el('div', 'bg'); b.innerHTML = inkBackdrop(); return b; }

export function soundControls() {
  const d = el('div', 'topbar');
  const a = getAudio();
  d.innerHTML = `<button class="btn small alt" id="mute">${a.muted ? '🔇 Muted' : '🔊 Sound'}</button><input id="vol" type="range" min="0" max="1" step="0.05" value="${a.volume}" title="Volume">`;
  d.querySelector('#mute').onclick = (e) => { const m = !getAudio().muted; setMuted(m); e.target.textContent = m ? '🔇 Muted' : '🔊 Sound'; if (!m) sfx.click(); };
  d.querySelector('#vol').oninput = (e) => { setVolume(Number(e.target.value)); sfx.click(); };
  return d;
}

export function titleScreen({ onDuel, onRules, onCampaign, onDeck, onTutorial, canContinue }) {
  const v = el('div', 'screen title');
  v.innerHTML = `<div class="seal">道</div>
    <h1>DAO OF HEAVEN</h1><h2>Five Elements · Ten Thousand Paths</h2>
    <div class="sub">An ink-wash cultivation card duel. Shape the shared spirit veins. Break through. Ascend.</div>
    <div class="menu"></div>
    <div class="five">${ELEMENTS.map((e) => `<div class="fe">${elementBadge(e, 40)}<span>${ELEMENT_INFO[e].name}</span></div>`).join('')}</div>
    <div class="fan"></div>`;
  const menu = v.querySelector('.menu');
  const add = (label, fn, cls = '') => { const b = el('button', `btn big ${cls}`, label); b.onclick = () => { sfx.click(); fn(); }; menu.appendChild(b); return b; };
  add('Begin Duel', onDuel);
  if (onCampaign) add(canContinue ? 'Continue Campaign' : 'Cultivation Campaign', onCampaign, 'alt');
  const row = el('div'); row.style.cssText = 'display:flex;gap:10px';
  if (onTutorial) { const tb = el('button', 'btn alt', 'Tutorial Duel'); tb.onclick = () => { sfx.click(); onTutorial(); }; row.appendChild(tb); }
  const rb = el('button', 'btn alt', 'Rules'); rb.onclick = () => { sfx.click(); onRules(); };
  row.appendChild(rb);
  if (onDeck) { const db = el('button', 'btn alt', 'Deck Builder'); db.onclick = () => { sfx.click(); onDeck(); }; row.appendChild(db); }
  menu.appendChild(row);
  const fan = v.querySelector('.fan');
  ['azure_dragon', 'gale_blades', 'sealing_talisman', 'vermilion_bird', 'taichi_formation', 'white_tiger', 'jade_pendant'].forEach((id, i, a) => {
    const c = cardFace(CARD_BY_ID[id]);
    const t = i - (a.length - 1) / 2;
    c.style.left = `calc(50% + ${t * 138}px - 66px)`;
    c.style.transform = `rotate(${t * 6}deg) translateY(${Math.abs(t) * 12}px)`;
    fan.appendChild(c);
  });
  return v;
}

export function sectScreen({ onStart, onBack, picked }) {
  const v = el('div', 'screen');
  let mine = picked ?? SECTS[0].id; let foe = 'random'; let level = 1;
  const draw = () => {
    v.innerHTML = `<h2 class="ph" style="margin-top:22px">Choose Your Sect</h2><div class="sects"></div>
      <div class="bar"><div><b>Rival:</b> <span class="foes"></span></div><div><b>Skill:</b> <span class="lvl"></span></div><div class="go" style="display:flex;gap:10px"></div></div>`;
    const grid = v.querySelector('.sects');
    for (const s of SECTS) {
      const c = el('div', `panel sect${mine === s.id ? ' on' : ''}`);
      const col = ELEMENT_INFO[s.el].color;
      const els = [...new Set(s.cards.map((id) => CARD_BY_ID[id].el).filter((e) => e !== 'none'))];
      c.innerHTML = `<div class="g" style="border-color:${col};color:${col}">${s.glyph}</div><div><h3>${s.name}</h3><p>${s.blurb}</p><p class="plan">${s.plan}</p><div class="tags">${els.map((e) => `<span class="tag" style="border-color:${ELEMENT_INFO[e].color};color:${ELEMENT_INFO[e].color}">${ELEMENT_INFO[e].glyph} ${ELEMENT_INFO[e].name}</span>`).join('')}</div></div>`;
      c.onclick = () => { mine = s.id; sfx.click(); draw(); };
      grid.appendChild(c);
    }
    const foes = v.querySelector('.foes');
    for (const f of ['random', ...SECTS.map((s) => s.id)]) {
      const b = el('button', `btn small ${foe === f ? '' : 'alt'}`, f === 'random' ? '🎲 Random' : SECTS.find((s) => s.id === f).glyph);
      b.title = f === 'random' ? 'Random sect' : SECTS.find((s) => s.id === f).name; b.style.marginRight = '4px';
      b.onclick = () => { foe = f; draw(); };
      foes.appendChild(b);
    }
    const lv = v.querySelector('.lvl');
    ['Disciple', 'Elder', 'Sovereign'].forEach((n, i) => { const b = el('button', `btn small ${level === i ? '' : 'alt'}`, n); b.style.marginRight = '4px'; b.onclick = () => { level = i; draw(); }; lv.appendChild(b); });
    const go = v.querySelector('.go');
    const back = el('button', 'btn alt', 'Back'); back.onclick = onBack;
    const start = el('button', 'btn big', 'Start Duel'); start.onclick = () => { sfx.click(); onStart({ mine, foe, level }); };
    go.append(back, start);
  };
  draw();
  return v;
}

export function resultScreen({ winner, state, sects, onRematch, onMenu, onNext, nextLabel, extra }) {
  const win = winner === 0; const draw = winner === 'draw';
  const v = el('div', `screen result ${draw ? 'draw' : win ? 'win' : 'lose'}`);
  const me = state.players[0]; const foe = state.players[1];
  const moments = state.log.filter((l) => ['vein', 'trap', 'good'].includes(l.kind)).slice(-4).map((l) => `<li>${esc(l.text)}</li>`).join('');
  v.innerHTML = `<h1>${draw ? 'STALEMATE' : win ? 'VICTORY' : 'DEFEAT'}</h1>
    <h3>${draw ? 'Both masters fall at once.' : win ? `${esc(foe.name)} yields. Your Dao grows.` : `${esc(foe.name)} prevails. Meditate and return.`}</h3>
    <div class="stats">
      <div><b>${state.round}</b>Rounds</div><div><b>${Math.max(0, me.hp)}</b>Your HP left</div><div><b>${me.stats.dealt}</b>Damage dealt</div><div><b>${me.stats.cards}</b>Cards played</div>
      <div><b>${me.stats.reactions + foe.stats.reactions}</b>Vein reactions</div><div><b>${me.stats.breakthroughs}</b>Breakthroughs</div><div><b>${me.stats.harmonies}</b>Harmonies</div><div><b>${me.stats.traps + foe.stats.traps}</b>Talismans sprung</div>
      <div class="wide"><b style="font-size:15px;display:inline">Key moments</b><ul style="margin:4px 0 0 18px;padding:0">${moments || '<li>A quiet duel.</li>'}</ul></div>${extra ?? ''}
    </div>
    <div class="actions"></div>`;
  const a = v.querySelector('.actions');
  if (onNext) { const n = el('button', 'btn big', nextLabel ?? 'Continue'); n.onclick = onNext; a.appendChild(n); }
  const rm = el('button', `btn ${onNext ? 'alt' : 'big'}`, 'Rematch'); rm.onclick = onRematch; a.appendChild(rm);
  const mb = el('button', 'btn alt', 'Menu'); mb.onclick = onMenu; a.appendChild(mb);
  return v;
}

export function rulesModal(onClose) {
  const m = el('div', 'modal');
  const reactRows = (rel) => ELEMENTS.map((e) => `<tr><td><b style="color:${ELEMENT_INFO[e].color}">${ELEMENT_INFO[e].glyph} ${ELEMENT_INFO[e].name}</b></td><td>${REACTIONS[rel][e].name}</td><td>${REACTIONS[rel][e].text}</td></tr>`).join('');
  const stat = Object.values(STATUS).map((s) => `<tr><td><b>${s.icon} ${s.name}</b></td><td>${s.text}</td></tr>`).join('');
  m.innerHTML = `<div class="panel rules"><button class="btn small x">Close [Esc]</button><h2 class="ph">How to Play — Dao of Heaven</h2>
  <div class="cols"><div>
  <h3>The duel</h3><p>Each sect master has 28 HP. You each field one unit per lane across <b>three shared spirit veins</b>. Play cards with <b>Qi</b> (3 in round 1, +1 per round up to 8; up to 2 unspent Qi carry over). You alternate single actions; <b>two passes in a row</b> resolve combat. Opposing units strike each other at the same time; an unopposed unit strikes the enemy master. Damage and statuses persist. Initiative alternates each round. From round 10, Heaven's Pressure hurts both masters, and an empty deck costs growing fatigue damage.</p>
  <h3>Shared spirit veins (Wu Xing)</h3><p>Each lane's vein has an element. Elemental techniques <b>set a new element</b> on a vein. The old → new relation gives <b>one</b> bounded reaction per vein per round, for <b>whoever caused it</b>, but both players can exploit the vein afterwards. Generation: Wood→Fire→Earth→Metal→Water→Wood. Overcoming: Wood→Earth→Water→Fire→Metal→Wood. A unit standing on its own element is <b>Attuned</b> (+1 ATK); attacking a unit whose element it overcomes gives +1 damage.</p>
  <table><tr><th colspan="3" style="color:#9cf0b4">Generation reactions (old generates new): a boon for the caster's unit here</th></tr>${reactRows('generate')}</table>
  <table><tr><th colspan="3" style="color:#ff9a82">Overcoming reactions (new overcomes old): a strike on the enemy unit here</th></tr>${reactRows('overcome')}</table>
  <p>Same element: Resonance (+1 Shield, +1 Cultivation). The other pairs shift the vein quietly. With no unit to receive it, a reaction heals your master 2 or hits theirs for 1.</p>
  </div><div>
  <h3>Yin and Yang</h3><p>Cards are <b>Yin 陰</b> (control, curses, drain), <b>Yang 陽</b> (protection, sword, healing) or neutral. Playing Yin then Yang (or back) fills a <b>Harmony pip</b>. At 3 pips (once per round): gain 1 Qi, cleanse a debuff from each of your units, and your next technique or pill gets +2. Pure Yin or pure Yang decks simply skip it.</p>
  <h3>Card types</h3><p><b>Cultivators</b> and <b>Spirit Beasts</b> hold lanes. <b>Techniques</b> and <b>Pills</b> are immediate. <b>Manuals</b> and <b>Artifacts</b> attach to a unit (one of each; lost when it dies). <b>Formations</b> sit on a lane (max 2). <b>Talismans</b> are set face-down in 2 slots: the enemy sees that one exists, not which; it springs automatically on its trigger. Reveal effects expose them. <b>Rituals</b> break a cultivator through to the next realm when its Cultivation meets the need; the four Symbol beasts need a ritual condition to be summoned.</p>
  <h3>Breakthrough</h3><p>Realms: Qi Refining → Foundation → Golden Core → Nascent Soul → Spirit Transformation. A cultivator with enough Cultivation (shown ⇧n/need) that is not Sealed and has no Inner Demon can break through with a Ritual card: it consumes the Cultivation and gains stats and abilities; statuses stay. Enemy "ascend" talismans punish it.</p>
  <h3>Statuses</h3><table>${stat}</table>
  <h3>Keys</h3><p>1–8 pick a card · Q/W/E pick a lane · Enter plays a no-target card · Space passes · Esc cancels · ? rules.</p>
  </div></div></div>`;
  m.querySelector('.x').onclick = () => { m.remove(); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') { m.remove(); window.removeEventListener('keydown', onKey); onClose?.(); } };
  window.addEventListener('keydown', onKey);
  return m;
}
