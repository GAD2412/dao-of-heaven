// Shared screen chrome: the ink backdrop and the sound controls every screen carries.
import { el } from './cards.js';
import { inkBackdrop } from './art.js';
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
