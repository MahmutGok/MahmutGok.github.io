/**
 * Voyager Flight Deck — Interactive Telemetry & Parallax Starfield
 * Etkileşimli Telemetri ve Paralaks Yıldız Alanı
 *
 * Modules / Modüller:
 * 1. Mission Elapsed Time (MET) live clock — real time since page opened.
 * 2. Scroll-driven telemetry interpolation (Phase, Altitude, Velocity, SVG Arc).
 * 3. Multi-layer parallax starfield <canvas> with Zero-G / Warp toggle
 *    (respects prefers-reduced-motion).
 */

(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     DOM References / DOM Referansları
     -------------------------------------------------------------------------- */
  const canvas = document.getElementById('starfield-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const phaseEl = document.getElementById('telemetry-phase');
  const altEl = document.getElementById('telemetry-alt');
  const velEl = document.getElementById('telemetry-vel');
  const metEl = document.getElementById('telemetry-met');

  const trajectoryProgress = document.getElementById('trajectory-progress');
  const trajectoryProbe = document.getElementById('trajectory-probe');

  const warpToggle = document.getElementById('warp-toggle');
  const warpLabel = document.getElementById('warp-label');

  const sections = Array.from(document.querySelectorAll('.mission-section'));
  const phaseLinks = Array.from(document.querySelectorAll('[data-phase-link]'));

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;

  /* --------------------------------------------------------------------------
     1. Mission Elapsed Time (MET) Timer / Görev Geçen Süresi Sayacı
        Tracks actual seconds elapsed since this page was loaded.
        Sayfa açıldığından bu yana geçen gerçek saniyeyi hesaplar (sahte sayaç değildir).
     -------------------------------------------------------------------------- */
  const missionStartMs = Date.now();

  function padTwo(num) {
    return String(num).padStart(2, '0');
  }

  function updateMET() {
    if (!metEl) return;
    const elapsedSeconds = Math.floor((Date.now() - missionStartMs) / 1000);
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = elapsedSeconds % 60;
    metEl.textContent = `T+${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}`;
  }

  updateMET();
  window.setInterval(updateMET, 1000);

  /* --------------------------------------------------------------------------
     2. Scroll-Driven Flight Telemetry / Kaydırmaya Bağlı Uçuş Telemetrisi
        Piecewise linear interpolation (parçalı doğrusal enterpolasyon) maps
        scroll progress [0..1] to realistic orbital altitude and velocity bands.
     -------------------------------------------------------------------------- */
  const ALTITUDE_WAYPOINTS = [
    { p: 0.0, value: 408, label: 'LEO' },
    { p: 0.35, value: 35786, label: 'GEO' },
    { p: 0.72, value: 384400, label: 'LUNAR' },
    { p: 1.0, value: 1500000, label: 'L2' }
  ];

  const VELOCITY_WAYPOINTS = [
    { p: 0.0, value: 7.66 },
    { p: 0.35, value: 8.84 },
    { p: 0.72, value: 10.22 },
    { p: 1.0, value: 11.2 }
  ];

  // Prepare SVG arc path metrics once / SVG yay uzunluğunu bir kez hesapla
  let arcTotalLength = 0;
  if (trajectoryProgress && typeof trajectoryProgress.getTotalLength === 'function') {
    arcTotalLength = trajectoryProgress.getTotalLength();
    trajectoryProgress.style.strokeDasharray = `${arcTotalLength}`;
    trajectoryProgress.style.strokeDashoffset = `${arcTotalLength}`;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function sampleWaypoints(waypoints, progress) {
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const start = waypoints[i];
      const end = waypoints[i + 1];
      if (progress <= end.p) {
        const localT = (progress - start.p) / (end.p - start.p);
        return {
          value: lerp(start.value, end.value, clamp(localT, 0, 1)),
          label: localT < 0.65 ? start.label : end.label
        };
      }
    }
    const last = waypoints[waypoints.length - 1];
    return { value: last.value, label: last.label };
  }

  function formatAltitude(km, band) {
    if (km >= 995000) {
      const millions = (km / 1000000).toFixed(km >= 1490000 ? 1 : 2);
      return `${millions}M km ${band}`;
    }
    const rounded = Math.round(km).toLocaleString('en-US');
    return `${rounded} km ${band}`;
  }

  function getScrollProgress() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return 0;
    return clamp(window.scrollY / docHeight, 0, 1);
  }

  function updateActivePhase() {
    if (!sections.length) return;
    // Reference probe line ~32% down viewport / Aktif aşama algılama çizgisi
    const probeY = window.scrollY + window.innerHeight * 0.32;
    let activeSection = sections[0];

    for (const section of sections) {
      if (section.offsetTop <= probeY) {
        activeSection = section;
      }
    }

    // Force Phase 04 when near bottom of document / Sayfa sonuna gelindiğinde Faz 04
    const nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
    if (nearBottom) {
      activeSection = sections[sections.length - 1];
    }

    const code = activeSection.dataset.phaseCode || 'PHASE 01 LEO';
    if (phaseEl && phaseEl.textContent !== code) {
      phaseEl.textContent = code;
    }

    const activeId = activeSection.id;
    for (const link of phaseLinks) {
      const isMatch = link.dataset.phaseLink === activeId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function updateTelemetryFromScroll() {
    const progress = getScrollProgress();

    if (altEl) {
      const altSample = sampleWaypoints(ALTITUDE_WAYPOINTS, progress);
      altEl.textContent = formatAltitude(altSample.value, altSample.label);
    }

    if (velEl) {
      const velSample = sampleWaypoints(VELOCITY_WAYPOINTS, progress);
      velEl.textContent = `${velSample.value.toFixed(2)} km/s`;
    }

    if (trajectoryProgress && arcTotalLength > 0) {
      const drawLength = arcTotalLength * progress;
      trajectoryProgress.style.strokeDashoffset = `${arcTotalLength - drawLength}`;

      if (trajectoryProbe && typeof trajectoryProgress.getPointAtLength === 'function') {
        const pt = trajectoryProgress.getPointAtLength(drawLength);
        trajectoryProbe.setAttribute('cx', pt.x.toFixed(2));
        trajectoryProbe.setAttribute('cy', pt.y.toFixed(2));
      }
    }

    updateActivePhase();
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateTelemetryFromScroll();
      if (prefersReducedMotion) {
        // Still render a fresh parallax frame on scroll even without continuous loop
        renderStarfieldStatic();
      }
      scrollTicking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  updateTelemetryFromScroll();

  /* --------------------------------------------------------------------------
     3. Multi-Layer Parallax Starfield Canvas / Çok Katmanlı Paralaks Yıldız Alanı
        Uses 3 depth layers (katman) with parallax scroll offset and an
        interactive Zero-G (calm drift) / Warp (gentle radial streaks) toggle.
     -------------------------------------------------------------------------- */
  let width = 0;
  let height = 0;
  let dpr = 1;
  let isWarp = false;
  let warpBlend = 0; // Smooth transition [0..1] between Zero-G and Warp
  let rafId = null;
  let lastFrameTime = 0;

  const STAR_PALETTE = [
    '232, 238, 247', // crisp star white
    '196, 224, 245', // cool pale cyan
    '245, 212, 162'  // subtle warm amber tint
  ];

  let stars = [];

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function createStar(layerIndex) {
    // Layer 0: far faint dust, Layer 1: mid, Layer 2: near crisp stars
    const depth = layerIndex === 0 ? 0.28 : layerIndex === 1 ? 0.62 : 1.0;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      // Normalized vector coordinates used for gentle radial Warp mode
      nx: (Math.random() - 0.5) * 2,
      ny: (Math.random() - 0.5) * 2,
      z: Math.random() * 0.9 + 0.1,
      radius: layerIndex === 0 ? randomRange(0.5, 0.9) : layerIndex === 1 ? randomRange(0.7, 1.25) : randomRange(1.0, 1.75),
      alpha: layerIndex === 0 ? randomRange(0.22, 0.45) : layerIndex === 1 ? randomRange(0.42, 0.68) : randomRange(0.62, 0.9),
      driftX: randomRange(-4, 4) * depth,
      driftY: randomRange(3, 9) * depth,
      parallax: depth * 0.16,
      twinklePhase: Math.random() * Math.PI * 2,
      color: STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)]
    };
  }

  function initStars() {
    const area = width * height;
    // Scale star count modestly with viewport area so mobile stays smooth
    const baseCount = clamp(Math.floor(area / 6800), 65, 210);
    stars = [];

    for (let i = 0; i < baseCount; i += 1) {
      const ratio = i / baseCount;
      const layer = ratio < 0.55 ? 0 : ratio < 0.85 ? 1 : 2;
      stars.push(createStar(layer));
    }
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
    if (prefersReducedMotion) {
      renderStarfieldStatic();
    }
  }

  function renderZeroG(dt, nowSec, scrollY, opacityMultiplier) {
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      if (dt > 0) {
        s.x += s.driftX * dt;
        s.y += s.driftY * dt;
      }

      // Wrap coordinates seamlessly inside viewport
      if (s.x < -4) s.x = width + 4;
      if (s.x > width + 4) s.x = -4;
      if (s.y > height + 4) s.y = -4;

      // Apply scroll parallax offset with modulo wrap / Kaydırma paralaksı
      const shiftedY = ((s.y - scrollY * s.parallax) % height + height) % height;
      const twinkle = 0.82 + 0.18 * Math.sin(nowSec * 1.4 + s.twinklePhase);
      const alpha = s.alpha * twinkle * opacityMultiplier;

      ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, shiftedY, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderWarp(dt, opacityMultiplier) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxDim = Math.max(width, height);
    const speed = 0.38;

    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const prevZ = s.z;
      if (dt > 0) {
        s.z -= speed * dt * (0.4 + s.parallax * 4.5);
      }

      if (s.z <= 0.04) {
        s.z = 1.0;
        s.nx = (Math.random() - 0.5) * 2;
        s.ny = (Math.random() - 0.5) * 2;
        continue;
      }

      // Perspective projection (perspektif izdüşüm): divide by depth z
      const scaleCurr = maxDim * 0.45 / s.z;
      const scalePrev = maxDim * 0.45 / prevZ;
      const x1 = cx + s.nx * scalePrev;
      const y1 = cy + s.ny * scalePrev;
      const x2 = cx + s.nx * scaleCurr;
      const y2 = cy + s.ny * scaleCurr;

      const intensity = (1 - s.z);
      const alpha = clamp((0.18 + intensity * 0.72) * opacityMultiplier, 0, 0.9);
      const lineWidth = Math.max(0.6, s.radius * (0.55 + intensity * 0.85));

      ctx.strokeStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  function renderStarfieldStatic() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const scrollY = window.scrollY;
    // Calm single frame — gentle static warp rays only if user explicitly enabled Warp
    if (isWarp) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (const s of stars) {
        const dx = s.x - cx;
        const dy = s.y - cy;
        ctx.strokeStyle = `rgba(${s.color}, ${(s.alpha * 0.75).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, s.radius * 0.7);
        ctx.beginPath();
        ctx.moveTo(s.x - dx * 0.05, s.y - dy * 0.05);
        ctx.lineTo(s.x + dx * 0.05, s.y + dy * 0.05);
        ctx.stroke();
      }
    } else {
      renderZeroG(0, 0, scrollY, 1);
    }
  }

  function animateStarfield(timestamp) {
    if (!ctx || prefersReducedMotion) {
      rafId = null;
      return;
    }

    if (!lastFrameTime) lastFrameTime = timestamp;
    // Clamp delta-time (dt) so switching tabs never causes giant star jumps
    const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
    lastFrameTime = timestamp;

    const targetWarp = isWarp ? 1 : 0;
    warpBlend += (targetWarp - warpBlend) * Math.min(dt * 4.5, 1);

    ctx.clearRect(0, 0, width, height);

    if (warpBlend < 0.99) {
      renderZeroG(dt, timestamp / 1000, window.scrollY, 1 - warpBlend);
    }
    if (warpBlend > 0.01) {
      renderWarp(dt, warpBlend);
    }

    rafId = window.requestAnimationFrame(animateStarfield);
  }

  function startAnimationIfAllowed() {
    if (!ctx) return;
    if (prefersReducedMotion) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      renderStarfieldStatic();
      return;
    }
    if (rafId === null) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(animateStarfield);
    }
  }

  // Zero-G / Warp Toggle button handler / Zero-G ve Warp geçiş düğmesi
  if (warpToggle) {
    warpToggle.addEventListener('click', () => {
      isWarp = !isWarp;
      warpToggle.setAttribute('aria-pressed', String(isWarp));
      if (warpLabel) {
        warpLabel.textContent = isWarp ? 'WARP' : 'ZERO-G';
      }
      if (prefersReducedMotion) {
        renderStarfieldStatic();
      }
    });
  }

  // Respond dynamically if user changes OS reduced-motion setting
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', (event) => {
      prefersReducedMotion = event.matches;
      startAnimationIfAllowed();
    });
  }

  // Pause animation cleanly when tab is hidden to save battery
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden) {
      startAnimationIfAllowed();
    }
  });

  window.addEventListener('resize', resizeCanvas, { passive: true });
  resizeCanvas();
  startAnimationIfAllowed();
})();
