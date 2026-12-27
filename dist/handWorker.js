/* Classic Web Worker for MediaPipe HandLandmarker.
 * Runs off the main UI thread on downscaled frames (~20Hz).
 * Tries GPU delegate first, cleanly falls back to CPU if unavailable.
 */

'use strict';

let handLandmarker = null;
let visionFiles = null;
let activeDelegate = null;
let modelUrl = '';
let maxHands = 2;
let lastTimestamp = -1;
let busy = false;
let initPromise = null;

function ensureLibrary() {
  if (!self.exports || !self.exports.HandLandmarker) {
    self.exports = {};
    self.module = { exports: self.exports };
    importScripts('/mediapipe/vision_bundle.js');
  }
  return self.exports;
}

async function createWithDelegate(delegate) {
  const { HandLandmarker } = ensureLibrary();
  const lm = await HandLandmarker.createFromOptions(visionFiles, {
    baseOptions: {
      modelAssetPath: modelUrl,
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: maxHands,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.45,
    minTrackingConfidence: 0.45,
  });
  return lm;
}

async function initModel(config) {
  if (handLandmarker) {
    self.postMessage({ type: 'ready', delegate: activeDelegate, cached: true });
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    modelUrl = config.modelUrl;
    maxHands = config.maxHands || 2;
    const wasmPath = config.wasmPath || '/wasm';

    self.postMessage({ type: 'status', message: 'Loading hand tracking runtime...' });
    const { FilesetResolver } = ensureLibrary();
    visionFiles = await FilesetResolver.forVisionTasks(wasmPath);

    self.postMessage({ type: 'status', message: 'Loading hand model (GPU)...' });
    try {
      handLandmarker = await createWithDelegate('GPU');
      activeDelegate = 'GPU';
    } catch (gpuErr) {
      self.postMessage({
        type: 'status',
        message: 'GPU unavailable — switching to CPU fallback...',
      });
      console.warn('[handWorker] GPU delegate failed, falling back to CPU:', gpuErr);
      handLandmarker = await createWithDelegate('CPU');
      activeDelegate = 'CPU';
    }

    self.postMessage({ type: 'ready', delegate: activeDelegate, cached: false });
  })().catch((err) => {
    initPromise = null;
    self.postMessage({
      type: 'error',
      message: err?.message || String(err),
    });
  });

  return initPromise;
}

async function fallbackToCpu() {
  if (activeDelegate === 'CPU') return false;
  try {
    if (handLandmarker && typeof handLandmarker.close === 'function') {
      handLandmarker.close();
    }
    self.postMessage({ type: 'status', message: 'Switching tracker to CPU...' });
    handLandmarker = await createWithDelegate('CPU');
    activeDelegate = 'CPU';
    self.postMessage({ type: 'delegate', delegate: 'CPU' });
    return true;
  } catch (err) {
    self.postMessage({ type: 'error', message: 'CPU fallback failed: ' + (err?.message || err) });
    return false;
  }
}

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg || !msg.type) return;

  if (msg.type === 'init') {
    await initModel(msg);
    return;
  }

  if (msg.type === 'frame') {
    const bitmap = msg.bitmap;
    if (!handLandmarker || busy) {
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
      return;
    }

    busy = true;
    const t0 = performance.now();
    // Ensure strictly monotonic timestamp for MediaPipe VIDEO mode
    const ts = msg.timestamp > lastTimestamp ? msg.timestamp : lastTimestamp + 1;
    lastTimestamp = ts;

    try {
      const result = handLandmarker.detectForVideo(bitmap, ts);
      const landmarks = result?.landmarks || [];
      const handedness = (result?.handedness || []).map((h) => h?.[0]?.categoryName || '');
      const inferMs = performance.now() - t0;

      self.postMessage({
        type: 'result',
        timestamp: ts,
        landmarks,
        handedness,
        inferMs,
        delegate: activeDelegate,
      });
    } catch (err) {
      // If GPU delegate fails at first inference frame, silently retry with CPU
      const switched = await fallbackToCpu();
      if (!switched) {
        console.warn('[handWorker] detect error:', err);
      }
      self.postMessage({ type: 'dropped' });
    } finally {
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
      busy = false;
    }
    return;
  }

  if (msg.type === 'dispose') {
    if (handLandmarker && typeof handLandmarker.close === 'function') {
      handLandmarker.close();
    }
    handLandmarker = null;
    initPromise = null;
  }
};
