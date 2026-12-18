// The in-game rules reference: reactions, statuses, card types and keys.
import { el } from './cards.js';
import { ELEMENT_INFO, ELEMENTS, REACTIONS } from '../engine/wuxing.js';
import { STATUS } from '../engine/statuses.js';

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
