/* ==========================================================================
   PROJECT P1 — SECTION 3: MEMENTO MORI (BILLELIS-STYLE EXPLODED MASK)
   Pure GPU transform choreography at 120fps across 3 transparent PNG layers:
   - mask-slice-top.png (rococo gold crown & upper porcelain brow)
   - mask-slice-mid.png (kintsugi gold-veined verdigris bronze skull)
   - mask-slice-bot.png (cracked porcelain jaw & gilded collar)
   ========================================================================== */

(() => {
  const section = document.getElementById('beneathMask');
  const pinEl = document.getElementById('mementoPin');
  const topSlice = document.getElementById('sliceTop');
  const midSlice = document.getElementById('sliceMid');
  const botSlice = document.getElementById('sliceBot');
  const coreGlow = document.getElementById('mementoGlow');
  const leftCopy = document.getElementById('mementoLeft');
  const rightCopy = document.getElementById('mementoRight');
  const seamLine = document.getElementById('mementoSeam');

  if (!section || !topSlice || !midSlice || !botSlice) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasST = typeof window.ScrollTrigger !== 'undefined';

  let scrollP = 0;
  let smoothP = 0;
  let mx = 0, my = 0, tx = 0, ty = 0;
  let isVisible = false;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  function render(p, px, py) {
    // Smooth 3-phase start-to-end opening:
    // 0.00 -> 0.14 : Tightly closed unified mask with subtle seam shimmer
    // 0.14 -> 0.88 : Dramatic opening separating top/bottom & revealing the verdigris skull inside
    // 0.88 -> 1.00 : Full wide-open floating finale hold
    const open = smoothstep(0.06, 0.90, p);
    const skullReveal = smoothstep(0.10, 0.58, p);

    // Percentage of .exploded-rig height (scales identically on every viewport!)
    const topPct = 15.8 - open * 22.3;   // +15.8% (closed) -> -6.5% (wide open)
    const botPct = -15.8 + open * 22.3;  // -15.8% (closed) -> +6.5% (wide open)

    const topX = px * -10;
    const topYExtra = py * -11;
    const topRot = (1 - open) * 0 - open * 2.4 + px * 1.4;

    const midX = px * 7;
    const midY = py * 6;
    const midScale = 0.72 + skullReveal * 0.34; // grows out from inside the mask!
    const midOpacity = smoothstep(0.08, 0.42, p);

    const botX = px * 12;
    const botYExtra = py * 13;
    const botRot = open * 2.4 - px * 1.4;

    topSlice.style.transform = `translate3d(${topX.toFixed(1)}px, calc(${topPct.toFixed(2)}% + ${topYExtra.toFixed(1)}px), 0) rotate(${topRot.toFixed(2)}deg)`;
    midSlice.style.transform = `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(${midScale.toFixed(3)})`;
    midSlice.style.opacity = midOpacity.toFixed(3);
    botSlice.style.transform = `translate3d(${botX.toFixed(1)}px, calc(${botPct.toFixed(2)}% + ${botYExtra.toFixed(1)}px), 0) rotate(${botRot.toFixed(2)}deg)`;

    if (coreGlow) {
      coreGlow.style.opacity = (0.14 + skullReveal * 0.86).toFixed(3);
      coreGlow.style.transform = `translate3d(${(px * -16).toFixed(1)}px, ${(py * -12).toFixed(1)}px, 0) scale(${(0.70 + skullReveal * 0.42).toFixed(3)})`;
    }

    if (seamLine) {
      seamLine.style.opacity = (open * 0.7).toFixed(3);
      seamLine.style.transform = `scaleY(${(0.18 + open * 0.82).toFixed(3)})`;
    }

    if (leftCopy) {
      leftCopy.style.transform = `translate3d(${(-px * 8).toFixed(1)}px, calc(-50% + ${((1 - open) * 20).toFixed(1)}px), 0)`;
      leftCopy.style.opacity = (0.65 + open * 0.35).toFixed(3);
    }

    if (rightCopy) {
      rightCopy.style.transform = `translate3d(${(px * 8).toFixed(1)}px, calc(-50% + ${((1 - open) * 22).toFixed(1)}px), 0)`;
      rightCopy.style.opacity = (0.65 + open * 0.35).toFixed(3);
    }
  }

  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
  }, { passive: true });

  section.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
  });

  let stInstance = null;

  if (hasGSAP && hasST && !prefersReduced && pinEl) {
    gsap.registerPlugin(ScrollTrigger);
    stInstance = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=1550',
      pin: pinEl,
      scrub: true,
      anticipatePin: 1,
      onToggle: (self) => { isVisible = self.isActive; },
      onUpdate: (self) => { scrollP = self.progress; }
    });
  } else {
    render(1, 0, 0);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries.some((en) => en.isIntersecting);
    }, { rootMargin: '180px 0px' }).observe(section);
  } else {
    isVisible = true;
  }

  const loop = () => {
    if (isVisible || Math.abs(scrollP - smoothP) > 0.002 || Math.abs(tx - mx) > 0.002) {
      smoothP += (scrollP - smoothP) * 0.18;
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      render(smoothP, mx, my);
    }
    requestAnimationFrame(loop);
  };

  render(0, 0, 0);
  requestAnimationFrame(loop);

  window.__p1Memento = {
    setProgress(p) {
      scrollP = smoothP = clamp01(p);
      render(smoothP, 0, 0);
    },
    get scrollTrigger() { return stInstance; }
  };
})();
