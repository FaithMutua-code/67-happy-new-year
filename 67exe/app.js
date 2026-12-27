import { HandLandmarker, FilesetResolver } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm';
import { sixSeven, heart } from './gestures.js';
const $ = id => document.getElementById(id);
const video = $('video'), overlay = $('hands'), fx = $('fx'), g = overlay.getContext('2d'), c = fx.getContext('2d');
let model, stream, detect = null, onWin, state, timers = [], parts = [], sound = true, audio, lastFrame = -1, coolUntil = 0;

function beep(notes) {
  if (!sound || !audio) return;
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.13;
    o.frequency.value = f; v.gain.setValueAtTime(0.12, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.4);
  });
}
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
function burst(x, y, icon, n = 60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = 2 + Math.random() * 7;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, icon, hue: Math.random() * 360 });
  }
}
const numberChar = n => `<span class="num">${n}<i></i><i></i><b></b></span>`;
const log = lines => `<pre>${lines.map(l => '> ' + l).join('\n')}</pre>`;

function show(name, html) {
  state = name; detect = null; $('bar').value = 0; $('hint').textContent = '';
  $('scene').innerHTML = html; document.body.classList.toggle('love', name === 'love');
}
function listen(fn, win) { detect = fn; onWin = win; }

function init() {
  timers.forEach(clearTimeout); timers = []; parts = [];
  show('init', `<h1>2026</h1>${log(['INITIALIZING 67.EXE...', 'SYSTEM STATUS: ONLINE', `WEBCAM: ${stream ? 'ONLINE' : 'WAITING FOR PERMISSION'}`, 'YEAR: 2026', 'AWAITING GESTURE INPUT...'])}<h2 id="msg">${stream ? 'Show me your 6–7.' : ''}</h2>${stream ? '' : '<button id="start">Allow webcam and start</button>'}`);
  if (stream) listen(sixSeven(), transition); else $('start').onclick = start;
}

async function start() {
  audio ||= new AudioContext(); audio.resume();
  try {
    $('hint').textContent = 'Loading hand tracking...';
    if (!model) {
      const files = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      model = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' },
        runningMode: 'VIDEO', numHands: 2 });
    }
    await camOn(); init();
  } catch (e) {
    console.error(e);
    $('hint').textContent = e.name === 'NotAllowedError' ? 'Camera blocked. Allow it from the address bar, then try again.'
      : e.name === 'NotFoundError' ? 'No camera found. Connect one and try again.'
      : 'Could not start. Check your internet, close other apps using the camera, and retry.';
  }
}
async function camOn() {
  stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
  video.srcObject = stream; await video.play();
  overlay.width = 640; overlay.height = 480; $('camBtn').textContent = 'Camera off';
}

function transition() {
  show('bye', `${numberChar(6)}<h2>2026: “Thanks for the memories!”</h2>`); beep([523, 440, 349]);
  later(3000, () => { show('hi', `${numberChar(7)}<h2>2027: “Your next chapter starts now!”</h2>`); beep([392, 523, 659, 784]); });
  later(6000, () => { show('unlock', `<h1>2026 → 2027</h1><h2>🏆 Achievement unlocked: new year</h2>`); burst(innerWidth / 2, innerHeight / 2, null, 150); });
  later(9000, () => { show('party', `<h1>HAPPY NEW YEAR 2027!</h1><h2>New year. New memories. New possibilities.</h2>`); beep([523, 659, 784, 1047]); });
  later(16000, () => show('wait', `<h2>WAIT... ONE MORE THING.</h2>`));
  later(18500, () => {
    show('ask', `<div class="heart">💗</div><h2>Can you send some love?</h2><p>Make a heart with your hands. ❤️</p>`);
    listen(heart(), love);
  });
}
function love() {
  show('love', `<div class="heart">❤️</div><h1 style="font-size:clamp(2.5rem,7vw,6rem)">I LOVE YOU ALL! ❤️</h1><h2 style="font-size:1.5rem">May 2027 be filled with love, laughter, beautiful memories and answered prayers.</h2>${log(['LOVE_TRANSMISSION.EXE', 'RECIPIENT: EVERYONE', 'STATUS: SUCCESSFULLY SENT <3'])}`);
  beep([659, 784, 988, 1319]); burst(innerWidth / 2, innerHeight / 3, '💖', 200);
}

function loop(now) {
  requestAnimationFrame(loop);
  if (stream && model && video.currentTime !== lastFrame) {
    lastFrame = video.currentTime;
    const hands = model.detectForVideo(video, now).landmarks;
    g.clearRect(0, 0, 640, 480); g.fillStyle = '#6dffa8';
    hands.flat().forEach(p => g.fillRect(p.x * 640 - 3, p.y * 480 - 3, 6, 6));
    if (detect && now > coolUntil) {
      const r = detect(hands, now);
      $('bar').value = r.score; $('hint').textContent = `${r.hint} (${Math.round(r.score * 100)}%)`;
      if (r.score >= 0.95) { coolUntil = now + 2000; detect = null; onWin(); }
    }
  }
  if (fx.width !== innerWidth || fx.height !== innerHeight) { fx.width = innerWidth; fx.height = innerHeight; }
  c.clearRect(0, 0, fx.width, fx.height);
  if ((state === 'party' || state === 'unlock') && Math.random() < 0.04) burst(Math.random() * fx.width, Math.random() * fx.height / 2, null, 45);
  const icon = state === 'love' ? '💕' : '✦';
  if (parts.length < 500 && Math.random() < (state === 'love' ? 0.6 : 0.1))
    parts.push({ x: Math.random() * fx.width, y: fx.height, vx: 0, vy: -1 - Math.random() * 2, life: 3, icon, hue: 260 });
  parts = parts.filter(p => (p.life -= 0.012) > 0);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; if (p.life <= 1) p.vy += 0.07;
    c.globalAlpha = Math.min(p.life, 1); c.fillStyle = `hsl(${p.hue} 95% 70%)`;
    if (p.icon) { c.font = '22px sans-serif'; c.fillText(p.icon, p.x, p.y); } else c.fillRect(p.x, p.y, 5, 8);
  }
}

$('camBtn').onclick = async () => {
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; g.clearRect(0, 0, 640, 480); $('camBtn').textContent = 'Camera on'; $('hint').textContent = 'Camera is off'; }
  else if (model) await camOn(); else start();
};
$('sndBtn').onclick = e => { sound = !sound; e.target.textContent = sound ? 'Sound on' : 'Sound off'; };
$('restart').onclick = init;
init(); requestAnimationFrame(loop);
