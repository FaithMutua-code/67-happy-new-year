export const PALETTE = {
  navy: '#0c1029',
  navyDeep: '#080b1d',
  navyPanel: '#151b40',
  cream: '#fff7e8',
  ink: '#0d1026',
  blue: '#4f86ff',
  blueBright: '#79a8ff',
  lavender: '#c5a8ff',
  pink: '#ff8fd0',
  pinkHot: '#ff5cad',
  gold: '#ffd45c',
  goldDeep: '#c98817',
  green: '#6dffa8', // Terminal text ONLY
  coral: '#ff7b89',
  mint: '#88f0d4',
};

export const TRACKING = {
  targetHz: 20,          // ~20 hand tracking detections per second in Web Worker
  frameWidth: 320,       // Downscaled width sent to worker
  frameHeight: 240,      // Downscaled height (adjusted dynamically to camera aspect)
  maxHands: 2,
  modelCdn: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  wasmCdn: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm',
};

export const CAPS = {
  fxParticles: 240,      // Hard cap on background FX particles for steady 60fps
  trailPointsPerHand: 18,
  heartFloaters: 26,
};

export const SENDER_NAME = 'faith';

export const TIMINGS = {
  cooldownMs: 650,
  sixToSevenMs: 2200,
  sevenToUnlockMs: 4300,
  unlockToCountdownMs: 6400,
  countdownStepMs: 780,          // crisp 3... 2... 1... right into 00:00:00
  partyDurationMs: 4800,
  waitDurationMs: 2100,
  heartHoldMs: 200,              // Snappy heart trigger
  holdMs: 200,
};

export const SCENES = {
  BOOT: 'boot',
  SIX_SEVEN: 'six_seven',
  SHOW_SIX: 'show_six',
  SHOW_SEVEN: 'show_seven',
  UNLOCK: 'unlock',
  COUNTDOWN: 'countdown',
  PARTY: 'party',
  WAIT: 'wait',
  ASK_HEART: 'ask_heart',
  LOVE: 'love',
};
