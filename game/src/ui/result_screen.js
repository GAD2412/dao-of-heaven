// The victory / defeat / stalemate overlay with match statistics and key moments.
import { el, esc } from './cards.js';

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
