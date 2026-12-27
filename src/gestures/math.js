export function dist2D(a, b, aspect = 4 / 3) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

export function palmCenter(hand) {
  const ids = [0, 5, 9, 13, 17];
  let x = 0, y = 0;
  for (const i of ids) {
    x += hand[i].x;
    y += hand[i].y;
  }
  return { x: x / ids.length, y: y / ids.length };
}

export function palmSize(hand, aspect = 4 / 3) {
  const len = dist2D(hand[0], hand[9], aspect);
  const width = dist2D(hand[5], hand[17], aspect);
  return Math.max(len, width * 1.1, 0.04);
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Finger extension ratio: distance from tip to wrist divided by MCP to wrist.
// Straight finger ~1.8–2.2, relaxed/loose fist ~1.0–1.5, tight fist ~0.7–1.1.
export function fingerCurlRatio(hand, mcpIdx, tipIdx, aspect = 4 / 3) {
  const base = dist2D(hand[0], hand[mcpIdx], aspect);
  if (base < 0.01) return 1.5;
  return dist2D(hand[0], hand[tipIdx], aspect) / base;
}

// Also checks tip closeness to palm center normalized by palm size
export function tipToPalmRatio(hand, tipIdx, aspect = 4 / 3) {
  const c = palmCenter(hand);
  return dist2D(hand[tipIdx], c, aspect) / palmSize(hand, aspect);
}

// Exponential smoother for scalar values (e.g., confidence bars)
export function createSmoother(alpha = 0.25, initial = 0) {
  let value = initial;
  let initialized = false;
  return {
    update(next) {
      if (!initialized) {
        value = next;
        initialized = true;
      } else {
        value += (next - value) * alpha;
      }
      return value;
    },
    reset(val = initial) {
      value = val;
      initialized = false;
    },
    get value() {
      return value;
    },
  };
}

// Sort two hands left-to-right in raw camera x (note: camera is mirrored visually,
// sorting consistently still gives two distinct sides for relative comparisons).
export function sortHandsByX(hands) {
  return [...hands].sort((a, b) => a[0].x - b[0].x);
}

// Estimates how "palm up / open & flat" a hand looks from a front-facing webcam.
// Accounts for foreshortening when palms face the ceiling (fingers pointing toward lens).
export function palmUpOpenness(hand, aspect = 4 / 3) {
  const pSize = palmSize(hand, aspect);
  const idxExt = fingerCurlRatio(hand, 5, 8, aspect);
  const midExt = fingerCurlRatio(hand, 9, 12, aspect);
  const rngExt = fingerCurlRatio(hand, 13, 16, aspect);
  const pnkExt = fingerCurlRatio(hand, 17, 20, aspect);
  const avgExt = (idxExt + midExt + rngExt + pnkExt) / 4;

  // Foreshortened palm-up hands toward a webcam often have avgExt around 0.95–1.55
  const openScore = clamp01((avgExt - 0.88) / 0.52);

  // Palm-up / horizontal orientation: fingertips shouldn't dangle way below the wrist
  const avgTipY = (hand[8].y + hand[12].y + hand[16].y + hand[20].y) / 4;
  const wristY = hand[0].y;
  const dy = avgTipY - wristY; // positive means tips are below wrist
  const notDownScore = clamp01(1 - (dy - pSize * 0.42) / (pSize * 0.95));

  // Hand width spread (palms turned horizontally/upward show breadth)
  const spread = dist2D(hand[5], hand[17], aspect) / pSize;
  const spreadScore = clamp01((spread - 0.28) / 0.36);

  return openScore * 0.35 + notDownScore * 0.5 + spreadScore * 0.15;
}
