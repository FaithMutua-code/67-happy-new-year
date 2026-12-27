import { clamp01, createSmoother, palmSize, palmUpOpenness } from './math.js';

const TARGET_SWAPS = 3;
const WINDOW_MS = 3800;
const DROPOUT_GRACE_MS = 380;

// 6-7 gesture: both hands roughly open/palms up, moving alternately up and down like a scale.
// Tuned for real front-facing webcams where palm-up fingers foreshorten toward the lens
// and fast motion can cause brief 1–2 frame tracking dropouts.
export function createSixSevenDetector() {
  let history = [];
  let prevLeftY = null;
  let prevRightY = null;
  let lastTwoHandAt = -Infinity;
  let lastSwapTime = 0;
  let lastSwaps = 0;
  let lastSide = 0;
  let lastHint = 'Show both hands in front of the camera';
  const smoothScore = createSmoother(0.45, 0);

  function handTrackY(hand) {
    // Blending wrist + middle knuckle is rock-solid even when tilting palms upward
    return hand[0].y * 0.45 + hand[9].y * 0.55;
  }

  return {
    reset() {
      history = [];
      prevLeftY = null;
      prevRightY = null;
      lastTwoHandAt = -Infinity;
      lastSwapTime = 0;
      lastSwaps = 0;
      lastSide = 0;
      lastHint = 'Show both hands in front of the camera';
      smoothScore.reset(0);
    },

    update(hands, now, aspect = 4 / 3) {
      history = history.filter((item) => now - item.t < WINDOW_MS);
      const count = hands ? hands.length : 0;

      if (count < 2) {
        // Brief grace period keeps bounce progress intact during fast motion blur
        if (now - lastTwoHandAt < DROPOUT_GRACE_MS && history.length > 0) {
          return {
            score: smoothScore.value,
            triggered: false,
            hint: lastHint,
            meta: {
              swaps: lastSwaps,
              targetSwaps: TARGET_SWAPS,
              handsCount: count,
              phase: lastSide,
              justSwapped: false,
              bothMoving: true,
              palmsUp: true,
              leftUp: lastSide < 0,
              rightUp: lastSide > 0,
            },
          };
        }

        const s = smoothScore.update(count === 1 ? 0.08 : 0);
        prevLeftY = null;
        prevRightY = null;
        lastHint =
          count === 1
            ? '1/2 hands seen — bring your other hand into view too!'
            : '0/2 hands seen — hold both palms up in front of the camera';
        return {
          score: s,
          triggered: false,
          hint: lastHint,
          meta: {
            swaps: 0,
            targetSwaps: TARGET_SWAPS,
            handsCount: count,
            phase: 0,
            justSwapped: false,
            bothMoving: false,
            palmsUp: false,
            leftUp: false,
            rightUp: false,
          },
        };
      }

      lastTwoHandAt = now;

      // Sort by MIRRORED screen X so `left` matches the left side of the video preview
      // (and lights up the `6` pill on the left, `7` pill on the right!).
      const [left, right] = [...hands].sort((a, b) => b[0].x - a[0].x);
      const rawLY = handTrackY(left);
      const rawRY = handTrackY(right);
      const scale = (palmSize(left, aspect) + palmSize(right, aspect)) / 2;

      // Light smoothing removes jitter without flattening fast bounces
      const ly = prevLeftY === null ? rawLY : prevLeftY + (rawLY - prevLeftY) * 0.72;
      const ry = prevRightY === null ? rawRY : prevRightY + (rawRY - prevRightY) * 0.72;
      prevLeftY = ly;
      prevRightY = ry;

      const palmOpen = Math.min(palmUpOpenness(left, aspect), palmUpOpenness(right, aspect));
      history.push({ t: now, ly, ry, scale, open: palmOpen });

      // Adaptive deadzone works whether hands are close to the webcam or further back
      const deadzone = Math.max(0.032, Math.min(0.06, scale * 0.25));
      let side = 0;
      let swaps = 0;
      let lastSideAt = 0;
      for (const sample of history) {
        const diff = sample.ly - sample.ry; // >0 means left is lower, right is higher
        const s = diff > deadzone ? 1 : diff < -deadzone ? -1 : 0;
        if (s !== 0 && s !== side) {
          if (side !== 0) {
            swaps++;
            lastSideAt = sample.t;
          }
          side = s;
        }
      }

      if (swaps > lastSwaps) {
        lastSwapTime = now;
      }
      lastSwaps = swaps;
      lastSide = side;

      // Verify both hands actually moved vertically (prevents one parked hand from triggering)
      let minL = Infinity, maxL = -Infinity, minR = Infinity, maxR = -Infinity;
      let openCount = 0;
      for (const sample of history) {
        if (sample.ly < minL) minL = sample.ly;
        if (sample.ly > maxL) maxL = sample.ly;
        if (sample.ry < minR) minR = sample.ry;
        if (sample.ry > maxR) maxR = sample.ry;
        if (sample.open >= 0.26) openCount++;
      }

      const rangeL = maxL - minL;
      const rangeR = maxR - minR;
      const minMove = Math.max(0.038, Math.min(0.075, scale * 0.28));
      const bothMoving = Math.min(rangeL, rangeR) >= minMove;
      // Lenient open-palm check because ceiling-facing palms foreshorten heavily on 2D webcams
      const notPointingDown = history.length > 0 && openCount / history.length >= 0.3;

      const swapProgress = clamp01(swaps / TARGET_SWAPS);
      const movementBoost = bothMoving ? 1 : Math.min(0.7, (rangeL + rangeR) / (minMove * 2));
      const raw = clamp01(
        Math.max(
          0.12, // visible feedback as soon as 2/2 hands are tracked!
          swapProgress * movementBoost
        )
      );
      const score = smoothScore.update(raw);

      // Trigger immediately once 3 real alternating bounces with both hands moving happen
      const triggered = swaps >= TARGET_SWAPS && bothMoving && notPointingDown;

      let hint = '2/2 hands! Move one UP, the other DOWN, then switch (6–7!)';
      if (!notPointingDown) {
        hint = '2/2 hands — turn your palms slightly upward & open';
      } else if (swaps === 0 && !bothMoving) {
        hint = '2/2 hands! Bounce both palms up & down in turns (0/3)';
      } else if (!bothMoving) {
        hint = 'Move BOTH hands — bounce the other one too!';
      } else if (swaps === 1) {
        hint = 'Nice 6–7! Keep bouncing in turns (1/3)';
      } else if (swaps >= 2) {
        hint = 'Yes!! One more bounce to unlock 2027! (2/3)';
      }
      lastHint = hint;

      return {
        score: triggered ? 1 : score,
        triggered,
        hint,
        meta: {
          swaps,
          targetSwaps: TARGET_SWAPS,
          handsCount: count,
          phase: side,
          justSwapped: now - lastSwapTime < 280,
          bothMoving,
          palmsUp: notPointingDown,
          leftUp: side < 0,
          rightUp: side > 0,
          lastSideAt,
        },
      };
    },
  };
}
