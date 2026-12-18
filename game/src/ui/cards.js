// DOM builders for cards: the hand/inspect face, the on-board unit tile, status chips, card backs.
import { cardArt, elementBadge } from './art.js';
import { ELEMENT_INFO } from '../engine/wuxing.js';
import { KEYWORDS, REALMS, TYPES } from '../data/cards.js';
import { STATUS } from '../engine/statuses.js';
import { attackOf, card, gearCards, nextAscent, unitKeywords } from '../engine/state.js';

export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const polChip = (pol) => (pol ? `<span class="pol ${pol}" title="${pol === 'yin' ? 'Yin' : 'Yang'}">${pol === 'yin' ? '陰 Yin' : '陽 Yang'}</span>` : '');

/** The full card face used in hands, the inspector and the deck builder. */
export function cardFace(c, { small = false, disabled = false } = {}) {
  const info = ELEMENT_INFO[c.el];
  const isUnit = c.type === 'cultivator' || c.type === 'beast';
  const d = el('div', `card ${c.el} t-${c.type}${small ? ' small' : ''}${disabled ? ' dim' : ''}`);
  d.dataset.id = c.id;
  d.innerHTML = `
    <div class="cost" title="Qi cost">${c.cost}</div>
    <div class="elb" title="${info.name}">${elementBadge(c.el, 26)}</div>
    <div class="art">${cardArt(c)}</div>
    <div class="cname">${esc(c.name)}</div>
    <div class="tline"><span class="tglyph">${TYPES[c.type].glyph}</span> ${TYPES[c.type].name}${isUnit ? ` · ${REALMS[c.realm - 1].split(' ')[0]}` : ''} ${polChip(c.pol)}</div>
    <div class="ctext">${esc(c.text)}</div>
    ${isUnit ? `<div class="stat atk" title="Attack"><b>${c.atk}</b></div><div class="stat hp" title="Health"><b>${c.hp}</b></div>` : ''}
    ${c.type === 'talisman' ? '<div class="stat trapmark">Hidden</div>' : ''}`;
  return d;
}

export function cardBack(cls = '') {
  const d = el('div', `cardback ${cls}`);
  d.innerHTML = '<span>道</span>';
  return d;
}

const chip = (key, n, extra = '') => `<span class="chip ${STATUS[key].kind}" title="${STATUS[key].name} ${n}: ${STATUS[key].text}"><i>${STATUS[key].icon}</i>${n > 1 || key === 'cult' || key === 'shield' ? n : ''}${extra}</span>`;

/** Status chips for a unit; durations are the stack counts (their text says what ticks them). */
export function statusChips(u) {
  return Object.keys(u.st).filter((k) => u.st[k] > 0).map((k) => chip(k, u.st[k])).join('');
}

/** The on-board unit tile. */
export function unitTile(state, u) {
  const c = card(u.id);
  const atk = attackOf(state, u);
  const next = nextAscent(u);
  const d = el('div', `unit ${u.el} own${u.owner}`);
  d.dataset.uid = u.uid;
  const gear = gearCards(u).map((g) => `<span class="gear ${g.type}" title="${esc(g.name)}: ${esc(g.text)}">${TYPES[g.type].glyph}</span>`).join('');
  const kws = unitKeywords(u);
  const ready = next && u.st.cult >= next.need && !u.st.seal && !u.st.demon;
  const pct = next ? Math.min(100, Math.round((u.st.cult / next.need) * 100)) : 0;
  d.innerHTML = `
    <div class="uart">${cardArt({ id: u.id, el: u.el, type: u.type, realm: u.realm })}</div>
    <div class="uname">${esc(u.name)}</div>
    <div class="urealm" title="${REALMS[u.realm - 1]}"><span class="rtag">${'★'.repeat(u.realm)}</span> ${REALMS[u.realm - 1].split(' ')[0]}${next ? `<em class="${ready ? 'ready' : ''}" title="Breakthrough: ${next.need} Cultivation"><i style="width:${pct}%"></i><b>⇧${u.st.cult}/${next.need}</b></em>` : ''}</div>
    <div class="ustatus">${statusChips(u)}</div>
    <div class="ugear">${gear}${kws.length ? `<span class="kwdot" title="${kws.map((k) => KEYWORDS[k]).join('\n')}">${kws.length}✦</span>` : ''}</div>
    <div class="stat atk"><b>${atk}</b></div>
    <div class="stat hp ${u.hp < u.maxHp ? 'hurt' : ''}"><b>${u.hp}</b>${u.st.shield ? `<small>+${u.st.shield}</small>` : ''}</div>
    <div class="uelb">${elementBadge(u.el, 22)}</div>`;
  d.title = `${u.name} — ${c.text}`;
  return d;
}

/** Longer inspector text for a unit in play. */
export function unitInspect(state, u) {
  const c = card(u.id);
  const next = nextAscent(u);
  const lines = [];
  lines.push(`<h3>${esc(u.name)}</h3><p class="sub">${ELEMENT_INFO[u.el].name} · ${TYPES[u.type].name} · ${REALMS[u.realm - 1]} ${polChip(u.pol)}</p>`);
  lines.push(`<p>ATK <b>${attackOf(state, u)}</b> · HP <b>${u.hp}/${u.maxHp}</b></p>`);
  for (const k of unitKeywords(u)) lines.push(`<p class="kw">✦ ${esc(KEYWORDS[k])}</p>`);
  for (const [k, n] of Object.entries(u.st)) if (n > 0) lines.push(`<p class="st ${STATUS[k].kind}"><i>${STATUS[k].icon}</i> <b>${STATUS[k].name} ${n}</b> — ${esc(STATUS[k].text)}</p>`);
  for (const g of gearCards(u)) lines.push(`<p class="gear">${TYPES[g.type].glyph} ${esc(g.name)}: ${esc(g.text)}</p>`);
  if (next) lines.push(`<p class="bt">⇧ Breakthrough → <b>${esc(next.name)}</b>: needs ${next.need} Cultivation (consumed), no Seal, no Inner Demon. ${esc(next.text)}</p>`);
  return lines.join('');
}
