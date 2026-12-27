import './style.css';
import { SCENES, TIMINGS } from './config.js';
import { createAudioEngine } from './audio.js';
import { createHandTracker } from './tracking/handTracker.js';
import {
  createSixSevenDetector,
  createTwoHandHeartDetector,
  createLooseFistDetector,
  createBlowKissDetector,
} from './gestures/index.js';
import { createSkeletonRenderer } from './render/skeleton.js';
import { createFxCanvas } from './render/fxCanvas.js';
import { createCatMascot } from './render/catMascot.js';
import { drawHeart3D } from './render/heart3d.js';
import { createSceneManager } from './scenes/sceneManager.js';

const $ = (id) => document.getElementById(id);

const video = $('video');
const handsCanvas = $('hands-canvas');
const handsCtx = handsCanvas.getContext('2d');
const fxCanvas = $('fx-canvas');
const catCanvas = $('cat-canvas');
const camWindow = $('cam-window');
const camStatus = $('cam-status');
const camStatusTitle = $('cam-status-title');
const camStatusMsg = $('cam-status-msg');
const loaderTrack = $('loader-track');
const camRec = $('cam-rec');
const camBtn = $('cam-btn');
const sndBtn = $('snd-btn');
const restartBtn = $('restart-btn');

const audio = createAudioEngine();
const fx = createFxCanvas(fxCanvas);
const skeleton = createSkeletonRenderer();
const cat = createCatMascot(catCanvas, camWindow);

const detectors = {
  sixSeven: createSixSevenDetector(),
  heart: createTwoHandHeartDetector(TIMINGS.heartHoldMs),
  fist: createLooseFistDetector(TIMINGS.fistHoldMs),
  kiss: createBlowKissDetector(),
};

let stream = null;
let latestHands = [];
let latestGestureState = null;
let cooldownUntil = 0;
let lastSwapAudio = 0;

function showCamOverlay(title, msg, { loading = false, error = false } = {}) {
  camStatus.classList.remove('hidden');
  camStatus.classList.toggle('is-error', error);
  camStatusTitle.textContent = title;
  camStatusMsg.textContent = msg;
  loaderTrack.hidden = !loading;
}

function hideCamOverlay() {
  camStatus.classList.add('hidden');
  camStatus.classList.remove('is-error');
  loaderTrack.hidden = true;
}

function formatCameraError(err) {
  if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    return {
      title: 'needs https or localhost',
      msg: 'Browsers only allow webcam access on https:// or http://localhost.',
    };
  }
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      title: 'camera blocked',
      msg: 'Click the lock/camera icon in your address bar, allow the webcam, then hit Cam: on.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      title: 'no webcam found',
      msg: 'Plug in or enable a camera, then press Cam: on to try again.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      title: 'camera busy',
      msg: 'Another app (Zoom, Meet, OBS?) is using your webcam. Close it and retry.',
    };
  }
  if (name === 'OverconstrainedError') {
    return {
      title: 'camera mode mismatch',
      msg: 'Could not open the requested resolution. Try reloading or using a different camera.',
    };
  }
  return {
    title: 'couldn’t start tracker',
    msg: err?.message || 'Check your connection for the first model download, then retry.',
  };
}

const scenes = createSceneManager({
  sceneSlot: $('scene-slot'),
  meterIcon: $('meter-icon'),
  hintText: $('hint-text'),
  meterFill: $('meter-fill'),
  meterPct: $('meter-pct'),
  meterWrap: $('meter-bar-wrap'),
  audio,
  fx,
  cat,
  skeleton,
  hasCamera: () => Boolean(stream),
  onStartCamera: startExperience,
  onSceneChange: (next) => {
    latestGestureState = null;
    if (next === SCENES.SIX_SEVEN) detectors.sixSeven.reset();
    if (next === SCENES.ASK_HEART) detectors.heart.reset();
    if (next === SCENES.ASK_BOUQUET) detectors.fist.reset();
    if (next === SCENES.ASK_KISS) detectors.kiss.reset();
  },
});

const tracker = createHandTracker({
  onStatus(msg) {
    showCamOverlay('getting ready...', msg, { loading: true });
  },
  onReady() {},
  onDelegate() {},
  onError(msg) {
    showCamOverlay('oops, couldn’t start', msg, { error: true });
  },
  onResults(msg) {
    latestHands = msg.landmarks || [];
    const now = performance.now();
    const aspect =
      video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 4 / 3;
    const sc = scenes.getScene();

    if (now < cooldownUntil) return;

    if (sc === SCENES.SIX_SEVEN) {
      const res = detectors.sixSeven.update(latestHands, now, aspect);
      latestGestureState = res;
      scenes.setMeter(res.score, res.hint, 'six_seven');
      scenes.updateBouncePills(res.meta);
      if (res.meta.justSwapped && now - lastSwapAudio > 260) {
        lastSwapAudio = now;
        audio.bounceTick(res.meta.phase);
      }
      if (res.triggered) {
        cooldownUntil = now + TIMINGS.cooldownMs;
        scenes.runTransitionSequence();
      }
    } else if (sc === SCENES.ASK_HEART) {
      const res = detectors.heart.update(latestHands, now, aspect);
      latestGestureState = res;
      scenes.setMeter(res.score, res.hint, 'heart');
      if (res.meta.forming && Math.random() < 0.08) audio.catPurr();
      if (res.triggered) {
        cooldownUntil = now + TIMINGS.cooldownMs;
        scenes.enterLove();
      }
    } else if (sc === SCENES.ASK_BOUQUET) {
      const res = detectors.fist.update(latestHands, now, aspect);
      latestGestureState = res;
      scenes.setMeter(res.score, res.hint, 'fist');
      if (res.triggered) {
        cooldownUntil = now + 500;
        scenes.enterBouquet();
      }
    } else if (sc === SCENES.BOUQUET) {
      const res = detectors.fist.update(latestHands, now, aspect);
      latestGestureState = res;
    } else if (sc === SCENES.ASK_KISS) {
      const res = detectors.kiss.update(latestHands, now, aspect);
      latestGestureState = res;
      scenes.setMeter(res.score, res.hint, 'kiss');
      if (res.triggered) {
        cooldownUntil = now + 900;
        scenes.enterKiss(res.meta.origin);
      }
    }
  },
});

