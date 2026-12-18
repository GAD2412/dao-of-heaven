// Campaign screens: sect pick for a new run, the winding road map with eight encounters, the briefing for each
// battlefield condition, and the card reward after a victory.
import { SECTS } from '../data/decks.js';
import { ENCOUNTERS } from '../data/campaign.js';
import { CONDITIONS } from '../engine/conditions.js';
import { CARD_BY_ID } from '../data/cards.js';
import { ELEMENT_INFO } from '../engine/wuxing.js';
import { cardFace, el, esc } from './cards.js';
import { sfx } from './audio.js';

const NODES = [[110, 380], [260, 290], [410, 366], [560, 270], [710, 348], [860, 250], [1000, 330], [1140, 190]];

export function campaignStart({ onPick, onBack }) {
  const v = el('div', 'screen');
  v.innerHTML = `<h2 class="ph" style="margin-top:22px">The Road of Cultivation</h2>
    <p style="text-align:center;font-size:18px;margin:0">Choose the sect you enter. Win duels, take a new card after each, and rebuild your deck on the way.</p><div class="sects"></div>
    <div class="bar"><button class="btn alt back">Back</button></div>`;
  const grid = v.querySelector('.sects');
  for (const s of SECTS) {
    const c = el('div', 'panel sect');
    const col = ELEMENT_INFO[s.el].color;
    c.innerHTML = `<div class="g" style="border-color:${col};color:${col}">${s.glyph}</div><div><h3>${s.name}</h3><p>${s.blurb}</p></div>`;
    c.onclick = () => { sfx.click(); onPick(s.id); };
    grid.appendChild(c);
  }
  v.querySelector('.back').onclick = onBack;
  return v;
}

export function campaignMap({ campaign, onPlay, onDeck, onBack, onReset }) {
  const v = el('div', 'screen cmap');
  let sel = Math.min(campaign.progress, ENCOUNTERS.length - 1);
  const draw = () => {
    const unlocked = (i) => i <= campaign.progress;
    const path = NODES.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
    const enc = ENCOUNTERS[sel];
    const cond = CONDITIONS[enc.rule];
    v.innerHTML = `<h2 class="ph" style="margin-top:14px">The Road of Cultivation <span style="font-size:18px;color:var(--parch2)">· ${esc(SECTS.find((s) => s.id === campaign.sect).name)} · ${campaign.wins} victories</span></h2>
      <svg class="road" viewBox="0 0 1280 720"><path d="${path}" stroke="#f3cf72" stroke-opacity=".35" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="2 18"/>
      ${NODES.map(([x, y], i) => `<path d="M${x - 64} ${y + 38} L${x - 8} ${y - 30} L${x + 14} ${y} L${x + 36} ${y - 22} L${x + 70} ${y + 38}Z" fill="#050d0b" opacity=".6"/>`).join('')}</svg>
      <div class="nodes"></div>
      <div class="brief panel"></div>`;
    const nodes = v.querySelector('.nodes');
    ENCOUNTERS.forEach((e, i) => {
      const [x, y] = NODES[i];
      const cleared = campaign.cleared.includes(e.id);
      const n = el('button', `node ${cleared ? 'cleared' : unlocked(i) ? 'open' : 'locked'}${i === sel ? ' sel' : ''}${e.boss ? ' boss' : ''}`);
      n.style.left = `${x - 30}px`; n.style.top = `${y - 30}px`;
      n.innerHTML = `<b>${cleared ? '✓' : e.boss ? '天' : i + 1}</b><span>${esc(e.name)}</span>`;
      n.disabled = !unlocked(i);
      n.onclick = () => { sel = i; sfx.click(); draw(); };
      nodes.appendChild(n);
    });
    const brief = v.querySelector('.brief');
    brief.innerHTML = `<h3>${esc(enc.name)}${enc.boss ? ' — FINAL' : ''}</h3><p>${esc(enc.blurb)}</p>
      <p class="rule"><b>${cond ? esc(cond.name) : 'Open field'}:</b> ${cond ? esc(cond.text) : 'No special condition.'}</p><p class="dim">${esc(enc.tip)}</p>
      <p class="dim">Rival: ${esc(enc.foe)} (${enc.hp} HP, ${['Disciple', 'Elder', 'Sovereign'][enc.level]} skill)${enc.boss ? ' · deck of all five phases' : ` · ${esc(SECTS.find((s) => s.id === enc.sect).name)}`}</p><div class="bb"></div>`;
    const bb = brief.querySelector('.bb');
    const mk = (label, fn, cls = '') => { const b = el('button', `btn ${cls}`, label); b.onclick = fn; bb.appendChild(b); };
    mk('Back', onBack, 'alt small');
    mk('Edit Deck', onDeck, 'alt');
    if (campaign.wins) mk('Restart road', () => { if (confirm('Abandon this road and start over?')) onReset(); }, 'alt small');
    const b = el('button', 'btn big', 'Begin Duel'); b.disabled = !unlocked(sel); b.onclick = () => onPlay(enc); bb.appendChild(b);
  };
  draw();
  return v;
}

export function rewardScreen({ choices, collection, enc, onPick }) {
  const v = el('div', 'screen result win rewardscr');
  v.innerHTML = `<h1 style="font-size:70px">SPOILS</h1><h3>${esc(enc.name)} is yours. Take one card from the spoils.</h3><div class="rewards"></div><p class="dim" style="margin-top:6px">It joins your collection (two copies at most per card). Then rebuild your deck from the road map.</p>`;
  const row = v.querySelector('.rewards');
  for (const id of choices) {
    const w = el('div', 'rw');
    w.appendChild(cardFace(CARD_BY_ID[id]));
    w.appendChild(el('div', 'own', `Owned: ${collection[id] ?? 0}`));
    w.onclick = () => { sfx.reaction(); onPick(id); };
    row.appendChild(w);
  }
  return v;
}
