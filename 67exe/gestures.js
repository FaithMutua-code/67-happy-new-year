const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.75); // 0.75 corrects 4:3 video
const size = h => dist(h[0], h[9]); // wrist to middle knuckle

// 6-7: two hands see-sawing over time
export function sixSeven() {
  let log = [];
  return (hands, now) => {
    log = log.filter(p => now - p.t < 2500);
    if (hands.length < 2) return { score: 0, hint: 'Show both hands' };
    const [a, b] = [...hands].sort((p, q) => p[0].x - q[0].x);
    log.push({ t: now, a: a[0].y, b: b[0].y });
    let side = 0, swaps = 0;
    for (const p of log) {
      const d = p.a - p.b;
      const s = d > 0.07 ? 1 : d < -0.07 ? -1 : 0;
      if (s && s !== side) { if (side) swaps++; side = s; }
    }
    const range = k => Math.max(...log.map(p => p[k])) - Math.min(...log.map(p => p[k]));
    const both = Math.min(range('a'), range('b')) > 0.06; // one still hand doesn't count
    const score = Math.min(swaps / 3, 1) * (both ? 1 : 0.4);
    return { score, hint: both ? 'Yesss, keep see-sawing' : 'Palms up, move BOTH hands up and down in turns' };
  };
}

// Heart: index tips touch on top, thumb tips touch below, knuckles bulge out
export function heart() {
  let score = 0, last = 0;
  return (hands, now) => {
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    let ok = false, hint = 'Show both hands';
    if (hands.length === 2) {
      const [a, b] = hands, s = (size(a) + size(b)) / 2;
      const index = dist(a[8], b[8]) < s * 0.6, thumb = dist(a[4], b[4]) < s * 0.6;
      const shape = (a[4].y + b[4].y - a[8].y - b[8].y) / 2 > s * 0.4 && dist(a[6], b[6]) > dist(a[8], b[8]) + s * 0.2;
      ok = index && thumb && shape;
      hint = !index ? 'Touch your index fingertips' : !thumb ? 'Touch your thumb tips' : !shape ? 'Curve your fingers, thumbs pointing down' : 'Hold it...';
    }
    score = Math.max(0, Math.min(1, score + (ok ? dt / 0.9 : -dt * 1.5)));
    return { score, hint };
  };
}
