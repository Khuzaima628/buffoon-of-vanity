/* ==========================================================================
   PROJECT P1 — 3D SPINNING GLOWING TEXT HALO (ODYSSEY CYLINDER)
   Pure CSS preserve-3d cylinder: bright glowing front letters + softly
   dimmed mirrored back letters, plus live Magnetic Spring Physics in #epilogue!
   - Smooth spring pull + overshoot toward the cursor (strongest near the ring)
   - Dynamic 3D tilt (rotateX/rotateZ) & velocity-boosted spin when magnetized
   - Layered magnetic lag on the crimson smoky sun & blazing bloom core
   - Soft magnetic recoil back above the statue's crown on pointer leave
   - Zero CPU cost off-screen via IntersectionObserver
   ========================================================================== */

(() => {
  function buildCylinder(el, text, radiusPx) {
    if (!el || el.dataset.built === '1') return;
    el.dataset.built = '1';
    el.innerHTML = '';

    const chars = Array.from(text);
    const step = 360 / chars.length;

    chars.forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 'halo-char';
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      span.style.transform = `rotateY(${(i * step).toFixed(2)}deg) translateZ(${radiusPx}px)`;
      el.appendChild(span);
    });
  }

  function initMagneticOdyssey() {
    const section = document.getElementById('epilogue');
    if (!section) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const stage = section.querySelector('.halo-stage-finale');
    const cylinder = stage ? stage.querySelector('.halo-cylinder') : null;
    const bloom = stage ? stage.querySelector('.halo-bloom') : null;
    const sun = section.querySelector('.odyssey-sun-finale');
    const bgWord = section.querySelector('.odyssey-word-finale');
    const statue = section.querySelector('.epilogue-statue-wrap');
    if (!stage || !cylinder) return;

    // Add a subtle glowing magnetic aura ring behind the cylinder (stays outside preserve-3d)
    let magRing = stage.querySelector('.halo-mag-ring');
    if (!magRing) {
      magRing = document.createElement('div');
      magRing.className = 'halo-mag-ring';
      magRing.setAttribute('aria-hidden', 'true');
      stage.insertBefore(magRing, cylinder);
    }

    stage.classList.add('is-magnetic');
    cylinder.classList.add('is-magnetic');
    if (sun) sun.classList.add('is-magnetic');

    // Spring state (pos + vel in px, degrees, and normalized magnetic intensity)
    const ring = { x: 0, y: 0, vx: 0, vy: 0 };
    const sunPos = { x: 0, y: 0, vx: 0, vy: 0 };
    const bloomPos = { x: 0, y: 0 };
    const wordPos = { x: 0, y: 0 };
    const statuePos = { x: 0, y: 0 };
    const tilt = { rx: -7, rz: 0 };

    let targetX = 0;
    let targetY = 0;
    let targetRx = -7;
    let targetRz = 0;
    let targetMag = 0;
    let mag = 0;
    let pointerActive = false;
    let spinAngle = 0;
    let spinSpeed = 30; // base deg/sec (matches original 12s per full 360° turn)
    let targetSpinSpeed = 30;
    let lastPointerX = 0;
    let pulseImpulse = 0;
    let lastTime = performance.now();
    let isVisible = false;
    let rafId = null;

    const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

    function updatePointer(clientX, clientY) {
      const rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Resting anchor of .halo-stage-finale (50% X, 25.5% Y)
      const anchorX = rect.left + rect.width * 0.5;
      const anchorY = rect.top + rect.height * 0.255;

      const dx = clientX - anchorX;
      const dy = clientY - anchorY;
      const dist = Math.hypot(dx, dy);

      // Generous magnetic capture radius + realistic tanh tension curve
      const pullRadius = Math.max(320, Math.min(rect.width * 0.48, 620));
      const near = clamp(1 - dist / pullRadius, 0, 1);
      const curve = near * near * (3 - 2 * near);
      const strength = 0.28 + curve * 0.72;

      const maxX = Math.min(210, rect.width * 0.18);
      const maxY = Math.min(130, rect.height * 0.15);

      // Nearly 1:1 magnetic lock near the crown, smooth asymptotic brake at the edges
      targetX = maxX * Math.tanh(((dx * 0.78) * strength) / maxX);
      targetY = maxY * Math.tanh(((dy * 0.65) * strength) / maxY);

      // Dynamic 3D magnetic tilt facing toward the cursor
      targetRx = clamp(-7 - Math.tanh(dy / 220) * 24 * (0.4 + 0.6 * curve), -30, 16);
      targetRz = clamp(Math.tanh(dx / 280) * 14 * (0.4 + 0.6 * curve), -14, 14);
      targetMag = clamp(0.2 + clamp(1 - Math.max(0, dist - 80) / (pullRadius * 0.75), 0, 1) * 0.8, 0, 1);

      // Cursor swipe injects subtle magnetic angular momentum into the spinning ring
      if (pointerActive) {
        const velX = clamp(clientX - lastPointerX, -48, 48);
        targetSpinSpeed = clamp(30 + curve * 52 + velX * 2.8, -140, 180);
      } else {
        targetSpinSpeed = 30 + curve * 48;
      }
      lastPointerX = clientX;
      pointerActive = true;
    }

    function releasePointer() {
      pointerActive = false;
      targetX = 0;
      targetY = 0;
      targetRx = -7;
      targetRz = 0;
      targetMag = 0;
      targetSpinSpeed = 30;
    }

    function stepSpring(state, tx, ty, stiffness, damping, dt) {
      const ax = (tx - state.x) * stiffness;
      const ay = (ty - state.y) * stiffness;
      state.vx = (state.vx + ax * dt) * Math.pow(damping, dt * 60);
      state.vy = (state.vy + ay * dt) * Math.pow(damping, dt * 60);
      state.x += state.vx * dt;
      state.y += state.vy * dt;
    }

    function tick(now) {
      if (!isVisible) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const t = now * 0.001;

      // Snappy magnetic spring with slight organic overshoot when pulling/releasing
      stepSpring(ring, targetX, targetY, pointerActive ? 115 : 85, pointerActive ? 0.78 : 0.74, dt);
      // Heavier trailing crimson nebula behind the ring
      stepSpring(sunPos, targetX * 0.44, targetY * 0.36, 46, 0.80, dt);

      // Bloom core races slightly closer to the cursor for luminous plasma tension
      const btx = targetX * 0.24;
      const bty = targetY * 0.22;
      bloomPos.x += (btx - bloomPos.x) * Math.min(1, dt * 11);
      bloomPos.y += (bty - bloomPos.y) * Math.min(1, dt * 11);

      // Subtle depth counterweight on VANITY & marble statue
      wordPos.x += (targetX * -0.075 - wordPos.x) * Math.min(1, dt * 5);
      wordPos.y += (targetY * -0.04 - wordPos.y) * Math.min(1, dt * 5);
      statuePos.x += (targetX * 0.035 - statuePos.x) * Math.min(1, dt * 5);
      statuePos.y += (targetY * 0.02 - statuePos.y) * Math.min(1, dt * 5);

      mag += (targetMag - mag) * Math.min(1, dt * 7);
      pulseImpulse *= Math.pow(0.86, dt * 60);

      tilt.rx += (targetRx - tilt.rx) * Math.min(1, dt * 8);
      tilt.rz += (targetRz - tilt.rz) * Math.min(1, dt * 8);

      // Blend cursor-injected spin smoothly back toward cruising speed
      targetSpinSpeed += ((pointerActive ? 30 + mag * 42 : 30) - targetSpinSpeed) * Math.min(1, dt * 2.5);
      spinSpeed += (targetSpinSpeed - spinSpeed) * Math.min(1, dt * 5.2);
      spinAngle = (spinAngle + spinSpeed * dt) % 360;

      // Apply GPU-composited transforms (NO filter on preserve-3d cylinder!)
      const scale = 1 + mag * 0.1 + pulseImpulse * 0.12;
      stage.style.transform = `translate3d(calc(-50% + ${ring.x.toFixed(2)}px), ${ring.y.toFixed(2)}px, 0)`;
      stage.style.setProperty('--mag', clamp(mag + pulseImpulse * 0.45, 0, 1).toFixed(3));
      stage.style.setProperty('--bloom-x', `${bloomPos.x.toFixed(2)}px`);
      stage.style.setProperty('--bloom-y', `${bloomPos.y.toFixed(2)}px`);

      cylinder.style.transform = `rotateX(${tilt.rx.toFixed(2)}deg) rotateZ(${tilt.rz.toFixed(2)}deg) rotateY(${spinAngle.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      if (sun) {
        const breathe = 1 + Math.sin(t * 0.97) * 0.045 + mag * 0.07 + pulseImpulse * 0.09;
        sun.style.transform = `translate3d(calc(-50% + ${sunPos.x.toFixed(2)}px), ${sunPos.y.toFixed(2)}px, 0) scale(${breathe.toFixed(3)})`;
        sun.style.opacity = clamp(0.86 + Math.sin(t * 0.97) * 0.08 + mag * 0.12, 0.72, 1).toFixed(3);
      }

      if (bloom) {
        const bScale = 1 + Math.sin(t * 1.74) * 0.06 + mag * 0.34 + pulseImpulse * 0.3;
        bloom.style.transform = `translate3d(${bloomPos.x.toFixed(2)}px, ${bloomPos.y.toFixed(2)}px, 0) scale(${bScale.toFixed(3)})`;
        bloom.style.opacity = clamp(0.82 + mag * 0.18 + pulseImpulse * 0.15, 0.78, 1).toFixed(3);
      }

      if (magRing) {
        const mScale = 0.88 + mag * 0.28 + pulseImpulse * 0.22;
        magRing.style.opacity = clamp(mag * 0.58 + pulseImpulse * 0.45, 0, 0.85).toFixed(3);
        magRing.style.transform = `rotateX(${(72 + tilt.rx * 0.65).toFixed(1)}deg) rotateZ(${(tilt.rz * 0.8).toFixed(1)}deg) scale(${mScale.toFixed(3)})`;
      }

      if (bgWord) {
        bgWord.style.transform = `translate3d(calc(-50% + ${wordPos.x.toFixed(2)}px), calc(-44% + ${wordPos.y.toFixed(2)}px), 0)`;
      }

      if (statue) {
        statue.style.transform = `translate3d(calc(-50% + ${statuePos.x.toFixed(2)}px), ${statuePos.y.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (isVisible) return;
      isVisible = true;
      lastTime = performance.now();
      if (rafId === null) rafId = requestAnimationFrame(tick);
    }

    function stopLoop() {
      isVisible = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    section.addEventListener('pointermove', (e) => {
      updatePointer(e.clientX, e.clientY);
    }, { passive: true });

    section.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      updatePointer(e.clientX, e.clientY);
      pulseImpulse = 1;
      // Kick angular spin on click for tactile magnetic snap
      spinSpeed += (Math.random() > 0.5 ? 1 : -1) * 95;
    }, { passive: true });

    section.addEventListener('pointerleave', releasePointer, { passive: true });
    section.addEventListener('pointercancel', releasePointer, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) startLoop();
        else stopLoop();
      }, { rootMargin: '120px 0px' }).observe(section);
    } else {
      startLoop();
    }
  }

  function initHalos() {
    document.querySelectorAll('.halo-cylinder').forEach((el) => {
      const text = el.dataset.text || 'BUFFOON OF VANITY · ';
      const r = Number(el.dataset.radius) || 145;
      buildCylinder(el, text, r);
    });
    initMagneticOdyssey();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHalos, { once: true });
  } else {
    initHalos();
  }
})();
