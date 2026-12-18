// Ember Duel — game state: decks, hands, turns, card resolution and the win/loss rules.
// Pure rules, no drawing: render.js draws whatever this holds.
import { CARD_POOL, RULES } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAYER = 'player';
export const PHASE_FOE = 'foe';
export const PHASE_OVER = 'over';

/** A tiny seeded RNG so screenshot scenes are the same every run. */
export function makeRng(seed) {
  let s = seed >>> 0;
  if (s === 0) s = 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296);
  };
}

/** Fisher-Yates shuffle of a fresh copy of the card pool. */
export function buildDeck(rng) {
  const deck = CARD_POOL.map((card) => ({ ...card, uid: 0 }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  deck.forEach((card, index) => { card.uid = index + 1; });
  return deck;
}

function freshSide(rng) {
  return {
    hp: 30,
    shield: 0,
    mana: 0,
    maxMana: 0,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    lastSuit: null,
  };
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: PHASE_TITLE,
    turn: 1,
    player: freshSide(rng),
    foe: freshSide(rng),
    log: '',
    logKind: '',
    winner: null,
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0 },
    floaters: [],
    lastPlayed: null,
  };
  return state;
}

/** Draw `count` cards, reshuffling the discard pile when the deck runs out. */
export function drawCards(side, count) {
  for (let i = 0; i < count; i += 1) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = side.discard;
      side.discard = [];
      for (let j = side.deck.length - 1; j > 0; j -= 1) {
        const k = Math.floor(Math.random() * (j + 1));
        const tmp = side.deck[j];
        side.deck[j] = side.deck[k];
        side.deck[k] = tmp;
      }
    }
    if (side.hand.length >= RULES.maxHand) {
      side.discard.push(side.deck.pop());
    } else {
      side.hand.push(side.deck.pop());
    }
  }
}

export function startDuel(state) {
  state.phase = PHASE_PLAYER;
  state.turn = 1;
  state.stats = { turns: 0, cardsPlayed: 0, damageDealt: 0 };
  state.winner = null;
  state.floaters = [];
  drawCards(state.player, RULES.startHand);
  drawCards(state.foe, RULES.startHand);
  beginPlayerTurn(state);
}

/** Refresh mana for the player's turn and draw up. Shield fades at the new turn. */
export function beginPlayerTurn(state) {
  const player = state.player;
  player.maxMana = Math.min(state.turn, RULES.maxMana);
  player.mana = player.maxMana;
  player.shield = 0;
  player.lastSuit = null;
  if (state.turn > 1) drawCards(player, RULES.drawPerTurn);
  state.phase = PHASE_PLAYER;
  state.stats.turns = state.turn;
}

/** Deal `amount` damage to `side`, shield soaking first. Returns damage that got through. */
export function dealDamage(state, side, amount) {
  const soaked = Math.min(side.shield, amount);
  side.shield -= soaked;
  const through = amount - soaked;
  side.hp = Math.max(0, side.hp - through);
  return through;
}

/**
 * Play one card from `side`'s hand against `target`.
 * Same-suit as the previous card this turn RESONATES: +2 power.
 * A resonating Bolt card also draws a card. Returns a description of what happened.
 */
export function playCard(state, side, target, handIndex) {
  const card = side.hand[handIndex];
  if (!card || card.cost > side.mana) return null;
  const resonates = side.lastSuit !== null && side.lastSuit === card.suit;
  const bonus = resonates ? RULES.resonanceBonus : 0;
  side.mana -= card.cost;
  side.hand.splice(handIndex, 1);
  side.discard.push(card);
  side.lastSuit = card.suit;
  state.stats.cardsPlayed += 1;

  let text = '';
  let amount = card.value + bonus;
  if (card.kind === 'strike' || card.kind === 'spark') {
    const through = dealDamage(state, target, amount);
    if (side === state.player) state.stats.damageDealt += through;
    text = `-${through}`;
    if (card.kind === 'spark' && resonates) {
      drawCards(side, 1);
      text += ' · +1';
    }
  } else if (card.kind === 'guard') {
    side.shield = Math.min(RULES.maxShield, side.shield + amount);
    text = `+${amount}`;
  } else if (card.kind === 'mend') {
    side.hp = Math.min(RULES.startHp, side.hp + amount);
    text = `+${amount}`;
  }
  state.lastPlayed = { card, resonates, side: side === state.player ? 'player' : 'foe' };
  return { card, resonates, text, amount };
}

/** True when either side has hit 0 HP; records the winner. */
export function checkEnd(state) {
  if (state.foe.hp <= 0) {
    state.winner = 'player';
    state.phase = PHASE_OVER;
    return true;
  }
  if (state.player.hp <= 0) {
    state.winner = 'foe';
    state.phase = PHASE_OVER;
    return true;
  }
  return false;
}

/** End the player's turn: hand the table to the foe. */
export function endPlayerTurn(state) {
  if (state.phase !== PHASE_PLAYER) return;
  state.phase = PHASE_FOE;
  const foe = state.foe;
  foe.maxMana = Math.min(state.turn, RULES.maxMana);
  foe.mana = foe.maxMana;
  foe.shield = 0;
  foe.lastSuit = null;
  drawCards(foe, RULES.drawPerTurn);
}

/** Start the next round: turn counter up, back to the player. */
export function nextRound(state) {
  state.turn += 1;
  beginPlayerTurn(state);
}

/** Add a floating combat number over a side of the table. */
export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

export function stepFloaters(state, dt) {
  for (const floater of state.floaters) floater.life -= dt / 1.1;
  state.floaters = state.floaters.filter((f) => f.life > 0);
}
