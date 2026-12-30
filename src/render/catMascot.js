import { SCENES } from '../config.js';

// Cute hand-drawn animated cat living STRICTLY around the OUTER camera frame border.
// Walks along the top rim, sits on corners, blinks, flicks tail, peeks over top, naps below.
// Reacts to gestures: watches hands, hops on 6-7, purrs at the heart.
// NEVER enters the video interior so it never covers the user's face or hands!
export function createCatMascot(canvas, frameEl) {
  const ctx = canvas.getContext('2d');
  const PAD_TOP = 74;
  const PAD_SIDE = 54;
  const PAD_BOTTOM = 42;

  let w = 0;
  let h = 0;
  let inner = { x: PAD_SIDE, y: PAD_TOP, w: 400, h: 300 };

  // Autonomous mood/behaviour cycle along the outer frame edges
  let mode = 'walk'; // 'walk' | 'sit' | 'peek' | 'nap'
  let modeTimer = 5;
  let xPos = 0.25; // normalized 0..1 across top/bottom edge
  let dir = 1;
  let hopOffset = 0;
  let hopVel = 0;
  let blinkTimer = 2.4;
  let isBlinking = false;
  let pupilX = 0;
  let pupilY = 0;
  let lastNow = performance.now();
  let lastReaction = '';
  const doodles = [];

  function resize() {
    if (!frameEl) return;
    const rect = frameEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    inner = { x: PAD_SIDE, y: PAD_TOP, w: rect.width, h: rect.height };
    w = rect.width + PAD_SIDE * 2;
    h = rect.height + PAD_TOP + PAD_BOTTOM;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnDoodle(x, y, kind) {
    if (doodles.length > 8) return;
    doodles.push({
      x,
      y,
      kind, // 'z' | 'heart' | 'spark' | 'sniff'
      life: 1,
      vx: (Math.random() - 0.5) * 0.4,
      vy: kind === 'sniff' ? -0.35 : -0.75,
    });
  }

  function triggerHop(power = 5.4) {
    if (hopOffset <= 1) hopVel = power;
  }

  function drawTail(cx, cy, t, happy) {
    const freq = happy ? 7.5 : 3.2;
    const amp = happy ? 11 : 7;
    const wag = Math.sin(t * freq) * amp;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + dir * -14, cy - 12 + wag * 0.5, cx + dir * -22, cy - 26 + wag);
    ctx.stroke();

    ctx.strokeStyle = '#fff7e8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + dir * -14, cy - 12 + wag * 0.5, cx + dir * -22, cy - 26 + wag);
    ctx.stroke();
    ctx.restore();
  }

  function drawEyes(hx, hy, mood, lookX, lookY) {
    const eyeLX = hx - 6.5;
    const eyeRX = hx + 6.5;

    if (mood === 'purr' || mood === 'nap') {
      // Cozy happy curved closed eyes
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'purr') {
        ctx.arc(eyeLX, hy + 1, 3.3, Math.PI * 1.15, Math.PI * 1.85);
        ctx.moveTo(eyeRX - 3, hy);
        ctx.arc(eyeRX, hy + 1, 3.3, Math.PI * 1.15, Math.PI * 1.85);
      } else {
        ctx.arc(eyeLX, hy - 1, 3.2, Math.PI * 0.15, Math.PI * 0.85);
        ctx.moveTo(eyeRX + 3, hy);
        ctx.arc(eyeRX, hy - 1, 3.2, Math.PI * 0.15, Math.PI * 0.85);
      }
      ctx.stroke();
      return;
    }

    if (isBlinking) {
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(eyeLX - 3.2, hy);
      ctx.lineTo(eyeLX + 3.2, hy);
      ctx.moveTo(eyeRX - 3.2, hy);
      ctx.lineTo(eyeRX + 3.2, hy);
      ctx.stroke();
      return;
    }

    // Open eyes tracking the user's hands!
    for (const ex of [eyeLX, eyeRX]) {
      ctx.fillStyle = '#fff7e8';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ex, hy, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0d1026';
      ctx.beginPath();
      ctx.arc(ex + lookX * 1.6, hy + lookY * 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff7e8';
      ctx.beginPath();
      ctx.arc(ex + lookX * 1.2 - 0.8, hy + lookY * 1.1 - 0.9, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWhiskers(hx, hy, sniffTwitch) {
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 12, hy + 2);
    ctx.lineTo(hx - 21, hy + 0.5 + sniffTwitch);
    ctx.moveTo(hx - 12, hy + 5);
    ctx.lineTo(hx - 20, hy + 7 - sniffTwitch * 0.5);
    ctx.moveTo(hx + 12, hy + 2);
    ctx.lineTo(hx + 21, hy + 0.5 - sniffTwitch);
    ctx.moveTo(hx + 12, hy + 5);
    ctx.lineTo(hx + 20, hy + 7 + sniffTwitch * 0.5);
    ctx.stroke();
  }

  function drawPartyHat(hx, hy) {
    ctx.save();
    ctx.translate(hx + 2, hy - 15);
    ctx.rotate(0.18);

    // Cute tilted cone hat
    ctx.fillStyle = '#f4cc6a';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(0, -18);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stripes on hat
    ctx.strokeStyle = '#d95d8c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.moveTo(-3.5, -8.5);
    ctx.lineTo(3.5, -8.5);
    ctx.stroke();

    // Fluffy pink pom-pom on top
    ctx.fillStyle = '#f0a1c4';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -19.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawHead(hx, hy, mood, lookX, lookY, t, earPerk, wearHat = false) {
    const twitch = mood === 'sniff' ? Math.sin(t * 24) * 1.8 : 0;

    // Ears
    const drawEar = (side) => {
      const ex = hx + side * 11;
      ctx.fillStyle = '#fff7e8';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * 5, hy - 8);
      ctx.lineTo(ex + side * (5 + earPerk), hy - 22 - earPerk * 2);
      ctx.lineTo(ex + side * 7, hy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff92c9';
      ctx.beginPath();
      ctx.moveTo(ex - side * 1.5, hy - 9);
      ctx.lineTo(ex + side * 4, hy - 16 - earPerk);
      ctx.lineTo(ex + side * 4.5, hy - 7);
      ctx.closePath();
      ctx.fill();
    };
    drawEar(-1);
    drawEar(1);

    // Chubby round cat head
    ctx.fillStyle = '#fff7e8';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 18.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute lavender tabby forehead patch
    ctx.fillStyle = '#c5a8ff';
    ctx.beginPath();
    ctx.ellipse(hx, hy - 9.5, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - 12);
    ctx.lineTo(hx - 2, hy - 7);
    ctx.moveTo(hx + 2, hy - 12);
    ctx.lineTo(hx + 2, hy - 7);
    ctx.stroke();

    // Blush cheeks
    ctx.fillStyle = '#ff92c9';
    ctx.globalAlpha = mood === 'purr' ? 0.9 : 0.55;
    ctx.beginPath();
    ctx.ellipse(hx - 11.5, hy + 4.5, 3.8, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(hx + 11.5, hy + 4.5, 3.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawEyes(hx, hy - 0.5, mood, lookX, lookY);

    // Little pink triangle nose
    ctx.fillStyle = '#ff5cad';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 3.2 + twitch * 0.3);
    ctx.lineTo(hx - 2.6, hy + 0.8 + twitch * 0.3);
    ctx.lineTo(hx + 2.6, hy + 0.8 + twitch * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute w mouth
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 3.5);
    ctx.quadraticCurveTo(hx - 2.5, hy + 7.2, hx - 5, hy + 5.2);
    ctx.moveTo(hx, hy + 3.5);
    ctx.quadraticCurveTo(hx + 2.5, hy + 7.2, hx + 5, hy + 5.2);
    ctx.stroke();

    drawWhiskers(hx, hy + 1, twitch);
    if (wearHat) drawPartyHat(hx, hy);
  }

  function render(scene, gestureState, handFocus, timeSec) {
    if (!w || !h) resize();
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    ctx.clearRect(0, 0, w, h);

    // Update blink
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      if (!isBlinking) {
        isBlinking = true;
        blinkTimer = 0.14;
      } else {
        isBlinking = false;
        blinkTimer = 2.6 + Math.random() * 2.5;
      }
    }

    // Hop spring physics
    if (hopOffset > 0 || hopVel !== 0) {
      hopOffset += hopVel;
      hopVel -= 18 * dt;
      if (hopOffset <= 0) {
        hopOffset = 0;
        hopVel = 0;
      }
    }

    // Party hat appears as soon as 2027 unlocks and stays on!
    const wearHat =
      scene === SCENES.UNLOCK ||
      scene === SCENES.COUNTDOWN ||
      scene === SCENES.PARTY ||
      scene === SCENES.WAIT ||
      scene === SCENES.ASK_HEART ||
      scene === SCENES.LOVE;

    // Decide reactive mood
    let mood = mode;
    if (scene === SCENES.LOVE || (scene === SCENES.ASK_HEART && gestureState?.meta?.forming)) {
      mood = 'purr';
    } else if (scene === SCENES.SIX_SEVEN) {
      mood = 'hop';
      if (gestureState?.meta?.justSwapped && lastReaction !== String(gestureState.meta.swaps)) {
        lastReaction = String(gestureState.meta.swaps);
        triggerHop(5.2);
      }
    } else if (scene === SCENES.COUNTDOWN) {
      mood = 'sit';
    } else if (scene === SCENES.PARTY || scene === SCENES.UNLOCK) {
      mood = 'hop';
      if (Math.random() < 0.03) triggerHop(4.6);
    } else {
      // Autonomous walk / sit / peek / nap cycle when calm
      modeTimer -= dt;
      if (modeTimer <= 0) {
        const choices = ['walk', 'sit', 'peek', 'nap'];
        mode = choices[(choices.indexOf(mode) + 1) % choices.length];
        modeTimer = mode === 'walk' ? 6.5 : 4.8;
      }
      mood = mode;
    }

    // Walk motion strictly along the outer top edge
    if (mood === 'walk' || mood === 'hop') {
      const speed = mood === 'hop' ? 0.1 : 0.07;
      xPos += dir * speed * dt;
      if (xPos > 0.86) { xPos = 0.86; dir = -1; }
      if (xPos < 0.14) { xPos = 0.14; dir = 1; }
    }

    // Smooth eye tracking toward user's hands inside the camera frame
    const desiredLX = handFocus ? (handFocus.x - 0.5) * 2 : 0;
    const desiredLY = handFocus ? (handFocus.y - 0.5) * 2 : (mood === 'peek' ? 0.8 : 0.2);
    pupilX += (desiredLX - pupilX) * 0.14;
    pupilY += (desiredLY - pupilY) * 0.14;

    const rimTopY = inner.y;        // sits RIGHT on top of the camera border (never inside!)
    const rimBottomY = inner.y + inner.h; // bottom outer border below the camera!
    const catX = inner.x + inner.w * xPos;

    if (mood === 'nap') {
      // Curled sleeping cat nestled on the BOTTOM outer edge (outside the video!)
      const nx = inner.x + inner.w * 0.82;
      const ny = rimBottomY + 18;
      ctx.save();
      // Tail wrapped around body
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(nx + 4, ny + 4, 21, 0.2, Math.PI * 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#fff7e8';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      // Sleeping loaf body
      ctx.fillStyle = '#fff7e8';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(nx + 6, ny + 2, 23, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawHead(nx - 14, ny - 2, 'nap', 0, 0, timeSec, 0, wearHat);
      if (Math.random() < 0.03) spawnDoodle(nx - 2, ny - 18, 'z');
      ctx.restore();
    } else if (mood === 'peek') {
      // Cute peeking cat gripping the TOP rim with tiny paws — eyes just above the frame edge!
      const bob = Math.sin(timeSec * 2.2) * 2;
      const py = rimTopY - 9 + bob;
      ctx.save();
      drawHead(catX, py - 4, 'peek', pupilX, Math.max(0.25, pupilY), timeSec, 1, wearHat);
      // Tiny paws gripping the top border
      for (const side of [-12, 12]) {
        ctx.fillStyle = '#fff7e8';
        ctx.strokeStyle = '#0d1026';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(catX + side, rimTopY + 1, 7, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Little toe lines
        ctx.beginPath();
        ctx.moveTo(catX + side - 2, rimTopY + 2);
        ctx.lineTo(catX + side - 2, rimTopY + 5);
        ctx.moveTo(catX + side + 2, rimTopY + 2);
        ctx.lineTo(catX + side + 2, rimTopY + 5);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Full cat standing/sitting/walking/hopping/purring/sniffing ON TOP of the camera frame border!
      const purrVib = mood === 'purr' ? Math.sin(timeSec * 36) * 0.9 : 0;
      const step = mood === 'walk' ? Math.abs(Math.sin(timeSec * 10)) * 3.5 : 0;
      const baseY = rimTopY - 12 - hopOffset - step;
      const cx = catX + purrVib;

      ctx.save();
      drawTail(cx - dir * 12, baseY - 2, timeSec, mood === 'purr' || mood === 'hop');

      // Chubby body
      ctx.fillStyle = '#fff7e8';
      ctx.strokeStyle = '#0d1026';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(cx - dir * 4, baseY - 2, mood === 'sit' ? 15 : 17, mood === 'sit' ? 14 : 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute paws touching the frame rim
      const pawSwing = mood === 'walk' ? Math.sin(timeSec * 10) * 4 : 0;
      for (const [px, sw] of [[-12, pawSwing], [2, -pawSwing]]) {
        ctx.fillStyle = '#fff7e8';
        ctx.beginPath();
        ctx.ellipse(cx + px + sw * 0.35, baseY + 9 - Math.max(0, sw) * 0.4, 5.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Sniff leaning forward slightly!
      const leanX = mood === 'sniff' ? dir * 7 : dir * 4;
      const leanY = mood === 'sniff' ? 3 : -14;
      drawHead(cx + leanX, baseY + leanY, mood, pupilX, pupilY, timeSec, mood === 'hop' ? 2 : 0.4, wearHat);

      // Reaction doodles around the cat (strictly in outer margin!)
      if (mood === 'purr' && Math.random() < 0.05) {
        spawnDoodle(cx + (Math.random() - 0.5) * 28, baseY - 30, 'heart');
      } else if (mood === 'sniff' && Math.random() < 0.06) {
        spawnDoodle(cx + leanX + dir * 20, baseY + leanY - 2, 'sniff');
      } else if (mood === 'hop' && hopOffset > 10 && Math.random() < 0.14) {
        spawnDoodle(cx + (Math.random() - 0.5) * 22, baseY - 26, 'spark');
      }

      ctx.restore();
    }

    // Draw floating cat doodles (zZ, purr hearts, sniff lines, hop sparkles)
    for (let i = doodles.length - 1; i >= 0; i--) {
      const d = doodles[i];
      d.x += d.vx;
      d.y += d.vy;
      d.life -= 0.018;
      if (d.life <= 0) {
        doodles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.life);
      if (d.kind === 'z') {
        ctx.font = 'bold 13px VT323, monospace';
        ctx.fillStyle = '#c5a8ff';
        ctx.fillText('z', d.x, d.y);
      } else if (d.kind === 'heart') {
        ctx.fillStyle = '#ff5cad';
        ctx.strokeStyle = '#0d1026';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y + 4);
        ctx.bezierCurveTo(d.x - 6, d.y - 1, d.x - 5, d.y - 7, d.x, d.y - 2);
        ctx.bezierCurveTo(d.x + 5, d.y - 7, d.x + 6, d.y - 1, d.x, d.y + 4);
        ctx.fill();
        ctx.stroke();
      } else if (d.kind === 'sniff') {
        ctx.strokeStyle = '#ffd45c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 4, -0.7, 0.7);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffd45c';
        ctx.fillRect(d.x - 2.5, d.y - 2.5, 5, 5);
      }
      ctx.restore();
    }
  }

  resize();
  return { resize, triggerHop, render };
}
