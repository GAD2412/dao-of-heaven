// Synergy tags derived from card data, so the deck builder can show which cards work together.
import { CARDS } from './cards.js';

const TAG_NAMES = {
  intent: 'Sword Intent', burn: 'Burn', poison: 'Poison', cult: 'Cultivation', shield: 'Shield', harmony: 'Yin-Yang', vein: 'Vein reactions',
  trap: 'Talismans', formation: 'Formations', beast: 'Spirit beasts', heal: 'Healing', freeze: 'Freeze', pierce: 'Piercing', demon: 'Inner Demon',
};
export const tagName = (t) => TAG_NAMES[t] ?? t;

const scan = (ops, tags) => {
  for (const op of ops ?? []) {
    if (op.do === 'add' && TAG_NAMES[op.s]) tags.add(op.s);
    if (op.do === 'add' && op.s === 'freeze') tags.add('freeze');
    if (op.do === 'vein') tags.add('vein');
    if (op.do === 'heal') tags.add('heal');
    if (op.do === 'harmony') tags.add('harmony');
    if (op.do === 'unleash') tags.add('intent');
    if (op.do === 'ascend') tags.add('cult');
    if (op.do === 'reveal' || op.do === 'shatter') tags.add('trap');
  }
};

/** Tags for one card id. */
export function tagsOf(c) {
  const tags = new Set();
  scan(c.play, tags);
  scan(c.gear?.round, tags);
  scan(c.aura?.start, tags);
  scan(c.aura?.harmony, tags);
  for (const [k] of Object.entries(c.gear?.st ?? {})) if (TAG_NAMES[k]) tags.add(k);
  for (const [k] of Object.entries(c.st ?? {})) if (TAG_NAMES[k]) tags.add(k);
  for (const k of [...(c.kw ?? []), ...(c.gear?.kw ?? [])]) {
    if (k === 'pierce') tags.add('pierce');
    if (k === 'intentOnHit') tags.add('intent');
    if (k === 'packBond') tags.add('beast');
    if (k === 'poisonHit') tags.add('poison');
    if (k === 'burnHit' || k === 'quench' || k === 'deathBurn' || k === 'blazing') tags.add('burn');
    if (k === 'harmonyShield') tags.add('harmony');
    if (k === 'bulwark' || k === 'guardian') tags.add('shield');
    if (k === 'mend') tags.add('heal');
  }
  if (c.type === 'beast') tags.add('beast');
  if (c.type === 'talisman') tags.add('trap');
  if (c.type === 'formation') tags.add('formation');
  if (c.ritual) tags.add(c.ritual.req === 'intent3' ? 'intent' : c.ritual.req === 'shield4' ? 'shield' : c.ritual.req === 'burn3' ? 'burn' : 'vein');
  if (c.ascend) tags.add('cult');
  if (c.pol && c.type !== 'cultivator' && c.type !== 'beast') tags.add('harmony');
  return [...tags];
}

export const TAGS = Object.fromEntries(CARDS.map((c) => [c.id, tagsOf(c)]));

/** Other cards in `deck` (ids) sharing a tag with `id`, with the shared tags named. */
export function synergiesIn(id, deck) {
  const mine = new Set(TAGS[id]);
  const out = [];
  for (const other of new Set(deck)) {
    if (other === id) continue;
    const shared = TAGS[other].filter((t) => mine.has(t) && t !== 'harmony');
    if (shared.length) out.push({ id: other, shared });
  }
  return out.sort((a, b) => b.shared.length - a.shared.length);
}
