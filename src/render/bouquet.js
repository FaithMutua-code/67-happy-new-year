// Lush hand-illustrated ribboned flower bouquet drawn right on the mirrored hand overlay.
// Features layered spiral roses, tulips, daisies, eucalyptus sprigs, scalloped wrapping paper,
// fluttering satin ribbon bow, and gentle floating petals.

function drawRose(ctx, x, y, r, outerColor, midColor, innerColor, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Outer ruffled petals
  ctx.fillStyle = outerColor;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 2.1;
  const outerCount = 6;
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.58, r * 0.44, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Clean interior merge
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.52, r * 0.38, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mid whorl
  ctx.fillStyle = midColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Soft spiral heart of the rose
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t < Math.PI * 3.1; t += 0.2) {
    const sr = (t / (Math.PI * 3.2)) * r * 0.48;
    const sx = Math.cos(t) * sr;
    const sy = Math.sin(t) * sr;
    if (t === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Highlight crescent
  ctx.strokeStyle = '#fff7e8';
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(-r * 0.14, -r * 0.14, r * 0.34, Math.PI * 1.1, Math.PI * 1.65);
  ctx.stroke();

  ctx.restore();
}

function drawTulip(ctx, x, y, r, color, shadeColor, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Back petal
  ctx.fillStyle = shadeColor;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.12, r * 0.56, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left & right cupping petals
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.72);
  ctx.quadraticCurveTo(-r * 1.05, r * 0.35, -r * 0.68, -r * 0.72);
  ctx.quadraticCurveTo(-r * 0.15, -r * 0.25, 0, r * 0.18);
  ctx.quadraticCurveTo(r * 0.15, -r * 0.25, r * 0.68, -r * 0.72);
  ctx.quadraticCurveTo(r * 1.05, r * 0.35, 0, r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center sheen line
  ctx.strokeStyle = '#fff7e8';
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, -r * 0.32);
  ctx.quadraticCurveTo(-r * 0.48, r * 0.08, -r * 0.2, r * 0.42);
  ctx.stroke();

  ctx.restore();
}

function drawDaisy(ctx, x, y, r, petalColor, centerColor, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  ctx.fillStyle = petalColor;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 1.7;
  const count = 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, r * 0.48, r * 0.22, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny pollen dots
  ctx.fillStyle = '#c98817';
  ctx.fillRect(-2, -1, 1.8, 1.8);
  ctx.fillRect(1.5, 1, 1.6, 1.6);

  ctx.restore();
}

