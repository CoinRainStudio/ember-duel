// Ember Duel — everything the player sees, drawn on one canvas.
// Cards are legible at thumbnail size: big value, suit colour + shape, cost orb.
import { SUITS, TABLE, STRINGS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const CARD_W = 150;
const CARD_H = 210;
const BACK_W = 96;
const BACK_H = 132;

/** Round a rectangle path. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The four suit glyphs: flame, drop, leaf, bolt — shape as well as colour. */
export function drawGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size;
  if (glyph === 'flame') {
    ctx.moveTo(0, -s * 0.55);
    ctx.bezierCurveTo(s * 0.42, -s * 0.2, s * 0.5, s * 0.1, s * 0.34, s * 0.38);
    ctx.bezierCurveTo(s * 0.5, s * 0.52, s * 0.2, s * 0.62, 0, s * 0.5);
    ctx.bezierCurveTo(-s * 0.2, s * 0.62, -s * 0.5, s * 0.52, -s * 0.34, s * 0.38);
    ctx.bezierCurveTo(-s * 0.5, s * 0.1, -s * 0.42, -s * 0.2, 0, -s * 0.55);
  } else if (glyph === 'drop') {
    ctx.moveTo(0, -s * 0.6);
    ctx.bezierCurveTo(s * 0.42, -s * 0.05, s * 0.42, s * 0.45, 0, s * 0.5);
    ctx.bezierCurveTo(-s * 0.42, s * 0.45, -s * 0.42, -s * 0.05, 0, -s * 0.6);
  } else if (glyph === 'leaf') {
    ctx.moveTo(0, -s * 0.55);
    ctx.bezierCurveTo(s * 0.55, -s * 0.3, s * 0.5, s * 0.35, 0, s * 0.55);
    ctx.bezierCurveTo(-s * 0.5, s * 0.35, -s * 0.55, -s * 0.3, 0, -s * 0.55);
  } else {
    ctx.moveTo(s * 0.12, -s * 0.6);
    ctx.lineTo(-s * 0.3, s * 0.08);
    ctx.lineTo(-s * 0.02, s * 0.08);
    ctx.lineTo(-s * 0.12, s * 0.6);
    ctx.lineTo(s * 0.3, -s * 0.08);
    ctx.lineTo(s * 0.02, -s * 0.08);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The face-down back of a card: dark ember with a flame seal. */
export function drawCardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#3a1c12';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e8492f';
  ctx.stroke();
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 7);
  ctx.strokeStyle = 'rgba(232,73,47,0.55)';
  ctx.stroke();
  drawGlyph(ctx, 'flame', x + w / 2, y + h / 2, Math.min(w, h) * 0.42, '#e8492f');
}

/**
 * One face-up card. `hover` lifts it, `dim` greys it when unaffordable.
 * `lang` picks the card name language.
 */
export function drawCard(ctx, card, x, y, w, h, lang, hover, dim) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (hover) ctx.translate(0, -14);
  if (dim) ctx.globalAlpha = 0.45;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#f7f1e3';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  // Suit band across the top.
  ctx.save();
  roundRect(ctx, x, y, w, 44, 12);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, 44);
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.round(w * 0.093)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const name = lang === 'zh' ? card.nameZh : card.name;
  ctx.fillText(name, x + 12, y + 23, w - 58);
  // Cost orb, top right.
  ctx.beginPath();
  ctx.arc(x + w - 24, y + 22, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#1d3557';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold ${Math.round(w * 0.16)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(card.cost), x + w - 24, y + 23);
  // Big glyph in the middle.
  drawGlyph(ctx, suit.glyph, x + w / 2, y + h * 0.42, w * 0.34, suit.color);
  // Big value.
  ctx.fillStyle = '#1d3557';
  ctx.font = `bold ${Math.round(w * 0.34)}px sans-serif`;
  ctx.fillText(String(card.value), x + w / 2, y + h * 0.72);
  // Kind word under the value.
  ctx.fillStyle = '#5a5348';
  ctx.font = `${Math.round(w * 0.09)}px sans-serif`;
  const kindWord = { strike: 'ATTACK', guard: 'GUARD', mend: 'HEAL', spark: 'SPARK' }[card.kind];
  ctx.fillText(kindWord, x + w / 2, y + h * 0.88);
  ctx.restore();
}

/** Where the player's hand sits: a row of cards across the bottom, shrinking to fit between the piles. */
export function handLayout(count) {
  const gap = 12;
  const availX = 120;
  const availW = TABLE.width - availX * 2;
  let w = CARD_W;
  let h = CARD_H;
  if (count > 0 && count * CARD_W + (count - 1) * gap > availW) {
    w = Math.floor((availW - (count - 1) * gap) / count);
    h = Math.floor((w * CARD_H) / CARD_W);
  }
  const total = count * w + (count - 1) * gap;
  const startX = (TABLE.width - total) / 2;
  const y = TABLE.height - h - 26;
  const slots = [];
  for (let i = 0; i < count; i += 1) {
    slots.push({ x: startX + i * (w + gap), y, w, h });
  }
  return slots;
}

