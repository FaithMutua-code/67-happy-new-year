// Hand-drawn ribboned flower bouquet rendered directly on the mirrored hand overlay canvas.
// Grows smoothly from 0 -> 1 as the user holds a loose fist for 1s, then follows the hand!

function drawFlower(ctx, x, y, radius, petalColor, centerColor, petals, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Chunky outer petals
  ctx.fillStyle = petalColor;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = Math.cos(a) * radius * 0.72;
    const py = Math.sin(a) * radius * 0.72;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Re-fill center petal overlaps cleanly
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = Math.cos(a) * radius * 0.7;
    const py = Math.sin(a) * radius * 0.7;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flower center button
  ctx.fillStyle = centerColor;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny highlight dot
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath();
  ctx.arc(-radius * 0.12, -radius * 0.12, Math.max(1.5, radius * 0.13), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLeaf(ctx, x, y, len, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#5bb89a';
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#1b5e3c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(len * 0.78, 0);
  ctx.stroke();
  ctx.restore();
}

function drawSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.6);
  ctx.lineTo(r * 0.45, -r * 0.45);
  ctx.lineTo(r * 1.6, 0);
  ctx.lineTo(r * 0.45, r * 0.45);
  ctx.lineTo(0, r * 1.6);
  ctx.lineTo(-r * 0.45, r * 0.45);
  ctx.lineTo(-r * 1.6, 0);
  ctx.lineTo(-r * 0.45, -r * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function createBouquetRenderer() {
  let smoothX = null;
  let smoothY = null;
  let smoothScale = 1;
  let smoothAngle = 0;

  return {
    reset() {
      smoothX = null;
      smoothY = null;
      smoothScale = 1;
      smoothAngle = 0;
    },

    draw(ctx, anchorPx, palmPx, rawTilt, bloom, timeSec, mirrored = true) {
      if (!anchorPx || bloom <= 0.02) return;

      const targetScale = Math.max(0.62, Math.min(1.5, palmPx / 72));
      // Mirror tilt nicely so bouquet tilts with the mirrored hand naturally
      let angle = mirrored ? Math.PI - rawTilt : rawTilt;
      // Bouquet points upward (-PI/2); extract gentle deviation clamped to ±0.42 rad
      let tiltOffset = angle + Math.PI / 2;
      while (tiltOffset > Math.PI) tiltOffset -= Math.PI * 2;
      while (tiltOffset < -Math.PI) tiltOffset += Math.PI * 2;
      tiltOffset = Math.max(-0.42, Math.min(0.42, tiltOffset * 0.55));
      const gentleSway = Math.sin(timeSec * 2.6) * 0.045;

      if (smoothX === null) {
        smoothX = anchorPx.x;
        smoothY = anchorPx.y;
        smoothScale = targetScale;
        smoothAngle = tiltOffset;
      } else {
        smoothX += (anchorPx.x - smoothX) * 0.28;
        smoothY += (anchorPx.y - smoothY) * 0.28;
        smoothScale += (targetScale - smoothScale) * 0.18;
        smoothAngle += (tiltOffset - smoothAngle) * 0.2;
      }

      // Elastic ease-out growth
      const ease = bloom >= 1 ? 1 : 1 - Math.pow(1 - bloom, 3);
      const pop = bloom > 0.78 && bloom < 1 ? 1 + Math.sin(((bloom - 0.78) / 0.22) * Math.PI) * 0.1 : 1;

      ctx.save();
      ctx.translate(smoothX, smoothY + 8);
      ctx.rotate(smoothAngle + gentleSway);
      ctx.scale(smoothScale * ease * pop, smoothScale * ease * pop);

      // Stems emerging from hand grip
      const stems = [
        { x: -24, y: -62 },
        { x: 0, y: -78 },
        { x: 24, y: -62 },
        { x: -13, y: -48 },
        { x: 14, y: -50 },
      ];
      ctx.lineCap = 'round';
      for (const st of stems) {
        ctx.strokeStyle = '#0d1026';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.quadraticCurveTo(st.x * 0.35, -24, st.x, st.y);
        ctx.stroke();

        ctx.strokeStyle = '#4ea38a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.quadraticCurveTo(st.x * 0.35, -24, st.x, st.y);
        ctx.stroke();
      }

      // Leaves peeking around the rim
      drawLeaf(ctx, -18, -38, 30, -2.55);
      drawLeaf(ctx, 18, -38, 30, -0.58);
      drawLeaf(ctx, -30, -52, 26, -2.9);
      drawLeaf(ctx, 30, -52, 26, -0.25);

      // Scrapbook cream paper cone wrap
      ctx.fillStyle = '#fff3e0';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, -38);
      ctx.lineTo(-10, 26);
      ctx.lineTo(10, 26);
      ctx.lineTo(42, -38);
      ctx.quadraticCurveTo(0, -22, -42, -38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lavender inner tissue paper fold
      ctx.fillStyle = '#c5a8ff';
      ctx.beginPath();
      ctx.moveTo(-36, -39);
      ctx.lineTo(-12, -52);
      ctx.lineTo(0, -40);
      ctx.lineTo(14, -52);
      ctx.lineTo(36, -39);
      ctx.quadraticCurveTo(0, -28, -36, -39);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute stripe doodles on paper wrap
      ctx.strokeStyle = '#ff8fd0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-22, -20);
      ctx.lineTo(-6, 16);
      ctx.moveTo(22, -20);
      ctx.lineTo(6, 16);
      ctx.stroke();

      // Flowers (layer outer then center hero rose!)
      drawFlower(ctx, -28, -58, 13.5, '#ff92c9', '#ffd45c', 5, timeSec * 0.15);
      drawFlower(ctx, 28, -56, 13.5, '#c5a8ff', '#fff7e8', 6, -timeSec * 0.12);
      drawFlower(ctx, -16, -80, 12, '#ffd45c', '#ff7b89', 5, 0.4);
      drawFlower(ctx, 18, -78, 12, '#79a8ff', '#fff7e8', 5, -0.5);
      drawFlower(ctx, 0, -68, 16.5, '#ff5cad', '#ffd45c', 6, timeSec * 0.08);

      // Cute baby's-breath dots
      const buds = [[-36, -70], [36, -68], [0, -92], [-24, -44], [24, -44]];
      for (const [bx, by] of buds) {
        ctx.fillStyle = '#fff7e8';
        ctx.strokeStyle = '#0d1026';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Electric-blue satin ribbon bow + fluttering tails
      const tailWave = Math.sin(timeSec * 4.2) * 3;
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-18, 16, -24 + tailWave, 34);
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(18, 16, 22 - tailWave, 34);
      ctx.stroke();

      ctx.strokeStyle = '#4f86ff';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-18, 16, -24 + tailWave, 34);
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(18, 16, 22 - tailWave, 34);
      ctx.stroke();

      // Bow loops
      ctx.fillStyle = '#4f86ff';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-22, -24, -28, 6, -2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(22, -24, 28, 6, 2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Knot
      ctx.fillStyle = '#ffd45c';
      ctx.beginPath();
      ctx.arc(0, -4, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orbiting sparkles around the bloomed bouquet
      if (bloom > 0.35) {
        const colors = ['#ffd45c', '#fff7e8', '#ff8fd0', '#79a8ff'];
        for (let i = 0; i < 5; i++) {
          const a = timeSec * 1.3 + i * (Math.PI * 2 / 5);
          const sx = Math.cos(a) * 52;
          const sy = -66 + Math.sin(a * 1.4) * 32;
          const sr = 3.5 + Math.sin(timeSec * 5 + i * 2) * 1.4;
          drawSparkle(ctx, sx, sy, sr, colors[i % colors.length]);
        }
      }

      ctx.restore();
    },

    getScreenAnchor() {
      if (smoothX === null) return null;
      return { x: smoothX, y: smoothY };
    },
  };
}
