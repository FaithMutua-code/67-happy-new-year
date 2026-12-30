import { SCENES, TIMINGS, SENDER_NAME } from '../config.js';
import {
  goldenCharSVG,
  trophyStickerSVG,
  heartStickerSVG,
  handIconHintSVG,
} from '../render/stickers.js';

function terminalHTML(lines, withCursor = false) {
  const body = lines.map((l) => `<div class="terminal-line">${l}</div>`).join('');
  return `<div class="terminal-box">${body}${withCursor ? '<span class="terminal-cursor"></span>' : ''}</div>`;
}

// Manages the 7-scene experience cleanly with timers, cooldowns, and zero fake gesture buttons.
export function createSceneManager({
  sceneSlot,
  meterIcon,
  hintText,
  meterFill,
  meterPct,
  meterWrap,
  audio,
  fx,
  cat,
  skeleton,
  onStartCamera,
  onSceneChange,
  hasCamera,
}) {
  let current = SCENES.BOOT;
  let timers = [];
  let heart3dCanvas = null;
  let heart3dCtx = null;

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
  }

  function later(ms, fn) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function setMeter(score, hint, iconMode = '') {
    const pct = Math.round(Math.max(0, Math.min(1, score)) * 100);
    meterFill.style.width = `${pct}%`;
    meterPct.textContent = `${pct}%`;
    meterWrap.setAttribute('aria-valuenow', String(pct));
    if (hint !== undefined) hintText.textContent = hint;
    if (iconMode !== null) {
      meterIcon.innerHTML = handIconHintSVG(iconMode);
    }
  }

  function setScene(next, html, bodyClass = '') {
    current = next;
    document.body.className = bodyClass;
    sceneSlot.innerHTML = html;
    heart3dCanvas = document.getElementById('heart3d-canvas');
    heart3dCtx = heart3dCanvas ? heart3dCanvas.getContext('2d') : null;
    onSceneChange?.(next);
  }

  function typeBootLines(lines) {
    const box = document.getElementById('boot-log');
    if (!box) return;
    box.innerHTML = '';
    lines.forEach((line, idx) => {
      later(idx * 240, () => {
        const div = document.createElement('div');
        div.className = 'terminal-line';
        div.textContent = line;
        box.appendChild(div);
        if (idx < lines.length - 1) audio.bootBlip();
      });
    });
  }

  function setOsd(dateStr, timeStr) {
    const d = document.getElementById('osd-date');
    const t = document.getElementById('osd-time');
    if (d) d.textContent = dateStr;
    if (t) t.textContent = timeStr;
  }

  function triggerFlash() {
    const el = document.getElementById('cam-flash');
    if (!el) return;
    el.classList.remove('pop');
    // Force reflow so rapid replays re-trigger cleanly
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function enterBoot() {
    clearTimers();
    fx.clear();
    skeleton.reset();
    setOsd('DEC 31, 2026', '23:59:55');
    const camLive = hasCamera();

    if (camLive) {
      enterSixSeven();
      return;
    }

    setScene(
      SCENES.BOOT,
      `
      <div class="boot-row">
        <div class="big-year">2026</div>
        <div class="terminal-box" id="boot-log"></div>
      </div>
      <div class="boot-row" style="gap: 12px;">
        <button id="start-btn" class="chunky-btn btn-primary" type="button">Allow webcam &amp; start</button>
      </div>
      `
    );

    typeBootLines([
      '67.exe',
      'year: 2026',
      'waiting for camera...',
    ]);
    setMeter(0, 'allow the camera whenever you’re ready', 'six_seven');

    const btn = document.getElementById('start-btn');
    if (btn) btn.onclick = () => onStartCamera?.();
  }

  function enterSixSeven() {
    clearTimers();
    setOsd('DEC 31, 2026', '23:59:55');
    setScene(
      SCENES.SIX_SEVEN,
      `
      <div class="boot-row" style="gap: 16px;">
        <div class="big-year" style="font-size: clamp(2.8rem, 6vw, 4.4rem);">2026</div>
        <div class="bounce-badges">
          <span class="num-pill" id="pill-6">6</span>
          <span class="num-pill" id="pill-7">7</span>
        </div>
        <div class="bounce-pips" aria-label="Bounce progress">
          <span class="pip" id="pip-1"></span>
          <span class="pip" id="pip-2"></span>
        </div>
      </div>
      `
    );
    setMeter(0, 'both hands up, palms facing up', 'six_seven');
  }

  function updateBouncePills(meta) {
    const p6 = document.getElementById('pill-6');
    const p7 = document.getElementById('pill-7');
    if (p6 && p7 && meta) {
      p6.classList.toggle('active', Boolean(meta.leftUp));
      p7.classList.toggle('active', Boolean(meta.rightUp));
    }
    const swaps = meta?.swaps || 0;
    for (let i = 1; i <= 2; i++) {
      const pip = document.getElementById(`pip-${i}`);
      if (pip) pip.classList.toggle('lit', swaps >= i);
    }
  }

  function runTransitionSequence() {
    clearTimers();
    cat.triggerHop(6.5);
    audio.byeSix();

    // 3a. Cute golden 6
    setOsd('DEC 31, 2026', '23:59:56');
    setScene(
      SCENES.SHOW_SIX,
      `
      <div class="char-row">
        ${goldenCharSVG(6)}
        <div>
          <div class="prompt-sticker gold" style="margin-bottom:8px;">2026:</div>
          <h2 class="scene-quote">thanks for the memories.</h2>
        </div>
      </div>
      `
    );
    setMeter(1, 'bye 2026.', '');

    // 3b. Cute golden 7
    later(TIMINGS.sixToSevenMs, () => {
      audio.hiSeven();
      cat.triggerHop(6);
      setOsd('DEC 31, 2026', '23:59:57');
      setScene(
        SCENES.SHOW_SEVEN,
        `
        <div class="char-row">
          ${goldenCharSVG(7)}
          <div>
            <div class="prompt-sticker lav" style="margin-bottom:8px;">2027:</div>
            <h2 class="scene-quote">your turn now.</h2>
          </div>
        </div>
        `
      );
      setMeter(1, 'hey 2027.', '');
    });

    // 3c. 2026 -> 2027 Achievement Unlocked (cat puts on party hat!)
    later(TIMINGS.sevenToUnlockMs, () => {
      audio.achievement();
      fx.confettiBurst(window.innerWidth / 2, window.innerHeight * 0.45, 58);
      setScene(
        SCENES.UNLOCK,
        `
        <div class="big-year year-party">2026<span class="year-arrow" aria-hidden="true">→</span>2027</div>
        <div class="unlock-banner">
          ${trophyStickerSVG()}
          <div>
            <div class="unlock-kicker">unlocked</div>
            <div class="unlock-title">made it to 2027.</div>
          </div>
        </div>
        `
      );
      setMeter(1, 'made it.', '');
    });

    // 3d. Punchy 3... 2... 1... countdown synced to fake midnight camcorder clock!
    const tBase = TIMINGS.unlockToCountdownMs;
    const step = TIMINGS.countdownStepMs;

    later(tBase, () => {
      audio.countdownTick(3);
      setOsd('DEC 31, 2026', '23:59:57');
      setScene(SCENES.COUNTDOWN, `<div class="countdown-num">3</div>`);
    });
    later(tBase + step, () => {
      audio.countdownTick(2);
      setOsd('DEC 31, 2026', '23:59:58');
      setScene(SCENES.COUNTDOWN, `<div class="countdown-num">2</div>`);
    });
    later(tBase + step * 2, () => {
      audio.countdownTick(1);
      setOsd('DEC 31, 2026', '23:59:59');
      setScene(SCENES.COUNTDOWN, `<div class="countdown-num">1</div>`);
    });

    // 4. MIDNIGHT! JAN 1, 2027 00:00:00 — Happy New Year 2027 party
    const tParty = tBase + step * 3;
    later(tParty, () => {
      setOsd('JAN 1, 2027', '00:00:00');
      audio.midnightChime();
      audio.partyFanfare();
      cat.triggerHop(6.8);
      fx.firework(window.innerWidth * 0.25, window.innerHeight * 0.26);
      fx.firework(window.innerWidth * 0.75, window.innerHeight * 0.26);
      fx.confettiBurst(window.innerWidth / 2, window.innerHeight * 0.35, 58);
      setScene(
        SCENES.PARTY,
        `
        <div class="big-year year-party">happy 2027.</div>
        <div class="prompt-sticker pink">new year. good people. more memories.</div>
        `
      );
      setMeter(1, 'Happy 2027!! Watch the fireworks!', '');
    });

    // 5a. Wait... one more thing
    const tWait = tParty + TIMINGS.partyDurationMs;
    later(tWait, () => {
      audio.waitChord();
      setScene(
        SCENES.WAIT,
        `<div class="wait-stamp">wait — one more thing.</div>`
      );
      setMeter(0, 'Hold on... one tiny request...', '');
    });

    // 5b. Ask for two-hand heart
    later(tWait + TIMINGS.waitDurationMs, () => {
      setScene(
        SCENES.ASK_HEART,
        `
        <div class="heart-ask-row">
          ${heartStickerSVG(56)}
          <div style="text-align:left;">
            <h2 class="scene-quote" style="font-size:clamp(1.35rem,2.7vw,1.85rem);">can you send some love?</h2>
          </div>
        </div>
        `
      );
      setMeter(0, 'hands together for a heart', 'heart');
    });
  }

  function enterLove() {
    clearTimers();
    setOsd('JAN 1, 2027', '00:00:00');
    triggerFlash();
    audio.shutterClick();
    audio.heartLove();
    cat.triggerHop(5.8);
    fx.heartBurst(window.innerWidth / 2, window.innerHeight * 0.42, 34);
    setScene(
      SCENES.LOVE,
      `
      <div class="love-grid">
        <canvas id="heart3d-canvas" width="200" height="200" aria-label="3D rotating heart"></canvas>
        <div class="love-copy">
          <h1 class="love-headline">i love you all. ${heartStickerSVG(32)}</h1>
          <p class="love-wish">
            wishing you a calm, happy, loud, unforgettable 2027.
          </p>
          ${terminalHTML([
            'love_note.exe',
            'to: everyone',
            'status: sent &lt;3',
          ])}
          <p class="signoff">— from ${SENDER_NAME}</p>
        </div>
      </div>
      `,
      'mode-love'
    );
    setMeter(1, 'love sent <3', 'heart');
  }

  return {
    getScene: () => current,
    enterBoot,
    enterSixSeven,
    runTransitionSequence,
    enterLove,
    updateBouncePills,
    setMeter,
    getHeart3DTarget: () => (heart3dCanvas && heart3dCtx ? { canvas: heart3dCanvas, ctx: heart3dCtx } : null),
    dispose: clearTimers,
  };
}
