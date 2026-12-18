// Entry point: scales the 1280x720 stage to the window and routes between title, duel, campaign and deck builder.
import { SECTS, sectDeck, validateDeck } from './data/decks.js';
import { ENCOUNTERS, campaignDeckProblems, claimReward, encounterDeck, newCampaign, recordWin, rewardChoices } from './data/campaign.js';
import { mountBattle, runMulligan, setupMatch } from './ui/battle.js';
import { backdrop, soundControls } from './ui/chrome.js';
import { titleScreen } from './ui/title_screen.js';
import { sectScreen } from './ui/sect_screen.js';
import { resultScreen } from './ui/result_screen.js';
import { rulesModal } from './ui/rules_modal.js';
import { campaignMap, campaignStart, rewardScreen } from './ui/campaign_ui.js';
import { deckBuilder } from './ui/deckbuilder.js';
import { loadSave, updateSave } from './save.js';
import { sfx } from './ui/audio.js';
import { runShot } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
let current = null;

function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(${(innerWidth - 1280 * s) / 2}px, ${(innerHeight - 720 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
fit();

function show(view) {
  current?.destroy?.();
  stage.innerHTML = '';
  stage.appendChild(backdrop());
  current = null;
  if (view) stage.appendChild(view);
  stage.appendChild(soundControls());
}

const openRules = () => stage.appendChild(rulesModal());
const sectName = (id) => SECTS.find((s) => s.id === id).name;

export const app = {
  stage, show, openRules,

  title() {
    const camp = loadSave().campaign;
    show(titleScreen({ onDuel: () => app.pickSect(), onRules: openRules, onCampaign: () => app.campaign(), onDeck: () => app.freeDeck(), onTutorial: () => app.tutorial(), canContinue: !!camp }));
  },

  pickSect(picked) {
    show(sectScreen({ picked, decks: loadSave().decks.filter((d) => validateDeck(d.cards).length === 0), onBack: () => app.title(), onStart: (o) => app.freeDuel(o) }));
  },

  /** A single duel outside the campaign. */
  freeDuel({ mine, foe, level = 1, seed, deck }) {
    const foeId = foe === 'random' ? SECTS[Math.floor(Math.random() * SECTS.length)].id : foe;
    app.duel({
      deckA: deck ?? sectDeck(mine), deckB: sectDeck(foeId), sects: [mine, foeId], sectNames: [deck ? 'Your deck' : sectName(mine), sectName(foeId)],
      names: ['You', 'Rival'], level, seed,
      finish: (winner, state) => stage.appendChild(resultScreen({ winner, state, sects: [mine, foeId], onRematch: () => app.freeDuel({ mine, foe, level, deck }), onMenu: () => app.title() })),
    });
  },

  /** Run any duel: mulligan then battle. cfg: {deckA, deckB, sects, sectNames, names, level, hp, veins, rule, seed, finish(winner,state)} */
  async duel(cfg) {
    const s = cfg.seed ?? Math.floor(Math.random() * 1e9);
    const state = setupMatch(cfg.deckA, cfg.deckB, { seed: s, first: s & 1, names: cfg.names, hp: cfg.hp, veins: cfg.veins, rule: cfg.rule });
    show(null);
    await runMulligan(stage, state);
    show(null);
    sfx.deal();
    current = mountBattle(stage, {
      state, sects: cfg.sects, sectNames: cfg.sectNames, level: cfg.level, dealNext: true, showRules: openRules, tutorial: cfg.tutorial,
      onMenu: () => app.title(), onEnd: ({ winner }) => cfg.finish(winner, state),
    });
  },

  /** A gentle first duel with contextual hints. */
  tutorial() {
    app.duel({
      deckA: sectDeck('taichi'), deckB: sectDeck('alchemy'), sects: ['taichi', 'alchemy'], sectNames: ['Tai Chi Sect', 'Crimson Alchemy Sect'], names: ['You', 'Disciple Bo'],
      level: 0, hp: [28, 20], tutorial: true,
      finish: (winner, state) => stage.appendChild(resultScreen({ winner, state, sects: ['taichi', 'alchemy'], onRematch: () => app.tutorial(), onMenu: () => app.title() })),
    });
  },

  freeDeck() {
    const saved = loadSave().decks;
    show(deckBuilder({
      title: 'Deck Builder', deck: saved.length ? saved[saved.length - 1].cards : sectDeck('taichi'),
      onDone: () => app.title(),
    }));
  },

  // ---------------- campaign ----------------
  campaign() {
    const save = loadSave();
    if (!save.campaign) show(campaignStart({ onPick: (id) => { updateSave((s) => { s.campaign = newCampaign(id); }); app.campaign(); }, onBack: () => app.title() }));
    else app.campaignMap();
  },

  campaignMap() {
    const c = loadSave().campaign;
    if (c.pendingReward?.choices?.length) {
      const enc = ENCOUNTERS.find((e) => e.id === c.pendingReward.encId) ?? ENCOUNTERS[Math.max(0, c.progress - 1)];
      show(rewardScreen({ choices: c.pendingReward.choices, collection: c.collection, enc, onPick: (id) => { updateSave((s) => { claimReward(s.campaign, id); }); app.campaignMap(); } }));
      return;
    }
    show(campaignMap({
      campaign: c, onBack: () => app.title(), onReset: () => { updateSave((s) => { s.campaign = null; }); app.campaign(); },
      onDeck: () => app.campaignDeck(),
      onPlay: (enc) => {
        const problems = campaignDeckProblems(c, c.deck);
        if (problems.length) { alert(`Your deck is not legal yet:\n${problems.join('\n')}`); app.campaignDeck(); return; }
        app.encounter(enc);
      },
    }));
  },

  campaignDeck() {
    const c = loadSave().campaign;
    show(deckBuilder({
      title: 'Campaign Deck', deck: c.deck, collection: c.collection,
      onDone: (ok) => { if (ok) updateSave((s) => { s.campaign.deck = ok; }); app.campaignMap(); },
    }));
  },

  encounter(enc) {
    const c = loadSave().campaign;
    app.duel({
      deckA: c.deck, deckB: encounterDeck(enc), sects: [c.sect, enc.sect], sectNames: ['Your deck', enc.boss ? 'Heavenly Court' : sectName(enc.sect)],
      names: ['You', enc.foe], level: enc.level, hp: [28, enc.hp], veins: enc.veins, rule: enc.rule,
      finish: (winner, state) => {
        if (winner === 0) {
          const cc = updateSave((s) => { recordWin(s.campaign, enc); }).campaign;
          const extra = enc.boss ? '<div class="wide" style="text-align:center;font-size:20px;color:var(--gold)">The Heavenly Sovereign is defeated: the Dao is yours. The road may be walked again with new decks.</div>' : '';
          stage.appendChild(resultScreen({
            winner, state, sects: [c.sect, enc.sect], extra, nextLabel: enc.boss ? 'Return to the road' : 'Claim a reward',
            onNext: () => { app.campaignMap(); },
            onRematch: () => app.encounter(enc), onMenu: () => app.campaignMap(),
          }));
        } else {
          updateSave((s) => { s.campaign.losses += 1; });
          stage.appendChild(resultScreen({ winner, state, sects: [c.sect, enc.sect], onRematch: () => app.encounter(enc), onMenu: () => app.campaignMap() }));
        }
      },
    });
  },
};

if (params.get('shot')) runShot(params.get('shot'), params, app);
else app.title();
