import { clamp01, createSmoother, dist2D, palmSize, sortHandsByX } from './math.js';
import { TIMINGS } from '../config.js';

// Two-hand heart: index fingertips touch on top, thumb tips touch below,
// knuckles curve outward to form a heart silhouette, held for 1 second.
export function createTwoHandHeartDetector(holdMs = TIMINGS.holdMs) {
  let heldMs = 0;
  let lastTime = null;
  let validFrames = 0;
  const smoothScore = createSmoother(0.3, 0);

  return {
    reset() {
      heldMs = 0;
      lastTime = null;
      validFrames = 0;
      smoothScore.reset(0);
    },

    update(hands, now, aspect = 4 / 3) {
      const dt = lastTime === null ? 16 : Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      let ok = false;
      let partial = 0;
      let hint = 'Show both hands to make a heart';
      let meta = { forming: false, indexClose: false, thumbClose: false, arched: false };

      if (hands && hands.length >= 2) {
        const [a, b] = sortHandsByX(hands);
        const s = (palmSize(a, aspect) + palmSize(b, aspect)) / 2;

        const indexDist = dist2D(a[8], b[8], aspect);
        const thumbDist = dist2D(a[4], b[4], aspect);
        const pipDist = dist2D(a[6], b[6], aspect);
        const mcpDist = dist2D(a[5], b[5], aspect);

        const indexClose = indexDist < s * 0.72;
        const thumbClose = thumbDist < s * 0.78;

        // Thumbs point downward below the index fingertips
        const thumbMidY = (a[4].y + b[4].y) / 2;
        const indexMidY = (a[8].y + b[8].y) / 2;
        const verticalSpan = thumbMidY - indexMidY;
        const upright = verticalSpan > s * 0.34;

        // Curved heart sides: knuckles bulge wider than touching fingertips
        const bulge = Math.max(pipDist, mcpDist);
        const arched = bulge > indexDist + s * 0.14;

        // Wrists shouldn't collapse directly onto the exact same point (praying hands)
        const wristSep = dist2D(a[0], b[0], aspect) > s * 0.65;

        ok = indexClose && thumbClose && upright && arched && wristSep;

        const matches = [indexClose, thumbClose, upright, arched, wristSep].filter(Boolean).length;
        partial = matches / 5;

        if (!indexClose) hint = 'Bring your index fingertips together at the top';
        else if (!thumbClose) hint = 'Touch your thumb tips together at the bottom';
        else if (!upright) hint = 'Point your thumbs downward beneath your fingers';
        else if (!arched) hint = 'Curve your fingers outward to shape the heart';
        else if (!wristSep) hint = 'Spread your palms slightly apart';
        else hint = heldMs < holdMs * 0.55 ? 'Ooh, a heart! Hold it steady...' : 'Almost sent... keep holding!';

        meta = {
          forming: matches >= 3,
          ok,
          indexClose,
          thumbClose,
          arched,
          upright,
          center: { x: (a[8].x + b[8].x + a[4].x + b[4].x) / 4, y: (a[8].y + b[8].y + a[4].y + b[4].y) / 4 },
          indexMid: { x: (a[8].x + b[8].x) / 2, y: (a[8].y + b[8].y) / 2 },
          thumbMid: { x: (a[4].x + b[4].x) / 2, y: (a[4].y + b[4].y) / 2 },
          scale: s,
        };
      }

      if (ok) {
        validFrames = Math.min(4, validFrames + 1);
        // Require 2 consecutive valid frames before filling hold to ignore glitches
        if (validFrames >= 2) {
          heldMs = Math.min(holdMs, heldMs + dt);
        }
      } else {
        validFrames = Math.max(0, validFrames - 1);
        // Gentle decay so minor micro-flickers don't restart from zero
        heldMs = Math.max(0, heldMs - dt * 1.15);
      }

      const holdRatio = clamp01(heldMs / holdMs);
      const raw = ok ? Math.max(holdRatio, 0.12) : Math.max(holdRatio, partial * 0.25);
      const score = smoothScore.update(raw);
      const triggered = heldMs >= holdMs;

      return {
        score: triggered ? 1 : score,
        holdProgress: holdRatio,
        triggered,
        hint,
        meta,
      };
    },
  };
}
