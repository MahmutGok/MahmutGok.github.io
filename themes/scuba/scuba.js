/**
 * World 01: Abyssal Dive — scuba.js
 *
 * Interactive ocean dive engine for Mahmut Gök's portfolio.
 * Handles four core systems:
 *  1. Scroll-driven Dive Computer HUD telemetry (Depth, ATA Pressure, Water Temp, Zone).
 *  2. Smooth pelagic background gradient transitions from 0m to 4,000m.
 *  3. Ambient HTML5 <canvas> particle system: rising bubbles (shallow) transitioning
 *     into drifting bioluminescent marine snow (deep).
 *  4. Sonar Ping wave animation (button or 'P' hotkey) with subtle optional Web Audio chime.
 *
 * Respects `prefers-reduced-motion` (hareketi azaltma tercihi).
 */

(() => {
  "use strict";

  // Check accessibility motion preference once at startup
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = motionQuery.matches;

  // ---------------------------------------------------------------------------
  // DOM references (DOM öğe referansları)
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("ocean-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const surfaceCaustics = document.getElementById("surface-caustics");
  const depthAtmosphere = document.getElementById("depth-atmosphere");

  const hudDepth = document.getElementById("hud-depth");
  const hudPressure = document.getElementById("hud-pressure");
  const hudTemp = document.getElementById("hud-temp");
  const hudZone = document.getElementById("hud-zone");
  const hudProgressBar = document.getElementById("hud-progress-bar");
  const rulerMarker = document.getElementById("ruler-marker");

  const waypointButtons = Array.from(document.querySelectorAll(".waypoint-btn"));
  const zoneSections = Array.from(document.querySelectorAll(".depth-zone"));

  const sonarPingBtn = document.getElementById("sonar-ping-btn");
  const beaconPingBtn = document.getElementById("beacon-ping-btn");
  const surfaceBtn = document.getElementById("surface-btn");
  const sonarStatus = document.getElementById("sonar-status");

  // ---------------------------------------------------------------------------
  // Ocean Depth Zone Definitions (okyanus derinlik katmanları)
  // Each stop maps normalized scroll progress (0..1) to real depth (m),
  // water temperature (°C), and pelagic RGB colors for smooth interpolation (ara değerleme).
  // ---------------------------------------------------------------------------
  const ZONES = [
    { name: "Sunlight", maxDepth: 40 },
    { name: "Twilight", maxDepth: 200 },
    { name: "Midnight", maxDepth: 1000 },
    { name: "Abyssal",  maxDepth: 4000 }
  ];

  // Keyframe colors for top, middle, and bottom gradient stops at each zone anchor
  const PALETTE_STOPS = [
    // 0m — Sunlight Zone (Epipelagic cerulean-teal)
    { t: 0.00, top: [12, 82, 110], mid: [8, 52, 78],  bot: [5, 24, 42] },
    // 40m — Twilight Zone (Mesopelagic indigo-teal)
    { t: 0.30, top: [8, 46, 72],   mid: [6, 32, 54],  bot: [4, 18, 34] },
    // 200m — Midnight Zone (Bathypelagic deep navy)
    { t: 0.58, top: [5, 26, 46],   mid: [4, 18, 34],  bot: [2, 10, 22] },
    // 1,000m — Upper Abyssal
    { t: 0.84, top: [3, 14, 28],   mid: [2, 10, 20],  bot: [1, 6, 13] },
    // 4,000m — Abyssal Trench floor
    { t: 1.00, top: [2, 9, 18],    mid: [1, 6, 13],   bot: [1, 3, 8] }
  ];

  // Global dive state (durum)
  let currentProgress = 0; // 0.0 (surface) -> 1.0 (4,000m trench)
  let currentDepth = 0;    // meters
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  let deviceRatio = Math.min(window.devicePixelRatio || 1, 2);

  // Cache zone anchor positions so scrolling stays fast (layout thrashing avoided)
  let zoneAnchors = [
    { scrollY: 0, depth: 0, zoneIndex: 0 },
    { scrollY: 600, depth: 40, zoneIndex: 1 },
    { scrollY: 1400, depth: 200, zoneIndex: 2 },
    { scrollY: 2600, depth: 1000, zoneIndex: 3 },
    { scrollY: 3600, depth: 4000, zoneIndex: 3 }
  ];

  // Linear interpolation helper (doğrusal ara değerleme)
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  // Compute an estimated real ocean temperature profile (°C) from depth (m)
  function estimateTemperatureC(depth) {
    if (depth <= 40) {
      return lerp(22.0, 17.5, depth / 40);
    }
    if (depth <= 200) {
      return lerp(17.5, 10.0, (depth - 40) / 160);
    }
    if (depth <= 1000) {
      return lerp(10.0, 4.0, (depth - 200) / 800);
    }
    return lerp(4.0, 2.0, (depth - 1000) / 3000);
  }

  // Format depth cleanly for Dive Computer display
  function formatDepth(depth) {
    if (depth < 100) {
      return `${depth.toFixed(1)} m`;
    }
    return `${Math.round(depth).toLocaleString("en-US")} m`;
  }

  // Interpolate RGB array between two palette stops
  function lerpColor(rgbA, rgbB, t) {
    const r = Math.round(lerp(rgbA[0], rgbB[0], t));
    const g = Math.round(lerp(rgbA[1], rgbB[1], t));
    const b = Math.round(lerp(rgbA[2], rgbB[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  // Measure each depth section's top scroll offset (kaydırma konumu)
  function measureZoneAnchors() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const getTop = (id, fallback) => {
      const el = document.getElementById(id);
      if (!el) return fallback;
      // Offset slightly so arriving at a waypoint lands right inside its depth range
      return Math.max(0, el.getBoundingClientRect().top + window.scrollY - 96);
    };

    const yTwilight = getTop("zone-twilight", maxScroll * 0.28);
    const yMidnight = getTop("zone-midnight", maxScroll * 0.56);
    const yAbyssal = getTop("zone-abyssal", maxScroll * 0.82);

    zoneAnchors = [
      { scrollY: 0,         depth: 0,    zoneIndex: 0 },
      { scrollY: yTwilight, depth: 40,   zoneIndex: 1 },
      { scrollY: yMidnight, depth: 200,  zoneIndex: 2 },
      { scrollY: yAbyssal,  depth: 1000, zoneIndex: 3 },
      { scrollY: maxScroll, depth: 4000, zoneIndex: 3 }
    ];
  }

  // Convert current window.scrollY to simulated depth (m) and active zone index
  function computeDiveState(scrollY) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = clamp(scrollY / maxScroll, 0, 1);

    let depth = 0;
    let zoneIndex = 0;

    for (let i = 0; i < zoneAnchors.length - 1; i++) {
      const start = zoneAnchors[i];
      const end = zoneAnchors[i + 1];
      if (scrollY >= start.scrollY && scrollY <= end.scrollY) {
        const span = Math.max(1, end.scrollY - start.scrollY);
        const localT = clamp((scrollY - start.scrollY) / span, 0, 1);
        depth = lerp(start.depth, end.depth, localT);
        zoneIndex = start.zoneIndex;
        break;
      }
      if (scrollY > end.scrollY) {
        depth = end.depth;
        zoneIndex = end.zoneIndex;
      }
    }

    // Clamp cleanly to 4,000m when scrolled to the bottom
    if (progress >= 0.995) {
      depth = 4000;
      zoneIndex = 3;
    }

    return { progress, depth, zoneIndex };
  }

  // Apply background gradient stops based on normalized scroll progress (0..1)
  function updateOceanGradient(progress) {
    let stopA = PALETTE_STOPS[0];
    let stopB = PALETTE_STOPS[PALETTE_STOPS.length - 1];

    for (let i = 0; i < PALETTE_STOPS.length - 1; i++) {
      if (progress >= PALETTE_STOPS[i].t && progress <= PALETTE_STOPS[i + 1].t) {
        stopA = PALETTE_STOPS[i];
        stopB = PALETTE_STOPS[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, stopB.t - stopA.t);
    const localT = clamp((progress - stopA.t) / span, 0, 1);

    const root = document.documentElement.style;
    root.setProperty("--bg-top", lerpColor(stopA.top, stopB.top, localT));
    root.setProperty("--bg-mid", lerpColor(stopA.mid, stopB.mid, localT));
    root.setProperty("--bg-bot", lerpColor(stopA.bot, stopB.bot, localT));

    // Fade surface sunlight caustics out as diver descends into the twilight zone
    if (surfaceCaustics) {
      const causticOpacity = clamp(1 - progress * 2.8, 0, 1) * 0.42;
      surfaceCaustics.style.opacity = causticOpacity.toFixed(3);
    }

    // Deepen abyssal vignette gently toward the trench floor
    if (depthAtmosphere) {
      const vignetteOpacity = lerp(0.18, 0.72, progress);
      depthAtmosphere.style.opacity = vignetteOpacity.toFixed(3);
    }
  }

  // Update Dive Computer HUD text and active waypoint highlight
  let lastActiveZone = -1;
  function updateHUD() {
    const { progress, depth, zoneIndex } = computeDiveState(window.scrollY);
    currentProgress = progress;
    currentDepth = depth;

    // Hydrostatic pressure formula: 1 ATM at surface + 1 ATM per 10 meters of seawater
    const pressureATA = 1 + depth / 10;
    const tempC = estimateTemperatureC(depth);

    if (hudDepth) hudDepth.textContent = formatDepth(depth);
    if (hudPressure) hudPressure.textContent = `${pressureATA.toFixed(1)} ATA`;
    if (hudTemp) hudTemp.textContent = `${tempC.toFixed(1)}°C`;
    if (hudZone) hudZone.textContent = ZONES[zoneIndex].name;

    if (hudProgressBar) {
      hudProgressBar.style.width = `${(progress * 100).toFixed(1)}%`;
    }
    if (rulerMarker) {
      rulerMarker.style.top = `${(progress * 100).toFixed(1)}%`;
    }

    // Only touch waypoint button classes when active zone changes
    if (zoneIndex !== lastActiveZone) {
      lastActiveZone = zoneIndex;
      waypointButtons.forEach((btn) => {
        const idx = Number(btn.dataset.zoneIndex);
        btn.classList.toggle("is-active", idx === zoneIndex);
        btn.setAttribute("aria-current", idx === zoneIndex ? "true" : "false");
      });
    }

    updateOceanGradient(progress);
  }

  // Throttle scroll work with requestAnimationFrame (kare senkronizasyonu)
  let scrollTickPending = false;
  function onScroll() {
    if (scrollTickPending) return;
    scrollTickPending = true;
    window.requestAnimationFrame(() => {
      updateHUD();
      scrollTickPending = false;
    });
  }

  // ---------------------------------------------------------------------------
  // Ambient Canvas System: Bubbles (shallow) -> Bioluminescent Marine Snow (deep)
  // ---------------------------------------------------------------------------
  const bubbles = [];
  const snowParticles = [];
  const sonarWaves = [];

  const BUBBLE_COUNT = 34;
  const SNOW_COUNT = 64;

  function createBubble(randomY = true) {
    return {
      x: Math.random() * viewportWidth,
      y: randomY ? Math.random() * viewportHeight : viewportHeight + 16,
      radius: 1.8 + Math.random() * 4.4,
      speedY: 0.45 + Math.random() * 1.15,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.25 + Math.random() * 0.65,
      alpha: 0.16 + Math.random() * 0.34
    };
  }

  function createSnow() {
    // Occasional soft bioluminescent cyan/mint specks in deep water
    const isBio = Math.random() < 0.36;
    return {
      x: Math.random() * viewportWidth,
      y: Math.random() * viewportHeight,
      radius: isBio ? 1.3 + Math.random() * 2.1 : 0.8 + Math.random() * 1.5,
      speedX: (Math.random() - 0.5) * 0.22,
      speedY: 0.12 + Math.random() * 0.28,
      pulsePhase: Math.random() * Math.PI * 2,
      isBio,
      color: isBio
        ? (Math.random() < 0.6 ? "45, 212, 191" : "56, 189, 248")
        : "205, 232, 246"
    };
  }

  function seedParticles() {
    bubbles.length = 0;
    snowParticles.length = 0;
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbles.push(createBubble(true));
    }
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowParticles.push(createSnow());
    }
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    deviceRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(viewportWidth * deviceRatio);
    canvas.height = Math.floor(viewportHeight * deviceRatio);
    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${viewportHeight}px`;

    ctx.setTransform(deviceRatio, 0, 0, deviceRatio, 0, 0);
    measureZoneAnchors();
    updateHUD();

    if (prefersReducedMotion) {
      drawFrame(0, false);
    }
  }

  // Render one frame of bubbles, deep-sea particles, and expanding sonar rings
  function drawFrame(timeMs, animate = true) {
    if (!ctx) return;
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    // Bubble visibility fades smoothly between 0m and 420m depth
    const bubbleVisibility = clamp(1 - currentDepth / 420, 0, 1);
    // Marine snow fades in smoothly starting around 90m depth
    const snowVisibility = clamp((currentDepth - 60) / 480, 0.14, 1);

    // 1. Rising air bubbles (shallow reef & twilight zones)
    if (bubbleVisibility > 0.02) {
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (animate) {
          b.y -= b.speedY;
          b.swayPhase += 0.022;
          b.x += Math.sin(b.swayPhase) * b.swayAmp;
          if (b.y < -14) {
            bubbles[i] = createBubble(false);
          }
        }

        const alpha = b.alpha * bubbleVisibility;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(186, 236, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Tiny top-left specular highlight inside each bubble
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.32, b.y - b.radius * 0.32, Math.max(0.6, b.radius * 0.24), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 250, 255, ${(alpha * 0.9).toFixed(3)})`;
        ctx.fill();
      }
    }

    // 2. Drifting marine snow & faint bioluminescent particles (midnight & abyssal)
    for (let i = 0; i < snowParticles.length; i++) {
      const p = snowParticles[i];
      if (animate) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > viewportHeight + 6) {
          p.y = -6;
          p.x = Math.random() * viewportWidth;
        }
        if (p.x < -6) p.x = viewportWidth + 6;
        if (p.x > viewportWidth + 6) p.x = -6;
      }

      const pulse = p.isBio
        ? 0.55 + 0.45 * Math.sin(timeMs * 0.0018 + p.pulsePhase)
        : 0.7;
      const alpha = (p.isBio ? 0.58 : 0.28) * pulse * snowVisibility;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.fill();

      // Subtle glow halo only for bioluminescent specks in deeper zones
      if (p.isBio && snowVisibility > 0.35) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.16).toFixed(3)})`;
        ctx.fill();
      }
    }

    // 3. Expanding Sonar Ping radar ring waves
    const maxRingRadius = Math.hypot(viewportWidth, viewportHeight) * 0.62;
    for (let i = sonarWaves.length - 1; i >= 0; i--) {
      const wave = sonarWaves[i];
      wave.radius += animate ? 6.8 : 14;
      wave.alpha = clamp(1 - wave.radius / maxRingRadius, 0, 1);

      if (wave.alpha <= 0.01) {
        sonarWaves.splice(i, 1);
        continue;
      }

      // Primary expanding sonar ring
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(45, 212, 191, ${(wave.alpha * 0.62).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Faint trailing echo ring slightly behind the main pulse
      if (wave.radius > 34) {
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius - 30, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(wave.alpha * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Soft translucent ping fill wave near origin
      if (wave.radius < 260) {
        const fillAlpha = wave.alpha * 0.06;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(45, 212, 191, ${fillAlpha.toFixed(3)})`;
        ctx.fill();
      }
    }
  }

  let rafId = null;
  function animationLoop(timeMs) {
    drawFrame(timeMs, !prefersReducedMotion);
    if (!prefersReducedMotion || sonarWaves.length > 0) {
      rafId = window.requestAnimationFrame(animationLoop);
    } else {
      rafId = null;
    }
  }

  function startAnimationLoop() {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(animationLoop);
    }
  }

  // ---------------------------------------------------------------------------
  // Sonar Ping audio (gentle, safely guarded Web Audio API sine chime)
  // ---------------------------------------------------------------------------
  let audioCtx = null;
  function playSonarChime() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      // Classic underwater sonar frequency (~1.18 kHz decaying slightly)
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.42);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
    } catch {
      // Audio playback is strictly optional; ignore blocked/unsupported environments
    }
  }

  let toastTimer = null;
  function triggerSonarPing(originX, originY) {
    const x = typeof originX === "number" ? originX : viewportWidth * 0.5;
    const y = typeof originY === "number" ? originY : Math.min(viewportHeight * 0.36, 260);

    sonarWaves.push({ x, y, radius: 12, alpha: 1 });
    startAnimationLoop();
    playSonarChime();

    // Subtle button indicator flash
    if (sonarPingBtn) {
      sonarPingBtn.classList.remove("is-pinging");
      // Force reflow so rapid repeated pings retrigger the CSS pulse cleanly
      void sonarPingBtn.offsetWidth;
      sonarPingBtn.classList.add("is-pinging");
    }

    // Transient HUD status message (compute live depth so jumps never show stale telemetry)
    if (sonarStatus) {
      const liveDepth = computeDiveState(window.scrollY).depth;
      const pressure = (1 + liveDepth / 10).toFixed(1);
      sonarStatus.textContent = `SONAR PING · ${formatDepth(liveDepth)} · ${pressure} ATA · ECHO CLEAR`;
      sonarStatus.classList.add("is-visible");
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        sonarStatus.classList.remove("is-visible");
      }, 2200);
    }
  }

  // ---------------------------------------------------------------------------
  // Event Listeners (olay dinleyicileri)
  // ---------------------------------------------------------------------------
  waypointButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });

  if (sonarPingBtn) {
    sonarPingBtn.addEventListener("click", () => {
      const rect = sonarPingBtn.getBoundingClientRect();
      triggerSonarPing(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
  }

  if (beaconPingBtn) {
    beaconPingBtn.addEventListener("click", () => {
      const rect = beaconPingBtn.getBoundingClientRect();
      triggerSonarPing(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
  }

  if (surfaceBtn) {
    surfaceBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  // Keyboard hotkey 'P' sends a Sonar Ping (ignored while typing inside form controls)
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select" || event.target.isContentEditable) {
      return;
    }
    if (event.key === "p" || event.key === "P") {
      triggerSonarPing();
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("load", () => {
    measureZoneAnchors();
    updateHUD();
  });

  // React dynamically if the user toggles OS reduced-motion setting
  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        drawFrame(0, false);
      } else {
        startAnimationLoop();
      }
    });
  }

  // Initial bootstrap (başlangıç kurulumu)
  seedParticles();
  resizeCanvas();
  if (!prefersReducedMotion) {
    startAnimationLoop();
  } else {
    drawFrame(0, false);
  }
})();