async function openCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Webcam API is unavailable in this browser or context.');
  }
  const constraints = {
    video: {
      facingMode: 'user',
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 30, max: 30 },
    },
    audio: false,
  };
  stream = await navigator.mediaDevices.getUserMedia(constraints);
  video.srcObject = stream;
  await video.play();
  camBtn.textContent = 'Cam: on';
  camRec.textContent = 'live';
  camRec.classList.add('live');
  syncHandsCanvasSize();
  hideCamOverlay();
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  video.srcObject = null;
  latestHands = [];
  latestGestureState = null;
  tracker.resetTiming();
  skeleton.reset();
  handsCtx.clearRect(0, 0, handsCanvas.width, handsCanvas.height);
  camBtn.textContent = 'Cam: off';
  camRec.textContent = 'off';
  camRec.classList.remove('live');
  showCamOverlay('camera paused', 'hit “Cam: on” anytime to jump back in.');
}

async function startExperience() {
  audio.unlock();
  try {
    // Load the hand tracking model ONCE in the Web Worker (GPU with CPU fallback)
    if (!tracker.isLoaded()) {
      showCamOverlay('getting ready...', 'just a sec, warming up the camera magic...', {
        loading: true,
      });
      await tracker.loadOnce();
    }
    if (!stream) {
      showCamOverlay('waiting for camera...', 'tap “Allow” so we can see your hands', { loading: true });
      await openCamera();
    }
    if (scenes.getScene() === SCENES.BOOT) {
      scenes.enterSixSeven();
    }
  } catch (err) {
    console.error('[67.exe] startup error:', err);
    const nice = formatCameraError(err);
    showCamOverlay(nice.title, nice.msg, { error: true });
    scenes.setMeter(0, nice.msg, '');
  }
}

function syncHandsCanvasSize() {
  const rect = video.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (handsCanvas.width !== w || handsCanvas.height !== h) {
    handsCanvas.width = w;
    handsCanvas.height = h;
  }
  handsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handleResize() {
  fx.resize();
  syncHandsCanvasSize();
  cat.resize();
}

window.addEventListener('resize', handleResize);

camBtn.addEventListener('click', async () => {
  audio.unlock();
  if (stream) {
    stopCamera();
    scenes.setMeter(0, 'Camera is off — press "Cam: on" to resume gestures.', '');
  } else {
    await startExperience();
  }
});

sndBtn.addEventListener('click', () => {
  const on = audio.toggle();
  sndBtn.textContent = on ? 'Sound: on' : 'Sound: off';
});

restartBtn.addEventListener('click', () => {
  audio.unlock();
  cooldownUntil = 0;
  latestGestureState = null;
  detectors.sixSeven.reset();
  detectors.heart.reset();
  detectors.fist.reset();
  detectors.kiss.reset();
  skeleton.reset();
  fx.clear();
  if (stream) scenes.enterSixSeven();
  else scenes.enterBoot();
});

// 60fps main render loop — tracking runs separately in Web Worker at ~20Hz!
function frame(now) {
  requestAnimationFrame(frame);
  const timeSec = now / 1000;
  const sc = scenes.getScene();

  // Send downscaled frames to worker at ~20Hz when camera is live
  if (stream) {
    tracker.maybeProcessFrame(video, now);
  }

  // Draw hand skeleton, trails, heart links, bouquet & flower sparkles at 60fps
  const vpRect = handsCanvas.getBoundingClientRect();
  if (vpRect.width > 0 && vpRect.height > 0) {
    skeleton.render(
      handsCtx,
      vpRect.width,
      vpRect.height,
      video.videoWidth || 640,
      video.videoHeight || 480,
      stream ? latestHands : [],
      sc,
      latestGestureState,
      timeSec
    );
  }

  // Animated cat around the outer camera frame border
  const handFocus = stream ? skeleton.getMirroredHandFocus() : null;
  const bouquetPx = skeleton.getBouquetAnchor();
  const bouquetNorm =
    bouquetPx && vpRect.width > 0 ? { x: bouquetPx.x / vpRect.width, y: bouquetPx.y / vpRect.height } : null;
  cat.render(sc, latestGestureState, handFocus, bouquetNorm, timeSec);

  // Full-viewport capped FX canvas (stars, fireworks, confetti, floating hearts)
  fx.render(sc, timeSec, () => audio.fireworkPop());

  // 3D rotating heart canvas on LOVE scene
  const h3d = scenes.getHeart3DTarget();
  if (h3d) {
    drawHeart3D(h3d.ctx, h3d.canvas.width, h3d.canvas.height, timeSec);
  }
}

// Kick off
scenes.enterBoot();
handleResize();
requestAnimationFrame(frame);
