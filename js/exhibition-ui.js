/* ==========================================================================
   PROJECT P1 — GLOBAL EXHIBITION UI SHELL
   - Full-site GPU hairline scroll progress bar under top nav
   - Live active chapter detection (updates top nav underline + status label)
   - Floating right-edge chapter dot rail (01-09) with tooltips
   - Fullscreen & Zen UI hide toggle (press F = fullscreen, H = hide UI)
   - Keyboard navigation (press 1-9 to jump straight to any chapter!)
   ========================================================================== */

(() => {
  const CHAPTERS = [
    { id: 'hero',           num: '01', label: 'POSTER' },
    { id: 'filmShowcase',   num: '02', label: 'FILM' },
    { id: 'beneathMask',    num: '03', label: 'MEMENTO' },
    { id: 'nihilismPlate',  num: '04', label: 'FEVER' },
    { id: 'epilogue',       num: '05', label: 'ODYSSEY' },
    { id: 'deceptionStage', num: '06', label: 'DECEPTION' },
    { id: 'cursedMirror',   num: '07', label: 'MIRROR' },
    { id: 'curtainReveal',  num: '08', label: 'CURTAIN' },
    { id: 'modelStudio',    num: '09', label: '3D · LIDAR' }
  ];

  const topNav = document.getElementById('topNav');
  const progressBar = document.getElementById('globalProgress');
  const navStatusLabel = document.getElementById('navModeLabel');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const fsBtn = document.getElementById('fullscreenBtn');
  const zenBtn = document.getElementById('zenBtn');
  const railEl = document.getElementById('chapterRail');

  // Build floating minimal chapter dot rail (01-09)
  const railDots = [];
  if (railEl) {
    CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ch-dot' + (idx === 0 ? ' is-active' : '');
      btn.setAttribute('aria-label', `Jump to ${ch.num} ${ch.label}`);
      btn.innerHTML = `<span class="ch-tip">${ch.num} · ${ch.label}</span><i class="ch-pip"></i>`;
      btn.addEventListener('click', () => jumpToChapter(ch.id));
      railEl.appendChild(btn);
      railDots.push(btn);
    });
  }

  function jumpToChapter(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__p1Lenis) {
      window.__p1Lenis.scrollTo(el, { offset: 0, duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  let activeIdx = 0;

  function setActiveChapter(idx) {
    if (idx < 0 || idx >= CHAPTERS.length) return;
    activeIdx = idx;
    const ch = CHAPTERS[idx];

    navLinks.forEach((a) => {
      const isMatch = a.getAttribute('href') === `#${ch.id}`;
      a.classList.toggle('is-active', isMatch);
    });

    railDots.forEach((d, i) => d.classList.toggle('is-active', i === idx));

    if (navStatusLabel) {
      if (idx === 0) {
        const heroStage = document.getElementById('heroStage');
        navStatusLabel.textContent = (heroStage?.dataset.mode || 'SPOTLIGHT').toUpperCase();
      } else {
        navStatusLabel.textContent = `${ch.num} / 09 · ${ch.label}`;
      }
    }

    if (topNav) topNav.classList.toggle('is-deep', idx > 0);
  }

  // Track active chapter cleanly as user scrolls
  function syncActiveByScroll() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (progressBar) progressBar.style.transform = `scaleX(${p.toFixed(4)})`;

    const midY = window.innerHeight * 0.45;
    let best = 0;
    for (let i = 0; i < CHAPTERS.length; i++) {
      const el = document.getElementById(CHAPTERS[i].id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= midY) best = i;
    }
    if (best !== activeIdx) setActiveChapter(best);
  }

  window.addEventListener('scroll', syncActiveByScroll, { passive: true });
  window.addEventListener('resize', syncActiveByScroll);
  syncActiveByScroll();

  // Keep Chapter 01 active nav underline right on initial load
  setActiveChapter(0);

  // Footer copyright year always current
  const creditYearEl = document.getElementById('creditYear');
  if (creditYearEl) creditYearEl.textContent = String(new Date().getFullYear());

  // Fullscreen Cinema Mode
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', () => {
      const active = !!document.fullscreenElement;
      fsBtn.setAttribute('aria-pressed', String(active));
      fsBtn.title = active ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)';
    });
  }

  // Zen Mode (Hides nav, dot rail & extra UI for pure borderless art viewing!)
  let zenMode = false;
  function toggleZen() {
    zenMode = !zenMode;
    document.body.classList.toggle('is-zen', zenMode);
    if (zenBtn) zenBtn.setAttribute('aria-pressed', String(zenMode));
  }
  if (zenBtn) zenBtn.addEventListener('click', toggleZen);

  // Keyboard shortcuts: 1-9 jump chapters, F fullscreen, H hide UI
  window.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      if (CHAPTERS[idx]) jumpToChapter(CHAPTERS[idx].id);
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 'h' || e.key === 'H') {
      toggleZen();
    }
  });
})();
