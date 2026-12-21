/* ==========================================================================
   World 04: Drafting Blueprint & Oscilloscope Controller
   - Theme state management (durum yönetimi) persisted in localStorage
   - Live HTML5 <canvas> oscilloscope waveform renderer (requestAnimationFrame)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'architect_sheet_mode';

  // DOM references (DOM referansları)
  const rootEl = document.documentElement;
  const themeToggleBtn = document.getElementById('theme-toggle');
  const themeToggleLabel = document.getElementById('theme-toggle-label');
  const modeIndicator = document.getElementById('mode-indicator');
  const titleBlockMode = document.getElementById('tb-mode-val');

  const canvas = document.getElementById('osc-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const freqInput = document.getElementById('osc-freq');
  const ampInput = document.getElementById('osc-amp');
  const waveButtons = Array.from(document.querySelectorAll('.wave-btn[data-wave]'));
  const holdBtn = document.getElementById('osc-hold-btn');
  const oscStatusText = document.getElementById('osc-status-text');

  const readoutWave = document.getElementById('readout-wave');
  const readoutFreq = document.getElementById('readout-freq');
  const readoutAmp = document.getElementById('readout-amp');
  const readoutPeriod = document.getElementById('readout-period');

  // Respect user's reduced-motion preference (hareket azaltma tercihi)
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Shared instrument state (osiloskop ve tema durumu)
  const state = {
    mode: rootEl.getAttribute('data-mode') === 'night' ? 'night' : 'day',
    waveform: 'sine',
    frequency: freqInput ? parseFloat(freqInput.value) : 2.0,
    amplitudePct: ampInput ? parseInt(ampInput.value, 10) : 70,
    isHeld: prefersReducedMotion,
    phase: 0,
    lastFrameTime: 0,
    width: 460,
    height: 220,
    colors: {}
  };

  /* ------------------------------------------------------------------------
     1. Theme Mode Switcher (Daylight Vellum ↔ Night CRT Phosphor)
     ------------------------------------------------------------------------ */

  // Read live CSS custom properties so canvas always matches the active theme
  function readThemeColors() {
    const styles = getComputedStyle(rootEl);
    state.colors = {
      bg: styles.getPropertyValue('--scope-bg').trim() || '#f7f3ea',
      gridMinor: styles.getPropertyValue('--scope-grid-minor').trim() || 'rgba(30,58,138,0.1)',
      gridMajor: styles.getPropertyValue('--scope-grid-major').trim() || 'rgba(30,58,138,0.24)',
      trace: styles.getPropertyValue('--scope-trace').trim() || '#1e3a8a',
      axis: styles.getPropertyValue('--scope-axis').trim() || 'rgba(180,35,24,0.45)',
      glow: styles.getPropertyValue('--scope-glow').trim() || 'transparent',
      accent: styles.getPropertyValue('--accent').trim() || '#b42318'
    };
  }

  function applyTheme(nextMode, persist) {
    const validMode = nextMode === 'night' ? 'night' : 'day';
    state.mode = validMode;
    rootEl.setAttribute('data-mode', validMode);

    const isNight = validMode === 'night';
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-checked', String(isNight));
    }
    if (themeToggleLabel) {
      themeToggleLabel.textContent = isNight ? 'NIGHT CRT' : 'DAY VELLUM';
    }
    if (modeIndicator) {
      modeIndicator.textContent = isNight ? 'CRT PHOSPHOR' : 'VELLUM DRAFT';
    }
    if (titleBlockMode) {
      titleBlockMode.textContent = isNight ? 'NIGHT CRT' : 'DAY VELLUM';
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, validMode);
      } catch (err) {
        /* Ignore storage errors in restricted environments */
      }
    }

    readThemeColors();
    renderFrame();
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      applyTheme(state.mode === 'night' ? 'day' : 'night', true);
    });
  }

  // Convenience shortcut: press 'T' outside inputs to flip drafting mode
  document.addEventListener('keydown', function (event) {
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (event.key === 't' || event.key === 'T') {
      applyTheme(state.mode === 'night' ? 'day' : 'night', true);
    }
  });

  /* ------------------------------------------------------------------------
     2. Oscilloscope Canvas Sizing (DPR / cihaz piksel oranı ölçekleme)
     ------------------------------------------------------------------------ */

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = Math.round(rect.width);
    state.height = Math.round(rect.height);

    canvas.width = Math.round(state.width * dpr);
    canvas.height = Math.round(state.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    renderFrame();
  }

  /* ------------------------------------------------------------------------
     3. Waveform Math (dalga formu matematiği: sine, square, triangle)
     ------------------------------------------------------------------------ */

  function sampleWave(type, angleRad) {
    // Normalize phase angle into [0, 2π)
    const twoPi = Math.PI * 2;
    const wrapped = ((angleRad % twoPi) + twoPi) % twoPi;

    if (type === 'square') {
      return wrapped < Math.PI ? 1 : -1;
    }
    if (type === 'triangle') {
      // Linear ramp rising -1 → +1 → -1 across one cycle
      return (2 / Math.PI) * Math.asin(Math.sin(wrapped));
    }
    return Math.sin(wrapped);
  }

  function updateReadouts() {
    if (readoutWave) {
      readoutWave.textContent = state.waveform.toUpperCase();
    }
    if (readoutFreq) {
      readoutFreq.textContent = state.frequency.toFixed(1) + ' Hz';
    }
    if (readoutAmp) {
      readoutAmp.textContent = state.amplitudePct + '%';
    }
    if (readoutPeriod) {
      const periodMs = Math.round(1000 / Math.max(state.frequency, 0.1));
      readoutPeriod.textContent = periodMs + ' ms';
    }
  }

  function updateHoldUI() {
    if (holdBtn) {
      holdBtn.classList.toggle('is-held', state.isHeld);
      holdBtn.setAttribute('aria-pressed', String(state.isHeld));
      holdBtn.textContent = state.isHeld ? 'RUN' : 'HOLD';
    }
    if (oscStatusText) {
      oscStatusText.textContent = state.isHeld ? 'HOLD' : 'LIVE';
      oscStatusText.classList.toggle('is-held', state.isHeld);
    }
  }

  /* ------------------------------------------------------------------------
     4. Frame Renderer (ızgara / graticule ve dalga çizimi)
     ------------------------------------------------------------------------ */

  function drawGraticule(w, h) {
    const { bg, gridMinor, gridMajor, axis } = state.colors;
    const cols = 8;
    const rows = 6;

    // Background fill
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle sub-divisions
    ctx.strokeStyle = gridMinor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < cols * 2; i++) {
      const x = Math.round((w / (cols * 2)) * i) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let j = 1; j < rows * 2; j++) {
      const y = Math.round((h / (rows * 2)) * j) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Primary graticule lines
    ctx.strokeStyle = gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < cols; i++) {
      const x = Math.round((w / cols) * i) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let j = 1; j < rows; j++) {
      const y = Math.round((h / rows) * j) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Center crosshair axes (merkez eksen çizgileri)
    const midY = Math.round(h / 2) + 0.5;
    const midX = Math.round(w / 2) + 0.5;
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, h);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function renderFrame() {
    if (!ctx) return;
    const w = state.width;
    const h = state.height;

    drawGraticule(w, h);

    const midY = h / 2;
    const maxAmpPx = (h * 0.44) * (state.amplitudePct / 100);
    const cyclesAcross = state.frequency; // Higher Hz shows more cycles across the screen
    const sampleStep = 2;

    // Optional phosphor persistence glow in Night CRT mode
    ctx.save();
    ctx.strokeStyle = state.colors.trace;
    ctx.lineWidth = state.mode === 'night' ? 2.2 : 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (state.mode === 'night' && state.colors.glow !== 'transparent') {
      ctx.shadowColor = state.colors.glow;
      ctx.shadowBlur = 9;
    }

    ctx.beginPath();
    for (let x = 0; x <= w; x += sampleStep) {
      const t = x / w;
      const angle = t * cyclesAcross * Math.PI * 2 - state.phase;
      const y = midY - sampleWave(state.waveform, angle) * maxAmpPx;
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.restore();

    // Small trigger-point marker at the center axis crossing
    const centerVal = sampleWave(state.waveform, 0.5 * cyclesAcross * Math.PI * 2 - state.phase);
    const markerY = midY - centerVal * maxAmpPx;
    ctx.fillStyle = state.colors.accent;
    ctx.beginPath();
    ctx.arc(w / 2, markerY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main animation loop (requestAnimationFrame döngüsü)
  function tick(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }
    const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.05);
    state.lastFrameTime = timestamp;

    if (!state.isHeld) {
      // Smooth phase velocity proportional to selected frequency
      state.phase += dt * (2.2 + state.frequency * 0.9);
      renderFrame();
    }

    window.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     5. Bind UI Event Listeners (olay dinleyicileri)
     ------------------------------------------------------------------------ */

  waveButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const nextWave = btn.getAttribute('data-wave');
      if (!nextWave) return;
      state.waveform = nextWave;

      waveButtons.forEach(function (other) {
        const active = other === btn;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });

      updateReadouts();
      renderFrame();
    });
  });

  if (freqInput) {
    freqInput.addEventListener('input', function () {
      state.frequency = parseFloat(freqInput.value);
      updateReadouts();
      renderFrame();
    });
  }

  if (ampInput) {
    ampInput.addEventListener('input', function () {
      state.amplitudePct = parseInt(ampInput.value, 10);
      updateReadouts();
      renderFrame();
    });
  }

  if (holdBtn) {
    holdBtn.addEventListener('click', function () {
      state.isHeld = !state.isHeld;
      updateHoldUI();
      if (!state.isHeld) {
        state.lastFrameTime = 0;
      }
      renderFrame();
    });
  }

  // Keep canvas crisp on viewport resize
  if (typeof ResizeObserver !== 'undefined' && canvas && canvas.parentElement) {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }

  /* ------------------------------------------------------------------------
     6. Boot Sequence (başlatma adımları)
     ------------------------------------------------------------------------ */
  applyTheme(state.mode, false);
  updateReadouts();
  updateHoldUI();
  resizeCanvas();
  window.requestAnimationFrame(tick);
})();
