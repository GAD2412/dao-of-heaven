// Distinct Victory (jade-gold ascension summary) and Defeat (cinnabar cause-of-defeat & counter tips) overlays.
import { el, esc } from './cards.js';

function defeatDiagnosis(state) {
  const me = state.players[0];
  const foe = state.players[1];
  const lastBad = [...state.log].reverse().find((l) => /fatigue|pressure|falls|strikes your|takes \d+.*poison|burn/i.test(l.text) || l.kind === 'bad');
  const cause = /fatigue/i.test(lastBad?.text ?? '')
    ? 'Deck exhaustion (fatigue damage).'
    : /pressure/i.test(lastBad?.text ?? '')
      ? "Heaven's Pressure (prolonged duel)."
      : lastBad?.text ?? `${foe.name} reduced your HP to 0.`;
  const tips = [];
  if (me.stats.reactions < 2) tips.push('Shift veins more often — generation gives buffs/draws, overcoming strips shields and freezes.');
  if (me.stats.harmonies === 0) tips.push('Alternate Yin and Yang plays to reach Harmony (+1 Qi, cleanse, +2 Technique/Pill surge).');
  if (me.stats.breakthroughs === 0) tips.push('Protect a cultivator long enough to stack Cultivation and play Break the Bottleneck.');
  if (foe.stats.traps > 0) tips.push('Bait face-down talismans with cheap cards before committing high-cost units or techniques.');
  if (!tips.length) tips.push('Block open lanes early and keep one defensive answer for the final round.');
  const foeActs = state.log.filter((l) => l.p === 1 && ['play', 'vein', 'trap', 'good'].includes(l.kind)).slice(-3).map((l) => `<li>${esc(l.text)}</li>`).join('');
  return { cause, tips: tips.slice(0, 2), foeActs };
}

export function resultScreen({ winner, state, sects, onRematch, onMenu, onNext, nextLabel, extra }) {
  const win = winner === 0;
  const draw = winner === 'draw';
  const v = el('div', `screen result ${draw ? 'draw' : win ? 'win' : 'lose'}`);
  const me = state.players[0];
  const foe = state.players[1];
  const actions = `<div class="actions"></div>`;

  if (win) {
    const highlights = state.log.filter((l) => ['vein', 'trap', 'good'].includes(l.kind)).slice(-4).map((l) => `<li>${esc(l.text)}</li>`).join('');
    const combos = [
      me.stats.reactions ? `<b>${me.stats.reactions}</b> Vein ${me.stats.reactions === 1 ? 'reaction' : 'reactions'}` : null,
      me.stats.breakthroughs ? `<b>${me.stats.breakthroughs}</b> ${me.stats.breakthroughs === 1 ? 'Breakthrough' : 'Breakthroughs'}` : null,
      me.stats.harmonies ? `<b>${me.stats.harmonies}</b> ${me.stats.harmonies === 1 ? 'Harmony' : 'Harmonies'}` : null,
      me.stats.traps ? `<b>${me.stats.traps}</b> Talismans sprung` : null,
    ].filter(Boolean).join(' · ') || 'Decisive lane control';
    const closeTag = me.hp <= 10 ? '<span class="rbadge">Close Duel</span>' : me.hp >= 22 ? '<span class="rbadge">Dominant</span>' : '';
    v.innerHTML = `<div class="rseal win">勝</div>
      <h1>VICTORY ${closeTag}</h1>
      <h3>${esc(foe.name)} yields in round ${state.round}. Your Dao ascends.</h3>
      <div class="stats win-grid">
        <div><b>${Math.max(0, me.hp)}/${me.maxHp}</b>HP remaining</div>
        <div><b>${me.stats.dealt}</b>Damage dealt</div>
        <div><b>${me.stats.cards}</b>Cards played</div>
        <div><b>${me.stats.reactions + foe.stats.reactions}</b>Vein shifts</div>
        <div class="wide combo-row"><span class="rlbl">Cultivation & combos</span><div class="cpills">${combos}</div></div>
        <div class="wide"><span class="rlbl">Ascension moments</span><ul>${highlights || '<li>Clean victory across the three veins.</li>'}</ul></div>
        ${extra ?? ''}
      </div>${actions}`;
  } else if (draw) {
    const moments = state.log.filter((l) => ['vein', 'trap', 'good'].includes(l.kind)).slice(-3).map((l) => `<li>${esc(l.text)}</li>`).join('');
    v.innerHTML = `<div class="rseal draw">平</div>
      <h1>STALEMATE</h1>
      <h3>Both masters fall together in round ${state.round}.</h3>
      <div class="stats">
        <div><b>${state.round}</b>Rounds</div><div><b>${me.stats.dealt}</b>Your damage</div>
        <div><b>${me.stats.reactions + foe.stats.reactions}</b>Reactions</div><div><b>${me.stats.cards}</b>Cards played</div>
        <div class="wide"><ul>${moments || '<li>Neither sect yielded.</li>'}</ul></div>${extra ?? ''}
      </div>${actions}`;
  } else {
    const { cause, tips, foeActs } = defeatDiagnosis(state);
    v.innerHTML = `<div class="rseal lose">敗</div>
      <h1>DEFEAT</h1>
      <h3>${esc(foe.name)} stands at ${Math.max(0, foe.hp)}/${foe.maxHp} HP after round ${state.round}.</h3>
      <div class="stats lose-grid">
        <div class="wide diag">
          <span class="rlbl bad">Cause of defeat</span>
          <p class="cause">${esc(cause)}</p>
        </div>
        <div><b>${Math.max(0, foe.hp)}</b>Rival HP left</div>
        <div><b>${me.stats.dealt}</b>Damage dealt</div>
        <div><b>${me.stats.reactions}</b>Your reactions</div>
        <div><b>${me.stats.harmonies}</b>Your harmonies</div>
        <div class="half"><span class="rlbl">Critical rival actions</span><ul>${foeActs || '<li>Sustained lane pressure.</li>'}</ul></div>
        <div class="half"><span class="rlbl good">Next-duel adjustments</span><ul>${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
        ${extra ?? ''}
      </div>${actions}`;
  }

  const a = v.querySelector('.actions');
  if (onNext) { const n = el('button', 'btn big', nextLabel ?? 'Continue'); n.onclick = onNext; a.appendChild(n); }
  const rm = el('button', `btn ${onNext ? 'alt' : 'big'}`, win ? 'Play Again' : 'Retry Duel'); rm.onclick = onRematch; a.appendChild(rm);
  const mb = el('button', 'btn alt', 'Menu'); mb.onclick = onMenu; a.appendChild(mb);
  return v;
}
