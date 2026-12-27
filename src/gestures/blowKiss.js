import { clamp01, createSmoother, dist2D, palmCenter, palmSize } from './math.js';

// Blow-a-kiss gesture:
// 1. Bring one hand up near your face/lips (upper-center area of the frame).
// 2. Push/open your hand out toward the camera or sweep it away to send the kiss!
export function createBlowKissDetector() {
  let armed = false;
  let armedAt = 0;
  let armedPos = null;
  let armedScale = 0.14;
  let armedSpread = 0;
  const smoothScore = createSmoother(0.45, 0);

  function fingerSpread(hand, aspect) {
    return (
      dist2D(hand[8], hand[12], aspect) +
      dist2D(hand[12], hand[16], aspect) +
      dist2D(hand[8], hand[4], aspect)
    ) / 3;
  }

  function tipAnchor(hand) {
    return {
      x: (hand[8].x + hand[12].x + hand[4].x) / 3,
      y: (hand[8].y + hand[12].y + hand[4].y) / 3,
    };
  }

  return {
    reset() {
      armed = false;
      armedAt = 0;
      armedPos = null;
      armedScale = 0.14;
      armedSpread = 0;
      smoothScore.reset(0);
    },

    update(hands, now, aspect = 4 / 3) {
      if (!hands || hands.length === 0) {
        if (armed && now - armedAt > 1800) armed = false;
        const s = smoothScore.update(armed ? 0.45 : 0);
        return {
          score: s,
          triggered: false,
          hint: armed
            ? 'now open your hand out to blow the kiss!'
            : 'bring one hand up near your lips',
          meta: { armed, origin: armedPos },
        };
      }

      // Pick the hand closest to the upper-center mouth region
      const ranked = [...hands].sort((a, b) => {
        const ta = tipAnchor(a);
        const tb = tipAnchor(b);
        const da = Math.hypot(ta.x - 0.5, ta.y - 0.42);
        const db = Math.hypot(tb.x - 0.5, tb.y - 0.42);
        return da - db;
      });
      const hand = ranked[0];
      const tip = tipAnchor(hand);
      const center = palmCenter(hand);
      const scale = palmSize(hand, aspect);
      const spread = fingerSpread(hand, aspect);

      const inMouthZone = tip.x > 0.18 && tip.x < 0.82 && tip.y > 0.08 && tip.y < 0.78;

      if (!armed) {
        if (inMouthZone) {
          armed = true;
          armedAt = now;
          armedPos = tip;
          armedScale = scale;
          armedSpread = spread;
        }
        const s = smoothScore.update(inMouthZone ? 0.48 : 0.1);
        return {
          score: s,
          triggered: false,
          hint: inMouthZone
            ? 'got it — now blow it out toward the camera!'
            : 'bring one hand up near your lips',
          meta: { armed, origin: tip },
        };
      }

      // Reset arm window if user lingered too long without blowing out
      if (now - armedAt > 2600) {
        if (inMouthZone) {
          armedAt = now;
          armedPos = tip;
          armedScale = scale;
          armedSpread = spread;
        } else {
          armed = false;
        }
      }

      const movedDist = dist2D(tip, armedPos, aspect);
      const scaleRatio = armedScale > 0.01 ? scale / armedScale : 1;
      const spreadGain = spread - armedSpread;

      const sweptOut = movedDist >= Math.max(0.065, armedScale * 0.45);
      const pushedCloser = scaleRatio >= 1.16 && movedDist >= 0.025;
      const openedWide = spreadGain >= Math.max(0.032, armedScale * 0.2) && movedDist >= 0.025;

      const triggered = sweptOut || pushedCloser || openedWide;

      const moveProg = clamp01(movedDist / Math.max(0.065, armedScale * 0.45));
      const pushProg = clamp01((scaleRatio - 1) / 0.16);
      const openProg = clamp01(spreadGain / Math.max(0.032, armedScale * 0.2));
      const raw = triggered ? 1 : Math.max(0.45, Math.max(moveProg, pushProg, openProg) * 0.92);
      const score = smoothScore.update(raw);

      return {
        score: triggered ? 1 : score,
        triggered,
        hint: triggered
          ? 'mwah!!'
          : 'now open & sweep your hand toward the camera!',
        meta: {
          armed,
          origin: triggered ? center : tip,
          sweptOut,
          pushedCloser,
          openedWide,
        },
      };
    },
  };
}
