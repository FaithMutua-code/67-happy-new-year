import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSixSevenDetector,
  createTwoHandHeartDetector,
  createLooseFistDetector,
  createBlowKissDetector,
} from '../src/gestures/index.js';

// Helper to synthesize a plausible 21-landmark hand in normalized coords.
function makeOpenPalm(cx, cy, s = 0.14) {
  const h = Array.from({ length: 21 }, () => ({ x: cx, y: cy, z: 0 }));
  h[0] = { x: cx, y: cy + s * 0.75, z: 0 }; // wrist
  // Thumb
  h[1] = { x: cx - s * 0.35, y: cy + s * 0.55, z: 0 };
  h[2] = { x: cx - s * 0.55, y: cy + s * 0.32, z: 0 };
  h[3] = { x: cx - s * 0.72, y: cy + s * 0.12, z: 0 };
  h[4] = { x: cx - s * 0.85, y: cy - s * 0.04, z: 0 };
  // Four fingers pointing generally up/open
  const bases = [-0.36, -0.12, 0.14, 0.38];
  const lens = [0.76, 0.86, 0.78, 0.62];
  for (let i = 0; i < 4; i++) {
    const mcp = 5 + i * 4;
    const bx = cx + bases[i] * s;
    h[mcp] = { x: bx, y: cy + s * 0.08, z: 0 };
    h[mcp + 1] = { x: bx, y: cy - lens[i] * s * 0.38, z: 0 };
    h[mcp + 2] = { x: bx, y: cy - lens[i] * s * 0.72, z: 0 };
    h[mcp + 3] = { x: bx, y: cy - lens[i] * s * 1.05, z: 0 };
  }
  return h;
}

function makeLooseFist(cx, cy, s = 0.15) {
  const h = makeOpenPalm(cx, cy, s);
  // Curl the 4 fingertips loosely near upper palm
  const bases = [-0.3, -0.1, 0.12, 0.32];
  for (let i = 0; i < 4; i++) {
    const mcp = 5 + i * 4;
    const bx = cx + bases[i] * s;
    h[mcp] = { x: bx, y: cy + s * 0.05, z: 0 };
    h[mcp + 1] = { x: bx, y: cy - s * 0.18, z: 0 };
    h[mcp + 2] = { x: bx * 0.995 + cx * 0.005, y: cy + s * 0.02, z: 0 };
    h[mcp + 3] = { x: bx, y: cy + s * 0.18, z: 0 }; // ratio ~0.85–1.15
  }
  // Thumb gently resting across side
  h[4] = { x: cx - s * 0.25, y: cy + s * 0.08, z: 0 };
  return h;
}

function makeHeartPair(cx = 0.5, cy = 0.5, s = 0.16) {
  const left = makeOpenPalm(cx - s * 0.7, cy, s);
  const right = makeOpenPalm(cx + s * 0.7, cy, s);

  // Touch index tips on top (cx, cy - 0.35s)
  left[8] = { x: cx - 0.015, y: cy - s * 0.45, z: 0 };
  right[8] = { x: cx + 0.015, y: cy - s * 0.45, z: 0 };

  // Bulging index PIPs outward
  left[6] = { x: cx - s * 0.48, y: cy - s * 0.72, z: 0 };
  right[6] = { x: cx + s * 0.48, y: cy - s * 0.72, z: 0 };
  left[5] = { x: cx - s * 0.68, y: cy - s * 0.28, z: 0 };
  right[5] = { x: cx + s * 0.68, y: cy - s * 0.28, z: 0 };

  // Touch thumb tips at bottom (cx, cy + 0.55s)
  left[4] = { x: cx - 0.018, y: cy + s * 0.52, z: 0 };
  right[4] = { x: cx + 0.018, y: cy + s * 0.52, z: 0 };

  // Wrists spaced apart
  left[0] = { x: cx - s * 0.9, y: cy + s * 0.38, z: 0 };
  right[0] = { x: cx + s * 0.9, y: cy + s * 0.38, z: 0 };

  left[9] = { x: cx - s * 0.78, y: cy - s * 0.32, z: 0 };
  right[9] = { x: cx + s * 0.78, y: cy - s * 0.32, z: 0 };
  left[17] = { x: cx - s * 0.96, y: cy - s * 0.1, z: 0 };
  right[17] = { x: cx + s * 0.96, y: cy - s * 0.1, z: 0 };

  return [left, right];
}

test('sixSeven rejects single hand and stationary two hands', () => {
  const det = createSixSevenDetector();
  const r1 = det.update([makeOpenPalm(0.35, 0.5)], 100);
  assert.equal(r1.triggered, false);
  assert.match(r1.hint, /other hand/i);

  let last;
  for (let t = 0; t < 2000; t += 50) {
    last = det.update([makeOpenPalm(0.35, 0.5), makeOpenPalm(0.65, 0.5)], t);
  }
  assert.equal(last.triggered, false);
  assert.ok(last.score < 0.5);
});

