// Local persistence: one versioned JSON record in localStorage holding the campaign and saved decks.
// Every read tolerates a missing, old or corrupt record (it falls back to a fresh one).
const KEY = 'dao.save.v1';

const fresh = () => ({ v: 1, campaign: null, decks: [] });

export function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && raw.v === 1) return { ...fresh(), ...raw };
  } catch { /* corrupt: start over */ }
  return fresh();
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); return true; } catch { return false; }
}

export function updateSave(fn) {
  const s = loadSave();
  fn(s);
  writeSave(s);
  return s;
}
