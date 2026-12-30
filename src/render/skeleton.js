import { HAND_CONNECTIONS, FINGERTIPS, landmarkToCanvas } from '../tracking/connections.js';
import { CAPS, SCENES } from '../config.js';

// Draws the thin 21-landmark hand skeleton aligned with the mirrored video,
// plus 6-7 motion trails and pink heart links between hands.
export function createSkeletonRenderer() {
  let smoothedHands = [];
  const trails = [[], []]; // up to 2 hands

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

        const mx = (a[8].x + b[8].x + a[4].x + b[4].x) / 4;
        const my = (a[8].y + b[8].y + a[4].y + b[4].y) / 4;
        drawMiniHeart(ctx, mx, my, (forming ? 13 : 8.5) * (0.9 + pulse * 0.16), '#ff8fd0');
        ctx.restore();
      }

      // Draw full 21-landmark hand skeletons — sleek & thin so your real hand stays clear
      const lineColors = ['#4f86ff', '#c5a8ff'];
      const isHeartScene = scene === SCENES.ASK_HEART || scene === SCENES.LOVE;
      const accentColor = isHeartScene ? '#ff8fd0' : '#79a8ff';

      for (let hi = 0; hi < mappedHands.length; hi++) {
        const pts = mappedHands[hi];
        const strokeCol = isHeartScene ? '#ff8fd0' : lineColors[hi % lineColors.length];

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

        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const [i, j] of HAND_CONNECTIONS) {
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
        }
        ctx.stroke();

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
    },

    // Returns normalized (0..1) hand centroid in MIRRORED frame coords so the cat tracks hands
    getMirroredHandFocus() {
      if (!smoothedHands.length) return null;
      let sx = 0, sy = 0;
      for (const h of smoothedHands) {
        sx += 1 - h[9].x;
        sy += h[9].y;
      }
      return { x: sx / smoothedHands.length, y: sy / smoothedHands.length };
    },
  };
}
