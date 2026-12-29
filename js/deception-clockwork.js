/* ==========================================================================
   PROJECT P1 — SECTION 6: DECEPTION (HORROR CLOCKWORK & BLEEDING MARBLE)
   Bruised dark marble outer skin -> Jagged bloodied torn-stone hover wound ->
   Rusted antique iron/bone-brass gears stuttering like a dying heart,
   weeping arterial veins, exact-aligned hollow-socket tracking eyes,
   radiating fractures, ash/blood motes, and optional haunted clockwork audio!
   ========================================================================== */

(() => {
  const section = document.getElementById('deceptionStage');
  const canvas = document.getElementById('deceptionCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const vignetteEl = document.getElementById('deceptionVignette');
  const whisperEl = document.getElementById('deceptionWhisper');
  const soundBtn = document.getElementById('deceptionSoundBtn');
  const soundLabel = document.getElementById('deceptionSoundLabel');
  if (!section || !canvas || !ctx) return;

  // Offscreen buffers for razor-clean layered compositing
  const clockCanvas = document.createElement('canvas');
  const clockCtx = clockCanvas.getContext('2d');
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');

  // Exact normalized crop rect of buffoon-statue-marble.png inside buffoon-hero.jpg (1344x756)
  const SIL_RECT = { x: 440 / 1344, y: 140 / 756, w: 509 / 1344, h: 616 / 756 };

  // Exact mask eye sockets inside buffoon-marble-veined.jpg (1344x756)
  const EYES = [
    { u: 0.478, v: 0.362 },
    { u: 0.511, v: 0.340 }
  ];

  const skinImg = new Image();
  skinImg.src = 'assets/buffoon-marble-veined.jpg';
  const silImg = new Image();
  silImg.src = 'assets/buffoon-statue-marble.png';

  // Meshing Antique Baroque Gear train (normalized in 1344x756 image coords)
  const GEARS = [
    // Chest / Brooch primary escapement cluster
    { u: 0.502, v: 0.625, r: 0.044, teeth: 18, spokes: 6, speed: 0.46,  phase: 0.0, ruby: true,  tone: 'bloodBronze' },
    { u: 0.556, v: 0.660, r: 0.036, teeth: 14, spokes: 5, speed: -0.58, phase: 0.4, ruby: true,  tone: 'rustedIron' },
    { u: 0.448, v: 0.652, r: 0.032, teeth: 12, spokes: 5, speed: -0.66, phase: 0.2, ruby: false, tone: 'oxidized' },
    { u: 0.505, v: 0.720, r: 0.052, teeth: 22, spokes: 6, speed: -0.36, phase: 0.1, ruby: true,  tone: 'boneGold' },
    { u: 0.578, v: 0.728, r: 0.028, teeth: 11, spokes: 4, speed: 0.72,  phase: 0.7, ruby: false, tone: 'rustedIron' },
    { u: 0.428, v: 0.718, r: 0.038, teeth: 16, spokes: 6, speed: 0.50,  phase: 0.3, ruby: true,  tone: 'bloodBronze' },
    // Right shoulder / sleeve mechanism (default open wound peek!)
    { u: 0.614, v: 0.648, r: 0.034, teeth: 14, spokes: 5, speed: 0.54,  phase: 0.5, ruby: true,  tone: 'boneGold' },
    { u: 0.596, v: 0.588, r: 0.026, teeth: 11, spokes: 4, speed: -0.68, phase: 0.2, ruby: false, tone: 'oxidized' },
    { u: 0.642, v: 0.706, r: 0.032, teeth: 13, spokes: 5, speed: -0.56, phase: 0.6, ruby: false, tone: 'rustedIron' },
    { u: 0.556, v: 0.564, r: 0.024, teeth: 10, spokes: 4, speed: 0.78,  phase: 0.0, ruby: false, tone: 'bloodBronze' },
    // Left shoulder / arm mechanism
    { u: 0.440, v: 0.578, r: 0.026, teeth: 11, spokes: 4, speed: -0.72, phase: 0.3, ruby: false, tone: 'boneGold' },
    { u: 0.398, v: 0.678, r: 0.030, teeth: 12, spokes: 5, speed: 0.60,  phase: 0.9, ruby: true,  tone: 'bloodBronze' },
    { u: 0.402, v: 0.768, r: 0.035, teeth: 15, spokes: 5, speed: -0.49, phase: 0.1, ruby: false, tone: 'oxidized' },
    // Neck & Collar fine watchwork
    { u: 0.496, v: 0.495, r: 0.024, teeth: 12, spokes: 4, speed: 0.88,  phase: 0.2, ruby: true,  tone: 'rustedIron' },
    { u: 0.525, v: 0.528, r: 0.019, teeth: 9,  spokes: 3, speed: -1.16, phase: 0.5, ruby: false, tone: 'boneGold' },
    { u: 0.468, v: 0.524, r: 0.018, teeth: 9,  spokes: 3, speed: -1.14, phase: 0.1, ruby: false, tone: 'bloodBronze' },
    // Inside the Porcelain Mask & Crown
    { u: 0.495, v: 0.372, r: 0.030, teeth: 16, spokes: 6, speed: 0.58,  phase: 0.0, ruby: true,  tone: 'oxidized' },
    { u: 0.525, v: 0.336, r: 0.020, teeth: 10, spokes: 4, speed: -0.92, phase: 0.3, ruby: false, tone: 'rustedIron' },
    { u: 0.466, v: 0.340, r: 0.019, teeth: 10, spokes: 4, speed: -0.88, phase: 0.7, ruby: false, tone: 'boneGold' },
    { u: 0.492, v: 0.292, r: 0.022, teeth: 12, spokes: 5, speed: 0.74,  phase: 0.4, ruby: true,  tone: 'bloodBronze' },
    { u: 0.488, v: 0.422, r: 0.018, teeth: 9,  spokes: 3, speed: -1.02, phase: 0.2, ruby: false, tone: 'rustedIron' },
    // Lower Drapery Heavy Cog Train
    { u: 0.542, v: 0.806, r: 0.044, teeth: 18, spokes: 6, speed: 0.40,  phase: 0.6, ruby: true,  tone: 'oxidized' },
    { u: 0.478, v: 0.836, r: 0.048, teeth: 20, spokes: 6, speed: -0.34, phase: 0.2, ruby: false, tone: 'boneGold' },
    { u: 0.598, v: 0.818, r: 0.030, teeth: 13, spokes: 5, speed: -0.60, phase: 0.8, ruby: false, tone: 'bloodBronze' }
  ];

  // Arterial veins & corroded ligatures snaking across the open cavity
  const VEINS = [
    [[0.496, 0.38], [0.51, 0.48], [0.56, 0.55], [0.614, 0.648]],
    [[0.488, 0.40], [0.46, 0.50], [0.44, 0.578], [0.428, 0.718]],
    [[0.525, 0.528], [0.502, 0.625], [0.505, 0.720], [0.542, 0.806]],
    [[0.468, 0.524], [0.448, 0.652], [0.478, 0.836]],
    [[0.556, 0.660], [0.596, 0.588], [0.642, 0.706]],
    [[0.440, 0.578], [0.398, 0.678], [0.402, 0.768]],
    [[0.502, 0.625], [0.556, 0.660], [0.578, 0.728], [0.598, 0.818]],
    [[0.502, 0.625], [0.516, 0.70], [0.522, 0.79], [0.530, 0.88]]
  ];

  // Weeping dried-blood crack angles radiating from the torn wound
  const FRACTURES = [
    { a: -2.4, len: 1.55, kink: 0.14 },
    { a: -1.7, len: 1.38, kink: -0.18 },
    { a: -0.8, len: 1.48, kink: 0.16 },
    { a: 0.15, len: 1.35, kink: -0.14 },
    { a: 0.92, len: 1.62, kink: 0.12 },
    { a: 1.65, len: 1.85, kink: -0.09 }, // longest weeping crack dripping downward
    { a: 2.38, len: 1.42, kink: 0.17 },
    { a: 3.05, len: 1.30, kink: -0.15 }
  ];

  // Dark tarnished horror metals (oxidized bronze, rusted iron, bone-gold, dried blood copper)
  const PALETTE = {
    rustedIron:  ['#1b1413', '#4e3c36', '#7b6359', '#2b1e1b'],
    bloodBronze: ['#2b0f0e', '#6f2e28', '#a35648', '#3c1514'],
    boneGold:    ['#2a2217', '#6d583c', '#a9916d', '#3e3222'],
    oxidized:    ['#151a18', '#394641', '#5f736b', '#202926']
  };

  const WHISPERS = ['STILL TICKING', 'NO HEART', 'STOP IT', 'IT WATCHES', 'ROT INSIDE'];

  let cw = 1, ch = 1, cover = { dx: 0, dy: 0, dw: 1, dh: 1 };
  let isVisible = false;
  let isHovering = false;
  let isPressed = false;

  let tx = 0.54, ty = 0.62;
  let px = 0.54, py = 0.62;
  let targetRad = 128;
  let curRad = 128;
  let tearStress = 0; // ramps 0 -> 1 when holding click to rip wider
  let clockPhase = 0; // erratic tortured ticking angle accumulator
  let lastMs = performance.now();
  let lastBeatIdx = -1;
  let whisperTimer = 0;
  let whisperIdx = 0;
  let particles = [];

  /* ------------------------------------------------------------------------
     Optional Web Audio API: Haunted Clock Tick-Tock + Sub-Bass Heartbeat Drone
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  let masterGain = null;
  let droneGain = null;
  let soundOn = false;

  function setupAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(audioCtx.destination);

    // Low rusted-iron crypt drone (D1 / G#1 tritone dread)
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 118;
    lp.Q.value = 3.2;
    droneGain = audioCtx.createGain();
    droneGain.gain.value = 0.28;
    lp.connect(droneGain).connect(masterGain);

    const o1 = audioCtx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 36.71; // D1
    const o2 = audioCtx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 51.91; // G#1 (devil's tritone)
    o1.connect(lp);
    o2.connect(lp);
    o1.start();
    o2.start();
  }

  function triggerHeartTick(stress) {
    if (!soundOn || !audioCtx || !masterGain || !isVisible) return;
    const now = audioCtx.currentTime;

    // Deep hollow heartbeat thump
    const thump = audioCtx.createOscillator();
    const thumpGain = audioCtx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(76 + stress * 24, now);
    thump.frequency.exponentialRampToValueAtTime(28, now + 0.16);
    thumpGain.gain.setValueAtTime(0.001, now);
    thumpGain.gain.linearRampToValueAtTime(0.38 + stress * 0.2, now + 0.014);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(thumpGain).connect(masterGain);
    thump.start(now);
    thump.stop(now + 0.24);

    // Metallic escapement tick
    const tick = audioCtx.createOscillator();
    const tickGain = audioCtx.createGain();
    tick.type = 'square';
    tick.frequency.setValueAtTime(1480 + (Math.random() - 0.5) * 260, now + 0.02);
    tick.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    tickGain.gain.setValueAtTime(0.04 + stress * 0.03, now + 0.02);
    tickGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    tick.connect(tickGain).connect(masterGain);
    tick.start(now + 0.02);
    tick.stop(now + 0.07);
  }

  function toggleSound() {
    setupAudio();
    if (!audioCtx) return;
    soundOn = !soundOn;
    if (soundBtn) soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundLabel) soundLabel.textContent = soundOn ? 'TICKING ON' : 'TICKING OFF';
    if (soundOn) {
      audioCtx.resume().catch(() => {});
      masterGain.gain.setTargetAtTime(isVisible ? 0.42 : 0.0, audioCtx.currentTime, 0.28);
    } else {
      masterGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.2);
    }
  }

  if (soundBtn) soundBtn.addEventListener('click', toggleSound);

  /* ------------------------------------------------------------------------
     Floating Ash, Bone Dust & Crimson Mist Particles
     ------------------------------------------------------------------------ */
  function seedParticles() {
    particles = Array.from({ length: 48 }, () => {
      const isBlood = Math.random() < 0.36;
      return {
        x: Math.random() * cw,
        y: Math.random() * ch,
        r: (isBlood ? 1.1 : 0.7) + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.38,
        vy: isBlood ? (0.35 + Math.random() * 0.85) : (-0.18 + Math.random() * 0.38),
        a: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        isBlood
      };
    });
  }

  function resize() {
    const r = section.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cw = Math.max(1, Math.round(r.width * dpr));
    ch = Math.max(1, Math.round(r.height * dpr));
    canvas.width = clockCanvas.width = maskCanvas.width = cw;
    canvas.height = clockCanvas.height = maskCanvas.height = ch;

    const iw = 1344, ih = 756;
    const scale = Math.max(cw / iw, ch / ih);
    cover.dw = iw * scale;
    cover.dh = ih * scale;
    cover.dx = (cw - cover.dw) * 0.5;
    cover.dy = (ch - cover.dh) * 0.5;
    seedParticles();
  }

  resize();
  window.addEventListener('resize', resize);

  // Draw rusted/oxidized toothed gear with deep drop shadows & pulsing arterial ruby hub
  function drawGear(gCtx, cx, cy, outerR, teeth, spokes, angle, colors, hasRuby, pulse, dpr) {
    const innerR = outerR * 0.80;
    const rootR = outerR * 0.84;
    const hubR = outerR * 0.24;
    const step = (Math.PI * 2) / teeth;

    gCtx.save();
    gCtx.translate(cx, cy);
    gCtx.rotate(angle);

    // Heavy black cavity shadow
    gCtx.fillStyle = 'rgba(0,0,0,0.72)';
    gCtx.beginPath();
    gCtx.arc(2.5 * dpr, 3.5 * dpr, outerR * 0.98, 0, Math.PI * 2);
    gCtx.fill();

    // Corroded diagonal metallic gradient
    const grad = gCtx.createLinearGradient(-outerR, -outerR, outerR, outerR);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.32, colors[2]);
    grad.addColorStop(0.62, colors[1]);
    grad.addColorStop(1, colors[3]);

    gCtx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.16;
      const a2 = a0 + step * 0.36;
      const a3 = a0 + step * 0.52;
      const a4 = a0 + step * 0.72;
      if (i === 0) gCtx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      else gCtx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      gCtx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      gCtx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      gCtx.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
      gCtx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    gCtx.closePath();

    const ringInner = innerR * 0.82;
    for (let s = 0; s < spokes; s++) {
      const sa0 = (s / spokes) * Math.PI * 2 + 0.14;
      const sa1 = ((s + 1) / spokes) * Math.PI * 2 - 0.14;
      gCtx.moveTo(Math.cos(sa0) * ringInner, Math.sin(sa0) * ringInner);
      gCtx.arc(0, 0, ringInner, sa0, sa1, false);
      gCtx.lineTo(Math.cos(sa1) * hubR, Math.sin(sa1) * hubR);
      gCtx.arc(0, 0, hubR, sa1, sa0, true);
      gCtx.closePath();
    }

    gCtx.fillStyle = grad;
    gCtx.fill('evenodd');
    gCtx.strokeStyle = `rgba(182, 74, 58, ${(0.22 + pulse * 0.28).toFixed(3)})`;
    gCtx.lineWidth = Math.max(0.7, outerR * 0.025);
    gCtx.stroke();

    // Inner engraved groove
    gCtx.beginPath();
    gCtx.arc(0, 0, outerR * 0.72, 0, Math.PI * 2);
    gCtx.strokeStyle = 'rgba(10, 2, 2, 0.72)';
    gCtx.lineWidth = Math.max(0.6, outerR * 0.025);
    gCtx.stroke();

    // Glowing arterial crimson ruby jewel pulsing with heartbeat
    gCtx.beginPath();
    gCtx.arc(0, 0, hubR * (0.6 + pulse * 0.12), 0, Math.PI * 2);
    if (hasRuby) {
      const rGrad = gCtx.createRadialGradient(-hubR * 0.15, -hubR * 0.15, 0, 0, 0, hubR * 0.74);
      rGrad.addColorStop(0, '#ff9c8a');
      rGrad.addColorStop(0.35, '#d11e1a');
      rGrad.addColorStop(1, '#260303');
      gCtx.fillStyle = rGrad;
      gCtx.shadowColor = `rgba(220, 24, 22, ${(0.65 + pulse * 0.35).toFixed(3)})`;
      gCtx.shadowBlur = (10 + pulse * 14) * dpr;
    } else {
      gCtx.fillStyle = '#5c463c';
    }
    gCtx.fill();
    gCtx.shadowBlur = 0;

    gCtx.restore();
  }

  // Organic jagged torn-marble polygon path
  function traceJaggedCrack(cCtx, cx, cy, baseR, t, expand) {
    const verts = 36;
    cCtx.beginPath();
    for (let i = 0; i <= verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const n =
        0.19 * Math.sin(a * 5 + 0.8) +
        0.13 * Math.cos(a * 9 - 1.3) +
        0.09 * Math.sin(a * 13 + 2.1) +
        0.03 * Math.sin(a * 17 + t * 0.9);
      const rx = baseR * (1 + n) * (0.94 + expand * 0.12);
      const ry = baseR * (1 + n * 1.18) * (1.16 + expand * 0.08);
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      if (i === 0) cCtx.moveTo(x, y);
      else cCtx.lineTo(x, y);
    }
    cCtx.closePath();
  }

  // Draw weeping dark-crimson fractures radiating outward from the wound edge
  function drawRadiatingFractures(fCtx, cx, cy, baseR, stress, pulse, dpr) {
    fCtx.save();
    fCtx.lineCap = 'round';
    for (let i = 0; i < FRACTURES.length; i++) {
      const fr = FRACTURES[i];
      const startR = baseR * 0.86;
      const endR = baseR * (fr.len + stress * 0.42);
      fCtx.beginPath();
      const segs = 5;
      for (let s = 0; s <= segs; s++) {
        const k = s / segs;
        const rr = startR + (endR - startR) * k;
        const jitter = Math.sin(i * 3.1 + s * 2.4) * fr.kink * k;
        const aa = fr.a + jitter;
        const fx = cx + Math.cos(aa) * rr;
        const fy = cy + Math.sin(aa) * rr * 1.1;
        if (s === 0) fCtx.moveTo(fx, fy);
        else fCtx.lineTo(fx, fy);
      }
      fCtx.strokeStyle = `rgba(120, 12, 16, ${(0.52 + pulse * 0.34 + stress * 0.2).toFixed(3)})`;
      fCtx.lineWidth = (2.6 + stress * 1.2) * dpr;
      fCtx.stroke();
      fCtx.strokeStyle = `rgba(16, 2, 3, ${(0.88 + stress * 0.1).toFixed(3)})`;
      fCtx.lineWidth = 1.15 * dpr;
      fCtx.stroke();
    }
    fCtx.restore();
  }

  // Exact-aligned pinpoint eyes inside the empty mask sockets that follow your cursor
  function drawWatchingEyes(eCtx, cursorX, cursorY, flare, dpr) {
    eCtx.save();
    for (const eye of EYES) {
      const ex = cover.dx + eye.u * cover.dw;
      const ey = cover.dy + eye.v * cover.dh;
      const dx = cursorX - ex;
      const dy = cursorY - ey;
      const ang = Math.atan2(dy, dx);
      const maxShift = Math.min(cover.dw * 0.0048, Math.hypot(dx, dy) * 0.02);
      const gx = ex + Math.cos(ang) * maxShift;
      const gy = ey + Math.sin(ang) * maxShift;

      // Deep blackened socket recess
      eCtx.fillStyle = `rgba(2, 0, 1, ${(0.55 + flare * 0.4).toFixed(3)})`;
      eCtx.beginPath();
      eCtx.ellipse(ex, ey, cover.dw * 0.011, cover.dw * 0.0075, -0.32, 0, Math.PI * 2);
      eCtx.fill();

      // Piercing eerie crimson-ivory iris glint tracking the cursor
      const rCore = (1.6 + flare * 2.2) * dpr;
      const glowR = (8 + flare * 18) * dpr;
      const eg = eCtx.createRadialGradient(gx, gy, 0, gx, gy, glowR);
      eg.addColorStop(0, `rgba(255, 224, 218, ${(0.55 + flare * 0.45).toFixed(3)})`);
      eg.addColorStop(0.24, `rgba(218, 32, 28, ${(0.42 + flare * 0.56).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(120, 4, 8, 0)');
      eCtx.fillStyle = eg;
      eCtx.beginPath();
      eCtx.arc(gx, gy, glowR, 0, Math.PI * 2);
      eCtx.fill();

      eCtx.fillStyle = `rgba(255, 240, 236, ${(0.45 + flare * 0.55).toFixed(3)})`;
      eCtx.beginPath();
      eCtx.arc(gx, gy, rCore, 0, Math.PI * 2);
      eCtx.fill();
    }
    eCtx.restore();
  }

  function renderFrame(ms) {
    const dt = Math.min(0.05, Math.max(0.001, (ms - lastMs) * 0.001));
    lastMs = ms;
    const t = ms * 0.001;

    px += (tx - px) * 0.14;
    py += (ty - py) * 0.14;
    curRad += (targetRad - curRad) * 0.12;
    tearStress += ((isPressed ? 1 : 0) - tearStress) * Math.min(1, dt * 4.5);

    // Heartbeat double-beat ("lub-dub") speeds up sharply when ripping wider
    const bpmFreq = 0.88 + tearStress * 1.15;
    const beatCycle = t * bpmFreq;
    const beatPhase = beatCycle % 1;
    const beatIdx = Math.floor(beatCycle);
    if (beatIdx !== lastBeatIdx) {
      lastBeatIdx = beatIdx;
      triggerHeartTick(tearStress);
      // Occasional eerie whisper flash on heartbeat when hovering/ripping
      if (whisperEl && (isPressed || (isHovering && Math.random() < 0.28))) {
        whisperEl.textContent = WHISPERS[whisperIdx % WHISPERS.length];
        whisperIdx++;
        whisperTimer = 0.42;
      }
    }
    const lub = Math.exp(-Math.pow((beatPhase - 0.13) * 16, 2));
    const dub = Math.exp(-Math.pow((beatPhase - 0.30) * 18, 2)) * 0.68;
    const pulse = lub + dub;

    // Erratic tortured clockwork escapement (stalls briefly, then snaps forward!)
    const stutter = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 2.1 * bpmFreq * Math.PI)), 0.35);
    const twitch = Math.sin(t * 17.3) * 0.08 * tearStress;
    clockPhase += dt * (stutter * (1 + tearStress * 1.65) + twitch);

    const dpr = cw / Math.max(1, section.getBoundingClientRect().width);
    const rx = px * cw;
    const ry = py * ch;
    const rPx = curRad * dpr;

    // Micro-shake camera tremor when holding click to rip the marble open
    const shakeAmt = tearStress * (2.6 + pulse * 3.8) * dpr;
    const sx = shakeAmt * Math.sin(t * 62.3);
    const sy = shakeAmt * Math.cos(t * 53.7);

    // 1. Base outer layer: bruised dark-graded marble portrait (kills bright airy cyan corner!)
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(sx, sy);
    if (skinImg.complete && skinImg.naturalWidth > 0) {
      ctx.drawImage(skinImg, cover.dx, cover.dy, cover.dw, cover.dh);
    }

    // Oppressive mortuary darkness + cold sickly crypt corner kill (turns bright cyan into dread abyss!)
    const gloom = ctx.createRadialGradient(
      cover.dx + 0.495 * cover.dw, cover.dy + 0.44 * cover.dh, cover.dw * 0.06,
      cover.dx + 0.50 * cover.dw, cover.dy + 0.50 * cover.dh, cover.dw * 0.56
    );
    gloom.addColorStop(0, 'rgba(18, 8, 10, 0.24)');
    gloom.addColorStop(0.38, 'rgba(12, 5, 7, 0.62)');
    gloom.addColorStop(0.75, 'rgba(4, 1, 2, 0.90)');
    gloom.addColorStop(1, 'rgba(1, 0, 1, 0.98)');
    ctx.fillStyle = gloom;
    ctx.fillRect(-20, -20, cw + 40, ch + 40);

    // Subtle rare cold fluorescent mortuary flicker
    const flicker = (Math.sin(t * 4.7) > 0.965 && Math.sin(t * 31.3) > 0.2) ? 0.34 : 0;
    if (flicker > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${flicker})`;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 2. Build bleeding, rusted ticking clockwork interior clipped STRICTLY to statue silhouette
    clockCtx.clearRect(0, 0, cw, ch);
    clockCtx.save();

    const chestX = cover.dx + 0.502 * cover.dw;
    const chestY = cover.dy + 0.625 * cover.dh;

    // Arterial pulsing crimson flesh-abyss behind the rusted gears
    const bgGrad = clockCtx.createRadialGradient(chestX, chestY, rPx * 0.04, rx, ry, rPx * 1.55);
    bgGrad.addColorStop(0, `rgba(116, 10, 14, ${(0.56 + pulse * 0.36).toFixed(3)})`);
    bgGrad.addColorStop(0.36, '#1a0607');
    bgGrad.addColorStop(0.75, '#070202');
    bgGrad.addColorStop(1, '#020001');
    clockCtx.fillStyle = bgGrad;
    clockCtx.fillRect(0, 0, cw, ch);

    // Subtle dark anatomical horology rings
    clockCtx.strokeStyle = `rgba(148, 34, 30, ${(0.22 + pulse * 0.2).toFixed(3)})`;
    clockCtx.lineWidth = 1.2 * dpr;
    for (let k = 1; k <= 4; k++) {
      clockCtx.beginPath();
      clockCtx.arc(chestX, chestY, k * cover.dw * (0.045 + pulse * 0.002), 0, Math.PI * 2);
      clockCtx.stroke();
    }

    // Branching glistening arterial crimson veins pulsing through the gears
    clockCtx.lineCap = 'round';
    for (const vein of VEINS) {
      clockCtx.beginPath();
      vein.forEach(([u, v], idx) => {
        const wx = cover.dx + u * cover.dw;
        const wy = cover.dy + v * cover.dh;
        if (idx === 0) clockCtx.moveTo(wx, wy);
        else clockCtx.lineTo(wx, wy);
      });
      clockCtx.strokeStyle = 'rgba(0,0,0,0.85)';
      clockCtx.lineWidth = 5.4 * dpr;
      clockCtx.stroke();
      clockCtx.strokeStyle = `rgba(${Math.round(115 + pulse * 95)}, 14, 16, 0.88)`;
      clockCtx.lineWidth = (2.1 + pulse * 0.9) * dpr;
      clockCtx.stroke();
    }

    // Stuttering rusted-iron & blood-bronze gears
    for (const g of GEARS) {
      const gx = cover.dx + g.u * cover.dw;
      const gy = cover.dy + g.v * cover.dh;
      const gr = g.r * cover.dw;
      drawGear(clockCtx, gx, gy, gr, g.teeth, g.spokes, clockPhase * g.speed + g.phase, PALETTE[g.tone], g.ruby, pulse, dpr);
    }

    // Faint blood-rust Roman balance dial crawling backwards
    clockCtx.save();
    clockCtx.translate(chestX, chestY);
    clockCtx.rotate(-clockPhase * 0.18);
    clockCtx.font = `600 ${Math.round(cover.dw * 0.011)}px "Bodoni Moda", serif`;
    clockCtx.fillStyle = `rgba(196, 128, 114, ${(0.38 + pulse * 0.28).toFixed(3)})`;
    clockCtx.textAlign = 'center';
    clockCtx.textBaseline = 'middle';
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const dialR = cover.dw * 0.088;
    romans.forEach((rn, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      clockCtx.save();
      clockCtx.translate(Math.cos(a) * dialR, Math.sin(a) * dialR);
      clockCtx.rotate(a + Math.PI / 2);
      clockCtx.fillText(rn, 0, 0);
      clockCtx.restore();
    });
    clockCtx.restore();

    // Clip strictly to the EXACT Venetian statue silhouette
    if (silImg.complete && silImg.naturalWidth > 0) {
      clockCtx.globalCompositeOperation = 'destination-in';
      clockCtx.drawImage(
        silImg,
        cover.dx + SIL_RECT.x * cover.dw,
        cover.dy + SIL_RECT.y * cover.dh,
        SIL_RECT.w * cover.dw,
        SIL_RECT.h * cover.dh
      );
      clockCtx.globalCompositeOperation = 'source-over';
    }
    clockCtx.restore();

    // 3. Apply jagged torn-marble reveal mask onto clockCanvas
    maskCtx.clearRect(0, 0, cw, ch);
    traceJaggedCrack(maskCtx, rx, ry, rPx, t, tearStress);
    maskCtx.fillStyle = '#fff';
    maskCtx.fill();

    clockCtx.globalCompositeOperation = 'destination-in';
    clockCtx.drawImage(maskCanvas, 0, 0);
    clockCtx.globalCompositeOperation = 'source-over';

    // Composite revealed horror cavity over bruised marble skin
    ctx.drawImage(clockCanvas, 0, 0);

    // 4. Radiating blood-seeping cracks + charred bruised wound lip clipped to statue
    if (silImg.complete && silImg.naturalWidth > 0) {
      maskCtx.clearRect(0, 0, cw, ch);
      drawRadiatingFractures(maskCtx, rx, ry, rPx, tearStress, pulse, dpr);
      traceJaggedCrack(maskCtx, rx, ry, rPx, t, tearStress);
      // Outer dried-blood bruised stain
      maskCtx.strokeStyle = `rgba(98, 6, 10, ${(0.88 + pulse * 0.12).toFixed(3)})`;
      maskCtx.lineWidth = (12 + tearStress * 4) * dpr;
      maskCtx.stroke();
      // Deep black torn recess
      maskCtx.strokeStyle = 'rgba(4, 0, 1, 0.96)';
      maskCtx.lineWidth = 6 * dpr;
      maskCtx.stroke();
      // Thin wet crimson inner wound edge catching cold light
      maskCtx.strokeStyle = `rgba(${Math.round(160 + pulse * 65)}, 24, 24, 0.88)`;
      maskCtx.lineWidth = 1.6 * dpr;
      maskCtx.stroke();

      maskCtx.globalCompositeOperation = 'destination-in';
      maskCtx.drawImage(
        silImg,
        cover.dx + SIL_RECT.x * cover.dw,
        cover.dy + SIL_RECT.y * cover.dh,
        SIL_RECT.w * cover.dw,
        SIL_RECT.h * cover.dh
      );
      maskCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(maskCanvas, 0, 0);
    }

    // 5. Eerie pinpoint eyes inside the porcelain mask sockets watching your cursor!
    // Faint creepy glint at all times, flaring bright crimson-white when tear crosses the face!
    const faceX = cover.dx + 0.495 * cover.dw;
    const faceY = cover.dy + 0.352 * cover.dh;
    const faceDist = Math.hypot(rx - faceX, ry - faceY);
    const tearOnFace = Math.max(0, Math.min(1, 1 - Math.max(0, faceDist - rPx * 0.65) / (rPx * 0.7)));
    const eyeFlare = Math.min(1, 0.24 + pulse * 0.18 + tearOnFace * 0.78 + tearStress * 0.25);
    drawWatchingEyes(ctx, rx, ry, eyeFlare, dpr);

    // 6. Floating crypt ash & drifting blood-mist spores
    for (const m of particles) {
      const speedMul = 1 + tearStress * 1.4;
      m.x += (m.vx + Math.sin(t * 0.8 + m.phase) * 0.25) * speedMul;
      m.y += m.vy * speedMul;
      if (m.y < -12) { m.y = ch + 12; m.x = Math.random() * cw; }
      if (m.y > ch + 12) { m.y = -12; m.x = Math.random() * cw; }
      if (m.x < -12) m.x = cw + 12;
      if (m.x > cw + 12) m.x = -12;

      const f = 0.5 + 0.5 * Math.sin(t * 3.1 + m.phase);
      if (m.isBlood) {
        ctx.fillStyle = `rgba(186, 28, 28, ${(m.a * f * (0.38 + pulse * 0.35 + tearStress * 0.3)).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(196, 188, 184, ${(m.a * f * 0.22).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Update breathing crimson dread vignette DOM overlay
    if (vignetteEl) {
      vignetteEl.style.opacity = (0.64 + pulse * 0.26 + tearStress * 0.16).toFixed(3);
      vignetteEl.style.transform = `scale(${(1 + pulse * 0.018 + tearStress * 0.025).toFixed(3)})`;
    }

    // Fade ghost whisper flash smoothly
    if (whisperEl) {
      if (whisperTimer > 0) {
        whisperTimer = Math.max(0, whisperTimer - dt);
        whisperEl.style.opacity = ((whisperTimer / 0.42) * (0.35 + tearStress * 0.4)).toFixed(3);
      } else {
        whisperEl.style.opacity = '0';
      }
    }
  }

  section.addEventListener('pointerenter', () => {
    isHovering = true;
    targetRad = 152;
  });

  section.addEventListener('pointermove', (e) => {
    isHovering = true;
    const r = section.getBoundingClientRect();
    tx = (e.clientX - r.left) / Math.max(1, r.width);
    ty = (e.clientY - r.top) / Math.max(1, r.height);
    targetRad = isPressed ? 228 : 152;
  }, { passive: true });

  section.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    isPressed = true;
    targetRad = 228;
    whisperTimer = 0.42;
    if (whisperEl) {
      whisperEl.textContent = WHISPERS[whisperIdx % WHISPERS.length];
      whisperIdx++;
    }
  });
  window.addEventListener('pointerup', () => {
    isPressed = false;
    if (isHovering) targetRad = 152;
  });

  section.addEventListener('pointerleave', () => {
    isHovering = false;
    isPressed = false;
    tx = 0.54;
    ty = 0.62;
    targetRad = 128;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries.some((en) => en.isIntersecting);
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(soundOn && isVisible ? 0.42 : 0.0, audioCtx.currentTime, 0.25);
      }
    }, { rootMargin: '180px 0px' }).observe(section);
  } else {
    isVisible = true;
  }

  const loop = (ms) => {
    if (isVisible) renderFrame(ms);
    requestAnimationFrame(loop);
  };

  skinImg.onload = () => renderFrame(performance.now());
  silImg.onload = () => renderFrame(performance.now());
  requestAnimationFrame(loop);
})();
