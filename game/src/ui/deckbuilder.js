// Deck builder: filter the card pool, build a 24-card deck, see the Qi curve, element mix, legality and synergies,
// and keep named decks in local storage. In the campaign it is limited to the cards you own.
import { CARDS, CARD_BY_ID, TYPES } from '../data/cards.js';
import { DECK_SIZE, MAX_COPIES, MAX_ELEMENTS, validateDeck } from '../data/decks.js';
import { synergiesIn, tagName, TAGS } from '../data/tags.js';
import { ELEMENT_INFO, ELEMENTS } from '../engine/wuxing.js';
import { updateSave, loadSave } from '../save.js';
import { cardFace, el, esc } from './cards.js';
import { elementBadge } from './art.js';
import { sfx } from './audio.js';

/**
 * opts: {deck: ids, collection?: {id: n} (campaign), title, onDone(deck)}
 * Returns the screen element.
 */
export function deckBuilder(opts) {
  const v = el('div', 'screen deckb');
  const deck = [...opts.deck];
  const f = { el: 'all', type: 'all', cost: 'all', q: '' };
  let inspect = null;
  const owned = (id) => (opts.collection ? opts.collection[id] ?? 0 : MAX_COPIES);
  const countIn = (id) => deck.filter((x) => x === id).length;
  const limit = (id) => Math.min(MAX_COPIES, owned(id));

  const problems = () => {
    const p = validateDeck(deck);
    if (opts.collection) for (const id of new Set(deck)) if (countIn(id) > owned(id)) p.push(`${CARD_BY_ID[id].name}: you own ${owned(id)}.`);
    return p;
  };

  function add(id) {
    if (countIn(id) >= limit(id) || deck.length >= DECK_SIZE) { sfx.pass(); return; }
    deck.push(id);
    sfx.click();
    draw();
  }
  function remove(id) { const i = deck.indexOf(id); if (i >= 0) { deck.splice(i, 1); sfx.click(); draw(); } }

  function matches(c) {
    if (opts.collection && !owned(c.id)) return false;
    if (f.el !== 'all' && c.el !== f.el) return false;
    if (f.type !== 'all' && c.type !== f.type) return false;
    if (f.cost !== 'all' && (f.cost === '5' ? c.cost < 5 : c.cost !== Number(f.cost))) return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      if (!`${c.name} ${c.text} ${TYPES[c.type].name} ${TAGS[c.id].map(tagName).join(' ')}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }

  function draw() {
    const prob = problems();
    const sorted = [...deck].sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || CARD_BY_ID[a].name.localeCompare(CARD_BY_ID[b].name));
    const rows = [...new Set(sorted)];
    const curve = [1, 2, 3, 4, 5, 6].map((n) => deck.filter((id) => (n === 6 ? CARD_BY_ID[id].cost >= 6 : CARD_BY_ID[id].cost === n)).length);
    const maxCurve = Math.max(4, ...curve);
    const elCount = Object.fromEntries(ELEMENTS.map((e) => [e, deck.filter((id) => CARD_BY_ID[id].el === e).length]));
    const used = ELEMENTS.filter((e) => elCount[e] > 0);
    const types = Object.keys(TYPES);
    const saves = loadSave().decks;
    v.innerHTML = `
      <div class="db-left">
        <div class="db-filters">
          <input class="db-q" placeholder="Search name, text, keyword…" value="${esc(f.q)}">
          <div class="chips">${['all', ...ELEMENTS].map((e) => `<button class="fchip ${f.el === e ? 'on' : ''}" data-el="${e}" title="${e === 'all' ? 'All elements' : ELEMENT_INFO[e].name}">${e === 'all' ? 'All' : ELEMENT_INFO[e].glyph}</button>`).join('')}
            <button class="fchip ${f.el === 'none' ? 'on' : ''}" data-el="none" title="Neutral">道</button></div>
          <div class="chips">${['all', ...types].map((t) => `<button class="fchip ${f.type === t ? 'on' : ''}" data-type="${t}" title="${t === 'all' ? 'All types' : TYPES[t].name}">${t === 'all' ? 'All' : TYPES[t].glyph}</button>`).join('')}</div>
          <div class="chips cost">Qi ${['all', '1', '2', '3', '4', '5'].map((c) => `<button class="fchip ${f.cost === c ? 'on' : ''}" data-cost="${c}">${c === 'all' ? 'Any' : c === '5' ? '5+' : c}</button>`).join('')}</div>
          <div class="db-count">${CARDS.filter(matches).length} of ${CARDS.length} cards shown${opts.collection ? ` · ${Object.keys(opts.collection).filter((id) => opts.collection[id] > 0).length} unique owned` : ' · full library'}</div>
        </div>
        <div class="db-grid"></div>
      </div>
      <div class="db-right panel">
        <h3>${esc(opts.title ?? 'Deck')} <span class="${deck.length === DECK_SIZE ? 'ok' : 'warn'}">${deck.length}/${DECK_SIZE}</span></h3>
        <div class="db-list"></div>
        <div class="db-curve" title="Qi cost curve">${curve.map((n, i) => `<div class="cb"><i style="height:${(n / maxCurve) * 44}px"></i><b>${n || ''}</b><span>${i === 5 ? '6+' : i + 1}</span></div>`).join('')}</div>
        <div class="db-els">${used.map((e) => `<span title="${ELEMENT_INFO[e].name}">${elementBadge(e, 20)} ${elCount[e]}</span>`).join('') || '<span class="dim">no elements yet</span>'}<span class="${used.length > MAX_ELEMENTS ? 'warn' : 'dim'}">${used.length}/${MAX_ELEMENTS} elements</span></div>
        <div class="db-info"></div>
        <div class="db-msg">${prob.length ? prob.map((p) => `<div class="warn">✗ ${esc(p)}</div>`).join('') : '<div class="ok">✓ Legal deck</div>'}</div>
        <div class="db-btns"></div>
      </div>`;
    // filters
    v.querySelector('.db-q').oninput = (e) => { f.q = e.target.value; drawGrid(); };
    v.querySelectorAll('[data-el]').forEach((b) => { b.onclick = () => { f.el = b.dataset.el; draw(); }; });
    v.querySelectorAll('[data-type]').forEach((b) => { b.onclick = () => { f.type = b.dataset.type; draw(); }; });
    v.querySelectorAll('[data-cost]').forEach((b) => { b.onclick = () => { f.cost = b.dataset.cost; draw(); }; });
    drawGrid();
    // deck list
    const list = v.querySelector('.db-list');
    for (const id of rows) {
      const c = CARD_BY_ID[id];
      const r = el('div', 'row');
      r.innerHTML = `<b class="rc">${c.cost}</b>${elementBadge(c.el, 18)}<span class="rn">${esc(c.name)}</span><em>×${countIn(id)}</em><button title="Remove one">−</button>`;
      r.querySelector('button').onclick = () => remove(id);
      r.onmouseenter = () => showInfo(id);
      list.appendChild(r);
    }
    if (!rows.length) list.innerHTML = '<p class="dim" style="padding:8px">Click cards on the left to add them. Two copies at most; three elements at most.</p>';
    // buttons
    const btns = v.querySelector('.db-btns');
    const mk = (label, fn, cls = '') => { const b = el('button', `btn small ${cls}`, label); b.onclick = fn; btns.appendChild(b); return b; };
    mk('Clear', () => { deck.length = 0; draw(); }, 'alt');
    if (!opts.collection) {
      mk('Save…', () => {
        const name = prompt('Name this deck:', `Deck ${saves.length + 1}`);
        if (!name) return;
        updateSave((s) => { s.decks = [...s.decks.filter((d) => d.name !== name), { name, cards: [...deck] }].slice(-6); });
        draw();
      }, 'alt');
      saves.forEach((d) => { mk(`📜 ${d.name}`, () => { deck.splice(0, deck.length, ...d.cards); draw(); }, 'alt'); });
    }
    const done = mk('Done', () => opts.onDone(prob.length ? null : deck, deck), prob.length ? 'alt' : '');
    done.title = prob.length ? 'The deck is not legal yet: it can only be kept once it is.' : 'Use this deck';
    mk('Back', () => opts.onDone(null, deck), 'alt');
  }

  function drawGrid() {
    const grid = v.querySelector('.db-grid');
    grid.innerHTML = '';
    for (const c of CARDS.filter(matches)) {
      const wrap = el('div', 'cell');
      const face = cardFace(c, { small: true, disabled: countIn(c.id) >= limit(c.id) });
      wrap.appendChild(face);
      const n = countIn(c.id);
      const badge = el('div', `cnt ${n ? 'on' : ''}`, `${n}/${limit(c.id)}`);
      wrap.appendChild(badge);
      wrap.onclick = () => add(c.id);
      wrap.oncontextmenu = (e) => { e.preventDefault(); remove(c.id); };
      wrap.onmouseenter = () => showInfo(c.id);
      grid.appendChild(wrap);
    }
  }

  function showInfo(id) {
    inspect = id;
    const c = CARD_BY_ID[id];
    const syn = synergiesIn(id, deck).slice(0, 4);
    const box = v.querySelector('.db-info');
    if (!box) return;
    box.innerHTML = `<b>${esc(c.name)}</b> · ${TYPES[c.type].name}<div class="tags">${TAGS[id].map((t) => `<span class="tag">${tagName(t)}</span>`).join('')}</div>
      <div class="dim">${syn.length ? 'Works with in your deck: ' + syn.map((s) => `${esc(CARD_BY_ID[s.id].name)} (${s.shared.map(tagName).join(', ')})`).join('; ') : 'No shared themes with your current deck yet.'}</div>`;
  }

  draw();
  if (deck[0]) showInfo(deck[0]);
  return v;
}