/** Where the foe's face-down hand sits: a row across the top. */
export function foeHandLayout(count) {
  const gap = 10;
  const total = count * BACK_W + (count - 1) * gap;
  const startX = (TABLE.width - total) / 2;
  const slots = [];
  for (let i = 0; i < count; i += 1) {
    slots.push({ x: startX + i * (BACK_W + gap), y: 86, w: BACK_W, h: BACK_H });
  }
  return slots;
}

/** An HP bar with a number: label left, bar, "hp / 30" right. */
function drawHpBar(ctx, x, y, w, label, hp, maxHp, shield, color, lang, t) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7f1e3';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(label, x, y + 14);
  ctx.fillStyle = '#2a2118';
  roundRect(ctx, x + 130, y, w - 130, 26, 13);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 132, y + 2, (w - 134) * frac, 22, 11);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${hp} / ${maxHp}`, x + 130 + (w - 130) / 2, y + 14);
  if (shield > 0) {
    ctx.fillStyle = '#7fb3ff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${t.shield} ${shield}`, x + 130, y + 42);
  }
}

/** Mana crystals: label above, a row of orbs below it (filled = current mana). */
function drawMana(ctx, x, y, mana, maxMana, t) {
  ctx.fillStyle = '#f7f1e3';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.mana, x, y);
  for (let i = 0; i < maxMana; i += 1) {
    const cx = x + 12 + i * 24;
    ctx.beginPath();
    ctx.arc(cx, y + 26, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < mana ? '#4cc9f0' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#bdeaff';
    ctx.stroke();
  }
}

/** A small pile: deck or discard, with a count. */
function drawPile(ctx, x, y, label, count, faceDown) {
  roundRect(ctx, x, y, 76, 106, 9);
  ctx.fillStyle = faceDown ? '#3a1c12' : '#4a3a28';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = faceDown ? '#e8492f' : '#c9a86a';
  ctx.stroke();
  if (faceDown) drawGlyph(ctx, 'flame', x + 38, y + 42, 26, '#e8492f');
  ctx.fillStyle = '#f7f1e3';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 38, y + 88);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(count), x + 38, y + 122);
}

/** The felt table, the two HP bars, the turn banner and the log line. */
export function drawTable(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  grad.addColorStop(0, '#241a12');
  grad.addColorStop(0.5, '#3d2a18');
  grad.addColorStop(1, '#241a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  // Felt oval.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(TABLE.width / 2, TABLE.height / 2 + 10, 560, 250, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(46, 90, 52, 0.55)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(201, 168, 106, 0.5)';
  ctx.stroke();
  ctx.restore();

  // Foe bar (top left) and player bar (top right).
  drawHpBar(ctx, 28, 26, 460, t.foe, state.foe.hp, 30, state.foe.shield, '#e8492f', 'en', t);
  drawHpBar(ctx, TABLE.width - 488, 26, 460, t.you, state.player.hp, 30, state.player.shield, '#37a34a', 'en', t);

  // Turn banner in the middle top.
  ctx.fillStyle = '#f7f1e3';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const banner = state.phase === 'player' ? t.yourTurn : state.phase === 'foe' ? t.foeTurn : '';
  if (banner) ctx.fillText(`${t.turn} ${state.turn} · ${banner}`, TABLE.width / 2, 40);

  // Log line under the foe's hand.
  if (state.log) {
    ctx.font = '20px sans-serif';
    ctx.fillStyle = state.logKind === 'resonance' ? '#ffd166' : '#e8dcc3';
    ctx.fillText(state.log, TABLE.width / 2, 246);
  }
}

/** The END TURN button, middle right, clear of the hand. Returns its rectangle. */
export function endTurnButton(ctx, state, t) {
  const rect = { x: TABLE.width - 218, y: 300, w: 190, h: 56 };
  const enabled = state.phase === 'player';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fillStyle = enabled ? '#e8492f' : '#5a5348';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.endTurn, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  return rect;
}

/** The flying card animation: from hand to the centre of the table. */
export function drawFlyingCard(ctx, anim, lang) {
  if (!anim) return;
  const p = anim.progress;
  const x = anim.fromX + (TABLE.width / 2 - CARD_W / 2 - anim.fromX) * p;
  const y = anim.fromY + (330 - anim.fromY) * p;
  const scale = 1 + 0.15 * Math.sin(p * Math.PI);
  ctx.save();
  ctx.translate(x + CARD_W / 2, y + CARD_H / 2);
  ctx.scale(scale, scale);
  ctx.translate(-CARD_W / 2, -CARD_H / 2);
  drawCard(ctx, anim.card, 0, 0, CARD_W, CARD_H, lang, false, false);
  ctx.restore();
}

/** Floating combat numbers. */
function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(floater.text, floater.x, floater.y - (1 - floater.life) * 46);
  }
  ctx.globalAlpha = 1;
}

