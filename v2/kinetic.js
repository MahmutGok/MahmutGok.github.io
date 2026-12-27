/* ==========================================================================
   Mahmut Gök — V2 Kinetic Scroll Choreography Engine (v2/kinetic.js)
   Zero-dependency, single-rAF scroll choreographer driving 7 distinct
   pinned viewport acts:
     Act 01: Iris Portal & Split-Curtain Opening
     Act 02: Horizontal Filmstrip Rail (4 Worlds) + Live RGB Atmosphere
     Act 03: Live Procedural 2.5D Analytical IK Canvas (DOMCrawler)
     Act 04: 3D Perspective Stacking Deck (Live A* Grid, Pomodoro, Audit)
     Act 05: Live 69-Second CS-TR-10 Benchmark Latency Race
     Act 06: Cinematic Curtain-Wipe Image Comparison & Video/Review Vault
     Act 07: Counter-Scrolling Marquee, Skill Constellation & Finale
   ========================================================================== */

(function () {
  "use strict";

  if (window.__mgV2KineticInitialized) {
    return;
  }
  window.__mgV2KineticInitialized = true;

  /* ------------------------------------------------------------------------
     Math & Easing Helpers (Matematik ve Yumuşatma Yardımcıları)
     ------------------------------------------------------------------------ */
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const inv = 1 - clamp(t, 0, 1);
    return 1 - inv * inv * inv;
  }

  function easeInOutQuad(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /**
   * Matches CSS `@media (prefers-reduced-motion: reduce), (max-height: 520px)`
   * so ultra-short landscape viewports collapse gracefully into normal scroll.
   */
  function isStaticLayout() {
    return prefersReducedMotion() || (window.innerHeight || 800) <= 520;
  }

  function setInert(el, shouldBeInert) {
    if (!el) return;
    if ("inert" in el) {
      el.inert = Boolean(shouldBeInert);
    } else if (shouldBeInert) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
  }

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  const runways = Array.from(document.querySelectorAll(".act-runway"));
  const hudChapter = document.getElementById("hud-chapter");
  const hudPercent = document.getElementById("hud-percent");
  const railDots = Array.from(document.querySelectorAll(".rail-dot"));

  // Act 01 elements
  const a1Portal = document.getElementById("a1-portal");
  const a1Reticle = document.getElementById("a1-reticle");
  const a1SlabTop = document.getElementById("a1-slab-top");
  const a1SlabBottom = document.getElementById("a1-slab-bottom");
  const a1Overlay = document.getElementById("a1-overlay");
  const a1ScrollCue = document.getElementById("a1-scroll-cue");

  // Act 02 elements
  const a2Viewport = document.getElementById("a2-viewport");
  const a2Track = document.getElementById("a2-track");
  const a2Cards = Array.from(document.querySelectorAll(".a2-card"));
  const a2WorldReadout = document.getElementById("a2-world-readout");
  const a2RulerFill = document.getElementById("a2-ruler-fill");
  const a2Pills = Array.from(document.querySelectorAll(".a2-pill"));

  // Act 03 elements
  const ikCanvas = document.getElementById("ik-canvas");
  const a3XrayBeam = document.getElementById("a3-xray-beam");
  const ikPhaseLabel = document.getElementById("ik-phase-label");
  const ikAnglesLabel = document.getElementById("ik-angles-label");
  const ikLegsLabel = document.getElementById("ik-legs-label");
  const ikStepCards = Array.from(document.querySelectorAll("[data-ik-step]"));

  // Act 04 elements
  const deckCards = Array.from(document.querySelectorAll(".deck-card"));
  const deckTabs = Array.from(document.querySelectorAll(".deck-tab"));
  const astarGridEl = document.getElementById("astar-grid");
  const astarStatusEl = document.getElementById("astar-status");
  const pomoRingEl = document.getElementById("pomo-ring");
  const pomoTimeEl = document.getElementById("pomo-time");
  const pomoTaskEl = document.getElementById("pomo-task");
  const auditListEl = document.getElementById("audit-list");

  // Act 05 elements
  const raceClockEl = document.getElementById("race-clock");
  const raceLanes = Array.from(document.querySelectorAll(".race-lane"));

  // Act 06 elements
  const a6Heading = document.getElementById("a6-heading");
  const a6PhaseA = document.getElementById("a6-phase-a");
  const a6PhaseB = document.getElementById("a6-phase-b");
  const a6Tabs = Array.from(document.querySelectorAll(".a6-tab"));
  const wipeLayers = Array.from(document.querySelectorAll(".wipe-layer"));
  const wipeBlade = document.getElementById("wipe-blade");
  const wipeModelName = document.getElementById("wipe-model-name");
  const wipeScorePill = document.getElementById("wipe-score-pill");
  const wipeCritique = document.getElementById("wipe-critique");
  const wipeChips = Array.from(document.querySelectorAll(".wipe-chip"));
  const wipeZoomBtn = document.getElementById("wipe-zoom-btn");
  const vaultVideos = Array.from(document.querySelectorAll("#a6-phase-b video"));

  // Act 07 elements
  const marqueeLeft = document.getElementById("marquee-left");
  const marqueeRight = document.getElementById("marquee-right");
  const a7Skills = document.getElementById("a7-skills");

  /* ------------------------------------------------------------------------
     Scroll Helper: Jump smoothly to a specific Act + normalized offset (0..1)
     ------------------------------------------------------------------------ */
  function scrollToAct(actId, normalizedProgress) {
    const target = document.getElementById(actId);
    if (!target) {
      return;
    }
    const p = clamp(typeof normalizedProgress === "number" ? normalizedProgress : 0, 0, 1);
    const top = target.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(0, target.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: Math.round(top + travel * p),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  /* ------------------------------------------------------------------------
     ACT 04 Sub-System: Pre-computed Real A* Pathfinding Grid (12x6)
     Generates deterministic visited frontier order and shortest path so
     scrolling scrubs through real A* search steps cleanly.
     ------------------------------------------------------------------------ */
  const ASTAR_COLS = 12;
  const ASTAR_ROWS = 6;
  const ASTAR_START = 1 * ASTAR_COLS + 1;
  const ASTAR_GOAL = 4 * ASTAR_COLS + 10;
  const ASTAR_WALLS = new Set([
    0 * 12 + 4, 1 * 12 + 4, 2 * 12 + 4, 3 * 12 + 4,
    2 * 12 + 7, 3 * 12 + 7, 4 * 12 + 7, 5 * 12 + 7,
  ]);
  const astarCells = [];
  const astarVisitedOrder = [];
  const astarShortestPath = [];

  function initAStarDemo() {
    if (!astarGridEl) {
      return;
    }

    // Build grid DOM
    const frag = document.createDocumentFragment();
    for (let idx = 0; idx < ASTAR_COLS * ASTAR_ROWS; idx += 1) {
      const cell = document.createElement("div");
      cell.className = "astar-cell";
      if (idx === ASTAR_START) cell.classList.add("is-start");
      else if (idx === ASTAR_GOAL) cell.classList.add("is-goal");
      else if (ASTAR_WALLS.has(idx)) cell.classList.add("is-wall");
      astarCells.push(cell);
      frag.appendChild(cell);
    }
    astarGridEl.appendChild(frag);

    // Run actual A* (Manhattan heuristic) once at boot
    function heuristic(a, b) {
      const ax = a % ASTAR_COLS;
      const ay = Math.floor(a / ASTAR_COLS);
      const bx = b % ASTAR_COLS;
      const by = Math.floor(b / ASTAR_COLS);
      return Math.abs(ax - bx) + Math.abs(ay - by);
    }

    const openSet = [ASTAR_START];
    const cameFrom = new Map();
    const gScore = new Map([[ASTAR_START, 0]]);
    const fScore = new Map([[ASTAR_START, heuristic(ASTAR_START, ASTAR_GOAL)]]);
    const closed = new Set();

    while (openSet.length) {
      openSet.sort(function (a, b) {
        return (fScore.get(a) || Infinity) - (fScore.get(b) || Infinity);
      });
      const current = openSet.shift();
      if (current === ASTAR_GOAL) {
        let cur = current;
        while (cameFrom.has(cur)) {
          cur = cameFrom.get(cur);
          if (cur !== ASTAR_START) {
            astarShortestPath.unshift(cur);
          }
        }
        break;
      }

      closed.add(current);
      if (current !== ASTAR_START) {
        astarVisitedOrder.push(current);
      }

      const cx = current % ASTAR_COLS;
      const cy = Math.floor(current / ASTAR_COLS);
      const neighbors = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ];

      for (let i = 0; i < neighbors.length; i += 1) {
        const nx = neighbors[i][0];
        const ny = neighbors[i][1];
        if (nx < 0 || nx >= ASTAR_COLS || ny < 0 || ny >= ASTAR_ROWS) continue;
        const nIdx = ny * ASTAR_COLS + nx;
        if (ASTAR_WALLS.has(nIdx) || closed.has(nIdx)) continue;

        const tentativeG = (gScore.get(current) || 0) + 1;
        if (tentativeG < (gScore.get(nIdx) ?? Infinity)) {
          cameFrom.set(nIdx, current);
          gScore.set(nIdx, tentativeG);
          fScore.set(nIdx, tentativeG + heuristic(nIdx, ASTAR_GOAL));
          if (openSet.indexOf(nIdx) === -1) {
            openSet.push(nIdx);
          }
        }
      }
    }
  }

  function renderAStarStep(progress) {
    if (!astarCells.length) {
      return;
    }
    const total = astarVisitedOrder.length + astarShortestPath.length;
    const step = Math.round(clamp(progress, 0, 1) * total);

    for (let i = 0; i < astarCells.length; i += 1) {
      astarCells[i].classList.remove("is-visited", "is-path");
    }

    const visCount = Math.min(step, astarVisitedOrder.length);
    for (let i = 0; i < visCount; i += 1) {
      astarCells[astarVisitedOrder[i]].classList.add("is-visited");
    }

    const pathCount = Math.max(0, step - astarVisitedOrder.length);
    for (let i = 0; i < pathCount; i += 1) {
      astarCells[astarShortestPath[i]].classList.add("is-path");
    }

    if (astarStatusEl) {
      const padded = step < 10 ? "0" + step : String(step);
      astarStatusEl.textContent =
        pathCount >= astarShortestPath.length
          ? "PATH LOCKED · " + astarShortestPath.length + " HOPS"
          : "STEP " + padded + " / " + total;
    }
  }

  /* ------------------------------------------------------------------------
     ACT 03 Sub-System: Live Procedural 2.5D Analytical IK Canvas
     Solves Law of Cosines two-bone IK across 8 legs on floating DOM tokens.
     ------------------------------------------------------------------------ */
  const ikState = {
    ctx: null,
    w: 0,
    h: 0,
    dpr: 1,
    progress: 0,
    inView: false,
    pointerX: null,
    pointerY: null,
    time: 0,
    rafId: null,
    tokens: [
      { label: "index()", rx: 0.16, ry: 0.34 },
      { label: "spatial", rx: 0.31, ry: 0.28 },
      { label: "acos()", rx: 0.48, ry: 0.32 },
      { label: "grid", rx: 0.65, ry: 0.27 },
      { label: "href", rx: 0.81, ry: 0.35 },
      { label: "theta1", rx: 0.22, ry: 0.52 },
      { label: "gait", rx: 0.39, ry: 0.56 },
      { label: "clamp()", rx: 0.56, ry: 0.50 },
      { label: "theta2", rx: 0.74, ry: 0.55 },
      { label: "AABB", rx: 0.27, ry: 0.70 },
      { label: "hash()", rx: 0.50, ry: 0.71 },
      { label: "silk()", rx: 0.70, ry: 0.69 },
    ],
  };

  /**
   * Analytical Two-Bone Inverse Kinematics (İki Kemikli Ters Kinematik)
   * Safely clamps Law-of-Cosines inputs to [-1, 1] so NaN never occurs.
   */
  function solveTwoBoneIK(hx, hy, fx, fy, l1, l2, bendSign) {
    const dx = fx - hx;
    const dy = fy - hy;
    const rawDist = Math.hypot(dx, dy);
    const dist = clamp(rawDist, Math.abs(l1 - l2) + 2, l1 + l2 - 2);
    const baseAngle = Math.atan2(dy, dx);

    const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
    const cosB = clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1);
    const angleA = Math.acos(cosA);
    const angleB = Math.acos(cosB);

    const shoulderAngle = baseAngle + bendSign * angleA;
    const kx = hx + Math.cos(shoulderAngle) * l1;
    const ky = hy + Math.sin(shoulderAngle) * l1;

    return {
      kx: kx,
      ky: ky,
      theta1Deg: Math.round(Math.abs((shoulderAngle * 180) / Math.PI) % 180),
      theta2Deg: Math.round((angleB * 180) / Math.PI),
    };
  }

  function resizeIKCanvas() {
    if (!ikCanvas) {
      return;
    }
    const rect = ikCanvas.getBoundingClientRect();
    ikState.dpr = Math.min(window.devicePixelRatio || 1, 2);
    ikState.w = Math.max(320, rect.width);
    ikState.h = Math.max(260, rect.height);
    ikCanvas.width = Math.round(ikState.w * ikState.dpr);
    ikCanvas.height = Math.round(ikState.h * ikState.dpr);
    ikState.ctx = ikCanvas.getContext("2d");
  }

  function drawIKFrame() {
    const ctx = ikState.ctx;
    if (!ctx) {
      return;
    }

    const w = ikState.w;
    const h = ikState.h;
    const p = ikState.progress;
    const t = ikState.time;

    ctx.save();
    ctx.scale(ikState.dpr, ikState.dpr);
    ctx.clearRect(0, 0, w, h);

    // Phase progress factors
    const gridAlpha = clamp(p / 0.24, 0.18, 1);
    const bodyAlpha = clamp((p - 0.12) / 0.18, 0, 1);
    const assembledLegs = Math.round(clamp((p - 0.18) / 0.34, 0, 1) * 8);
    const xrayP = clamp((p - 0.52) / 0.36, 0, 1);
    const xrayY = lerp(h * 0.14, h * 0.88, xrayP);

    // 1. Spatial Hash Grid
    const cellSize = w < 640 ? 52 : 76;
    ctx.strokeStyle = "rgba(244, 63, 94, " + (0.08 * gridAlpha).toFixed(3) + ")";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += cellSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += cellSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Spider body position scrubbed along an organic S-curve
    const walkP = clamp((p - 0.18) / 0.78, 0, 1);
    const bodyX = lerp(w * 0.24, w * 0.76, walkP);
    const bodyY = h * 0.49 + Math.sin(walkP * Math.PI * 2.2) * Math.min(54, h * 0.08) + Math.sin(t * 2.2) * 3;
    const heading = Math.atan2(
      Math.cos(walkP * Math.PI * 2.2) * 0.22,
      1
    );

    // Compute 8 leg targets interleaved symmetrically (L0, R0, L1, R1, L2, R2, L3, R3)
    // so limb-by-limb assembly looks balanced and every knee bends cleanly outward.
    const scale = clamp(Math.min(w, h) / 680, 0.62, 1.15);
    const L1 = 68 * scale;
    const L2 = 82 * scale;
    const legSpecs = [
      { side: -1, hipOff: -14, reachX: 84, reachY: -78, phase: 0, bend: 1 },
      { side: 1, hipOff: -14, reachX: 84, reachY: -78, phase: Math.PI, bend: -1 },
      { side: -1, hipOff: -5, reachX: 112, reachY: -26, phase: Math.PI, bend: 1 },
      { side: 1, hipOff: -5, reachX: 112, reachY: -26, phase: 0, bend: -1 },
      { side: -1, hipOff: 5, reachX: 110, reachY: 30, phase: 0, bend: -1 },
      { side: 1, hipOff: 5, reachX: 110, reachY: 30, phase: Math.PI, bend: 1 },
      { side: -1, hipOff: 14, reachX: 82, reachY: 82, phase: Math.PI, bend: -1 },
      { side: 1, hipOff: 14, reachX: 82, reachY: 82, phase: 0, bend: 1 },
    ];

    const feet = [];
    const strideFreq = walkP * Math.PI * 10 + t * 0.7;

    for (let i = 0; i < legSpecs.length; i += 1) {
      const spec = legSpecs[i];
      const stride = Math.sin(strideFreq + spec.phase) * 16 * scale;
      const lift = Math.max(0, Math.cos(strideFreq + spec.phase)) * 12 * scale;
      let fx = bodyX + spec.side * spec.reachX * scale + stride;
      let fy = bodyY + spec.reachY * scale - lift;

      // Front pair (L0 / R0) subtly reaches toward pointer in final phase
      if ((i === 0 || i === 1) && ikState.pointerX !== null && p > 0.72) {
        const pd = Math.hypot(ikState.pointerX - bodyX, ikState.pointerY - bodyY);
        if (pd < 240 * scale) {
          fx = lerp(fx, ikState.pointerX, 0.45);
          fy = lerp(fy, ikState.pointerY, 0.45);
        }
      }

      feet.push({
        hx: bodyX + spec.side * 16 * scale,
        hy: bodyY + spec.hipOff * scale,
        fx: fx,
        fy: fy,
        side: spec.side,
        bend: spec.bend,
      });
    }

    // 2. Render Floating DOM Code Tokens & Spatial Hash Cell Highlights
    ctx.font = (w < 640 ? "600 11px " : "600 13px ") + '"JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < ikState.tokens.length; i += 1) {
      const tok = ikState.tokens[i];
      const tx = tok.rx * w;
      const ty = tok.ry * h;

      // Check if any active foot is stepping near this DOM token
      let hit = false;
      for (let f = 0; f < Math.min(assembledLegs, feet.length); f += 1) {
        if (Math.hypot(feet[f].fx - tx, feet[f].fy - ty) < 58 * scale) {
          hit = true;
          break;
        }
      }

      const inXray = xrayP > 0.02 && ty < xrayY;

      // Highlight hash cell around hit tokens
      if (hit || inXray) {
        const gx = Math.floor(tx / cellSize) * cellSize;
        const gy = Math.floor(ty / cellSize) * cellSize;
        ctx.fillStyle = hit
          ? "rgba(244, 63, 94, 0.14)"
          : "rgba(56, 189, 248, 0.06)";
        ctx.fillRect(gx, gy, cellSize, cellSize);
      }

      // Token pill box
      const tw = ctx.measureText(tok.label).width + 18;
      const th = 26;
      const jx = hit ? Math.sin(t * 28 + i) * 1.5 : 0;
      ctx.fillStyle = hit
        ? "rgba(244, 63, 94, 0.22)"
        : inXray
          ? "rgba(12, 25, 42, 0.85)"
          : "rgba(20, 17, 15, 0.78)";
      ctx.strokeStyle = hit
        ? "rgba(244, 63, 94, 0.85)"
        : inXray
          ? "rgba(56, 189, 248, 0.55)"
          : "rgba(247, 243, 236, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx - tw / 2 + jx, ty - th / 2, tw, th, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hit ? "#ffe4e6" : inXray ? "#7dd3fc" : "#9e9589";
      ctx.fillText(tok.label, tx + jx, ty + 0.5);
    }

    // 3. Draw Spider Chassis, Catenary Silk Strands & Analytical 2-Bone Legs
    let sampleTheta1 = 42;
    let sampleTheta2 = 118;

    if (bodyAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = bodyAlpha;

      // Catenary silk strands in X-Ray mode (connect paired left/right feet)
      if (xrayP > 0.05) {
        ctx.strokeStyle = "rgba(56, 189, 248, " + (0.34 * xrayP).toFixed(3) + ")";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        for (let i = 0; i + 1 < assembledLegs; i += 2) {
          const fA = feet[i];
          const fB = feet[i + 1];
          if (fA && fB && Math.min(fA.fy, fB.fy) < xrayY) {
            ctx.beginPath();
            ctx.moveTo(fA.fx, fA.fy);
            ctx.quadraticCurveTo(bodyX, bodyY + 26 * scale, fB.fx, fB.fy);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }

      // Draw each assembled IK leg
      for (let i = 0; i < assembledLegs; i += 1) {
        const leg = feet[i];
        const solved = solveTwoBoneIK(leg.hx, leg.hy, leg.fx, leg.fy, L1, L2, leg.bend);

        if (i === 0) {
          sampleTheta1 = solved.theta1Deg;
          sampleTheta2 = solved.theta2Deg;
        }

        const isXrayLeg = xrayP > 0.02 && leg.hy < xrayY;
        const primaryColor = isXrayLeg
          ? i % 2 === 0
            ? "#38bdf8"
            : "#f43f5e"
          : i % 2 === 0
            ? "#e08e45"
            : "#f43f5e";

        // X-Ray bone reach circle
        if (isXrayLeg) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(solved.kx, solved.ky, 11 * scale, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Femur + Tibia segments
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = isXrayLeg ? 2.2 : 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(leg.hx, leg.hy);
        ctx.lineTo(solved.kx, solved.ky);
        ctx.lineTo(leg.fx, leg.fy);
        ctx.stroke();

        // Knee joint node
        ctx.fillStyle = "#090807";
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(solved.kx, solved.ky, 4 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Foot anchor pulse
        ctx.fillStyle = primaryColor;
        ctx.beginPath();
        ctx.arc(leg.fx, leg.fy, 3.2 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Segmented mechanical abdomen + head
      ctx.save();
      ctx.translate(bodyX, bodyY);
      ctx.rotate(heading * 0.35);

      const bodyInXray = xrayP > 0.02 && bodyY < xrayY;
      ctx.fillStyle = bodyInXray ? "rgba(7, 16, 28, 0.9)" : "#161311";
      ctx.strokeStyle = bodyInXray ? "#38bdf8" : "#f43f5e";
      ctx.lineWidth = 2.2;

      ctx.beginPath();
      ctx.ellipse(0, 0, 22 * scale, 26 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing optical sensor eyes tracking pointer
      let eyeDx = 0;
      let eyeDy = 0;
      if (ikState.pointerX !== null) {
        const ang = Math.atan2(ikState.pointerY - bodyY, ikState.pointerX - bodyX);
        eyeDx = Math.cos(ang) * 2.5;
        eyeDy = Math.sin(ang) * 2.5;
      }

      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(-7 * scale + eyeDx, -12 * scale + eyeDy, 3.2 * scale, 0, Math.PI * 2);
      ctx.arc(7 * scale + eyeDx, -12 * scale + eyeDy, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    ctx.restore();

    // Sync HUD telemetry labels
    if (ikAnglesLabel) {
      ikAnglesLabel.textContent = sampleTheta1 + "° / " + sampleTheta2 + "°";
    }
    if (ikLegsLabel) {
      ikLegsLabel.textContent = assembledLegs + " / 8";
    }
    if (ikPhaseLabel) {
      const phaseIdx = p < 0.25 ? 0 : p < 0.55 ? 1 : 2;
      ikPhaseLabel.textContent =
        phaseIdx === 0
          ? "01 · SPATIAL HASH"
          : phaseIdx === 1
            ? "02 · 2-BONE IK GAIT"
            : "03 · X-RAY SKELETON";

      ikStepCards.forEach(function (card, idx) {
        card.classList.toggle("is-active", idx === phaseIdx);
      });
    }

    if (a3XrayBeam) {
      a3XrayBeam.style.opacity = xrayP > 0.02 && xrayP < 0.99 ? "1" : "0";
      a3XrayBeam.style.transform = "translateY(" + xrayY.toFixed(1) + "px)";
    }
  }

  function startIKLoop() {
    if (ikState.rafId !== null || prefersReducedMotion()) {
      return;
    }
    let lastTs = performance.now();
    function tick(now) {
      if (!ikState.inView || prefersReducedMotion()) {
        ikState.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      ikState.time += dt;
      drawIKFrame();
      ikState.rafId = window.requestAnimationFrame(tick);
    }
    ikState.rafId = window.requestAnimationFrame(tick);
  }

  function initIKCanvas() {
    if (!ikCanvas) {
      return;
    }
    resizeIKCanvas();

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        function (entries) {
          ikState.inView = Boolean(entries[0] && entries[0].isIntersecting);
          if (ikState.inView) {
            drawIKFrame();
            startIKLoop();
          }
        },
        { rootMargin: "120px 0px" }
      );
      io.observe(ikCanvas);
    } else {
      ikState.inView = true;
      startIKLoop();
    }

    ikCanvas.addEventListener(
      "pointermove",
      function (event) {
        const rect = ikCanvas.getBoundingClientRect();
        ikState.pointerX = event.clientX - rect.left;
        ikState.pointerY = event.clientY - rect.top;
      },
      { passive: true }
    );

    ikCanvas.addEventListener("pointerleave", function () {
      ikState.pointerX = null;
      ikState.pointerY = null;
    });

    // Draw a crisp static hero pose for reduced motion / short-landscape static mode
    if (isStaticLayout()) {
      ikState.progress = 0.72;
      drawIKFrame();
    }
  }

  /* ------------------------------------------------------------------------
     ACT 06 Metadata (Multimodal 16:9 Render Curtain Wipe)
     ------------------------------------------------------------------------ */
  const WIPE_MODELS = [
    {
      name: "Google Imagen / Nano Banana",
      score: "5 / 5",
      scoreBg: "#34d399",
      critique: 'Crisp "25:00" timer, readable code on laptop, warm amber lamp, and rainy dark window.',
    },
    {
      name: "Black Forest Labs FLUX.1-schnell",
      score: "4 / 5",
      scoreBg: "#4ade80",
      critique: 'Strong lighting and atmosphere with code on laptop, but omitted the "25:00" Pomodoro timer.',
    },
    {
      name: "Stability AI SD 3.5 Large Turbo",
      score: "3 / 5",
      scoreBg: "#fbbf24",
      critique: 'Warm lamp and laptop present, but timer text garbled to "6:0" and screen faces away.',
    },
    {
      name: "NVIDIA SANA",
      score: "1.5 / 5",
      scoreBg: "#fb7185",
      critique: "Blurry render, missing laptop/code and timer, daylight window instead of night rain.",
    },
  ];
  let activeWipeIndex = 0;

  /* ------------------------------------------------------------------------
     ACT 02 World Palette & Metadata (Horizontal Filmstrip)
     ------------------------------------------------------------------------ */
  const WORLD_RGBS = [
    hexToRgb("#2dd4bf"), // Scuba
    hexToRgb("#f59e0b"), // Bunker
    hexToRgb("#a78bfa"), // Orbital
    hexToRgb("#60a5fa"), // Blueprint
  ];
  const WORLD_TITLES = [
    "WORLD 01 / 04 · ABYSSAL DIVE",
    "WORLD 02 / 04 · TACTICAL HANGAR",
    "WORLD 03 / 04 · VOYAGER FLIGHT DECK",
    "WORLD 04 / 04 · DRAFTING BLUEPRINT",
  ];

  function setAtmosphereRgb(rgb) {
    const root = document.documentElement;
    root.style.setProperty("--atmo-r", String(Math.round(rgb[0])));
    root.style.setProperty("--atmo-g", String(Math.round(rgb[1])));
    root.style.setProperty("--atmo-b", String(Math.round(rgb[2])));
  }

  /* ------------------------------------------------------------------------
     Per-Act Update Functions (Bölüm Bazlı Scroll Güncelleyiciler)
     ------------------------------------------------------------------------ */
  function updateAct1(p) {
    if (!a1Portal) return;

    const isNarrow = window.innerWidth < 680;
    const openP = easeOutCubic(clamp(p / 0.48, 0, 1));
    const cardP = easeOutCubic(clamp((p - 0.30) / 0.30, 0, 1));
    const exitP = easeInOutQuad(clamp((p - 0.80) / 0.20, 0, 1));

    const startIx = isNarrow ? 12 : 30;
    const startIy = isNarrow ? 22 : 24;
    const ix = lerp(startIx, 0, openP);
    const iy = lerp(startIy, 0, openP);
    const radius = lerp(28, 0, openP);

    a1Portal.style.setProperty("--portal-ix", ix.toFixed(2) + "%");
    a1Portal.style.setProperty("--portal-iy", iy.toFixed(2) + "%");
    a1Portal.style.setProperty("--portal-radius", radius.toFixed(1) + "px");
    a1Portal.style.setProperty("--portal-img-scale", lerp(1.24, 1.0, openP).toFixed(3));
    a1Portal.style.setProperty("--portal-bright", lerp(0.84, 0.56, cardP).toFixed(3));
    a1Portal.style.setProperty("--portal-scale", lerp(1, 1.12, exitP).toFixed(3));
    a1Portal.style.setProperty("--portal-opacity", lerp(1, 0.16, exitP).toFixed(3));

    if (a1Reticle) {
      a1Reticle.style.setProperty("--reticle-rot", (p * 145).toFixed(1) + "deg");
      a1Reticle.style.setProperty("--reticle-scale", lerp(0.95, 1.48, openP).toFixed(3));
      a1Reticle.style.setProperty("--reticle-opacity", (0.78 * (1 - cardP * 0.72) * (1 - exitP)).toFixed(3));
    }

    const slabOpacity = 1 - clamp(p / 0.44, 0, 1);
    if (a1SlabTop && a1SlabBottom) {
      a1SlabTop.style.setProperty("--slab-top-x", (-openP * 24).toFixed(2) + "vw");
      a1SlabTop.style.setProperty("--slab-top-y", (-openP * 20).toFixed(2) + "vh");
      a1SlabTop.style.setProperty("--slab-opacity", slabOpacity.toFixed(3));

      a1SlabBottom.style.setProperty("--slab-bot-x", (openP * 24).toFixed(2) + "vw");
      a1SlabBottom.style.setProperty("--slab-bot-y", (openP * 20).toFixed(2) + "vh");
      a1SlabBottom.style.setProperty("--slab-opacity", slabOpacity.toFixed(3));
    }

    if (a1Overlay) {
      const cardOpacity = cardP * (1 - exitP);
      const isInteractive = cardOpacity > 0.35;
      a1Overlay.style.setProperty("--a1-card-opacity", cardOpacity.toFixed(3));
      a1Overlay.style.setProperty("--a1-card-y", lerp(40, 0, cardP).toFixed(1) + "px");
      a1Overlay.style.setProperty("--a1-card-scale", (lerp(0.94, 1, cardP) + exitP * 0.12).toFixed(3));
      a1Overlay.style.setProperty("--a1-card-pe", isInteractive ? "auto" : "none");
      setInert(a1Overlay, !isInteractive);
    }

    if (a1ScrollCue) {
      a1ScrollCue.style.setProperty("--cue-opacity", (1 - clamp(p / 0.12, 0, 1)).toFixed(3));
    }
  }

  function updateAct2(p, isActiveAct) {
    if (!a2Track || !a2Viewport) return;

    const maxTranslate = Math.max(0, a2Track.scrollWidth - a2Viewport.clientWidth);
    const tx = -p * maxTranslate;
    a2Track.style.transform = "translate3d(" + tx.toFixed(1) + "px, 0, 0)";

    // Per-card subtle 3D perspective tilt based on distance from viewport center
    const vw = window.innerWidth || 1280;
    const center = vw * 0.5;
    a2Cards.forEach(function (card) {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width * 0.5;
      const offsetNorm = clamp((cardCenter - center) / (vw * 0.65), -1, 1);
      const rotY = -offsetNorm * 10;
      const sc = 1 - Math.abs(offsetNorm) * 0.055;
      const dy = Math.abs(offsetNorm) * 10;
      card.style.transform =
        "rotateY(" + rotY.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ") translateY(" + dy.toFixed(1) + "px)";
    });

    // Live world readout, ruler & RGB atmosphere interpolation
    const scaled = p * (WORLD_RGBS.length - 1);
    const idxA = Math.min(WORLD_RGBS.length - 1, Math.floor(scaled));
    const idxB = Math.min(WORLD_RGBS.length - 1, idxA + 1);
    const localT = scaled - idxA;
    const nearestIdx = Math.round(scaled);

    if (a2WorldReadout) {
      a2WorldReadout.textContent = WORLD_TITLES[nearestIdx];
    }
    if (a2RulerFill) {
      a2RulerFill.style.transform = "scaleX(" + Math.max(0.04, p).toFixed(4) + ")";
    }
    a2Pills.forEach(function (pill, idx) {
      pill.classList.toggle("is-active", idx === nearestIdx);
    });

    if (isActiveAct) {
      const rgbA = WORLD_RGBS[idxA];
      const rgbB = WORLD_RGBS[idxB];
      setAtmosphereRgb([
        lerp(rgbA[0], rgbB[0], localT),
        lerp(rgbA[1], rgbB[1], localT),
        lerp(rgbA[2], rgbB[2], localT),
      ]);
    }
  }

  function updateAct3(p) {
    ikState.progress = p;
    if (ikState.inView) {
      drawIKFrame();
    }
  }

  function updateAct4(p) {
    if (!deckCards.length) return;

    const total = deckCards.length - 1;
    const seg = p * total;
    const enterSpan = 0.58;
    const dwellSpan = 1 - enterSpan;
    const activeIdx = clamp(Math.floor(seg + 0.38), 0, total);
    const offscreenY = Math.max(window.innerHeight || 800, 620);

    deckCards.forEach(function (card, idx) {
      const diff = idx - seg;
      let tyPx = 0;
      let scale = 1;
      let rotX = 0;
      let opacity = 1;
      let bright = 1;

      if (diff > 0) {
        // Upcoming card stays hidden completely below the viewport during dwell,
        // then glides up from below the bottom edge at full opaque matte fill.
        if (diff >= enterSpan) {
          tyPx = offscreenY;
          scale = 0.94;
          rotX = -10;
          opacity = 0;
        } else {
          const rawT = clamp((enterSpan - diff) / enterSpan, 0, 1);
          const easedT = easeInOutQuad(rawT);
          tyPx = lerp(offscreenY, 0, easedT);
          scale = lerp(0.95, 1, easedT);
          rotX = lerp(-10, 0, easedT);
          opacity = 1;
        }
      } else {
        // Active card holds center stage during dwell, recedes opaque behind the
        // incoming card, and hides once buried 2+ layers deep so edges never ghost.
        const depth = -diff;
        const effDepth = Math.max(0, depth - dwellSpan);
        tyPx = -effDepth * 26;
        scale = Math.max(0.82, 1 - effDepth * 0.06);
        rotX = Math.min(effDepth * 5, 14);
        bright = clamp(1 - effDepth * 0.36, 0.38, 1);
        opacity = effDepth < 1.12 ? 1 : 0;
      }

      const isCardActive = idx === activeIdx;
      const isHidden = opacity <= 0.001;
      card.style.zIndex = String(10 + idx);
      card.style.transform =
        "translate3d(0, " +
        tyPx.toFixed(1) +
        "px, 0) scale(" +
        scale.toFixed(3) +
        ") rotateX(" +
        rotX.toFixed(2) +
        "deg)";
      card.style.opacity = opacity.toFixed(3);
      card.style.visibility = isHidden ? "hidden" : "visible";
      card.style.filter = "brightness(" + bright.toFixed(3) + ")";
      card.style.pointerEvents = isCardActive ? "auto" : "none";
      setInert(card, !isCardActive);
    });

    deckTabs.forEach(function (tab, idx) {
      tab.classList.toggle("is-active", idx === activeIdx);
    });

    // Live Micro-Demo 1: A* Frontier Solver during Card 0
    renderAStarStep(clamp(p / 0.20, 0, 1));

    // Live Micro-Demo 2: StudySprint Pomodoro Dial during Card 1
    if (pomoRingEl && pomoTimeEl) {
      const dialP = clamp((p - 0.22) / 0.36, 0, 1);
      const circ = 452.39;
      pomoRingEl.setAttribute("stroke-dashoffset", (dialP * circ).toFixed(2));
      const remSec = Math.round(lerp(1500, 0, dialP));
      const mins = Math.floor(remSec / 60);
      const secs = remSec % 60;
      pomoTimeEl.textContent =
        (mins < 10 ? "0" : "") + mins + ":" + (secs < 10 ? "0" : "") + secs;
      if (pomoTaskEl) {
        pomoTaskEl.textContent =
          dialP < 0.33
            ? "Task 1/3: Implement Dijkstra PQ"
            : dialP < 0.85
              ? "Task 2/3: Verify CS-TR-10 javac"
              : "Session Complete · Web Audio Chime ✓";
      }
    }

    // Live Micro-Demo 3: Nashi Audit Progress Bars during Card 2
    if (auditListEl) {
      const auditP = easeOutCubic(clamp((p - 0.54) / 0.24, 0, 1));
      auditListEl.style.setProperty("--audit-fill", auditP.toFixed(3));
    }
  }

  function updateAct5(p) {
    const raceP = clamp((p - 0.04) / 0.88, 0, 1);
    const elapsed = raceP * 69.0;

    if (raceClockEl) {
      raceClockEl.textContent =
        (elapsed < 10 ? "0" : "") + elapsed.toFixed(1) + "s";
    }

    raceLanes.forEach(function (lane) {
      const finish = parseFloat(lane.getAttribute("data-finish") || "69");
      const currentSec = Math.min(elapsed, finish);
      // Bar length is strictly proportional to 69s max wall-clock time
      const pct = elapsed > 0.1 ? Math.max(3, (currentSec / 69) * 100) : 0;
      lane.style.setProperty("--lane-pct", pct.toFixed(2) + "%");
      lane.classList.toggle("is-finished", elapsed >= finish - 0.08);
    });
  }

  function pauseVaultVideos() {
    vaultVideos.forEach(function (vid) {
      if (vid && !vid.paused) {
        try {
          vid.pause();
        } catch (_err) {
          // Ignore pause errors on unloaded media
        }
      }
    });
  }

  function updateAct6(p, isActiveAct) {
    // Phase A (0.00 -> 0.54): Curtain Wipe across 4 fixed-prompt 16:9 renders
    const wipeNorm = clamp(p / 0.52, 0, 1);
    const seg = wipeNorm * (wipeLayers.length - 1);
    const baseIdx = Math.min(wipeLayers.length - 2, Math.floor(seg));
    const localCut = seg - baseIdx; // 0..1 reveal of next layer from right edge
    const dominantIdx = Math.round(seg);
    activeWipeIndex = dominantIdx;

    wipeLayers.forEach(function (layer, idx) {
      const isTop = idx === dominantIdx;
      layer.classList.toggle("is-top", isTop);
      setInert(layer, !isTop);
      if (idx === 0) {
        layer.style.clipPath = "inset(0 0 0 0)";
        layer.style.zIndex = "1";
      } else if (idx <= baseIdx) {
        layer.style.clipPath = "inset(0 0 0 0)";
        layer.style.zIndex = String(idx + 1);
      } else if (idx === baseIdx + 1) {
        const leftPct = (1 - localCut) * 100;
        layer.style.clipPath = "inset(0 0 0 " + leftPct.toFixed(2) + "%)";
        layer.style.zIndex = String(idx + 1);
      } else {
        layer.style.clipPath = "inset(0 0 0 100%)";
        layer.style.zIndex = String(idx + 1);
      }
    });

    if (wipeBlade) {
      const bladeX = (1 - localCut) * 100;
      const showBlade = localCut > 0.02 && localCut < 0.98 && p < 0.54;
      wipeBlade.style.left = bladeX.toFixed(2) + "%";
      wipeBlade.style.opacity = showBlade ? "1" : "0";
    }

    const meta = WIPE_MODELS[dominantIdx] || WIPE_MODELS[0];
    if (wipeModelName) wipeModelName.textContent = meta.name;
    if (wipeScorePill) {
      wipeScorePill.textContent = meta.score;
      wipeScorePill.style.background = meta.scoreBg;
    }
    if (wipeCritique) wipeCritique.textContent = meta.critique;

    wipeChips.forEach(function (chip, idx) {
      chip.classList.toggle("is-active", idx === dominantIdx);
    });

    // Crisp sequential baton pass from Phase A -> Phase B (no overlap, no dead void)
    const phaseAOut = easeInOutQuad(clamp((p - 0.52) / 0.08, 0, 1));
    const phaseBIn = easeInOutQuad(clamp((p - 0.585) / 0.085, 0, 1));
    const phaseAActive = phaseAOut < 0.8;
    const phaseBActive = phaseBIn > 0.2;

    if (a6PhaseA) {
      a6PhaseA.style.opacity = (1 - phaseAOut).toFixed(3);
      a6PhaseA.style.transform = "translate3d(0, " + (-phaseAOut * 30).toFixed(1) + "px, 0)";
      a6PhaseA.style.pointerEvents = phaseAActive ? "auto" : "none";
      setInert(a6PhaseA, !phaseAActive);
    }
    if (a6PhaseB) {
      a6PhaseB.style.opacity = phaseBIn.toFixed(3);
      a6PhaseB.style.transform = "translate3d(0, " + ((1 - phaseBIn) * 34).toFixed(1) + "px, 0)";
      a6PhaseB.style.pointerEvents = phaseBActive ? "auto" : "none";
      setInert(a6PhaseB, !phaseBActive);
    }

    // Pause Phase B videos automatically if user scrolls away so audio never leaks
    if (!isActiveAct || !phaseBActive) {
      pauseVaultVideos();
    }

    const inVault = p >= 0.585;
    if (a6Heading) {
      a6Heading.textContent = inVault
        ? "Video Outputs & Dataset Vault"
        : "Multimodal 16:9 Render Wipe";
    }
    a6Tabs.forEach(function (tab, idx) {
      tab.classList.toggle("is-active", (idx === 0 && !inVault) || (idx === 1 && inVault));
    });
  }

  function updateAct7(p) {
    if (marqueeLeft) {
      marqueeLeft.style.transform = "translate3d(" + (-p * 260).toFixed(1) + "px, 0, 0)";
    }
    if (marqueeRight) {
      marqueeRight.style.transform = "translate3d(" + (-240 + p * 260).toFixed(1) + "px, 0, 0)";
    }
    if (a7Skills) {
      const lock = easeOutCubic(clamp(p / 0.34, 0, 1));
      a7Skills.style.setProperty("--skill-spread", ((1 - lock) * 0.52).toFixed(3));
      a7Skills.style.setProperty("--skill-opacity", (0.45 + lock * 0.55).toFixed(3));
    }
  }

  /* ------------------------------------------------------------------------
     Static Layout Reset & Master rAF Scroll Choreographer
     ------------------------------------------------------------------------ */
  let rafScheduled = false;
  let crawlerSyncTimer = null;
  let staticResetApplied = false;

  function applyStaticFallbackState() {
    if (staticResetApplied) {
      return;
    }
    staticResetApplied = true;

    setInert(a1Overlay, false);
    if (a2Track) a2Track.style.transform = "";
    a2Cards.forEach(function (card) {
      card.style.transform = "";
    });

    deckCards.forEach(function (card) {
      setInert(card, false);
      card.style.zIndex = "";
      card.style.transform = "";
      card.style.opacity = "";
      card.style.visibility = "";
      card.style.filter = "";
      card.style.pointerEvents = "";
    });

    setInert(a6PhaseA, false);
    setInert(a6PhaseB, false);
    if (a6PhaseA) {
      a6PhaseA.style.opacity = "";
      a6PhaseA.style.transform = "";
      a6PhaseA.style.pointerEvents = "";
    }
    if (a6PhaseB) {
      a6PhaseB.style.opacity = "";
      a6PhaseB.style.transform = "";
      a6PhaseB.style.pointerEvents = "";
    }
    wipeLayers.forEach(function (layer) {
      setInert(layer, false);
      layer.style.clipPath = "";
    });
    if (a6Heading) {
      a6Heading.textContent = "Multimodal 16:9 Lab & Archive";
    }

    if (auditListEl) {
      auditListEl.style.setProperty("--audit-fill", "1");
    }
    if (ikState.ctx) {
      ikState.progress = 0.72;
      drawIKFrame();
    }
    renderAStarStep(1);
    updateAct5(1);
  }

  function renderScrollFrame() {
    rafScheduled = false;

    const docEl = document.documentElement;
    const scrollY = window.scrollY || docEl.scrollTop || 0;
    const vh = window.innerHeight || 800;
    const maxScroll = Math.max(1, docEl.scrollHeight - vh);
    const totalPct = Math.round(clamp(scrollY / maxScroll, 0, 1) * 100);

    if (hudPercent) {
      hudPercent.textContent = (totalPct < 10 ? "0" : "") + totalPct + "%";
    }

    let activeRunway = runways[0];
    const progressByAct = {};

    for (let i = 0; i < runways.length; i += 1) {
      const rw = runways[i];
      const rect = rw.getBoundingClientRect();
      const travel = Math.max(1, rw.offsetHeight - vh);
      const p = clamp(-rect.top / travel, 0, 1);
      const actNum = rw.getAttribute("data-act");
      progressByAct[actNum] = p;

      if (rect.top <= vh * 0.45 && rect.bottom >= vh * 0.45) {
        activeRunway = rw;
      }
    }

    const activeActNum = activeRunway ? activeRunway.getAttribute("data-act") : "1";

    if (hudChapter && activeRunway) {
      hudChapter.textContent = activeRunway.getAttribute("data-act-name") || "01 · IRIS PORTAL";
    }

    railDots.forEach(function (dot) {
      const targetId = dot.getAttribute("data-jump");
      dot.classList.toggle("is-active", targetId === "act-" + activeActNum);
    });

    if (isStaticLayout()) {
      if (activeRunway) {
        const hex = activeRunway.getAttribute("data-act-color") || "#ff6b4a";
        setAtmosphereRgb(hexToRgb(hex));
      }
      applyStaticFallbackState();
      return;
    }

    staticResetApplied = false;

    // Update ambient room color (Act 02 overrides with live 4-world blend)
    if (activeRunway && activeActNum !== "2") {
      const hex = activeRunway.getAttribute("data-act-color") || "#ff6b4a";
      setAtmosphereRgb(hexToRgb(hex));
    }

    // Drive every act's dedicated animation
    updateAct1(progressByAct["1"] || 0);
    updateAct2(progressByAct["2"] || 0, activeActNum === "2");
    updateAct3(progressByAct["3"] || 0);
    updateAct4(progressByAct["4"] || 0);
    updateAct5(progressByAct["5"] || 0);
    updateAct6(progressByAct["6"] || 0, activeActNum === "6");
    updateAct7(progressByAct["7"] || 0);
  }

  function scheduleCrawlerSync() {
    if (
      !window.DOMCrawler ||
      typeof window.DOMCrawler.isOverlayActive !== "function" ||
      !window.DOMCrawler.isOverlayActive() ||
      typeof window.DOMCrawler.syncOverlayToViewport !== "function"
    ) {
      return;
    }
    if (crawlerSyncTimer !== null) {
      window.clearTimeout(crawlerSyncTimer);
    }
    crawlerSyncTimer = window.setTimeout(function () {
      crawlerSyncTimer = null;
      if (window.DOMCrawler && window.DOMCrawler.isOverlayActive()) {
        window.DOMCrawler.syncOverlayToViewport();
      }
    }, 140);
  }

  function scheduleRender() {
    if (!rafScheduled) {
      rafScheduled = true;
      window.requestAnimationFrame(renderScrollFrame);
    }
    scheduleCrawlerSync();
  }

  /* ------------------------------------------------------------------------
     Interactive Controls & Navigation Wiring
     ------------------------------------------------------------------------ */
  function bindControls() {
    // Jump buttons (Right Rail, Act 01 CTA, Replay Act 01, etc.)
    document.querySelectorAll("[data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-jump");
        // For Act 01 replay jump to top (0.0); other acts jump slightly in so title locks crisply
        const offset = targetId === "act-1" ? 0 : 0.04;
        scrollToAct(targetId, offset);
      });
    });

    // Act 02 horizontal world snap pills
    a2Pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        const snap = parseFloat(pill.getAttribute("data-a2-snap") || "0");
        scrollToAct("act-2", snap);
      });
    });

    // Act 04 3D deck jump tabs
    deckTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const idx = parseInt(tab.getAttribute("data-deck-jump") || "0", 10);
        scrollToAct("act-4", idx / Math.max(1, deckCards.length - 1));
      });
    });

    // Act 06 phase tabs & individual model wipe chips
    a6Tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const jumpP = parseFloat(tab.getAttribute("data-a6-jump") || "0.06");
        scrollToAct("act-6", jumpP);
      });
    });

    wipeChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        const idx = parseInt(chip.getAttribute("data-wipe-snap") || "0", 10);
        const snapP = (idx / Math.max(1, wipeLayers.length - 1)) * 0.51;
        scrollToAct("act-6", snapP);
      });
    });

    // Trigger shared polish.js Gallery Lightbox on the currently visible model render
    if (wipeZoomBtn) {
      wipeZoomBtn.addEventListener("click", function () {
        const targetLayer = wipeLayers[activeWipeIndex];
        const img = targetLayer ? targetLayer.querySelector("img") : null;
        if (img) {
          img.click();
        }
      });
    }

    // Smooth cross-world veil when switching back to Classic Hub (V1)
    document.querySelectorAll("[data-veil-label]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        const href = link.getAttribute("href");
        if (!href) return;
        if (typeof window.__mgNavigateWithVeil === "function") {
          event.preventDefault();
          const resolved = new URL(href, window.location.href).href;
          window.__mgNavigateWithVeil(
            resolved,
            link.getAttribute("data-veil-label") || "Hub & Classic",
            link.getAttribute("data-veil-color") || "#e08e45"
          );
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Boot Sequence (Başlatma Sırası)
     ------------------------------------------------------------------------ */
  function boot() {
    initAStarDemo();
    initIKCanvas();
    bindControls();

    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener(
      "resize",
      function () {
        resizeIKCanvas();
        scheduleRender();
      },
      { passive: true }
    );
    window.addEventListener("load", scheduleRender, { passive: true });

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", scheduleRender);
    }

    renderScrollFrame();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
