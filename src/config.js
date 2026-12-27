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
  sparklePoints: 34,
  heartFloaters: 26,
};

export const TIMINGS = {
  cooldownMs: 1200,
  sixToSevenMs: 3200,
  sevenToUnlockMs: 6400,
  unlockToPartyMs: 9600,
  partyToWaitMs: 16200,
  waitToAskHeartMs: 19200,
  loveToBouquetPromptMs: 6000,   // Prompt bouquet 6s after love scene
  bouquetToKissPromptMs: 4200,   // Prompt blow-a-kiss ~4.2s after bouquet blooms
  heartHoldMs: 280,              // Snappy near-instant heart hold
  fistHoldMs: 320,               // Snappy loose-fist bloom hold
  holdMs: 300,
};

export const SCENES = {
  BOOT: 'boot',
  SIX_SEVEN: 'six_seven',
  SHOW_SIX: 'show_six',
  SHOW_SEVEN: 'show_seven',
  UNLOCK: 'unlock',
  PARTY: 'party',
  WAIT: 'wait',
  ASK_HEART: 'ask_heart',
  LOVE: 'love',
  ASK_BOUQUET: 'ask_bouquet',
  BOUQUET: 'bouquet',
  ASK_KISS: 'ask_kiss',
  KISS: 'kiss',
};