test('sixSeven triggers on alternating open palms moving up and down', () => {
  const det = createSixSevenDetector();
  let triggered = false;
  for (let i = 0; i < 45; i++) {
    const t = i * 50;
    const phase = Math.sin((t / 1000) * Math.PI * 2.8);
    const ly = 0.52 + phase * 0.14;
    const ry = 0.52 - phase * 0.14;
    const res = det.update([makeOpenPalm(0.34, ly), makeOpenPalm(0.66, ry)], t);
    if (res.triggered) {
      triggered = true;
      break;
    }
  }
  assert.equal(triggered, true, 'alternating palms should trigger 6-7');
});

test('sixSeven triggers with foreshortened ceiling-facing palms and brief frame dropouts', () => {
  // Simulates fingers pointing forward toward a webcam (foreshortened tip-to-wrist ratio ~1.05)
  function makeForeshortenedPalmUp(cx, cy, s = 0.14) {
    const h = makeOpenPalm(cx, cy, s);
    for (let i = 0; i < 4; i++) {
      const m = 5 + i * 4;
      h[m + 1] = { x: h[m].x, y: cy + s * 0.04, z: -0.04 };
      h[m + 2] = { x: h[m].x, y: cy + s * 0.02, z: -0.08 };
      h[m + 3] = { x: h[m].x, y: cy + s * 0.0, z: -0.11 };
    }
    return h;
  }

  const det = createSixSevenDetector();
  let triggered = false;
  for (let i = 0; i < 50; i++) {
    const t = i * 50;
    // Simulate occasional single-frame motion blur dropout
    if (i === 12 || i === 24) {
      det.update([makeForeshortenedPalmUp(0.34, 0.52)], t);
      continue;
    }
    const phase = Math.sin((t / 1000) * Math.PI * 2.6);
    const ly = 0.52 + phase * 0.085;
    const ry = 0.52 - phase * 0.085;
    const res = det.update(
      [makeForeshortenedPalmUp(0.34, ly), makeForeshortenedPalmUp(0.66, ry)],
      t
    );
    if (res.triggered) {
      triggered = true;
      break;
    }
  }
  assert.equal(triggered, true, 'foreshortened palms with small bounces and dropouts should trigger 6-7');
});

test('twoHandHeart requires 1s hold and rejects separated hands', () => {
  const det = createTwoHandHeartDetector(1000);
  const bad = det.update([makeOpenPalm(0.2, 0.5), makeOpenPalm(0.8, 0.5)], 0);
  assert.equal(bad.triggered, false);

  const pair = makeHeartPair(0.5, 0.5, 0.17);
  // At 500ms should NOT have triggered yet
  let mid;
  for (let t = 50; t <= 550; t += 50) {
    mid = det.update(pair, t);
  }
  assert.equal(mid.triggered, false, 'should not trigger at 500ms');
  assert.ok(mid.holdProgress > 0.3 && mid.holdProgress < 0.8);

  // Continue through 1200ms -> should trigger
  let triggered = false;
  for (let t = 600; t <= 1300; t += 50) {
    const res = det.update(pair, t);
    if (res.triggered) triggered = true;
  }
  assert.equal(triggered, true, 'holding heart for 1s should trigger');
});

test('looseFist rejects open palm and blooms after 1s hold', () => {
  const det = createLooseFistDetector(1000);
  const openRes = det.update([makeOpenPalm(0.5, 0.55)], 0);
  assert.equal(openRes.triggered, false);
  assert.match(openRes.hint, /curl|loose fist/i);

  const fist = makeLooseFist(0.5, 0.55, 0.16);
  let mid;
  for (let t = 50; t <= 550; t += 50) {
    mid = det.update([fist], t);
  }
  assert.equal(mid.triggered, false);
  assert.ok(mid.holdProgress > 0.3);

  let bloomed = false;
  for (let t = 600; t <= 1300; t += 50) {
    const res = det.update([fist], t);
    if (res.triggered || res.bloomed) bloomed = true;
  }
  assert.equal(bloomed, true, 'loose fist held 1s should bloom bouquet');
});

test('blowKiss arms near lips and triggers when swept outward toward camera', () => {
  const det = createBlowKissDetector();
  // Step 1: hand held near mouth area (upper-center)
  const r1 = det.update([makeLooseFist(0.5, 0.42, 0.14)], 100);
  assert.equal(r1.triggered, false);
  assert.equal(r1.meta.armed, true);

  // Step 2: still right at mouth, shouldn't trigger yet
  const r2 = det.update([makeLooseFist(0.505, 0.425, 0.142)], 200);
  assert.equal(r2.triggered, false);

  // Step 3: push hand open & outward away from mouth toward camera
  const r3 = det.update([makeOpenPalm(0.58, 0.38, 0.19)], 350);
  assert.equal(r3.triggered, true, 'opening & pushing hand out from lips should blow kiss');
});