function drawEucalyptusSprig(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#2d6e5a';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8, -26, 2, -52);
  ctx.stroke();

  const pairs = [
    [-7, -14, -0.6],
    [9, -18, 0.55],
    [-8, -30, -0.5],
    [8, -34, 0.5],
    [2, -52, 0],
  ];
  for (const [lx, ly, la] of pairs) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(la);
    ctx.fillStyle = '#6db8a0';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawBabysBreath(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const pts = [
    [0, 0, 3.6],
    [-7, -6, 3.0],
    [7, -5, 3.2],
    [0, -11, 2.8],
  ];
  for (const [px, py, pr] of pts) {
    ctx.fillStyle = '#fff7e8';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0d1026';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.6);
  ctx.lineTo(r * 0.4, -r * 0.4);
  ctx.lineTo(r * 1.6, 0);
  ctx.lineTo(r * 0.4, r * 0.4);
  ctx.lineTo(0, r * 1.6);
  ctx.lineTo(-r * 0.4, r * 0.4);
  ctx.lineTo(-r * 1.6, 0);
  ctx.lineTo(-r * 0.4, -r * 0.4);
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

      const targetScale = Math.max(0.68, Math.min(1.55, palmPx / 70));
      let angle = mirrored ? Math.PI - rawTilt : rawTilt;
      let tiltOffset = angle + Math.PI / 2;
      while (tiltOffset > Math.PI) tiltOffset -= Math.PI * 2;
      while (tiltOffset < -Math.PI) tiltOffset += Math.PI * 2;
      tiltOffset = Math.max(-0.42, Math.min(0.42, tiltOffset * 0.55));
      const gentleSway = Math.sin(timeSec * 2.5) * 0.04;

      if (smoothX === null) {
        smoothX = anchorPx.x;
        smoothY = anchorPx.y;
        smoothScale = targetScale;
        smoothAngle = tiltOffset;
      } else {
        smoothX += (anchorPx.x - smoothX) * 0.3;
        smoothY += (anchorPx.y - smoothY) * 0.3;
        smoothScale += (targetScale - smoothScale) * 0.2;
        smoothAngle += (tiltOffset - smoothAngle) * 0.22;
      }

      const ease = bloom >= 1 ? 1 : 1 - Math.pow(1 - bloom, 3);
      const pop = bloom > 0.72 && bloom < 1 ? 1 + Math.sin(((bloom - 0.72) / 0.28) * Math.PI) * 0.1 : 1;

      ctx.save();
      ctx.translate(smoothX, smoothY + 8);
      ctx.rotate(smoothAngle + gentleSway);
      ctx.scale(smoothScale * ease * pop, smoothScale * ease * pop);

      // Back scallop kraft paper collar
      ctx.fillStyle = '#e7d5be';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-48, -46);
      ctx.lineTo(-22, -92);
      ctx.quadraticCurveTo(0, -104, 22, -92);
      ctx.lineTo(48, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lavender scalloped tissue paper layer
      ctx.fillStyle = '#d3baff';
      ctx.beginPath();
      ctx.moveTo(-44, -42);
      ctx.quadraticCurveTo(-40, -76, -16, -78);
      ctx.quadraticCurveTo(0, -90, 16, -78);
      ctx.quadraticCurveTo(40, -76, 44, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Greenery fanning nicely behind flowers
      drawEucalyptusSprig(ctx, -18, -40, -0.78, 0.92);
      drawEucalyptusSprig(ctx, 18, -40, 0.74, 0.92);
      drawEucalyptusSprig(ctx, -4, -44, -0.22, 0.96);
      drawEucalyptusSprig(ctx, 8, -44, 0.26, 0.96);

      // Baby's breath delicate white clusters
      drawBabysBreath(ctx, -38, -74, 0.95);
      drawBabysBreath(ctx, 38, -72, 0.95);
      drawBabysBreath(ctx, 0, -96, 1.0);

      // Back row tulips peeking up
      drawTulip(ctx, -20, -88, 12.5, '#c5a8ff', '#9c7ae6', -0.34);
      drawTulip(ctx, 20, -87, 12.5, '#ff9ab8', '#de6c91', 0.34);
      drawTulip(ctx, 0, -94, 13.5, '#ffd978', '#e8b343', 0.04);

      // Mid row daisies
      drawDaisy(ctx, -34, -60, 12.5, '#fff7e8', '#ffd45c', timeSec * 0.1);
      drawDaisy(ctx, 35, -58, 12.5, '#fff7e8', '#ffd45c', -timeSec * 0.1);

      // Hero layered spiral roses!
      drawRose(ctx, -18, -56, 14.5, '#ff9ec9', '#ff70af', '#b82e6e', 0.3);
      drawRose(ctx, 18, -56, 14.5, '#c5a8ff', '#a882f2', '#6a44b5', -0.25);
      drawRose(ctx, 0, -68, 18.0, '#ff6ca8', '#ff92c9', '#a6265e', timeSec * 0.05);

      // Front dainty bud daisy
      drawDaisy(ctx, 0, -45, 9.5, '#fff7e8', '#ff92c9', 0.5);

      // Front folded cream wrapping cone
      ctx.fillStyle = '#fff5e6';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-45, -39);
      ctx.lineTo(-10, 26);
      ctx.lineTo(10, 26);
      ctx.lineTo(45, -39);
      ctx.quadraticCurveTo(18, -28, 0, -34);
      ctx.quadraticCurveTo(-18, -28, -45, -39);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Overlap paper crease fold for handmade charm
      ctx.strokeStyle = '#d4bca2';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.lineTo(4, 24);
      ctx.moveTo(22, -33);
      ctx.lineTo(-3, 24);
      ctx.stroke();

      // Satin blue ribbon tails fluttering
      const wave = Math.sin(timeSec * 4.1) * 3.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 7.6;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.quadraticCurveTo(-18, 16, -24 + wave, 36);
      ctx.moveTo(3, -2);
      ctx.quadraticCurveTo(18, 16, 22 - wave, 36);
      ctx.stroke();

      ctx.strokeStyle = '#4f86ff';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.quadraticCurveTo(-18, 16, -24 + wave, 36);
      ctx.moveTo(3, -2);
      ctx.quadraticCurveTo(18, 16, 22 - wave, 36);
      ctx.stroke();

      // Satin bow loops
      ctx.fillStyle = '#4f86ff';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-22, -23, -29, 6, -2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(22, -23, 29, 6, 2, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ribbon knot
      ctx.fillStyle = '#ffd45c';
      ctx.beginPath();
      ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft sparkles around the bloomed bouquet
      if (bloom > 0.35) {
        const colors = ['#ffd45c', '#fff7e8', '#ff92c9', '#c5a8ff'];
        for (let i = 0; i < 4; i++) {
          const a = timeSec * 1.15 + i * (Math.PI / 2);
          const sx = Math.cos(a) * 56;
          const sy = -72 + Math.sin(a * 1.4) * 30;
          drawSparkle(ctx, sx, sy, 2.8 + Math.sin(timeSec * 4.5 + i) * 1.1, colors[i]);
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
