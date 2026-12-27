import {
  clamp01,
  createSmoother,
  fingerCurlRatio,
  palmCenter,
  palmSize,
  tipToPalmRatio,
} from './math.js';
import { TIMINGS } from '../config.js';

// Evaluates how much a single hand looks like a "loose fist" (holding a flower stem).
function evaluateLooseFist(hand, aspect = 4 / 3) {
  const fingers = [
    [5, 8],   // index
    [9, 12],  // middle
    [13, 16], // ring
    [17, 20], // pinky
  ];

  const ratios = fingers.map(([mcp, tip]) => fingerCurlRatio(hand, mcp, tip, aspect));
  const palmDists = fingers.map(([, tip]) => tipToPalmRatio(hand, tip, aspect));

  // Loose fist: fingers gently curled (not straight open > ~1.6, doesn't need crushing tightness)
  const curledCount = ratios.filter((r, i) => r < 1.56 || palmDists[i] < 0.88).length;
  const avgRatio = ratios.reduce((a, b) => a + b, 0) / 4;
  const avgPalmDist = palmDists.reduce((a, b) => a + b, 0) / 4;

  // Reject clearly open hand or peace sign (index & middle both fully extended)
  const peaceOrOpen = ratios[0] > 1.66 && ratios[1] > 1.66;
  const fullyOpen = avgRatio > 1.64;

  // Hand inside comfortable frame area
  const c = palmCenter(hand);
  const inFrame = c.x > 0.06 && c.x < 0.94 && c.y > 0.1 && c.y < 0.94;

  const isLooseFist = curledCount >= 3 && avgRatio <= 1.52 && avgPalmDist <= 0.98 && !peaceOrOpen && inFrame;

  // Calculate stem anchor right at the top-center of the curled grip (between index MCP & thumb tip)
  const anchor = {
    x: hand[5].x * 0.45 + hand[9].x * 0.25 + hand[4].x * 0.3,
    y: hand[5].y * 0.45 + hand[9].y * 0.25 + hand[4].y * 0.3,
  };

  // Tilt angle from wrist toward middle MCP (in mirrored video coordinates later)
  const dx = hand[9].x - hand[0].x;
  const dy = hand[9].y - hand[0].y;
  const tilt = Math.atan2(dy, dx); // raw angle

  const pSize = palmSize(hand, aspect);
  const quality = clamp01(1 - Math.abs(avgRatio - 1.2) / 0.65);

  return {
    isLooseFist,
    fullyOpen,
    peaceOrOpen,
    curledCount,
    avgRatio,
    inFrame,
    anchor,
    center: c,
    tilt,
    palmSize: pSize,
    quality,
  };
}

// Loose fist held 1 second grows a ribboned bouquet that continues following the hand.
export function createLooseFistDetector(holdMs = TIMINGS.holdMs) {
  let heldMs = 0;
  let lastTime = null;
  let validFrames = 0;
  let bloomed = false;
  let lastAnchor = null;
  let lastSize = 0.15;
  let lastTilt = -Math.PI / 2;
  const smoothScore = createSmoother(0.32, 0);

  return {
    reset() {
      heldMs = 0;
      lastTime = null;
      validFrames = 0;
      bloomed = false;
      lastAnchor = null;
      lastSize = 0.15;
      lastTilt = -Math.PI / 2;
      smoothScore.reset(0);
    },

    update(hands, now, aspect = 4 / 3) {
      const dt = lastTime === null ? 16 : Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      if (!hands || hands.length === 0) {
        validFrames = Math.max(0, validFrames - 1);
        if (!bloomed) heldMs = Math.max(0, heldMs - dt * 0.9);
        const s = smoothScore.update(bloomed ? 1 : clamp01(heldMs / holdMs));
        return {
          score: s,
          holdProgress: bloomed ? 1 : clamp01(heldMs / holdMs),
          triggered: false,
          bloomed,
          hint: bloomed ? 'Move your hand — the bouquet follows you!' : 'Hold out one hand toward the camera',
          meta: {
            active: false,
            anchor: lastAnchor,
            palmSize: lastSize,
            tilt: lastTilt,
            bloom: bloomed ? 1 : clamp01(heldMs / holdMs),
          },
        };
      }

      // Pick the best matching hand
      const evals = hands.map((h) => ({ hand: h, info: evaluateLooseFist(h, aspect) }));
      evals.sort((a, b) => {
        if (a.info.isLooseFist !== b.info.isLooseFist) return a.info.isLooseFist ? -1 : 1;
        return b.info.quality - a.info.quality;
      });
      const best = evals[0].info;

      // Always keep bouquet tracking the hand once bloomed, even if grip shifts slightly
      lastAnchor = best.anchor;
      lastSize = best.palmSize;
      lastTilt = best.tilt;

      if (!bloomed) {
        if (best.isLooseFist) {
          validFrames = Math.min(4, validFrames + 1);
          if (validFrames >= 2) heldMs = Math.min(holdMs, heldMs + dt);
        } else {
          validFrames = Math.max(0, validFrames - 1);
          heldMs = Math.max(0, heldMs - dt * 1.1);
        }
      }

      const holdProgress = bloomed ? 1 : clamp01(heldMs / holdMs);
      const newlyTriggered = !bloomed && heldMs >= holdMs;
      if (newlyTriggered) bloomed = true;

      let hint = 'Hold out your hand like you’re holding something';
      if (bloomed) hint = 'Move your hand around — these are for you!';
      else if (!best.inFrame) hint = 'Bring your hand closer to the center of the camera';
      else if (best.fullyOpen || best.peaceOrOpen) hint = 'Gently curl your fingers into a loose fist';
      else if (!best.isLooseFist) hint = 'Softly wrap your fingers like holding a bouquet stem';
      else if (holdProgress < 0.6) hint = 'Keep holding steady... something is sprouting!';
      else hint = 'Almost bloomed... hold it!';

      const raw = bloomed
        ? 1
        : best.isLooseFist
          ? Math.max(holdProgress, 0.14)
          : Math.max(holdProgress, clamp01(best.curledCount / 4) * 0.25);

      const score = smoothScore.update(raw);

      return {
        score: bloomed ? 1 : score,
        holdProgress,
        triggered: newlyTriggered,
        bloomed,
        hint,
        meta: {
          active: true,
          isLooseFist: best.isLooseFist,
          anchor: best.anchor,
          center: best.center,
          palmSize: best.palmSize,
          tilt: best.tilt,
          bloom: holdProgress,
        },
      };
    },
  };
}
