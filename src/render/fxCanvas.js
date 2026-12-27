import { CAPS, SCENES } from '../config.js';

// Capped 60fps background canvas FX:
// subtle pixel stars, retro fireworks, tilted confetti, and floating hand-drawn hearts.
export function createFxCanvas(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const particles = [];
  const stars = Array.from({ length: 46 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: Math.random() < 0.3 ? 3 : 2,
    phase: Math.random() * Math.PI * 2,
    color: Math.random() < 0.35 ? '#c5a8ff' : Math.random() < 0.65 ? '#fff7e8' : '#79a8ff',
  }));

  let width = 0;
  let height = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pushParticle(p) {
    if (particles.length >= CAPS.fxParticles) return;
    particles.push(p);
  }

  function firework(x = width * (0.12 + Math.random() * 0.76), y = height * (0.12 + Math.random() * 0.38)) {
    const palette = ['#ffd45c', '#ff8fd0', '#79a8ff', '#c5a8ff', '#fff7e8'];
    const baseColor = palette[Math.floor(Math.random() * palette.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const spd = 2 + Math.random() * 3.8;
      pushParticle({
        kind: i % 4 === 0 ? 'star' : 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        gravity: 0.055,
        size: 3 + Math.random() * 3,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.2,
        life: 1,
        decay: 0.014 + Math.random() * 0.008,
        color: i % 3 === 0 ? '#fff7e8' : baseColor,
      });
    }
  }

  function confettiBurst(x = width / 2, y = height * 0.45, count = 48) {
    const palette = ['#ffd45c', '#ff8fd0', '#4f86ff', '#c5a8ff', '#fff7e8'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.8;
      pushParticle({
        kind: 'confetti',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2.6,
        gravity: 0.085,
        size: 6 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.24,
        life: 1.4,
        decay: 0.011 + Math.random() * 0.005,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
  }

  function heartBurst(x = width / 2, y = height * 0.45, count = 24) {
    const palette = ['#ff5cad', '#ff92c9', '#c5a8ff', '#ffd45c'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4;
      pushParticle({
        kind: 'heart',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.8,
        gravity: 0.025,
        size: 7 + Math.random() * 7,
        rot: (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 0.04,
        life: 1.8,
        decay: 0.011,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
  }

  function kissBurst(x = width / 2, y = height * 0.35, count = 32) {
    const palette = ['#ff5cad', '#ff92c9', '#ffd45c', '#fff7e8', '#c5a8ff'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7 + (i % 2 === 0 ? 0 : Math.PI);
      const spd = 2.0 + Math.random() * 5.2;
      pushParticle({
        kind: i % 3 === 0 ? 'star' : 'heart',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.2,
        gravity: 0.012,
        size: 8 + Math.random() * 10,
        rot: (Math.random() - 0.5) * 0.55,
        vRot: (Math.random() - 0.5) * 0.04,
        life: 2.2,
        decay: 0.01,
        color: palette[i % palette.length],
      });
    }
  }

  function drawHeart(x, y, s, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.65);
    ctx.bezierCurveTo(-s * 1.1, 0, -s * 0.95, -s * 0.85, 0, -s * 0.22);
    ctx.bezierCurveTo(s * 0.95, -s * 0.85, s * 1.1, 0, 0, s * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPixelStar(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - r * 0.4, y - r * 1.4, r * 0.8, r * 2.8);
    ctx.fillRect(x - r * 1.4, y - r * 0.4, r * 2.8, r * 0.8);
  }

  let lastFirework = 0;

  function render(scene, timeSec, onFireworkPop) {
    if (!width || !height) resize();
    ctx.clearRect(0, 0, width, height);

    // Ambient twinkling pixel stars
    for (const s of stars) {
      const tw = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x * width), Math.round(s.y * height), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Scene ambient spawning
    if (scene === SCENES.PARTY || scene === SCENES.UNLOCK) {
      if (timeSec - lastFirework > (scene === SCENES.PARTY ? 0.72 : 1.05)) {
        lastFirework = timeSec;
        firework();
        if (Math.random() < 0.65) onFireworkPop?.();
      }
      if (Math.random() < 0.24) {
        const palette = ['#ffd45c', '#ff8fd0', '#4f86ff', '#c5a8ff'];
        pushParticle({
          kind: 'confetti',
          x: Math.random() * width,
          y: -12,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 1.4 + Math.random() * 1.8,
          gravity: 0.015,
          size: 6 + Math.random() * 4,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.12,
          life: 2.2,
          decay: 0.008,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
    } else if (scene === SCENES.LOVE || scene === SCENES.ASK_HEART || scene === SCENES.ASK_KISS || scene === SCENES.KISS) {
      const rate = scene === SCENES.KISS ? 0.36 : scene === SCENES.LOVE ? 0.28 : 0.09;
      if (Math.random() < rate) {
        const palette = ['#ff5cad', '#ff92c9', '#ffd45c', '#c5a8ff'];
        pushParticle({
          kind: 'heart',
          x: Math.random() * width,
          y: height + 16,
          vx: (Math.random() - 0.5) * 0.75,
          vy: -1.2 - Math.random() * 1.5,
          gravity: 0,
          size: 7 + Math.random() * 7,
          rot: (Math.random() - 0.5) * 0.35,
          vRot: (Math.random() - 0.5) * 0.018,
          life: 3.4,
          decay: 0.009,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
    } else if (scene === SCENES.BOUQUET) {
      if (Math.random() < 0.16) {
        pushParticle({
          kind: 'star',
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -0.45 - Math.random() * 0.4,
          gravity: 0,
          size: 2.6 + Math.random() * 2,
          rot: 0,
          vRot: 0,
          life: 1.5,
          decay: 0.018,
          color: Math.random() < 0.5 ? '#ffd45c' : '#ff92c9',
        });
      }
    }

    // Update & draw particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= p.decay;
      if (p.life <= 0 || p.y > height + 40) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;

      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0d1026';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      } else if (p.kind === 'heart') {
        drawHeart(p.x, p.y, p.size, p.color, p.rot);
      } else if (p.kind === 'star') {
        drawPixelStar(p.x, p.y, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  resize();
  return {
    resize,
    firework,
    confettiBurst,
    heartBurst,
    kissBurst,
    clear() {
      particles.length = 0;
    },
    render,
  };
}
