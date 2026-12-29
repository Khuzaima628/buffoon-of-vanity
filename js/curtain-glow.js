/* ==========================================================================
   PROJECT P1 — SECTION 8: THE CURTAIN (HORROR ATMOSPHERE + EYE-GLOW SYNC)
   Features:
   1. Exact eye-ignition glow + chromatic split + flicker on "Witness the Silence"
   2. Ghost whisper ("IT SEES YOU") & suffocating crimson heartbeat vignette
   3. Slow dread camera creep & subtle pointer parallax toward the mask
   4. Rising live ember sparks & drifting ash canvas (pauses off-screen)
   5. Optional Web Audio API haunting cathedral drone (0 KB, OFF by default)
   ========================================================================== */

(() => {
  const section = document.getElementById('curtainReveal');
  const video = document.getElementById('curtainVideo');
  const textBox = document.getElementById('curtainCopy');
  const dreadVig = document.getElementById('curtainDread');
  const bar = document.getElementById('curtainTimelineFill');
  const stateLabel = document.getElementById('curtainState');
  const eyebrowEl = document.getElementById('curtainWhisperEyebrow');
  const flareEl = document.getElementById('curtainTextFlare');
  const emberCanvas = document.getElementById('curtainEmbers');
  const soundBtn = document.getElementById('curtainSoundBtn');
  const soundLabel = document.getElementById('curtainSoundLabel');

  if (!section || !video) return;

  video.muted = true;
  video.playsInline = true;

  let isVisible = false;
  let glowAmount = 0;
  let wasIgnited = false;
  let mx = 0, my = 0, tx = 0, ty = 0;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  /* ------------------------------------------------------------------------
     Optional Web Audio API Cathedral Dread Drone + Bowed Glass Eye Flare
     ------------------------------------------------------------------------ */
  let audioCtx = null;
  let masterGain = null;
  let droneOsc1 = null;
  let droneOsc2 = null;
  let glassGain = null;
  let soundOn = false;

  function setupAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(audioCtx.destination);

    // Low cathedral sub-bass fifth drone (D1 / A1-ish detuned)
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 145;
    filter.Q.value = 2.4;
    filter.connect(masterGain);

    droneOsc1 = audioCtx.createOscillator();
    droneOsc1.type = 'sawtooth';
    droneOsc1.frequency.value = 41.2; // eerie E1
    const g1 = audioCtx.createGain();
    g1.gain.value = 0.24;
    droneOsc1.connect(g1).connect(filter);

    droneOsc2 = audioCtx.createOscillator();
    droneOsc2.type = 'sawtooth';
    droneOsc2.frequency.value = 61.55; // haunting detuned B1
    const g2 = audioCtx.createGain();
    g2.gain.value = 0.16;
    droneOsc2.connect(g2).connect(filter);

    // Bowed-glass eerie harmonic swell tied to eye ignition
    const glassOsc = audioCtx.createOscillator();
    glassOsc.type = 'sine';
    glassOsc.frequency.value = 587.33; // cold high D5
    const glassOsc2 = audioCtx.createOscillator();
    glassOsc2.type = 'triangle';
    glassOsc2.frequency.value = 622.25; // tense minor-second rub!
    glassGain = audioCtx.createGain();
    glassGain.gain.value = 0.0;
    glassOsc.connect(glassGain);
    glassOsc2.connect(glassGain);
    glassGain.connect(masterGain);

    droneOsc1.start();
    droneOsc2.start();
    glassOsc.start();
    glassOsc2.start();
  }

  function toggleSound() {
    setupAudio();
    if (!audioCtx) return;
    soundOn = !soundOn;
    if (soundBtn) soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundLabel) soundLabel.textContent = soundOn ? 'SOUND ON' : 'SOUND OFF';
    if (soundOn) {
      audioCtx.resume().catch(() => {});
      masterGain.gain.setTargetAtTime(isVisible ? 0.34 : 0.0, audioCtx.currentTime, 0.35);
    } else {
      masterGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.25);
    }
  }

  if (soundBtn) soundBtn.addEventListener('click', toggleSound);

  /* ------------------------------------------------------------------------
     Live Rising Ember Sparks & Cold Ash Canvas
     ------------------------------------------------------------------------ */
  const eCtx = emberCanvas ? emberCanvas.getContext('2d') : null;
  let embers = [];

  function resizeEmbers() {
    if (!emberCanvas) return;
    const r = section.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    emberCanvas.width = Math.max(1, Math.round(r.width * dpr));
    emberCanvas.height = Math.max(1, Math.round(r.height * dpr));
  }

  function seedEmbers() {
    if (!emberCanvas) return;
    embers = Array.from({ length: 42 }, () => {
      const isHot = Math.random() < 0.42;
      return {
        x: Math.random() * emberCanvas.width,
        y: Math.random() * emberCanvas.height,
        r: (isHot ? 1.0 : 0.7) + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.45,
        vy: isHot ? (-0.45 - Math.random() * 0.9) : (0.18 + Math.random() * 0.45),
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        isHot
      };
    });
  }

  resizeEmbers();
  seedEmbers();
  window.addEventListener('resize', () => { resizeEmbers(); seedEmbers(); });

  /* ------------------------------------------------------------------------
     Pointer Creep Parallax & Viewport Auto-Pause
     ------------------------------------------------------------------------ */
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries.some((en) => en.isIntersecting);
      if (isVisible) {
        video.play().catch(() => {});
        if (soundOn && masterGain && audioCtx) {
          masterGain.gain.setTargetAtTime(0.34, audioCtx.currentTime, 0.35);
        }
      } else {
        video.pause();
        if (masterGain && audioCtx) {
          masterGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.25);
        }
      }
    }, { rootMargin: '120px 0px' }).observe(section);
  } else {
    isVisible = true;
    video.play().catch(() => {});
  }

  /* ------------------------------------------------------------------------
     Main Sync Loop (runs ONLY when visible!)
     ------------------------------------------------------------------------ */
  function syncAll(ms) {
    if (isVisible) {
      const now = ms * 0.001;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10.0;
      const t = video.currentTime || 0;

      if (bar) bar.style.transform = `scaleX(${clamp01(t / dur).toFixed(4)})`;

      const ignite = smoothstep(2.65, 3.02, t);
      const extinguish = 1 - smoothstep(6.55, 7.25, t);
      const targetGlow = ignite * extinguish;
      const openLift = smoothstep(0.6, 2.0, t) * (1 - smoothstep(7.4, 8.8, t));

      glowAmount += (targetGlow - glowAmount) * 0.22;

      // Subtle eerie one-shot micro-flicker the exact frame eyes ignite!
      const isNowIgnited = glowAmount > 0.35;
      if (isNowIgnited && !wasIgnited && textBox) {
        textBox.classList.remove('is-flicker');
        void textBox.offsetWidth;
        textBox.classList.add('is-flicker');
      }
      wasIgnited = isNowIgnited;

      if (textBox) {
        textBox.style.setProperty('--eye-glow', glowAmount.toFixed(3));
        textBox.style.setProperty('--open-lift', openLift.toFixed(3));
      }

      if (flareEl) {
        flareEl.style.opacity = (glowAmount * 0.92).toFixed(3);
        flareEl.style.transform = `scaleX(${(0.45 + glowAmount * 0.72).toFixed(3)})`;
      }

      // Slow creepy zoom + gentle gaze-tracking sway on the video
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      const dreadZoom = 1.03 + glowAmount * 0.045;
      video.style.transform = `scale(${dreadZoom.toFixed(4)}) translate3d(${(-mx * 10).toFixed(1)}px, ${(-my * 7).toFixed(1)}px, 0)`;

      // Double-beat suffocating heartbeat vignette (lub-dub!) while eyes burn
      if (dreadVig) {
        const beatPhase = (now * 1.15) % 1;
        const lub = Math.exp(-Math.pow((beatPhase - 0.14) * 16, 2));
        const dub = Math.exp(-Math.pow((beatPhase - 0.32) * 18, 2)) * 0.65;
        const pulse = lub + dub;
        dreadVig.style.opacity = (glowAmount * (0.58 + pulse * 0.42)).toFixed(3);
        dreadVig.style.transform = `scale(${(1 + pulse * 0.025).toFixed(3)})`;
      }

      // Sync Web Audio bowed-glass harmonic screech with the eye flare!
      if (soundOn && glassGain && audioCtx) {
        glassGain.gain.setTargetAtTime(glowAmount * 0.055, audioCtx.currentTime, 0.18);
      }

      if (eyebrowEl) {
        if (glowAmount > 0.45) eyebrowEl.textContent = '08 · IT KNOWS YOU ARE HERE';
        else if (t >= 6.7) eyebrowEl.textContent = '08 · SILENCE RETURNS';
        else eyebrowEl.textContent = '08 · DO NOT LOOK AWAY';
      }

      if (stateLabel) {
        if (t < 1.4) stateLabel.textContent = 'EMERGING';
        else if (t < 2.8) stateLabel.textContent = 'PARTING SHROUD';
        else if (t < 6.7) stateLabel.textContent = 'EYES IGNITED';
        else stateLabel.textContent = 'RETURNING TO VOID';
      }

      // Draw rising hot ember sparks & drifting ash
      if (eCtx) {
        eCtx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);
        const speedBoost = 1 + glowAmount * 0.85;
        for (const m of embers) {
          m.x += (m.vx + Math.sin(now * 0.9 + m.phase) * 0.3) * speedBoost;
          m.y += m.vy * speedBoost;
          if (m.y < -10) { m.y = emberCanvas.height + 10; m.x = Math.random() * emberCanvas.width; }
          if (m.y > emberCanvas.height + 10) { m.y = -10; m.x = Math.random() * emberCanvas.width; }
          if (m.x < -10) m.x = emberCanvas.width + 10;
          if (m.x > emberCanvas.width + 10) m.x = -10;

          const flicker = 0.6 + 0.4 * Math.sin(now * 3.8 + m.phase);
          if (m.isHot) {
            eCtx.fillStyle = `rgba(255, 132, 62, ${(m.alpha * flicker * (0.45 + glowAmount * 0.55)).toFixed(3)})`;
          } else {
            eCtx.fillStyle = `rgba(210, 224, 236, ${(m.alpha * flicker * 0.35).toFixed(3)})`;
          }
          eCtx.beginPath();
          eCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          eCtx.fill();
        }
      }
    }
    requestAnimationFrame(syncAll);
  }

  requestAnimationFrame(syncAll);
})();
