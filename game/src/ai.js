// Ember Duel — Cinder, the AI opponent: a readable, greedy player.
// It looks for lethal first, then chains same-suit cards for resonance, then plays
// its biggest affordable card. Its choices are visible on the table as it plays.
import { RULES } from './config.js';

/**
 * Pick the foe's next card to play, or -1 to end its turn.
 * Returns a hand index. `state` is the live game state.
 */
export function chooseFoeCard(state) {
  const foe = state.foe;
  const player = state.player;
  const affordable = foe.hand
    .map((card, index) => ({ card, index }))
    .filter((entry) => entry.card.cost <= foe.mana);
  if (affordable.length === 0) return -1;

  // 1. Lethal: a strike or spark that ends the player now.
  for (const entry of affordable) {
    if (entry.card.kind === 'strike' || entry.card.kind === 'spark') {
      const bonus = foe.lastSuit === entry.card.suit ? RULES.resonanceBonus : 0;
      const damage = entry.card.value + bonus;
      const through = Math.max(0, damage - player.shield);
      if (through >= player.hp) return entry.index;
    }
  }

  // 2. Resonance: continue the suit it just played for +2.
  if (foe.lastSuit !== null) {
    const same = affordable.filter((entry) => entry.card.suit === foe.lastSuit);
    if (same.length > 0) {
      same.sort((a, b) => b.card.value - a.card.value);
      return same[0].index;
    }
  }

  // 3. Hurt when the player is low, heal when it is low, guard when exposed.
  const hurt = affordable
    .filter((entry) => entry.card.kind === 'strike' || entry.card.kind === 'spark')
    .sort((a, b) => b.card.value - a.card.value);
  const mend = affordable
    .filter((entry) => entry.card.kind === 'mend')
    .sort((a, b) => b.card.value - a.card.value);
  const guard = affordable
    .filter((entry) => entry.card.kind === 'guard')
    .sort((a, b) => b.card.value - a.card.value);

  if (foe.hp <= 12 && mend.length > 0 && foe.mana >= mend[0].card.cost + 1) return mend[0].index;
  if (foe.shield === 0 && player.hp > 10 && guard.length > 0 && hurt.length === 0) {
    return guard[0].index;
  }
  if (hurt.length > 0) {
    // Spend big while it can, but keep 1 mana back when a bigger card may come.
    const best = hurt[0];
    if (foe.mana - best.card.cost >= 0) return best.index;
  }
  if (guard.length > 0) return guard[0].index;
  if (mend.length > 0 && foe.hp < 30) return mend[0].index;
  return affordable[0].index;
}

/** Should the foe keep playing? It stops when nothing affordable remains. */
export function foeHasPlay(state) {
  return state.foe.hand.some((card) => card.cost <= state.foe.mana);
}
