// Choosing your sect and the rival's skill before a free duel.
import { SECTS } from '../data/decks.js';
import { el, esc } from './cards.js';
import { ELEMENT_INFO } from '../engine/wuxing.js';
import { CARD_BY_ID } from '../data/cards.js';
import { sfx } from './audio.js';

export function sectScreen({ onStart, onBack, picked, decks = [] }) {
  const v = el('div', 'screen');
  let mine = picked ?? SECTS[0].id; let foe = 'random'; let level = 1; let deckName = null;
  const draw = () => {
    v.innerHTML = `<h2 class="ph" style="margin-top:22px">Choose Your Sect</h2><div class="sects"></div>
      <div class="bar"><div><b>Rival:</b> <span class="foes"></span></div><div><b>Skill:</b> <span class="lvl"></span></div>${decks.length ? '<div><b>Deck:</b> <span class="mydecks"></span></div>' : ''}<div class="go" style="display:flex;gap:10px"></div></div>`;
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
    const md = v.querySelector('.mydecks');
    if (md) for (const d of [null, ...decks]) {
      const b = el('button', `btn small ${deckName === (d?.name ?? null) ? '' : 'alt'}`, d ? d.name : 'Sect deck'); b.style.marginRight = '4px';
      b.onclick = () => { deckName = d?.name ?? null; draw(); };
      md.appendChild(b);
    }
    const go = v.querySelector('.go');
    const back = el('button', 'btn alt', 'Back'); back.onclick = onBack;
    const start = el('button', 'btn big', 'Start Duel'); start.onclick = () => { sfx.click(); onStart({ mine, foe, level, deck: decks.find((d) => d.name === deckName)?.cards }); };
    go.append(back, start);
  };
  draw();
  return v;
}
