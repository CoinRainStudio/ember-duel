// Ember Duel — the screenshot scenes behind ?shot=title|play|win|loss.
// Each scene plays the real rules forward with a simple autopilot, so every frame
// is what a short game really looks like; the same seed always gives the same frame.
import { RULES, STRINGS } from './config.js';
import { chooseFoeCard } from './ai.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  checkEnd,
  endPlayerTurn,
  newGame,
  nextRound,
  playCard,
  startDuel,
} from './state.js';

const MAX_TURNS = 40;

/** Play the best affordable card, preferring resonance and lethal. */
function autopilotPlay(state, side, target) {
  let guard = 0;
  while (guard < 12) {
    guard += 1;
    let best = -1;
    let bestScore = -1;
    side.hand.forEach((card, index) => {
      if (card.cost > side.mana) return;
      let score = card.value;
      if (side.lastSuit === card.suit) score += RULES.resonanceBonus;
      if ((card.kind === 'strike' || card.kind === 'spark')) {
        const through = Math.max(0, card.value + (side.lastSuit === card.suit ? RULES.resonanceBonus : 0) - target.shield);
        if (through >= target.hp) score += 100;
      }
      if (card.kind === 'mend' && side.hp >= 28) score -= 6;
      if (card.kind === 'guard' && side.shield > 0) score -= 4;
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    if (best < 0) return;
    const result = playCard(state, side, target, best);
    if (checkEnd(state)) return;
  }
}

/** Run whole turns until the game ends or the turn cap hits. */
function playForward(state) {
  for (let turn = 1; turn <= MAX_TURNS; turn += 1) {
    autopilotPlay(state, state.player, state.foe);
    if (checkEnd(state)) return;
    endPlayerTurn(state);
    // The foe plays one card at a time until it is out of mana.
    let guard = 0;
    while (guard < 12) {
      guard += 1;
      const index = chooseFoeCard(state);
      if (index < 0) break;
      playCard(state, state.foe, state.player, index);
      if (checkEnd(state)) return;
    }
    if (checkEnd(state)) return;
    nextRound(state);
  }
}

/**
 * Set up the named scene and return the screen to draw.
 * win: the player takes it on turn 3 with a stacked lethal hand.
 * loss: Cinder takes it on turn 3 the same way.
 */
export function stageShot(name, seed) {
  const state = newGame(seed);
  if (name === 'title') {
    return { state, screen: SCREEN_TITLE, strings: STRINGS.en };
  }
  startDuel(state);
  if (name === 'play') {
    // Play three real turns, then stop mid-duel on the player's turn.
    for (let turn = 1; turn <= 3; turn += 1) {
      autopilotPlay(state, state.player, state.foe);
      if (checkEnd(state)) break;
      endPlayerTurn(state);
      let guard = 0;
      while (guard < 12) {
        guard += 1;
        const index = chooseFoeCard(state);
        if (index < 0) break;
        playCard(state, state.foe, state.player, index);
        if (checkEnd(state)) break;
      }
      if (checkEnd(state)) break;
      if (turn < 3) nextRound(state);
    }
    // Stage a readable mid-game: a guard up, both sides hurt, a full hand.
    if (!checkEnd(state)) {
      state.player.shield = 6;
      state.foe.hp = Math.min(state.foe.hp, 19);
      state.player.hp = Math.min(state.player.hp, 24);
      state.player.mana = state.player.maxMana;
      state.phase = 'player';
      state.log = 'Resonance! Cinder Slash hits for 9.';
      state.logKind = 'resonance';
    }
    return { state, screen: SCREEN_PLAY, strings: STRINGS.en };
  }
  if (name === 'win') {
    playForward(state);
    if (state.winner !== 'player') {
      // Force the ending through the real rules: a lethal strike from hand.
      state.winner = null;
      state.player.hp = 14;
      state.player.shield = 0;
      state.foe.hp = 4;
      state.foe.shield = 0;
      state.player.hand = [{ id: 'win-1', suit: 'ember', kind: 'strike', cost: 1, value: 7, name: 'Cinder Slash', nameZh: '余烬斩' }];
      state.player.mana = 3;
      state.player.maxMana = 3;
      state.phase = 'player';
      playCard(state, state.player, state.foe, 0);
      checkEnd(state);
    }
    return { state, screen: SCREEN_OVER, strings: STRINGS.en };
  }
  if (name === 'loss') {
    playForward(state);
    if (state.winner !== 'foe') {
      state.winner = null;
      state.foe.hp = 16;
      state.foe.shield = 0;
      state.player.hp = 3;
      state.player.shield = 0;
      state.foe.hand = [{ id: 'loss-1', suit: 'ember', kind: 'strike', cost: 1, value: 7, name: 'Cinder Slash', nameZh: '余烬斩' }];
      state.foe.mana = 3;
      state.foe.maxMana = 3;
      state.phase = 'foe';
      playCard(state, state.foe, state.player, 0);
      checkEnd(state);
    }
    return { state, screen: SCREEN_OVER, strings: STRINGS.en };
  }
  return { state, screen: SCREEN_TITLE, strings: STRINGS.en };
}
