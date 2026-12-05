// Small synthesized sounds, made with WebAudio so the game ships no audio
// files and loads nothing. Everything waits for the first user gesture.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, seconds, type, gainValue, slideTo) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function playScanPing() {
  tone(880, 0.35, 'sine', 0.08, 1320);
}

export function playDiscovery() {
  tone(523, 0.22, 'sine', 0.1);
  setTimeout(() => tone(784, 0.3, 'sine', 0.1), 110);
  setTimeout(() => tone(1046, 0.45, 'sine', 0.09), 230);
}

export function playThud() {
  tone(90, 0.25, 'triangle', 0.16, 48);
}

export function playClick() {
  tone(660, 0.07, 'sine', 0.05);
}

export function playWin() {
  [523, 659, 784, 1046].forEach((freq, index) => {
    setTimeout(() => tone(freq, 0.5, 'sine', 0.1), index * 160);
  });
}
