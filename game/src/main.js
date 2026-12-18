// Ember Duel — bootstrap: the loop, the foe's timed turn, animations and ?shot= scenes.
// Open game/index.html in a desktop browser and play: mouse or keys 1-5, Space ends a turn.
import { RULES, STRINGS, TABLE } from './config.js';
import { chooseFoeCard } from './ai.js';
import { bindInput } from './input.js';
import { drawOver, drawPlay, drawTitle, handLayout } from './render.js';
import { stageShot } from './shots.js';
import {
  addFloater,
  checkEnd,
  endPlayerTurn,
  newGame,
  nextRound,
  playCard,
  startDuel,
  stepFloaters,
} from './state.js';
import { soundHurt, soundLose, soundPlay, soundTurn, soundWin } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261218');

let lang = 'en';
let state = newGame(seed);
let hoverIndex = -1;
let flying = null;
let foeTimer = null;

function strings() {
  return STRINGS[lang];
}

/** Fit the 1280x720 table into the window, keeping its aspect. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / TABLE.width, window.innerHeight / TABLE.height);
  canvas.width = TABLE.width;
  canvas.height = TABLE.height;
  canvas.style.width = `${Math.floor(TABLE.width * scale)}px`;
  canvas.style.height = `${Math.floor(TABLE.height * scale)}px`;
}

function setStatus(text) {
  status.textContent = text;
}

/** Announce a played card in the log line and as a floating number. */
function announcePlay(result, side) {
  if (!result) return;
  const { card } = result;
  const name = lang === 'zh' ? card.nameZh : card.name;
  const who = side === 'player' ? strings().you : strings().foe;
  state.log = result.resonates
    ? `${who}: ${name} — ${strings().resonance} ${result.text}`
    : `${who}: ${name} ${result.text}`;
  state.logKind = result.resonates ? 'resonance' : '';
  const targetX = side === 'player' ? TABLE.width / 2 : TABLE.width / 2;
  const targetY = side === 'player' ? 120 : TABLE.height - 260;
  const color = card.kind === 'mend' ? '#37a34a' : card.kind === 'guard' ? '#7fb3ff' : '#ff6b4a';
  if (card.kind === 'strike' || card.kind === 'spark') {
    addFloater(state, targetX, targetY, result.text, color);
    soundHurt();
  } else {
    addFloater(state, targetX, targetY, result.text, color);
    soundPlay();
  }
}

/** Play one of the player's cards with the fly-to-centre animation. */
function onPlayCard(index) {
  if (state.phase !== 'player') return;
  const card = state.player.hand[index];
  if (!card || card.cost > state.player.mana) return;
  const slots = handSlots();
  flying = { card, fromX: slots[index].x, fromY: slots[index].y, progress: 0 };
  const result = playCard(state, state.player, state.foe, index);
  soundPlay();
  announcePlay(result, 'player');
  if (checkEnd(state)) {
    endDuel();
    return;
  }
  setStatus(`${strings().yourTurn}: ${state.player.hp} HP, ${state.player.mana} mana`);
}

/** The foe plays one card every beat until it runs out of mana, then the round turns. */
function driveFoeTurn() {
  if (state.phase !== 'foe') return;
  const index = chooseFoeCard(state);
  if (index < 0) {
    nextRound(state);
    soundTurn();
    state.log = '';
    return;
  }
  const result = playCard(state, state.foe, state.player, index);
  announcePlay(result, 'foe');
  if (checkEnd(state)) {
    endDuel();
    return;
  }
  foeTimer = window.setTimeout(driveFoeTurn, RULES.aiThinkMs);
}

function onEndTurn() {
  if (state.phase !== 'player') return;
  endPlayerTurn(state);
  state.log = '';
  foeTimer = window.setTimeout(driveFoeTurn, RULES.aiThinkMs);
}

function endDuel() {
  if (state.winner === 'player') soundWin();
  else soundLose();
  setStatus(state.winner === 'player' ? strings().victory : strings().defeat);
}

function onStart() {
  startDuel(state);
  soundTurn();
  setStatus(strings().yourTurn);
}

function onRestart() {
  window.clearTimeout(foeTimer);
  state = newGame((seed + Date.now()) % 2147483647);
  flying = null;
  startDuel(state);
  setStatus(strings().yourTurn);
}

function handSlots() {
  return handLayout(state.player.hand.length);
}

const getHover = bindInput(canvas, ctx, () => state, strings, {
  onPlayCard,
  onEndTurn,
  onStart,
  onRestart,
  onToggleLang: () => {
    lang = lang === 'en' ? 'zh' : 'en';
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  },
  onToggleMute: () => {},
});

function draw() {
  ctx.clearRect(0, 0, TABLE.width, TABLE.height);
  if (state.phase === 'title') {
    drawTitle(ctx, strings());
  } else {
    drawPlay(ctx, state, lang, strings(), hoverIndex, flying);
    if (state.phase === 'over') drawOver(ctx, state, strings());
  }
}

function frame(now) {
  hoverIndex = getHover();
  if (flying) {
    flying.progress = Math.min(1, flying.progress + 0.06);
    if (flying.progress >= 1) flying = null;
  }
  stepFloaters(state, 1 / 60);
  draw();
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shotName) {
  // Screenshot mode: stage the named scene and draw it once, still.
  const staged = stageShot(shotName, seed);
  state = staged.state;
  lang = 'en';
  draw();
} else {
  setStatus(strings().start);
  requestAnimationFrame(frame);
}
