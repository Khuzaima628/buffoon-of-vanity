/* ==========================================================================
   PROJECT P1 — CHAPTER 08: THE LOOKING GLASS (CURSED VENETIAN MIRROR)
   Awwwards-inspired psychological horror combining:
   1. Flickering amber candle beam revealing hidden whispers on pitch-black walls
   2. SVG <feTurbulence> + <feDisplacementMap> liquid mercury distortion
   3. Delayed out-of-sync reflection that turns slowly AFTER your cursor moves
   4. Glowing pinpoint eyes tracking your cursor + verdigris skull bleeding through
   5. Click to SHATTER the glass (procedural spiderweb cracks + spike + chime)
   6. Optional spatial stereo whisper drone (Web Audio StereoPannerNode, OFF default)
   ========================================================================== */

(() => {
  const section = document.getElementById('cursedMirror');
  const mirrorWrap = document.getElementById('mirrorFrame');
  const glass = document.getElementById('mirrorGlass');
  const reflectImg = document.getElementById('mirrorReflectImg');
  const skullEcho = document.getElementById('mirrorSkullEcho');
  const eyeLeft = document.getElementById('mirrorEyeL');
  const eyeRight = document.getElementById('mirrorEyeR');
  const crackCanvas = document.getElementById('mirrorCrackCanvas');
  const crackCtx = crackCanvas ? crackCanvas.getContext('2d') : null;
  const dispMap = document.getElementById('mirrorDispMap');
  const turbEl = document.getElementById('mirrorTurb');
  const captionEl = document.getElementById('mirrorCaption');
  const stareBar = document.getElementById('mirrorStareFill');
  const mendBtn = document.getElementById('mirrorMendBtn');
  const soundBtn = document.getElementById('mirrorSoundBtn');
  const soundLabel = document.getElementById('mirrorSoundLabel');

  if (!section || !glass || !reflectImg) return;

  const CURSED_LINES = [
    'LOOK INTO THE GLASS',
    'IT MOVES A MOMENT AFTER YOU',
    'THAT IS NOT YOUR REFLECTION',
    'DO NOT BREAK THE SURFACE',
    'IT STAYED BEHIND'
  ];

  let isVisible = false;
  let insideMirror = false;
  let curX = 0.5, curY = 0.5;
  let candleX = 0.5, candleY = 0.5;
  // Creepy delayed reflection target (lags dramatically behind cursor!)
  const history = [];
  let reflX = 0, reflY = 0;
  let stareTime = 0;
  let spikeScale = 0;
  let currentScale = 0;
  let crackCount = 0;
  let lastSeedTick = 0;
  let lastTs = 0;

  /* ------------------------------------------------------------------------
     Optional Binaural Spatial Whisper Audio (StereoPannerNode, 0 KB download)
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  let panner = null;
  let whisperGain = null;
  let audioOn = false;

  function initAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();

    // Filtered pink-ish noise creating eerie breathy cathedral whisper
    const bufLen = audioCtx.sampleRate * 2;
    const noiseBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.35;
    }

    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const band = audioCtx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 620;
    band.Q.value = 1.6;

    panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    whisperGain = audioCtx.createGain();
    whisperGain.gain.value = 0;

    if (panner) {
      src.connect(band).connect(panner).connect(whisperGain).connect(audioCtx.destination);
    } else {
      src.connect(band).connect(whisperGain).connect(audioCtx.destination);
    }
    src.start();
  }

  function playGlassCrackSound() {
    if (!audioOn || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      [1820, 2410, 3190, 840].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = i === 3 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.32, now + 0.38);
        g.gain.setValueAtTime(i === 3 ? 0.08 : 0.045, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      });
    } catch (_) {}
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      initAudio();
      if (!audioCtx) return;
      audioOn = !audioOn;
      soundBtn.setAttribute('aria-pressed', String(audioOn));
      if (soundLabel) soundLabel.textContent = audioOn ? 'WHISPER ON' : 'WHISPER OFF';
      if (audioOn) {
        audioCtx.resume().catch(() => {});
        whisperGain.gain.setTargetAtTime(isVisible ? 0.14 : 0, audioCtx.currentTime, 0.3);
      } else {
        whisperGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.25);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Procedural Spiderweb Glass Crack Generator
     ------------------------------------------------------------------------ */
  function resizeCracks() {
    if (!crackCanvas || !glass) return;
    const r = glass.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    crackCanvas.width = Math.max(1, Math.round(r.width * dpr));
    crackCanvas.height = Math.max(1, Math.round(r.height * dpr));
  }
  resizeCracks();
  window.addEventListener('resize', resizeCracks);

  function addSpiderwebCrack(localXFrac, localYFrac) {
    if (!crackCtx || !crackCanvas) return;
    const cw = crackCanvas.width;
    const ch = crackCanvas.height;
    const ox = localXFrac * cw;
    const oy = localYFrac * ch;
    const rays = 8 + Math.floor(Math.random() * 5);

    crackCtx.save();
    crackCtx.lineCap = 'round';
    const rayAngles = [];

    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
      rayAngles.push(a);
      const len = (0.35 + Math.random() * 0.55) * Math.max(cw, ch);
      let x = ox, y = oy;
      let curA = a;
      const segs = 7;

      crackCtx.beginPath();
      crackCtx.moveTo(ox, oy);
      for (let s = 1; s <= segs; s++) {
        curA += (Math.random() - 0.5) * 0.28;
        x += Math.cos(curA) * (len / segs);
        y += Math.sin(curA) * (len / segs);
        crackCtx.lineTo(x, y);
      }
      crackCtx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
      crackCtx.lineWidth = 4;
      crackCtx.stroke();
      crackCtx.strokeStyle = 'rgba(225, 240, 248, 0.85)';
      crackCtx.lineWidth = 1.4;
      crackCtx.stroke();
    }

    // Concentric web cross-links
    [0.12, 0.24, 0.38].forEach((frac) => {
      const rad = frac * Math.min(cw, ch);
      crackCtx.beginPath();
      rayAngles.sort((a, b) => a - b);
      rayAngles.forEach((a, idx) => {
        const px = ox + Math.cos(a) * rad * (0.88 + Math.random() * 0.24);
        const py = oy + Math.sin(a) * rad * (0.88 + Math.random() * 0.24);
        if (idx === 0) crackCtx.moveTo(px, py);
        else crackCtx.lineTo(px, py);
      });
      crackCtx.closePath();
      crackCtx.strokeStyle = 'rgba(215, 232, 242, 0.55)';
      crackCtx.lineWidth = 1.1;
      crackCtx.stroke();
    });

    crackCtx.restore();
  }

  /* ------------------------------------------------------------------------
     Pointer Tracking, Shatter Click & Mend Reset
     ------------------------------------------------------------------------ */
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    curX = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    curY = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    history.push({ t: performance.now(), x: curX - 0.5, y: curY - 0.5 });
    if (history.length > 180) history.shift();

    if (panner && audioCtx && audioOn) {
      panner.pan.setTargetAtTime((curX - 0.5) * 1.8, audioCtx.currentTime, 0.12);
    }
  }, { passive: true });

  glass.addEventListener('pointerenter', () => { insideMirror = true; });
  glass.addEventListener('pointerleave', () => { insideMirror = false; });

  glass.addEventListener('click', (e) => {
    const r = glass.getBoundingClientRect();
    const lx = (e.clientX - r.left) / Math.max(1, r.width);
    const ly = (e.clientY - r.top) / Math.max(1, r.height);
    crackCount++;
    addSpiderwebCrack(lx, ly);
    spikeScale = 115; // violent liquid-glass shockwave!
    stareTime = Math.min(4.0, stareTime + 1.4);
    glass.classList.remove('is-shatter');
    void glass.offsetWidth;
    glass.classList.add('is-shatter');
    playGlassCrackSound();

    if (captionEl) {
      captionEl.textContent = CURSED_LINES[Math.min(CURSED_LINES.length - 1, crackCount)];
      captionEl.classList.add('is-cursed');
    }
  });

  if (mendBtn) {
    mendBtn.addEventListener('click', () => {
      if (crackCtx && crackCanvas) crackCtx.clearRect(0, 0, crackCanvas.width, crackCanvas.height);
      crackCount = 0;
      stareTime = 0;
      spikeScale = 0;
      if (captionEl) {
        captionEl.textContent = CURSED_LINES[0];
        captionEl.classList.remove('is-cursed');
      }
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries.some((en) => en.isIntersecting);
      if (audioOn && whisperGain && audioCtx) {
        whisperGain.gain.setTargetAtTime(isVisible ? 0.14 : 0, audioCtx.currentTime, 0.35);
      }
    }, { rootMargin: '120px 0px' }).observe(section);
  } else {
    isVisible = true;
  }

  /* ------------------------------------------------------------------------
     Main Animation Loop (pauses completely when off-screen!)
     ------------------------------------------------------------------------ */
  function tick(ms) {
    const dt = lastTs ? Math.min(0.1, (ms - lastTs) * 0.001) : 0.016;
    lastTs = ms;

    if (isVisible) {
      const t = ms * 0.001;

      // Flickering candle beam tracks pointer
      candleX += (curX - candleX) * 0.14;
      candleY += (curY - candleY) * 0.14;
      const flicker = 1 + Math.sin(t * 17.3) * 0.04 + Math.sin(t * 7.1) * 0.06;
      section.style.setProperty('--cx', `${(candleX * 100).toFixed(2)}%`);
      section.style.setProperty('--cy', `${(candleY * 100).toFixed(2)}%`);
      section.style.setProperty('--cr', `${(255 * flicker).toFixed(0)}px`);

      // Delayed out-of-sync reflection (~0.95s behind real pointer, inverted horizontally!)
      let targetRX = 0, targetRY = 0;
      const delayTarget = ms - 950;
      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].t <= delayTarget) {
          targetRX = -history[i].x; // eerily wrong horizontal direction!
          targetRY = history[i].y * 0.7;
          break;
        }
      }
      reflX += (targetRX - reflX) * 0.06;
      reflY += (targetRY - reflY) * 0.06;
      reflectImg.style.transform = `scale(1.12) translate3d(${(reflX * 26).toFixed(1)}px, ${(reflY * 18).toFixed(1)}px, 0)`;

      // Track glowing pinpoint eyes subtly toward user's cursor
      const ex = (curX - 0.5) * 9;
      const ey = (curY - 0.5) * 5;
      if (eyeLeft) eyeLeft.style.transform = `translate3d(${ex.toFixed(1)}px, ${ey.toFixed(1)}px, 0)`;
      if (eyeRight) eyeRight.style.transform = `translate3d(${ex.toFixed(1)}px, ${ey.toFixed(1)}px, 0)`;

      // Stare timer ramps up dread & bleeds verdigris skull through the glass!
      if (insideMirror) stareTime = Math.min(4.0, stareTime + dt * 0.85);
      else stareTime = Math.max(0.0, stareTime - dt * 0.25);

      const dread = Math.min(1, stareTime / 3.4);
      if (stareBar) stareBar.style.transform = `scaleX(${dread.toFixed(3)})`;
      if (skullEcho) {
        const pulse = Math.sin(t * 2.1) * 0.06;
        skullEcho.style.opacity = Math.max(0, Math.min(0.92, dread * 0.82 + (crackCount > 0 ? 0.14 : 0) + pulse * dread)).toFixed(3);
        skullEcho.style.transform = `scale(${(1.0 + dread * 0.1).toFixed(3)}) translate3d(${(reflX * -14).toFixed(1)}px, ${(reflY * -10).toFixed(1)}px, 0)`;
      }

      if (captionEl && crackCount === 0 && dread > 0.72) {
        captionEl.textContent = CURSED_LINES[2];
      }

      // Dynamic SVG liquid-mercury distortion
      spikeScale *= 0.86;
      const idleRipple = 2.5 + Math.sin(t * 1.4) * 1.5;
      const targetScale = idleRipple + (insideMirror ? 12 + dread * 24 : 0) + spikeScale;
      currentScale += (targetScale - currentScale) * 0.22;
      if (dispMap) dispMap.setAttribute('scale', currentScale.toFixed(2));
      if (turbEl && ms - lastSeedTick > 140) {
        lastSeedTick = ms;
        turbEl.setAttribute('seed', String(Math.floor(t * 6) % 99));
      }

      if (whisperGain && audioCtx && audioOn) {
        whisperGain.gain.setTargetAtTime(0.09 + dread * 0.16, audioCtx.currentTime, 0.25);
      }

      if (mirrorWrap) {
        mirrorWrap.style.transform = `perspective(1000px) rotateY(${((candleX - 0.5) * 5).toFixed(2)}deg) rotateX(${((0.5 - candleY) * 4).toFixed(2)}deg)`;
      }
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
