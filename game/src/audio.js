// Ember Duel — tiny synthesized sounds: no audio files, just an oscillator.
// Every effect is a short blip so the game stays silent until the player interacts.
let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (context === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Play one note: frequency in Hz, length in seconds, waveform and gain. */
export function blip(freq, seconds, type, gainValue) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function soundPlay() {
  blip(520, 0.09, 'triangle', 0.09);
  setTimeout(() => blip(780, 0.12, 'triangle', 0.07), 60);
}

export function soundHurt() {
  blip(180, 0.16, 'sawtooth', 0.06);
}

export function soundHeal() {
  blip(660, 0.12, 'sine', 0.07);
  setTimeout(() => blip(880, 0.14, 'sine', 0.06), 80);
}

export function soundTurn() {
  blip(440, 0.08, 'triangle', 0.06);
}

export function soundWin() {
  [523, 659, 784, 1047].forEach((freq, i) => {
    setTimeout(() => blip(freq, 0.22, 'triangle', 0.09), i * 110);
  });
}

export function soundLose() {
  [392, 330, 262, 196].forEach((freq, i) => {
    setTimeout(() => blip(freq, 0.24, 'sawtooth', 0.05), i * 130);
  });
}
