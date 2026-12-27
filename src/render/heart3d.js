// Procedural 3D rotating heart rendered smoothly on a lightweight 2D canvas.
// Uses a parametric heart surface with faceted retro shading, chunky silhouette,
// and sparkle highlights — feels handmade and runs at 60fps with zero WebGL overhead.

function createHeartPoints() {
  const quads = [];
  const uSteps = 22;
  const vSteps = 10;

  // Classic 2D heart curve extruded into a plump 3D pillow heart
  function heartXY(t) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return [x, y];
  }

  for (let i = 0; i < uSteps; i++) {
    const u0 = (i / uSteps) * Math.PI * 2;
    const u1 = ((i + 1) / uSteps) * Math.PI * 2;
    const [x0, y0] = heartXY(u0);
    const [x1, y1] = heartXY(u1);

    for (let j = 0; j < vSteps; j++) {
      const a0 = -Math.PI / 2 + (j / vSteps) * Math.PI;
      const a1 = -Math.PI / 2 + ((j + 1) / vSteps) * Math.PI;
      const r0 = Math.cos(a0);
      const r1 = Math.cos(a1);
      const z0 = Math.sin(a0) * 8.2;
      const z1 = Math.sin(a1) * 8.2;

      const p0 = { x: x0 * r0, y: y0 * r0, z: z0 * (0.45 + 0.55 * Math.max(0.2, Math.abs(Math.sin(u0)))) };
      const p1 = { x: x1 * r0, y: y1 * r0, z: z0 * (0.45 + 0.55 * Math.max(0.2, Math.abs(Math.sin(u1)))) };
      const p2 = { x: x1 * r1, y: y1 * r1, z: z1 * (0.45 + 0.55 * Math.max(0.2, Math.abs(Math.sin(u1)))) };
      const p3 = { x: x0 * r1, y: y0 * r1, z: z1 * (0.45 + 0.55 * Math.max(0.2, Math.abs(Math.sin(u0)))) };
      quads.push([p0, p1, p2, p3]);
    }
  }
  return quads;
}

const HEART_QUADS = createHeartPoints();

function rotatePt(p, ry, rx) {
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { x: x1, y: y2, z: z2 };
}

export function drawHeart3D(ctx, width, height, timeSec) {
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2 + 2;
  const beat = 1 + Math.sin(timeSec * 5.2) * 0.055 + Math.max(0, Math.sin(timeSec * 2.6)) * 0.03;
  const baseScale = (Math.min(width, height) / 36) * beat;
  const ry = Math.sin(timeSec * 1.15) * 0.5;
  const rx = -0.1 + Math.sin(timeSec * 1.6) * 0.08;
  const camZ = 56;

  // Light vector (top-left front)
  const lx = -0.45, ly = -0.58, lz = 0.68;

  const projected = [];
  for (let i = 0; i < HEART_QUADS.length; i++) {
    const q = HEART_QUADS[i];
    const r0 = rotatePt(q[0], ry, rx);
    const r1 = rotatePt(q[1], ry, rx);
    const r2 = rotatePt(q[2], ry, rx);
    const r3 = rotatePt(q[3], ry, rx);

    // Face normal for back-face culling + shading
    const ux = r1.x - r0.x, uy = r1.y - r0.y, uz = r1.z - r0.z;
    const vx = r3.x - r0.x, vy = r3.y - r0.y, vz = r3.z - r0.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;

    // Average centroid to orient normal outward
    const mz = (r0.z + r1.z + r2.z + r3.z) / 4;
    if (nz < -0.15) continue;

    const shade = Math.max(0, nx * lx + ny * ly + nz * lz);
    const proj = (p) => {
      const f = camZ / (camZ - p.z);
      return { x: cx + p.x * baseScale * f, y: cy + p.y * baseScale * f };
    };
    projected.push({
      pts: [proj(r0), proj(r1), proj(r2), proj(r3)],
      z: mz,
      shade,
    });
  }

  projected.sort((a, b) => a.z - b.z);

  // Chunky sticker shadow silhouette underneath
  ctx.save();
  ctx.translate(4, 6);
  ctx.fillStyle = '#0d1026';
  for (const f of projected) {
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    ctx.lineTo(f.pts[1].x, f.pts[1].y);
    ctx.lineTo(f.pts[2].x, f.pts[2].y);
    ctx.lineTo(f.pts[3].x, f.pts[3].y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Faceted cel-shaded heart (gives handmade retro 3D vibe!)
  for (const f of projected) {
    let color = '#b9347e';
    if (f.shade > 0.78) color = '#fff0f7';
    else if (f.shade > 0.56) color = '#ff92c9';
    else if (f.shade > 0.34) color = '#ff5cad';
    else if (f.shade > 0.16) color = '#e03e8c';

    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    ctx.lineTo(f.pts[1].x, f.pts[1].y);
    ctx.lineTo(f.pts[2].x, f.pts[2].y);
    ctx.lineTo(f.pts[3].x, f.pts[3].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Orbiting pixel sparkles around the 3D heart
  for (let i = 0; i < 4; i++) {
    const ang = timeSec * 1.6 + i * (Math.PI / 2);
    const sx = cx + Math.cos(ang) * (width * 0.42);
    const sy = cy + Math.sin(ang * 1.3) * (height * 0.32);
    const r = 3.5 + Math.sin(timeSec * 5 + i) * 1.5;
    ctx.fillStyle = i % 2 === 0 ? '#ffd45c' : '#fff7e8';
    ctx.strokeStyle = '#0d1026';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 2);
    ctx.lineTo(sx + r * 0.7, sy - r * 0.7);
    ctx.lineTo(sx + r * 2, sy);
    ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
    ctx.lineTo(sx, sy + r * 2);
    ctx.lineTo(sx - r * 0.7, sy + r * 0.7);
    ctx.lineTo(sx - r * 2, sy);
    ctx.lineTo(sx - r * 0.7, sy - r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
