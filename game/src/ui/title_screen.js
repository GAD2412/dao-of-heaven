// The title screen: game name, main menu buttons and a fan of sample cards.
import { cardFace, el } from './cards.js';
import { elementBadge } from './art.js';
import { ELEMENT_INFO, ELEMENTS } from '../engine/wuxing.js';
import { CARD_BY_ID, CARDS, TYPES } from '../data/cards.js';
import { SECTS } from '../data/decks.js';
import { ENCOUNTERS } from '../data/campaign.js';
import { sfx } from './audio.js';

export function titleScreen({ onDuel, onRules, onCampaign, onDeck, onTutorial, canContinue }) {
  const v = el('div', 'screen title');
  v.innerHTML = `<div class="seal">道</div>
    <h1>DAO OF HEAVEN</h1><h2>Five Elements · Ten Thousand Paths</h2>
    <div class="sub">An ink-wash cultivation card duel. Shape the shared spirit veins. Break through. Ascend.</div>
    <div class="counts">${CARDS.length} cards · ${Object.keys(TYPES).length} card types · ${SECTS.length} sects · ${ENCOUNTERS.length}-duel campaign</div>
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
