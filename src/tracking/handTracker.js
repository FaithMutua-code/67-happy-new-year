import { TRACKING } from '../config.js';

// Main-thread controller for the Web Worker hand tracker.
// Loads the model ONCE, downscales video frames off the display canvas,
// and dispatches ImageBitmaps to the worker at ~20Hz while UI draws at 60fps.
export function createHandTracker({ onStatus, onReady, onResults, onError, onDelegate }) {
  let worker = null;
  let loaded = false;
  let loadingPromise = null;
  let delegate = null;
  let inFlight = false;
  let lastSentAt = 0;
  let lastVideoTime = -1;
  let offCanvas = null;
  let offCtx = null;

  const minIntervalMs = 1000 / TRACKING.targetHz; // ~50ms (20Hz)

  function ensureWorker() {
    if (worker) return worker;
    // Classic worker allows native importScripts for MediaPipe WASM loader
    worker = new Worker('/handWorker.js', { type: 'classic' });
    worker.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'status') {
        onStatus?.(msg.message);
      } else if (msg.type === 'ready') {
        loaded = true;
        delegate = msg.delegate;
        onReady?.(delegate);
      } else if (msg.type === 'delegate') {
        delegate = msg.delegate;
        onDelegate?.(delegate);
      } else if (msg.type === 'result') {
        inFlight = false;
        onResults?.(msg);
      } else if (msg.type === 'dropped') {
        inFlight = false;
      } else if (msg.type === 'error') {
        inFlight = false;
        onError?.(msg.message);
      }
    };
    worker.onerror = (err) => {
      inFlight = false;
      onError?.(err?.message || 'Hand tracking worker crashed');
    };
    return worker;
  }

  function ensureOffscreen(videoW, videoH) {
    const aspect = videoW > 0 && videoH > 0 ? videoW / videoH : 4 / 3;
    const w = TRACKING.frameWidth;
    const h = Math.max(120, Math.round(w / aspect));
    if (!offCanvas || offCanvas.width !== w || offCanvas.height !== h) {
      offCanvas = document.createElement('canvas');
      offCanvas.width = w;
      offCanvas.height = h;
      offCtx = offCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
    }
    return { w, h };
  }

  async function loadOnce() {
    if (loaded) return delegate;
    if (loadingPromise) return loadingPromise;

    loadingPromise = new Promise((resolve, reject) => {
      const w = ensureWorker();
      const handleMessage = (ev) => {
        const m = ev.data;
        if (!m) return;
        if (m.type === 'ready') {
          w.removeEventListener('message', handleMessage);
          resolve(m.delegate);
        } else if (m.type === 'error') {
          w.removeEventListener('message', handleMessage);
          loadingPromise = null;
          reject(new Error(m.message || 'Could not load hand tracking model'));
        }
      };
      w.addEventListener('message', handleMessage);

      w.postMessage({
        type: 'init',
        wasmPath: `${location.origin}/wasm`,
        modelUrl: TRACKING.modelCdn,
        maxHands: TRACKING.maxHands,
      });
    });

    return loadingPromise;
  }

  function maybeProcessFrame(video, now) {
    if (!loaded || !worker || inFlight) return;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return;
    if (now - lastSentAt < minIntervalMs) return;
    if (video.currentTime === lastVideoTime) return;

    lastSentAt = now;
    lastVideoTime = video.currentTime;
    inFlight = true;

    const { w, h } = ensureOffscreen(video.videoWidth, video.videoHeight);
    offCtx.drawImage(video, 0, 0, w, h);

    if (typeof createImageBitmap === 'function') {
      createImageBitmap(offCanvas)
        .then((bitmap) => {
          if (!worker) {
            bitmap.close();
            inFlight = false;
            return;
          }
          worker.postMessage({ type: 'frame', bitmap, timestamp: now }, [bitmap]);
        })
        .catch(() => {
          inFlight = false;
        });
    } else {
      inFlight = false;
    }
  }

  return {
    loadOnce,
    maybeProcessFrame,
    isLoaded: () => loaded,
    getDelegate: () => delegate,
    resetTiming() {
      lastVideoTime = -1;
      inFlight = false;
    },
    dispose() {
      if (worker) {
        worker.postMessage({ type: 'dispose' });
        worker.terminate();
        worker = null;
      }
      loaded = false;
      loadingPromise = null;
    },
  };
}
