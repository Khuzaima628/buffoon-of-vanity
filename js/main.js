/* ==========================================================================
   PROJECT P1 — THE BUFFOON OF VANITY
   Single-Screen Living Poster + Hover-to-Reveal Engine
   ========================================================================== */

(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasST = typeof window.ScrollTrigger !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  if (hasGSAP && hasST) gsap.registerPlugin(ScrollTrigger);

  // Snappy, zero-lag Lenis inertia scrolling synced 1:1 with GSAP ScrollTrigger
  if (hasLenis && !prefersReduced) {
    const lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.25
    });
    window.__p1Lenis = lenis;
    if (hasGSAP && hasST) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const lenisLoop = (t) => { lenis.raf(t); requestAnimationFrame(lenisLoop); };
      requestAnimationFrame(lenisLoop);
    }

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        const target = id && id !== '#' ? document.querySelector(id) : null;
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0, duration: 1.25 });
      });
    });
  }

  // Track whether Section 1 (#hero) is visible so off-screen loops pause automatically!
  let heroVisible = true;
  const heroSectionEl = document.getElementById('hero');
  if (heroSectionEl && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      heroVisible = entries.some((en) => en.isIntersecting);
    }, { rootMargin: '120px 0px' }).observe(heroSectionEl);
  }

  /* ------------------------------------------------------------------------
     1. Custom Cursor Reticle (Smooth Lerp Tracking)
     ------------------------------------------------------------------------ */
  const cursorReticle = document.getElementById('cursorReticle');
  const cursorLabel = document.getElementById('cursorLabel');
  let curX = -200, curY = -200, tarX = -200, tarY = -200;

  if (cursorReticle && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      tarX = e.clientX;
      tarY = e.clientY;
      cursorReticle.classList.add('is-visible');
    }, { passive: true });

    window.addEventListener('pointerleave', () => cursorReticle.classList.remove('is-visible'));

    const heroStageEl = document.getElementById('heroStage');
    if (heroStageEl) {
      heroStageEl.addEventListener('pointerenter', () => {
        if (cursorLabel) cursorLabel.textContent = heroStageEl.dataset.cursor || 'SKETCH';
        cursorReticle.classList.add('is-active');
      });
      heroStageEl.addEventListener('pointerleave', () => cursorReticle.classList.remove('is-active'));
    }

    // Hide custom poster reticle cleanly while interacting with Chapters 02-09
    ['curtainReveal', 'filmShowcase', 'beneathMask', 'nihilismPlate', 'epilogue', 'deceptionStage', 'cursedMirror', 'modelStudio', 'siteCredit'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerenter', () => { cursorReticle.style.opacity = '0'; });
      el.addEventListener('pointerleave', () => { cursorReticle.style.opacity = ''; });
    });

    const cursorLoop = () => {
      if (heroVisible) {
        curX += (tarX - curX) * 0.2;
        curY += (tarY - curY) * 0.2;
        cursorReticle.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate(-50%, -50%)`;
      }
      requestAnimationFrame(cursorLoop);
    };
    requestAnimationFrame(cursorLoop);
  }

  /* ------------------------------------------------------------------------
     2. Hover-to-Reveal Engine (Spotlight | Healing Ink Trail | Split)
     ------------------------------------------------------------------------ */
  const stage = document.getElementById('heroStage');
  const trailCanvas = document.getElementById('heroTrailCanvas');
  const splitDivider = document.getElementById('heroSplitDivider');
  const navModeLabel = document.getElementById('navModeLabel');
  const dockHint = document.getElementById('dockHint');
  const baseImgEl = document.getElementById('heroBaseImg');
  const revealImgEl = document.getElementById('heroRevealImg');
  const baseBackdrop = document.getElementById('heroBaseBackdrop');
  const revealBackdrop = document.getElementById('heroRevealBackdrop');
  const invertBtn = document.getElementById('invertBtn');

  const PHOTO_SRC = 'assets/buffoon-hero.jpg';
  const SKETCH_SRC = 'assets/buffoon-sketch-aligned.jpg';
  const TOP_OFFSET_FRAC = 0.14;
  const PAPER_FILL = '#f5efe4';
  const VOID_FILL = '#000103';

  let mode = 'spotlight';
  let invert = false;
  let radius = 147;
  let isHovering = false;
  let isDraggingSplit = false;
  let splitPct = 50;

  const r0 = stage.getBoundingClientRect();
  let px = r0.width * 0.5;
  let py = r0.height * 0.54;
  let tx = px;
  let ty = py;
  let currentR = 0;
  let targetR = 0;
  let lastTrailX = null;
  let lastTrailY = null;

  const trailCtx = trailCanvas.getContext('2d');
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const sketchImg = new Image();
  sketchImg.src = SKETCH_SRC;
  const photoImg = new Image();
  photoImg.src = PHOTO_SRC;
  let activeTrailImg = sketchImg;
  const trailPoints = [];

  const modeHints = {
    spotlight: () => invert ? 'MOVE CURSOR TO REVEAL PHOTOGRAPH' : 'MOVE CURSOR TO REVEAL CHARCOAL SKETCH',
    trail: () => invert ? 'SWEEP CURSOR TO PAINT PHOTOGRAPH TRAIL' : 'SWEEP CURSOR TO PAINT CHARCOAL TRAIL',
    split: () => 'DRAG CENTER LINE TO COMPARE LAYERS'
  };

  function syncLabels() {
    if (navModeLabel) navModeLabel.textContent = mode.toUpperCase();
    if (dockHint) dockHint.textContent = modeHints[mode]();
    const label = mode === 'split' ? 'DRAG' : mode === 'trail' ? 'PAINT' : (invert ? 'PHOTO' : 'SKETCH');
    stage.dataset.cursor = label;
    if (cursorLabel && isHovering) cursorLabel.textContent = label;
  }

  function resizeCanvas() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (trailCanvas.width !== w || trailCanvas.height !== h) {
      trailCanvas.width = w;
      trailCanvas.height = h;
      maskCanvas.width = w;
      maskCanvas.height = h;
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function drawAligned(ctx, img, cw, ch) {
    if (!img.complete || !img.naturalWidth) return;
    ctx.fillStyle = invert ? VOID_FILL : PAPER_FILL;
    ctx.fillRect(0, 0, cw, ch);

    const boxY = ch * TOP_OFFSET_FRAC;
    const boxH = ch - boxY;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, boxH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    ctx.drawImage(img, dx, boxY, dw, dh);
  }

  function pushTrail(x, y) {
    if (mode !== 'trail') return;
    if (lastTrailX !== null && lastTrailY !== null) {
      const dist = Math.hypot(x - lastTrailX, y - lastTrailY);
      const steps = Math.min(18, Math.max(1, Math.ceil(dist / 12)));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        trailPoints.push({
          x: lastTrailX + (x - lastTrailX) * t,
          y: lastTrailY + (y - lastTrailY) * t,
          r: radius * (0.62 + 0.14 * Math.sin(i * 0.9)),
          life: 1.0
        });
      }
    } else {
      trailPoints.push({ x, y, r: radius * 0.68, life: 1.0 });
    }
    lastTrailX = x;
    lastTrailY = y;
    if (trailPoints.length > 260) trailPoints.splice(0, trailPoints.length - 260);
  }

  function setSplit(pct) {
    splitPct = Math.max(2, Math.min(98, pct));
    stage.style.setProperty('--split', `${splitPct.toFixed(2)}%`);
    splitDivider.setAttribute('aria-valuenow', String(Math.round(splitPct)));
  }

  function updatePointer(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    tx = Math.max(0, Math.min(r.width, clientX - r.left));
    ty = Math.max(0, Math.min(r.height, clientY - r.top));
    if (mode === 'split' && isDraggingSplit) setSplit((tx / Math.max(1, r.width)) * 100);
    if (mode === 'trail') pushTrail(tx, ty);
  }

  stage.addEventListener('pointerenter', (e) => {
    isHovering = true;
    stage.classList.add('is-hovering');
    const r = stage.getBoundingClientRect();
    tx = px = e.clientX - r.left;
    ty = py = e.clientY - r.top;
    if (mode === 'spotlight') targetR = radius;
    lastTrailX = null;
    lastTrailY = null;
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isHovering) {
      isHovering = true;
      stage.classList.add('is-hovering');
    }
    if (mode === 'spotlight') targetR = radius;
    updatePointer(e.clientX, e.clientY);
  }, { passive: true });

  stage.addEventListener('pointerdown', (e) => {
    if (mode === 'split') {
      isDraggingSplit = true;
      updatePointer(e.clientX, e.clientY);
      stage.setPointerCapture?.(e.pointerId);
    } else if (mode === 'spotlight') {
      targetR = radius * 1.18;
    } else if (mode === 'trail') {
      updatePointer(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', () => {
    isDraggingSplit = false;
    if (isHovering && mode === 'spotlight') targetR = radius;
  });

  stage.addEventListener('pointerleave', () => {
    isHovering = false;
    stage.classList.remove('is-hovering');
    targetR = 0;
    lastTrailX = null;
    lastTrailY = null;
  });

  splitDivider.addEventListener('keydown', (e) => {
    if (mode !== 'split') return;
    if (e.key === 'ArrowLeft') setSplit(splitPct - 4);
    if (e.key === 'ArrowRight') setSplit(splitPct + 4);
  });

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.setMode;
      stage.dataset.mode = mode;
      document.querySelectorAll('.mode-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (mode === 'split') setSplit(splitPct);
      lastTrailX = null;
      lastTrailY = null;
      syncLabels();
    });
  });

  if (invertBtn) {
    invertBtn.addEventListener('click', () => {
      invert = !invert;
      invertBtn.setAttribute('aria-pressed', String(invert));
      stage.dataset.invert = String(invert);
      if (invert) {
        baseImgEl.src = SKETCH_SRC;
        revealImgEl.src = PHOTO_SRC;
        baseBackdrop.style.background = PAPER_FILL;
        revealBackdrop.style.background = VOID_FILL;
        activeTrailImg = photoImg;
      } else {
        baseImgEl.src = PHOTO_SRC;
        revealImgEl.src = SKETCH_SRC;
        baseBackdrop.style.background = VOID_FILL;
        revealBackdrop.style.background = PAPER_FILL;
        activeTrailImg = sketchImg;
      }
      syncLabels();
    });
  }

  function revealTick() {
    if (heroVisible || currentR > 0.5) {
      px += (tx - px) * 0.17;
      py += (ty - py) * 0.17;
      currentR += (targetR - currentR) * 0.15;

      stage.style.setProperty('--mx', `${px.toFixed(1)}px`);
      stage.style.setProperty('--my', `${py.toFixed(1)}px`);
      stage.style.setProperty('--mr', `${Math.max(0, currentR).toFixed(1)}px`);

      if (mode === 'trail') {
        const cw = trailCanvas.width;
        const ch = trailCanvas.height;
        const dpr = cw / Math.max(1, stage.getBoundingClientRect().width);

        maskCtx.clearRect(0, 0, cw, ch);
        for (let i = trailPoints.length - 1; i >= 0; i--) {
          const p = trailPoints[i];
          p.life -= 0.0085;
          if (p.life <= 0) { trailPoints.splice(i, 1); continue; }
          const rad = p.r * dpr * (0.45 + 0.55 * p.life);
          const grad = maskCtx.createRadialGradient(p.x * dpr, p.y * dpr, rad * 0.12, p.x * dpr, p.y * dpr, rad);
          grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, p.life * 1.15)})`);
          grad.addColorStop(0.62, `rgba(255,255,255,${p.life * 0.7})`);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          maskCtx.fillStyle = grad;
          maskCtx.beginPath();
          maskCtx.arc(p.x * dpr, p.y * dpr, rad, 0, Math.PI * 2);
          maskCtx.fill();
        }

        trailCtx.globalCompositeOperation = 'source-over';
        trailCtx.clearRect(0, 0, cw, ch);
        if (trailPoints.length > 0 && activeTrailImg.complete) {
          trailCtx.drawImage(maskCanvas, 0, 0);
          trailCtx.globalCompositeOperation = 'source-in';
          drawAligned(trailCtx, activeTrailImg, cw, ch);
          trailCtx.globalCompositeOperation = 'source-over';
        }
      }
    }

    requestAnimationFrame(revealTick);
  }
  requestAnimationFrame(revealTick);

  /* ------------------------------------------------------------------------
     3. Ambient Floating Dust Motes in Overhead Cyan Spotlight
     ------------------------------------------------------------------------ */
  const dustCanvas = document.getElementById('dustCanvas');
  if (dustCanvas && !prefersReduced) {
    const dCtx = dustCanvas.getContext('2d');
    let motes = [];

    const resizeDust = () => {
      const r = dustCanvas.parentElement.getBoundingClientRect();
      dustCanvas.width = Math.max(1, Math.round(r.width));
      dustCanvas.height = Math.max(1, Math.round(r.height));
    };

    const seedMotes = () => {
      motes = Array.from({ length: 54 }, () => ({
        x: Math.random() * dustCanvas.width,
        y: Math.random() * dustCanvas.height * 0.72,
        r: 0.6 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.14 - Math.random() * 0.34,
        alpha: 0.14 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
      }));
    };

    resizeDust();
    seedMotes();
    window.addEventListener('resize', () => { resizeDust(); seedMotes(); });

    const drawDust = (t) => {
      if (heroVisible) {
        dCtx.clearRect(0, 0, dustCanvas.width, dustCanvas.height);
        const center = dustCanvas.width * 0.5;
        for (const m of motes) {
          m.x += m.vx + Math.sin(t * 0.0008 + m.phase) * 0.15;
          m.y += m.vy;
          if (m.y < -10) {
            m.y = dustCanvas.height * (0.48 + Math.random() * 0.3);
            m.x = center + (Math.random() - 0.5) * dustCanvas.width * 0.52;
          }
          const beamBias = Math.max(0.16, 1 - Math.abs(m.x - center) / (dustCanvas.width * 0.42));
          const flicker = 0.72 + 0.28 * Math.sin(t * 0.002 + m.phase);
          dCtx.fillStyle = `rgba(205, 240, 248, ${(m.alpha * beamBias * flicker).toFixed(3)})`;
          dCtx.beginPath();
          dCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          dCtx.fill();
        }
      }
      requestAnimationFrame(drawDust);
    };
    requestAnimationFrame(drawDust);
  }

  /* ------------------------------------------------------------------------
     4. Preloader + Entrance Choreography
     ------------------------------------------------------------------------ */
  const preloader = document.getElementById('preloader');
  const pctEl = document.getElementById('preloaderPct');

  const runIntro = () => {
    document.body.classList.remove('is-loading');
    if (preloader) preloader.classList.add('is-done');

    // Brief opening spotlight reveal on the mask so visitors immediately see the hover effect
    if (!prefersReduced) {
      const r = stage.getBoundingClientRect();
      px = tx = r.width * 0.5;
      py = ty = r.height * 0.52;
      currentR = targetR = 88;
      stage.classList.add('is-hovering');
      isHovering = true;
      setTimeout(() => {
        if (!stage.matches(':hover')) {
          isHovering = false;
          stage.classList.remove('is-hovering');
          targetR = 0;
        }
      }, 1400);
    }

    if (!hasGSAP || prefersReduced) return;

    document.querySelectorAll('.draw-stroke, .draw-stroke-thin').forEach((path) => {
      const len = path.getTotalLength?.() || 600;
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    });

    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.god-rays', { opacity: 0, scaleY: 0.55, duration: 1.3 }, 0)
      .from('.hero-crest', { opacity: 0, y: -14, duration: 0.9 }, 0.1)
      .from('.hero-script', { opacity: 0, y: 34, rotation: -8, duration: 1.1 }, 0.15)
      .from('.hero-wordmark .mask-line > span', { yPercent: 112, duration: 1.05 }, 0.22)
      .from('.title-row-2 .mask-line > span', { yPercent: 112, duration: 1.0 }, 0.34)
      .to('.draw-stroke, .draw-stroke-thin', { strokeDashoffset: 0, duration: 1.4, stagger: 0.15 }, 0.26)
      .from('.micro-sub, .title-double-rule', { opacity: 0, y: 12, duration: 0.85, stagger: 0.08 }, 0.52)
      .from('.hero-rail-left .rail-item', { opacity: 0, x: -20, duration: 0.85, stagger: 0.07 }, 0.42)
      .from('.hero-rail-right', { opacity: 0, x: 20, duration: 0.9 }, 0.48)
      .from('.hero-dock', { opacity: 0, y: 18, duration: 0.85 }, 0.6);
  };

  let pct = 0;
  const loadTimer = setInterval(() => {
    pct = Math.min(100, pct + (pct < 70 ? 15 : 10));
    if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
    if (pct >= 100) {
      clearInterval(loadTimer);
      setTimeout(runIntro, 180);
    }
  }, 42);
})();
