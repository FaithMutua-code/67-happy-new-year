import { HAND_CONNECTIONS, FINGERTIPS, landmarkToCanvas } from '../tracking/connections.js';
import { CAPS, SCENES } from '../config.js';
import { createBouquetRenderer } from './bouquet.js';

// Draws the 21-landmark neon hand skeleton aligned perfectly with the mirrored video,
// plus: 6-7 motion trails, pink heart links between hands, and flower sparkles + bouquet.
export function createSkeletonRenderer() {
  const bouquet = createBouquetRenderer();
  let smoothedHands = [];
  const trails = [[], []]; // up to 2 hands
  const sparkles = [];

  function drawStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.8);
    ctx.lineTo(r * 0.45, -r * 0.45);
    ctx.lineTo(r * 1.8, 0);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.lineTo(0, r * 1.8);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.lineTo(-r * 1.8, 0);
    ctx.lineTo(-r * 0.45, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMiniHeart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.72);
    ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 1.0, -s * 0.9, 0, -s * 0.25);
    ctx.bezierCurveTo(s * 1.0, -s * 0.9, s * 1.15, s * 0.05, 0, s * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function smoothLandmarks(rawHands) {
    if (!rawHands || rawHands.length === 0) {
      smoothedHands = [];
      return smoothedHands;
    }
    // Sort consistently by wrist x so interpolation never swaps hands awkwardly
    const sorted = [...rawHands].sort((a, b) => a[0].x - b[0].x);
    if (smoothedHands.length !== sorted.length) {
      smoothedHands = sorted.map((h) => h.map((p) => ({ x: p.x, y: p.y, z: p.z || 0 })));
      return smoothedHands;
    }
    const alpha = 0.48;
    for (let hi = 0; hi < sorted.length; hi++) {
      for (let i = 0; i < sorted[hi].length; i++) {
        const s = smoothedHands[hi][i];
        const r = sorted[hi][i];
        s.x += (r.x - s.x) * alpha;
        s.y += (r.y - s.y) * alpha;
        s.z += ((r.z || 0) - s.z) * alpha;
      }
    }
    return smoothedHands;
  }

  return {
    reset() {
      smoothedHands = [];
      trails[0].length = 0;
      trails[1].length = 0;
      sparkles.length = 0;
      bouquet.reset();
    },

    render(ctx, canvasW, canvasH, videoW, videoH, rawHands, scene, gestureState, timeSec) {
      ctx.clearRect(0, 0, canvasW, canvasH);
      const hands = smoothLandmarks(rawHands);

      // Update motion trails during 6-7
      const showTrails = scene === SCENES.SIX_SEVEN || scene === SCENES.SHOW_SIX || scene === SCENES.SHOW_SEVEN;
      if (showTrails && hands.length > 0) {
        for (let hi = 0; hi < Math.min(2, hands.length); hi++) {
          const p = landmarkToCanvas(hands[hi][9], videoW, videoH, canvasW, canvasH, true);
          trails[hi].push({ x: p.x, y: p.y, life: 1 });
          if (trails[hi].length > CAPS.trailPointsPerHand) trails[hi].shift();
        }
      }
      for (let hi = 0; hi < 2; hi++) {
        for (let i = trails[hi].length - 1; i >= 0; i--) {
          trails[hi][i].life -= 0.055;
          if (trails[hi][i].life <= 0) trails[hi].splice(i, 1);
        }
      }

      // Draw 6-7 light trails
      if (trails[0].length > 1 || trails[1].length > 1) {
        const trailColors = ['#79a8ff', '#ffd45c'];
        for (let hi = 0; hi < 2; hi++) {
          const tr = trails[hi];
          if (tr.length < 2) continue;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 1; i < tr.length; i++) {
            const t = i / tr.length;
            ctx.globalAlpha = Math.max(0, tr[i].life * 0.65 * t);
            ctx.strokeStyle = trailColors[hi];
            ctx.lineWidth = 2.5 + t * 9;
            ctx.beginPath();
            ctx.moveTo(tr[i - 1].x, tr[i - 1].y);
            ctx.lineTo(tr[i].x, tr[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Map all hands into mirrored canvas pixel space
      const mappedHands = hands.map((h) =>
        h.map((pt) => landmarkToCanvas(pt, videoW, videoH, canvasW, canvasH, true))
      );

      // Draw pink heart links between two hands during ask_heart / love
      const showHeartLinks =
        (scene === SCENES.ASK_HEART || scene === SCENES.LOVE) && mappedHands.length >= 2;
      if (showHeartLinks) {
        const [a, b] = mappedHands;
        const forming = Boolean(gestureState?.meta?.forming || scene === SCENES.LOVE);
        const pulse = 0.65 + Math.sin(timeSec * 8) * 0.3;

        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -timeSec * 28;
        ctx.lineCap = 'round';

        // Connect index tips & thumb tips
        const pairs = [
          [a[8], b[8]],
          [a[4], b[4]],
          [a[5], b[5]],
        ];
        for (let i = 0; i < pairs.length; i++) {
          const [p1, p2] = pairs[i];
          ctx.globalAlpha = i < 2 ? 0.95 : forming ? 0.7 : 0.35;
          ctx.strokeStyle = '#0d1026';
          ctx.lineWidth = i < 2 ? 7 : 4.5;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();

          ctx.strokeStyle = i < 2 ? '#ff5cad' : '#ff92c9';
          ctx.lineWidth = i < 2 ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Floating heart node at midpoint between index and thumb bridge
        const mx = (a[8].x + b[8].x + a[4].x + b[4].x) / 4;
        const my = (a[8].y + b[8].y + a[4].y + b[4].y) / 4;
        drawMiniHeart(ctx, mx, my, (forming ? 13 : 8.5) * (0.9 + pulse * 0.16), '#ff8fd0');
        ctx.restore();
      }

      // Draw full 21-landmark hand skeletons — sleek & thin so your real hand stays clear!
      const lineColors = ['#4f86ff', '#c5a8ff'];
      const isHeartScene = scene === SCENES.ASK_HEART || scene === SCENES.LOVE;
      const isKissScene = scene === SCENES.ASK_KISS || scene === SCENES.KISS;
      const accentColor = isHeartScene || isKissScene
        ? '#ff8fd0'
        : scene === SCENES.ASK_BOUQUET || scene === SCENES.BOUQUET
          ? '#ffd45c'
          : '#79a8ff';

      for (let hi = 0; hi < mappedHands.length; hi++) {
        const pts = mappedHands[hi];
        const strokeCol = isHeartScene || isKissScene
          ? '#ff8fd0'
          : lineColors[hi % lineColors.length];

        // Very subtle thin outer backing for contrast without hiding fingers
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(13, 16, 38, 0.45)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (const [i, j] of HAND_CONNECTIONS) {
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
        }
        ctx.stroke();

        // Crisp thin neon line core
        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const [i, j] of HAND_CONNECTIONS) {
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
        }
        ctx.stroke();

        // Tiny delicate 21 landmark dots
        ctx.globalAlpha = 0.95;
        for (let i = 0; i < pts.length; i++) {
          const isTip = FINGERTIPS.includes(i);
          const isWrist = i === 0;
          const r = isTip ? 2.9 : isWrist ? 3.1 : 1.9;

          ctx.fillStyle = isTip ? accentColor : isWrist ? '#ffd45c' : '#fff7e8';
          ctx.strokeStyle = 'rgba(13, 16, 38, 0.7)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Kiss-ready sparkle right on fingertips when hand is near mouth
      if (isKissScene && gestureState?.meta?.origin) {
        const kp = landmarkToCanvas(gestureState.meta.origin, videoW, videoH, canvasW, canvasH, true);
        const pulse = 0.7 + Math.sin(timeSec * 9) * 0.25;
        drawMiniHeart(ctx, kp.x, kp.y - 8, 7.5 * pulse, '#ff5cad');
        drawStar(ctx, kp.x + 14, kp.y - 16, 2.8, '#ffd45c', 0.9);
        drawStar(ctx, kp.x - 14, kp.y - 12, 2.4, '#fff7e8', 0.85);
      }

      // Draw bouquet & flower sparkles when holding loose fist / bouquet bloomed
      const inBouquetScene = scene === SCENES.ASK_BOUQUET || scene === SCENES.BOUQUET;
      if (inBouquetScene && gestureState?.meta?.anchor) {
        const anchorPx = landmarkToCanvas(
          gestureState.meta.anchor,
          videoW,
          videoH,
          canvasW,
          canvasH,
          true
        );
        const palmNorm = gestureState.meta.palmSize || 0.14;
        const palmPx = palmNorm * Math.min(canvasW, canvasH);
        const bloom = scene === SCENES.BOUQUET ? 1 : gestureState.meta.bloom || 0;

        bouquet.draw(ctx, anchorPx, palmPx, gestureState.meta.tilt || -Math.PI / 2, bloom, timeSec, true);

        if (bloom > 0.2 && sparkles.length < CAPS.sparklePoints && Math.random() < (scene === SCENES.BOUQUET ? 0.5 : 0.25)) {
          const cols = ['#ffd45c', '#ff92c9', '#c5a8ff', '#fff7e8'];
          sparkles.push({
            x: anchorPx.x + (Math.random() - 0.5) * 90,
            y: anchorPx.y - 45 + (Math.random() - 0.5) * 65,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -0.6 - Math.random() * 1.4,
            r: 2.5 + Math.random() * 3,
            life: 1,
            color: cols[Math.floor(Math.random() * cols.length)],
          });
        }
      }

      // Render & age flower sparkles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.022;
        if (sp.life <= 0) {
          sparkles.splice(i, 1);
          continue;
        }
        drawStar(ctx, sp.x, sp.y, sp.r, sp.color, Math.min(1, sp.life));
      }
    },

    // Returns normalized (0..1) hand centroid in MIRRORED frame coords so the cat tracks hands!
    getMirroredHandFocus() {
      if (!smoothedHands.length) return null;
      let sx = 0, sy = 0;
      for (const h of smoothedHands) {
        sx += 1 - h[9].x;
        sy += h[9].y;
      }
      return { x: sx / smoothedHands.length, y: sy / smoothedHands.length };
    },

    getBouquetAnchor() {
      return bouquet.getScreenAnchor();
    },
  };
}