/** The live table: foe hand, player hand, mana, piles, button, floaters. */
export function drawPlay(ctx, state, lang, t, hoverIndex, anim) {
  const strings = t;
  drawTable(ctx, state, strings);
  // Foe's face-down hand.
  for (const slot of foeHandLayout(state.foe.hand.length)) {
    drawCardBack(ctx, slot.x, slot.y, slot.w, slot.h);
  }
  // Player's hand (hidden once the duel is over).
  if (state.phase !== 'over') {
    const slots = handLayout(state.player.hand.length);
    state.player.hand.forEach((card, i) => {
      const slot = slots[i];
      const affordable = card.cost <= state.player.mana && state.phase === 'player';
      drawCard(ctx, card, slot.x, slot.y, slot.w, slot.h, lang, hoverIndex === i, !affordable);
    });
  }
  // Mana under the player's HP bar; deck and discard piles at the sides.
  drawMana(ctx, TABLE.width - 218, 66, state.player.mana, state.player.maxMana, strings);
  drawPile(ctx, 28, TABLE.height - 230, strings.deck, state.player.deck.length, true);
  drawPile(ctx, TABLE.width - 104, TABLE.height - 230, strings.discard, state.player.discard.length, false);
  // Language hint, bottom left.
  ctx.fillStyle = 'rgba(247,241,227,0.65)';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(strings.langHint, 28, TABLE.height - 14);
  if (state.phase !== 'over') endTurnButton(ctx, state, strings);
  drawFlyingCard(ctx, anim, lang);
  drawFloaters(ctx, state);
}

/** Title screen: fanned sample cards, big title, how-to panel. */
export function drawTitle(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  grad.addColorStop(0, '#1c0f08');
  grad.addColorStop(1, '#3d2a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  // Embers drifting up.
  ctx.fillStyle = 'rgba(232, 120, 60, 0.5)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173) % TABLE.width;
    const y = (i * 97) % TABLE.height;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  // Fanned sample cards behind the title.
  const samples = [
    { id: 's1', suit: 'ember', kind: 'strike', cost: 2, value: 7, name: 'Cinder Slash', nameZh: '余烬斩' },
    { id: 's2', suit: 'tide', kind: 'guard', cost: 2, value: 8, name: 'Deep Bulwark', nameZh: '深海垒' },
    { id: 's3', suit: 'bolt', kind: 'spark', cost: 2, value: 6, name: 'Storm Lash', nameZh: '风暴鞭' },
    { id: 's4', suit: 'leaf', kind: 'mend', cost: 2, value: 9, name: 'Grove Renewal', nameZh: '林地复苏' },
  ];
  ctx.save();
  ctx.globalAlpha = 0.9;
  samples.forEach((card, i) => {
    ctx.save();
    ctx.translate(300 + i * 190, 150);
    ctx.rotate((i - 1.5) * 0.12);
    drawCard(ctx, card, -75, -105, 150, 210, 'en', false, false);
    ctx.restore();
  });
  ctx.restore();
  // Title.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 92px sans-serif';
  ctx.shadowColor = '#e8492f';
  ctx.shadowBlur = 34;
  ctx.fillText(t.title, TABLE.width / 2, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f7f1e3';
  ctx.font = '28px sans-serif';
  ctx.fillText(t.subtitle, TABLE.width / 2, 396);
  // How-to panel.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, TABLE.width / 2 - 330, 436, 660, 168, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(t.howTo, TABLE.width / 2, 462);
  ctx.fillStyle = '#f7f1e3';
  ctx.font = '18px sans-serif';
  t.howToLines.forEach((line, i) => {
    ctx.fillText(line, TABLE.width / 2, 492 + i * 26);
  });
  // Start hint, pulsing.
  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(t.start, TABLE.width / 2, 648);
  ctx.globalAlpha = 1;
}

/** Win / loss screen over the table, with the duel's stats. */
export function drawOver(ctx, state, t) {
  ctx.fillStyle = 'rgba(10, 6, 4, 0.72)';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);
  const won = state.winner === 'player';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = won ? '#ffd166' : '#e8492f';
  ctx.font = 'bold 110px sans-serif';
  ctx.shadowColor = won ? '#ffd166' : '#e8492f';
  ctx.shadowBlur = 40;
  ctx.fillText(won ? t.victory : t.defeat, TABLE.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f7f1e3';
  ctx.font = '30px sans-serif';
  ctx.fillText(won ? t.victorySub : t.defeatSub, TABLE.width / 2, 340);
  // Stats.
  ctx.font = '24px sans-serif';
  const stats = [
    `${t.turns}: ${state.stats.turns}`,
    `${t.cardsPlayed}: ${state.stats.cardsPlayed}`,
    `${t.damageDealt}: ${state.stats.damageDealt}`,
  ];
  ctx.fillText(stats.join('   ·   '), TABLE.width / 2, 410);
  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(t.playAgain, TABLE.width / 2, 500);
  ctx.globalAlpha = 1;
}
