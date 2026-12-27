import { SCENES, TIMINGS } from '../config.js';
import {
  goldenCharSVG,
  trophyStickerSVG,
  heartStickerSVG,
  bouquetStickerSVG,
  kissStickerSVG,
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

  function enterBoot() {
    clearTimers();
    fx.clear();
    skeleton.reset();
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
        <div class="prompt-sticker">Show me your 6–7.</div>
      </div>
      `
    );

    typeBootLines([
      '67.EXE',
      'CAMERA: WAITING FOR PERMISSION',
      'YEAR: 2026',
      'READY FOR YOUR 6-7...',
    ]);
    setMeter(0, 'tap “Allow webcam & start” when you’re ready', 'six_seven');

    const btn = document.getElementById('start-btn');
    if (btn) btn.onclick = () => onStartCamera?.();
  }

  function enterSixSeven() {
    clearTimers();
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
          <span class="pip" id="pip-3"></span>
        </div>
      </div>
      <div class="prompt-sticker gold">Show me your 6–7. bounce both hands 3×</div>
      `
    );
    setMeter(0, '0/2 hands — lift both palms up', 'six_seven');
  }

  function updateBouncePills(meta) {
    const p6 = document.getElementById('pill-6');
    const p7 = document.getElementById('pill-7');
    if (p6 && p7 && meta) {
      p6.classList.toggle('active', Boolean(meta.leftUp));
      p7.classList.toggle('active', Boolean(meta.rightUp));
    }
    const swaps = meta?.swaps || 0;
    for (let i = 1; i <= 3; i++) {
      const pip = document.getElementById(`pip-${i}`);
      if (pip) pip.classList.toggle('lit', swaps >= i);
    }
  }

  function runTransitionSequence() {
    clearTimers();
    cat.triggerHop(6.5);
    audio.byeSix();

    // 3a. Cute golden 6
    setScene(
      SCENES.SHOW_SIX,
      `
      <div class="char-row">
        ${goldenCharSVG(6)}
        <div>
          <div class="prompt-sticker gold" style="margin-bottom:8px;">2026 says:</div>
          <h2 class="scene-quote">“Thanks for the memories!”</h2>
        </div>
      </div>
      `
    );
    setMeter(1, 'Bye 2026... thanks for everything!', '');

    // 3b. Cute golden 7
    later(TIMINGS.sixToSevenMs, () => {
      audio.hiSeven();
      cat.triggerHop(6);
      setScene(
        SCENES.SHOW_SEVEN,
        `
        <div class="char-row">
          ${goldenCharSVG(7)}
          <div>
            <div class="prompt-sticker lav" style="margin-bottom:8px;">2027 says:</div>
            <h2 class="scene-quote">“Your next chapter starts now!”</h2>
          </div>
        </div>
        `
      );
      setMeter(1, 'Hello 2027... let’s make it a good one!', '');
    });

    // 3c. 2026 -> 2027 Achievement Unlocked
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
            <div class="unlock-kicker">new chapter unlocked</div>
            <div class="unlock-title">Goodbye 2026, hey 2027!</div>
          </div>
        </div>
        `
      );
      setMeter(1, 'Achievement unlocked: new year!', '');
    });

    // 4. Happy New Year 2027 party
    later(TIMINGS.unlockToPartyMs, () => {
      audio.partyFanfare();
      fx.firework(window.innerWidth * 0.25, window.innerHeight * 0.26);
      fx.firework(window.innerWidth * 0.75, window.innerHeight * 0.26);
      fx.confettiBurst(window.innerWidth / 2, window.innerHeight * 0.35, 52);
      setScene(
        SCENES.PARTY,
        `
        <div class="big-year year-party">HAPPY NEW YEAR 2027!</div>
        <div class="prompt-sticker pink">New year. New memories. New possibilities.</div>
        `
      );
      setMeter(1, 'Happy 2027!! Watch the fireworks!', '');
    });

    // 5a. Wait... one more thing
    later(TIMINGS.partyToWaitMs, () => {
      audio.waitChord();
      setScene(
        SCENES.WAIT,
        `<div class="wait-stamp">WAIT... ONE MORE THING.</div>`
      );
      setMeter(0, 'Hold on... one tiny request...', '');
    });

    // 5b. Ask for two-hand heart
    later(TIMINGS.waitToAskHeartMs, () => {
      setScene(
        SCENES.ASK_HEART,
        `
        <div class="heart-ask-row">
          ${heartStickerSVG(56)}
          <div style="text-align:left;">
            <h2 class="scene-quote" style="font-size:clamp(1.35rem,2.7vw,1.85rem);">Can you send some love?</h2>
            <p class="scene-sub">Make a heart with your hands.</p>
          </div>
        </div>
        `
      );
      setMeter(0, 'bring both hands up to make a heart', 'heart');
    });
  }

  function enterLove() {
    clearTimers();
    audio.heartLove();
    fx.heartBurst(window.innerWidth / 2, window.innerHeight * 0.42, 34);
    setScene(
      SCENES.LOVE,
      `
      <div class="love-grid">
        <canvas id="heart3d-canvas" width="200" height="200" aria-label="3D rotating heart"></canvas>
        <div class="love-copy">
          <h1 class="love-headline">I LOVE YOU ALL! ${heartStickerSVG(34)}</h1>
          <p class="love-wish">
            May 2027 be filled with love, laughter, beautiful memories and answered prayers.
          </p>
          ${terminalHTML([
            'LOVE_TRANSMISSION.EXE',
            'RECIPIENT: EVERYONE',
            'STATUS: SUCCESSFULLY SENT &lt;3',
          ])}
        </div>
      </div>
      `,
      'mode-love'
    );
    setMeter(1, 'Transmission sent to everyone <3', 'heart');

    // Scene 7: After 6 seconds, prompt for the loose fist bouquet!
    later(TIMINGS.loveToBouquetPromptMs, () => {
      setScene(
        SCENES.ASK_BOUQUET,
        `
        <div class="heart-ask-row">
          ${bouquetStickerSVG(58)}
          <div style="text-align:left;">
            <div class="prompt-sticker gold" style="margin-bottom:5px;">one little gift</div>
            <h2 class="scene-quote" style="font-size:clamp(1.2rem,2.4vw,1.65rem);">
              Hold out your hand like you’re holding something.
            </h2>
          </div>
        </div>
        `,
        'mode-bouquet'
      );
      setMeter(0, 'cup your hand softly like holding flowers', 'fist');
    });
  }

  function enterBouquet() {
    clearTimers();
    audio.bouquetBloom();
    fx.confettiBurst(window.innerWidth / 2, window.innerHeight * 0.36, 36);
    setScene(
      SCENES.BOUQUET,
      `
      <div class="bouquet-row">
        ${bouquetStickerSVG(66)}
        <div style="text-align:left;">
          <h2 class="scene-quote" style="font-size:clamp(1.35rem,2.8vw,2rem);">
            These are for you. Happy 2027!
          </h2>
          <p class="note-scribble">move your hand around — they’ll follow you</p>
        </div>
      </div>
      `,
      'mode-bouquet'
    );
    setMeter(1, 'these are for you — move your hand around!', 'fist');

    // Scene 8: Blow a kiss after the flowers!
    later(TIMINGS.bouquetToKissPromptMs, () => {
      setScene(
        SCENES.ASK_KISS,
        `
        <div class="heart-ask-row">
          ${kissStickerSVG(68)}
          <div style="text-align:left;">
            <div class="prompt-sticker pink" style="margin-bottom:5px;">one last thing</div>
            <h2 class="scene-quote" style="font-size:clamp(1.25rem,2.6vw,1.8rem);">
              Blow them a kiss!
            </h2>
            <p class="scene-sub">Bring one hand to your lips, then open it out toward the camera.</p>
          </div>
        </div>
        `,
        'mode-love'
      );
      setMeter(0, 'bring one hand up near your lips', 'kiss');
    });
  }

  function enterKiss(originNorm) {
    clearTimers();
    audio.kissWhoosh();
    const bx = originNorm ? window.innerWidth * (0.3 + (1 - originNorm.x) * 0.4) : window.innerWidth / 2;
    const by = originNorm ? window.innerHeight * (0.18 + originNorm.y * 0.32) : window.innerHeight * 0.32;
    fx.kissBurst(bx, by, 38);
    cat.triggerHop(6.2);
    setScene(
      SCENES.KISS,
      `
      <div class="bouquet-row">
        ${kissStickerSVG(82)}
        <div style="text-align:left;">
          <h2 class="love-headline" style="font-size:clamp(1.6rem,3.4vw,2.4rem);">
            MWAH! Happy 2027!
          </h2>
          <p class="love-wish">sending you the biggest kiss for the new year.</p>
        </div>
      </div>
      `,
      'mode-love'
    );
    setMeter(1, 'sent with love — happy 2027!', 'kiss');
  }

  return {
    getScene: () => current,
    enterBoot,
    enterSixSeven,
    runTransitionSequence,
    enterLove,
    enterBouquet,
    enterKiss,
    updateBouncePills,
    setMeter,
    getHeart3DTarget: () => (heart3dCanvas && heart3dCtx ? { canvas: heart3dCanvas, ctx: heart3dCtx } : null),
    dispose: clearTimers,
  };
}
