/* ==========================================================================
   PROJECT P1 — SECTION 4: MEDIEVAL NIHILISM / DIAGONAL ENGRAVING SLIT
   Exact 0.00px registration between blurred monochrome portrait & razor-sharp
   copperplate ink engraving inside a sliding -21° diagonal slit window!
   ========================================================================== */

(() => {
  const section = document.getElementById('nihilismPlate');
  const sharpLayer = document.getElementById('slitSharpLayer');
  const slitFrame = document.getElementById('slitFrameOutline');
  const sorrowTag = document.getElementById('slitSorrowTag');

  if (!section || !sharpLayer || !slitFrame) return;

  const ANGLE_DEG = -21;
  const RAD = (ANGLE_DEG * Math.PI) / 180;
  const COS = Math.cos(RAD);
  const SIN = Math.sin(RAD);

  let isVisible = false;
  let isHovering = false;
  let targetCY = 0.44; // default right across the Venetian mask eyes!
  let targetCX = 0.50;
  let curCY = 0.44;
  let curCX = 0.50;
  let targetHalfH = 0.072; // crisp editorial strip thickness (fraction of height)
  let curHalfH = 0.072;

  function applySlit(cxFrac, cyFrac, halfHFrac) {
    const r = section.getBoundingClientRect();
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);

    const cx = w * cxFrac;
    const cy = h * cyFrac;
    const halfW = Math.min(w * 0.23, 330);
    const halfH = Math.max(44, Math.min(h * halfHFrac, 86));

    // Exact 4 corners of rotated rectangle in px (zero transform blur, 0.00px drift!)
    const corners = [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH]
    ].map(([lx, ly]) => {
      const rx = cx + lx * COS - ly * SIN;
      const ry = cy + lx * SIN + ly * COS;
      return `${rx.toFixed(1)}px ${ry.toFixed(1)}px`;
    });

    sharpLayer.style.clipPath = `polygon(${corners.join(', ')})`;

    slitFrame.style.width = `${(halfW * 2).toFixed(1)}px`;
    slitFrame.style.height = `${(halfH * 2).toFixed(1)}px`;
    slitFrame.style.transform = `translate3d(${(cx - halfW).toFixed(1)}px, ${(cy - halfH).toFixed(1)}px, 0) rotate(${ANGLE_DEG}deg)`;

    if (sorrowTag) {
      // Anchor "SORROW" neatly beneath the left lower corner of the tilted engraving bar
      const sx = cx + (-halfW + 34) * COS - (halfH + 26) * SIN;
      const sy = cy + (-halfW + 34) * SIN + (halfH + 26) * COS;
      sorrowTag.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${ANGLE_DEG}deg)`;
    }
  }

  section.addEventListener('pointerenter', () => {
    isHovering = true;
    targetHalfH = 0.088;
  });

  section.addEventListener('pointermove', (e) => {
    isHovering = true;
    const r = section.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width);
    const ny = (e.clientY - r.top) / Math.max(1, r.height);
    // Keep slit elegantly centered horizontally with subtle tilt drift across the face
    targetCX = 0.46 + nx * 0.08;
    targetCY = Math.max(0.24, Math.min(0.76, ny));
  }, { passive: true });

  section.addEventListener('pointerleave', () => {
    isHovering = false;
    targetCX = 0.50;
    targetCY = 0.44;
    targetHalfH = 0.072;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries.some((en) => en.isIntersecting);
    }, { rootMargin: '180px 0px' }).observe(section);
  } else {
    isVisible = true;
  }

  // Subtle scroll-linked drift when not hovered
  const onScroll = () => {
    if (isHovering || !isVisible) return;
    const r = section.getBoundingClientRect();
    const p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    const clamped = Math.max(0, Math.min(1, p));
    targetCY = 0.34 + clamped * 0.22; // glides smoothly straight over the mask eyes!
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => applySlit(curCX, curCY, curHalfH));

  const loop = () => {
    if (isVisible) {
      curCX += (targetCX - curCX) * 0.14;
      curCY += (targetCY - curCY) * 0.14;
      curHalfH += (targetHalfH - curHalfH) * 0.14;
      applySlit(curCX, curCY, curHalfH);
    }
    requestAnimationFrame(loop);
  };

  applySlit(curCX, curCY, curHalfH);
  requestAnimationFrame(loop);
})();
