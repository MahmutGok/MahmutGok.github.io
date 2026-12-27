/* ==========================================================================
   DOMCrawler — Procedural 2.5D Inverse-Kinematics DOM Spider-Bot Engine
   Zero-dependency Vanilla ES6+ JavaScript (bağımlılıksız saf JavaScript).

   Core Concepts (Temel Mühendislik Kavramları):
   - Zero-Mutation DOM Indexing: TreeWalker + reusable Range API
   - Spatial Hash Grid (Uzamsal Özet Izgarası): 120×120 px O(1) foothold lookup
   - Analytical Two-Bone Inverse Kinematics (Ters Kinematik) via
     Law of Cosines (Kosinüs Teoremi) in 2.5D (x, y, z) space
   - Gait Cycle (Yürüyüş Döngüsü): Tripod, Ripple, and Wave phase schedulers
   - Spring-Damper Chassis Physics (Yay-Sönümleyici Gövde Fiziği)
   ========================================================================== */

(function (global) {
  "use strict";

  // Guard against double initialization if script is loaded more than once
  if (global.DOMCrawler && global.DOMCrawler.__version) {
    return;
  }

  const CELL_SIZE = 120; // Spatial Hash Grid cell width & height in px
  const MAX_INDEXED_FOOTHOLDS = 4500;
  const MAX_RECENT_EVENTS = 14;
  const MAX_SILK_STRANDS = 24;
  const MAX_IMPACT_PULSES = 22;
  const PERSPECTIVE_Z_SCALE = 0.55; // 2.5D projection: screenY = y - scrollY - z * 0.55
  const VALID_LEG_COUNTS = [4, 6, 8, 10];
  const VALID_GAITS = ["tripod", "ripple", "wave"];
  const VALID_MODES = ["cursor", "waypoint", "roam", "links"];

  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "SVG",
    "PATH",
    "CIRCLE",
    "RECT",
    "LINE",
    "POLYGON",
    "POLYLINE",
    "CANVAS",
    "INPUT",
    "TEXTAREA",
    "SELECT",
    "OPTION",
    "VIDEO",
    "AUDIO",
    "IFRAME",
    "TEMPLATE",
    "HEAD",
    "META",
    "LINK",
  ]);

  const SKIP_SELECTOR =
    "#ws-dock, .ws-dock, .dc-hud, .dc-canvas, .sr-only, .visually-hidden, [aria-hidden='true'], [inert]";

  const ANCHOR_SELECTOR =
    "a[href], button, h1, h2, h3, h4, .tag-row span, .skills-list li, .lab-word";

  /* ------------------------------------------------------------------------
     Utility Helpers (Yardımcı Matematik ve Güvenlik Fonksiyonları)
     ------------------------------------------------------------------------ */

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function normalizeAngle(rad) {
    let a = rad;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(current, target, t) {
    return current + normalizeAngle(target - current) * t;
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#38bdf8").replace("#", "");
    const full =
      clean.length === 3
        ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
        : clean;
    const num = parseInt(full, 16);
    if (!Number.isFinite(num)) {
      return "rgba(56, 189, 248, " + alpha + ")";
    }
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  /**
   * Resolve root URL dynamically from this script tag so Full Lab links work
   * identically on file:///, localhost, and GitHub Pages.
   */
  function getRootUrl() {
    const scriptEl =
      document.currentScript ||
      document.querySelector('script[src*="dom-crawler.js"]');

    if (scriptEl && scriptEl.src) {
      const cleanSrc = scriptEl.src.split("#")[0].split("?")[0];
      const stripped = cleanSrc.replace(/shared\/dom-crawler\.js$/i, "");
      if (stripped !== cleanSrc) {
        return stripped.endsWith("/") ? stripped : stripped + "/";
      }
    }
    return new URL("./", window.location.href).href;
  }

  const ROOT_URL = getRootUrl();

  /**
   * Read the user's reduced-motion preference dynamically.
   */
  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /* ------------------------------------------------------------------------
     Theme-Adaptive Palette Detection (Temaya Duyarlı Renk Paleti)
     Detects the active portfolio world from URL path + data-mode/data-theme
     attributes so the spider-bot feels native in every world.
     ------------------------------------------------------------------------ */

  function detectPalette() {
    const path = (window.location.pathname || "").replace(/\\/g, "/").toLowerCase();
    const htmlMode = (
      document.documentElement.getAttribute("data-mode") ||
      document.documentElement.getAttribute("data-theme") ||
      ""
    ).toLowerCase();
    const bodyMode = document.body
      ? (
          document.body.getAttribute("data-mode") ||
          document.body.getAttribute("data-theme") ||
          ""
        ).toLowerCase()
      : "";
    const activeMode = htmlMode || bodyMode;

    // Default palette (Portfolio Hub — index.html)
    let palette = {
      world: "index",
      primary: "#38bdf8",
      secondary: "#818cf8",
      bodyFill: "#0f172a",
      bodyStroke: "#38bdf8",
      legOuter: "#334155",
      legInner: "#64748b",
      eye: "#38bdf8",
      shadow: "rgba(2, 6, 23, 0.48)",
      silk: "#38bdf8",
      glitchA: "#f43f5e",
      glitchB: "#22d3ee",
      xrayBox: "#38bdf8",
      xrayLink: "#f43f5e",
      xrayHeading: "#a78bfa",
      labelBg: "rgba(7, 11, 22, 0.88)",
      labelText: "#e2e8f0",
      isLight: false,
    };

    if (path.indexOf("/projects/dom-crawler") !== -1) {
      palette = {
        ...palette,
        world: "dom-crawler",
        primary: "#f43f5e",
        secondary: "#38bdf8",
        bodyFill: "#0e1220",
        bodyStroke: "#f43f5e",
        legOuter: "#1f2937",
        legInner: "#94a3b8",
        eye: "#f43f5e",
        silk: "#38bdf8",
        glitchA: "#f43f5e",
        glitchB: "#38bdf8",
        xrayBox: "#38bdf8",
        xrayLink: "#f43f5e",
        xrayHeading: "#fb7185",
      };
    } else if (path.indexOf("/projects/algolab") !== -1) {
      palette = {
        ...palette,
        world: "algolab",
        primary: "#34d399",
        secondary: "#38bdf8",
        bodyStroke: "#34d399",
        eye: "#34d399",
        silk: "#34d399",
        xrayBox: "#34d399",
        xrayLink: "#38bdf8",
      };
    } else if (path.indexOf("/themes/scuba") !== -1) {
      palette = {
        ...palette,
        world: "scuba",
        primary: "#2dd4bf",
        secondary: "#38bdf8",
        bodyFill: "#071f28",
        bodyStroke: "#2dd4bf",
        legOuter: "#134e4a",
        legInner: "#5eead4",
        eye: "#2dd4bf",
        silk: "#2dd4bf",
        glitchA: "#2dd4bf",
        glitchB: "#38bdf8",
        xrayBox: "#2dd4bf",
        xrayLink: "#38bdf8",
      };
    } else if (path.indexOf("/themes/bunker") !== -1) {
      const isStark = activeMode === "stark" || activeMode === "penthouse";
      if (isStark) {
        palette = {
          ...palette,
          world: "penthouse",
          primary: "#22d3ee",
          secondary: "#38bdf8",
          bodyFill: "#0a1622",
          bodyStroke: "#22d3ee",
          legOuter: "#164e63",
          legInner: "#67e8f9",
          eye: "#22d3ee",
          silk: "#22d3ee",
          glitchA: "#22d3ee",
          glitchB: "#f43f5e",
          xrayBox: "#22d3ee",
          xrayLink: "#f59e0b",
        };
      } else {
        palette = {
          ...palette,
          world: "bunker",
          primary: "#f59e0b",
          secondary: "#fbbf24",
          bodyFill: "#1a140c",
          bodyStroke: "#f59e0b",
          legOuter: "#451a03",
          legInner: "#d97706",
          eye: "#f59e0b",
          silk: "#f59e0b",
          glitchA: "#f59e0b",
          glitchB: "#ef4444",
          xrayBox: "#f59e0b",
          xrayLink: "#fbbf24",
        };
      }
    } else if (path.indexOf("/themes/orbital") !== -1) {
      palette = {
        ...palette,
        world: "orbital",
        primary: "#a78bfa",
        secondary: "#60a5fa",
        bodyFill: "#110f24",
        bodyStroke: "#a78bfa",
        legOuter: "#312e81",
        legInner: "#c4b5fd",
        eye: "#a78bfa",
        silk: "#a78bfa",
        glitchA: "#a78bfa",
        glitchB: "#60a5fa",
        xrayBox: "#a78bfa",
        xrayLink: "#60a5fa",
      };
    } else if (path.indexOf("/themes/architect") !== -1) {
      const isNight = activeMode === "night" || activeMode === "crt";
      if (isNight) {
        palette = {
          ...palette,
          world: "architect-night",
          primary: "#4ade80",
          secondary: "#22c55e",
          bodyFill: "#071a10",
          bodyStroke: "#4ade80",
          legOuter: "#14532d",
          legInner: "#86efac",
          eye: "#4ade80",
          silk: "#4ade80",
          glitchA: "#4ade80",
          glitchB: "#facc15",
          xrayBox: "#4ade80",
          xrayLink: "#facc15",
          xrayHeading: "#86efac",
          labelBg: "rgba(3, 18, 10, 0.92)",
          labelText: "#bbf7d0",
          isLight: false,
        };
      } else {
        palette = {
          ...palette,
          world: "architect-day",
          primary: "#1e3a8a",
          secondary: "#b42318",
          bodyFill: "#1e293b",
          bodyStroke: "#1e3a8a",
          legOuter: "#1e3a8a",
          legInner: "#475569",
          eye: "#b42318",
          shadow: "rgba(15, 23, 42, 0.22)",
          silk: "#1e3a8a",
          glitchA: "#b42318",
          glitchB: "#1e3a8a",
          xrayBox: "#1e3a8a",
          xrayLink: "#b42318",
          xrayHeading: "#0f766e",
          labelBg: "rgba(247, 243, 234, 0.94)",
          labelText: "#0f172a",
          isLight: true,
        };
      }
    } else if (/\/v2(\/|$)/i.test(path)) {
      palette = {
        ...palette,
        world: "v2-kinetic",
        primary: "#ff6b4a",
        secondary: "#e08e45",
        bodyFill: "#14110f",
        bodyStroke: "#ff6b4a",
        legOuter: "#3b231c",
        legInner: "#fb923c",
        eye: "#ff6b4a",
        silk: "#ff6b4a",
        glitchA: "#ff6b4a",
        glitchB: "#38bdf8",
        xrayBox: "#ff6b4a",
        xrayLink: "#38bdf8",
        xrayHeading: "#e08e45",
        labelBg: "rgba(14, 11, 10, 0.9)",
        labelText: "#f7f3ec",
        isLight: false,
      };
    }

    return palette;
  }

  /* ------------------------------------------------------------------------
     2D Spatial Hash Grid (120×120 px Uzamsal Özet Izgarası)
     Stores DOM word/link bounding boxes in document coordinates for O(1)
     average-case neighborhood queries without mutating page DOM.
     ------------------------------------------------------------------------ */

  class SpatialHashGrid {
    constructor(cellSize) {
      this.cellSize = cellSize || CELL_SIZE;
      this.cells = new Map();
      this.items = [];
    }

    clear() {
      this.cells.clear();
      this.items.length = 0;
    }

    _cellKey(cx, cy) {
      return cx + "," + cy;
    }

    insert(item) {
      const idx = this.items.length;
      this.items.push(item);

      const minCx = Math.floor(item.left / this.cellSize);
      const maxCx = Math.floor((item.left + item.w) / this.cellSize);
      const minCy = Math.floor(item.top / this.cellSize);
      const maxCy = Math.floor((item.top + item.h) / this.cellSize);

      for (let cy = minCy; cy <= maxCy; cy += 1) {
        for (let cx = minCx; cx <= maxCx; cx += 1) {
          const key = this._cellKey(cx, cy);
          let bucket = this.cells.get(key);
          if (!bucket) {
            bucket = [];
            this.cells.set(key, bucket);
          }
          bucket.push(idx);
        }
      }
    }

    queryNearby(docX, docY, radius) {
      const r = Math.max(10, radius || 120);
      const rSq = r * r;
      const minCx = Math.floor((docX - r) / this.cellSize);
      const maxCx = Math.floor((docX + r) / this.cellSize);
      const minCy = Math.floor((docY - r) / this.cellSize);
      const maxCy = Math.floor((docY + r) / this.cellSize);

      const seen = new Set();
      const results = [];

      for (let cy = minCy; cy <= maxCy; cy += 1) {
        for (let cx = minCx; cx <= maxCx; cx += 1) {
          const bucket = this.cells.get(this._cellKey(cx, cy));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i += 1) {
            const idx = bucket[i];
            if (seen.has(idx)) continue;
            seen.add(idx);
            const item = this.items[idx];
            const dx = item.docX - docX;
            const dy = item.docY - docY;
            if (dx * dx + dy * dy <= rSq) {
              results.push(item);
            }
          }
        }
      }

      return results;
    }

    findNearestFoothold(docX, docY, maxRadius, preferredKind) {
      const candidates = this.queryNearby(docX, docY, maxRadius || 160);
      let best = null;
      let bestScore = Infinity;

      for (let i = 0; i < candidates.length; i += 1) {
        const c = candidates[i];
        const dist = Math.hypot(c.docX - docX, c.docY - docY);
        let score = dist;
        if (preferredKind && c.kind === preferredKind) {
          score -= 36;
        }
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }

      return best;
    }
  }

  /* ------------------------------------------------------------------------
     Zero-Mutation DOM Word & Link Indexer
     Scans text nodes via TreeWalker + Range.getBoundingClientRect() AND
     interactive anchor elements without adding a single wrapper <span>!
     ------------------------------------------------------------------------ */

  function isElementVisible(el, visibilityCache) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return false;

    if (visibilityCache.has(el)) {
      return visibilityCache.get(el);
    }

    let visible = true;
    try {
      if (el.closest && el.closest(SKIP_SELECTOR)) {
        visible = false;
      } else {
        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.opacity === "0"
        ) {
          visible = false;
        }
      }
    } catch (_err) {
      visible = false;
    }

    visibilityCache.set(el, visible);
    return visible;
  }

  function classifyElement(el) {
    if (!el || !el.closest) return "word";
    if (el.closest("a[href], button")) return "link";
    if (el.closest("h1, h2, h3, h4")) return "heading";
    if (el.closest(".tag-row span, .skills-list li, .lab-word")) return "pill";
    return "word";
  }

  function getHref(el) {
    if (!el || !el.closest) return null;
    const anchor = el.closest("a[href]");
    if (!anchor) return null;
    return anchor.getAttribute("href") || anchor.href || null;
  }

  function indexTerrain(rootEl, grid) {
    grid.clear();
    const root = rootEl || document.querySelector("main") || document.body;
    if (!root) return { count: 0, links: [] };

    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const visibilityCache = new WeakMap();
    const seenAnchorEls = new Set();
    const links = [];
    let nextId = 1;

    // 1. Index real text words via TreeWalker + single reusable Range
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        const parent = node.parentElement;
        if (!parent || !isElementVisible(parent, visibilityCache)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const wordRegex = /[^\s]+/g;
    let textNode;
    while (
      grid.items.length < MAX_INDEXED_FOOTHOLDS &&
      (textNode = walker.nextNode())
    ) {
      const text = textNode.nodeValue;
      const parent = textNode.parentElement;
      const kind = classifyElement(parent);
      const href = getHref(parent);
      const anchorEl =
        kind === "link" && parent.closest
          ? parent.closest("a[href], button")
          : parent;

      wordRegex.lastIndex = 0;
      let match;
      while (
        grid.items.length < MAX_INDEXED_FOOTHOLDS &&
        (match = wordRegex.exec(text)) !== null
      ) {
        const word = match[0].trim();
        if (!word || !/[A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(word)) {
          continue;
        }
        const start = match.index;
        const end = start + match[0].length;

        let rect;
        try {
          range.setStart(textNode, start);
          range.setEnd(textNode, end);
          const rects = range.getClientRects();
          rect = rects && rects.length > 0 ? rects[0] : range.getBoundingClientRect();
        } catch (_err) {
          continue;
        }

        if (!rect || rect.width < 6 || rect.height < 6 || rect.width > 560) {
          continue;
        }

        const item = {
          id: nextId++,
          docX: rect.left + scrollX + rect.width / 2,
          docY: rect.top + scrollY + rect.height / 2,
          left: rect.left + scrollX,
          top: rect.top + scrollY,
          w: rect.width,
          h: rect.height,
          text: word.slice(0, 36),
          kind: kind,
          el: anchorEl || parent,
          href: href,
        };
        grid.insert(item);

        if (kind === "link" && anchorEl && !seenAnchorEls.has(anchorEl)) {
          seenAnchorEls.add(anchorEl);
          links.push(item);
        }
      }
    }

    // 2. Also index interactive element anchors directly (buttons, icon links, headings, pills)
    const anchors = root.querySelectorAll(ANCHOR_SELECTOR);
    for (
      let i = 0;
      i < anchors.length && grid.items.length < MAX_INDEXED_FOOTHOLDS;
      i += 1
    ) {
      const el = anchors[i];
      if (!isElementVisible(el, visibilityCache)) continue;
      if (seenAnchorEls.has(el)) continue;

      const rect = el.getBoundingClientRect();
      if (!rect || rect.width < 12 || rect.height < 12) continue;
      if (rect.width > 520 || rect.height > 180) continue;

      const isLink = el.matches("a[href], button");
      const isHeading = el.matches("h1, h2, h3, h4");
      const kind = isLink ? "link" : isHeading ? "heading" : "pill";
      const label = (
        el.getAttribute("aria-label") ||
        el.textContent ||
        el.tagName
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 38);

      const item = {
        id: nextId++,
        docX: rect.left + scrollX + rect.width / 2,
        docY: rect.top + scrollY + rect.height / 2,
        left: rect.left + scrollX,
        top: rect.top + scrollY,
        w: rect.width,
        h: rect.height,
        text: label || kind,
        kind: kind,
        el: el,
        href: el.getAttribute("href") || null,
      };
      grid.insert(item);

      if (isLink) {
        seenAnchorEls.add(el);
        links.push(item);
      }
    }

    return { count: grid.items.length, links: links };
  }

  /* ------------------------------------------------------------------------
     Analytical 2.5D Two-Bone Inverse Kinematics Solver
     (İki Kemikli Analitik Ters Kinematik — Kosinüs Teoremi / Law of Cosines)

     Given hip (x, y, z) and foot (x, y, z):
     - Compute horizontal reach dh and vertical offset dz.
     - Clamp total 3D distance to [minReach, 0.995 * (L1 + L2)] so Math.acos
       NEVER produces NaN.
     - Solve interior triangle angles with Law of Cosines, arching the knee
       UPWARD (+z up-bias) like a real arachnid/mecha leg.
     ------------------------------------------------------------------------ */

  function solveTwoBoneIK(hip, foot, L1, L2) {
    const dx = foot.x - hip.x;
    const dy = foot.y - hip.y;
    const dh = Math.hypot(dx, dy);
    const dz = foot.z - hip.z;
    const rawDist = Math.hypot(dh, dz);

    const minReach = Math.max(6, Math.abs(L1 - L2) + 2);
    const maxReach = 0.995 * (L1 + L2);
    const reach = clamp(rawDist, minReach, maxReach);

    // Law of Cosines (Kosinüs Teoremi):
    // L2² = L1² + reach² - 2·L1·reach·cos(α)
    const cosAlpha = clamp(
      (L1 * L1 + reach * reach - L2 * L2) / (2 * L1 * reach),
      -1,
      1
    );
    const alpha = Math.acos(cosAlpha);

    // reach² = L1² + L2² - 2·L1·L2·cos(β)
    const cosBeta = clamp(
      (L1 * L1 + L2 * L2 - reach * reach) / (2 * L1 * L2),
      -1,
      1
    );
    const beta = Math.acos(cosBeta);

    // Base elevation angle to foot inside the vertical leg plane
    const safeDh = Math.max(dh, 0.001);
    const baseAngle = Math.atan2(dz, safeDh);

    // +z up-bias: knee arches ABOVE the hip-to-foot chord
    const theta1 = baseAngle + alpha; // Femur elevation angle
    const theta2 = Math.PI - beta; // Knee bend angle

    // Project solved knee back into 3D world space (x, y, z)
    const ux = dh > 0.001 ? dx / dh : 1;
    const uy = dh > 0.001 ? dy / dh : 0;
    const kneeH = L1 * Math.cos(theta1);
    const kneeZ = hip.z + L1 * Math.sin(theta1);

    const knee = {
      x: hip.x + ux * kneeH,
      y: hip.y + uy * kneeH,
      z: Math.max(2, kneeZ),
    };

    return {
      hip: { x: hip.x, y: hip.y, z: hip.z },
      knee: knee,
      foot: { x: foot.x, y: foot.y, z: foot.z },
      theta1Deg: Math.round(((theta1 * 180) / Math.PI) * 10) / 10,
      theta2Deg: Math.round(((theta2 * 180) / Math.PI) * 10) / 10,
      reach: reach,
      maxReach: maxReach,
    };
  }

  /* ------------------------------------------------------------------------
     Optional Web Audio Servo / Mechanical Footstep Synth
     Safely guarded against browser autoplay restrictions.
     ------------------------------------------------------------------------ */

  class ServoAudio {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.lastTickMs = 0;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (this.enabled) {
        this.unlock();
      }
    }

    unlock() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(function () {});
        }
      } catch (_err) {
        // Ignore restricted audio contexts
      }
    }

    playStep(sideIndex, kind) {
      if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
      const nowMs = performance.now();
      if (nowMs - this.lastTickMs < 48) return; // Anti-spam throttle
      this.lastTickMs = nowMs;

      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        // Crisp subtle mechanical click / servo blip
        const baseFreq = kind === "link" ? 540 : kind === "heading" ? 410 : 280;
        const jitter = (sideIndex ? 24 : -18) + (Math.random() - 0.5) * 40;
        osc.type = kind === "link" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(baseFreq + jitter, t);
        osc.frequency.exponentialRampToValueAtTime(95, t + 0.042);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(kind === "link" ? 0.045 : 0.028, t + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.055);
      } catch (_err) {
        // Non-fatal audio error
      }
    }

    dispose() {
      if (this.ctx) {
        try {
          this.ctx.close().catch(function () {});
        } catch (_err) {
          // Ignore close errors
        }
        this.ctx = null;
      }
    }
  }

  /* ------------------------------------------------------------------------
     Main DOMCrawler Controller Factory (Ana Kontrolcü Sınıfı)
     ------------------------------------------------------------------------ */

  const DEFAULT_CONFIG = {
    canvas: null,
    terrainRoot: null,
    overlayMode: false,
    legCount: 8,
    gait: "tripod",
    speed: 1.0,
    stepHeight: 28,
    limbScale: 1.0,
    bodyElevation: 24,
    mode: "cursor",
    xray: false,
    silk: true,
    glitch: true,
    sound: false,
    onStep: null,
  };

  function createCrawler(userConfig) {
    const config = { ...DEFAULT_CONFIG, ...(userConfig || {}) };
    config.legCount = VALID_LEG_COUNTS.includes(Number(config.legCount))
      ? Number(config.legCount)
      : 8;
    config.gait = VALID_GAITS.includes(config.gait) ? config.gait : "tripod";
    config.mode = VALID_MODES.includes(config.mode) ? config.mode : "cursor";

    // Canvas setup (use provided canvas or mount a fixed full-viewport one)
    let ownCanvas = false;
    let canvas = config.canvas;
    if (typeof canvas === "string") {
      canvas = document.querySelector(canvas);
    }
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "dc-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ownCanvas = true;
    }

    const ctx = canvas.getContext("2d");
    const grid = new SpatialHashGrid(CELL_SIZE);
    const audio = new ServoAudio();
    audio.setEnabled(config.sound);

    let palette = detectPalette();
    let reducedMotion = prefersReducedMotion();

    // Viewport & DPR sizing state
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Terrain metadata
    let terrainRootEl = resolveTerrainRoot(config.terrainRoot);
    let indexedLinks = [];

    // Chassis state in document coordinates (gövde durumu — doküman koordinatları)
    const startX =
      (window.scrollX || 0) + Math.min(window.innerWidth * 0.5, window.innerWidth - 100);
    const startY =
      (window.scrollY || 0) + Math.min(window.innerHeight * 0.42, window.innerHeight - 120);

    const body = {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      angle: 0,
      recoilZ: 0,
      recoilVz: 0,
      breathPhase: 0,
      gazeX: 0,
      gazeY: 0,
      blinkTimer: 2.8,
      isBlinking: false,
    };

    function getBodyElevation() {
      const speed = Math.hypot(body.vx, body.vy);
      const bobAmp = reducedMotion ? 0 : speed < 14 ? 1.2 : 1.75;
      return config.bodyElevation + body.recoilZ + Math.sin(body.breathPhase) * bobAmp;
    }

    const target = {
      x: startX + 20,
      y: startY,
      hasPointer: false,
    };

    // Waypoint queue (tıklanabilir hedef noktalar)
    const waypoints = [];
    let waypointIndex = 0;

    // Autonomous Roam & Link Hunter timers
    let roamTimer = 0;
    let roamTarget = null;
    let linkPauseTimer = 0;
    let currentLinkTarget = null;
    const visitedLinkIds = new Set();

    // Step telemetry & FX state
    let stepCount = 0;
    let activeWord = null;
    let activeLink = null;
    const recentEvents = [];
    const impactPulses = [];
    const silkStrands = [];
    let lastFootholdPos = null;

    // Leg array (dynamically built for 4 / 6 / 8 / 10 legs)
    let legs = [];

    // Animation loop state
    let running = false;
    let destroyed = false;
    let rafId = 0;
    let lastFrameTime = 0;
    let resizeTimer = 0;
    let themeObserver = null;

    function resolveTerrainRoot(rootOpt) {
      if (typeof rootOpt === "string") {
        const found = document.querySelector(rootOpt);
        if (found) return found;
      } else if (rootOpt && rootOpt.nodeType === 1) {
        return rootOpt;
      }
      return document.querySelector("main") || document.body;
    }

    function syncCanvasSize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (config.overlayMode || ownCanvas) {
        viewW = window.innerWidth;
        viewH = window.innerHeight;
      } else {
        const rect = canvas.getBoundingClientRect();
        viewW = Math.max(1, rect.width || window.innerWidth);
        viewH = Math.max(1, rect.height || window.innerHeight);
      }

      const targetW = Math.round(viewW * dpr);
      const targetH = Math.round(viewH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    function getCanvasOriginInDoc() {
      if (config.overlayMode || ownCanvas) {
        return {
          originX: window.scrollX || window.pageXOffset || 0,
          originY: window.scrollY || window.pageYOffset || 0,
        };
      }
      const rect = canvas.getBoundingClientRect();
      return {
        originX: (window.scrollX || window.pageXOffset || 0) + rect.left,
        originY: (window.scrollY || window.pageYOffset || 0) + rect.top,
      };
    }

    /**
     * Build symmetric left/right leg layout matching true arachnid/hexapod
     * geometry for 4, 6, 8, or 10 legs.
     */
    function buildLegs() {
      const count = VALID_LEG_COUNTS.includes(config.legCount)
        ? config.legCount
        : 8;
      const pairCount = count / 2;
      const newLegs = [];

      const scale = clamp(config.limbScale, 0.55, 1.8);
      const bodyRx = 18 * Math.min(1.25, Math.max(0.85, scale));
      const bodyRy = (11 + pairCount * 1.4) * Math.min(1.25, Math.max(0.85, scale));

      let index = 0;
      for (let p = 0; p < pairCount; p += 1) {
        // Spread pairs front-to-back in [-1, 1]
        const u = pairCount === 1 ? 0 : (p / (pairCount - 1)) * 2 - 1;
        // Front legs slightly longer & angled forward; rear legs swept back
        const hipLocalX = -u * (bodyRx * 0.72);
        const fanAngle = -u * 0.88; // radians offset from pure perpendicular
        const pairReachBoost = Math.abs(u) > 0.6 ? 1.12 : 1.0;

        for (let s = 0; s < 2; s += 1) {
          const sideSign = s === 0 ? -1 : 1; // -1 = Left, +1 = Right
          const side = s === 0 ? "L" : "R";
          const hipLocalY = sideSign * (bodyRy * 0.64);
          const restAngle = sideSign * (Math.PI / 2) + sideSign * fanAngle * -1;
          const restDist = (68 + (pairCount === 2 ? 8 : 0)) * scale * pairReachBoost;

          const hipWorld = localToWorld(hipLocalX, hipLocalY);
          const restWorld = localToWorld(
            hipLocalX + Math.cos(restAngle) * restDist,
            hipLocalY + Math.sin(restAngle) * restDist
          );

          const snapped = grid.findNearestFoothold(
            restWorld.x,
            restWorld.y,
            95 * scale
          );

          const footX = snapped ? snapped.docX : restWorld.x;
          const footY = snapped ? snapped.docY : restWorld.y;

          const L1 = 44 * scale * pairReachBoost;
          const L2 = 62 * scale * pairReachBoost;

          const leg = {
            index: index,
            pairIndex: p,
            sideIndex: s,
            side: side,
            sideSign: sideSign,
            // Tripod group alternates strictly between 0 and 1
            tripodGroup: (p + s) % 2,
            // Ripple staggers pairs across 3-4 phases
            rippleGroup: (p * 2 + s) % Math.max(2, Math.min(4, pairCount)),
            hipLocalX: hipLocalX,
            hipLocalY: hipLocalY,
            restLocalX: hipLocalX + Math.cos(restAngle) * restDist,
            restLocalY: hipLocalY + Math.sin(restAngle) * restDist,
            L1: L1,
            L2: L2,
            isStepping: false,
            progress: 0,
            stepDuration: 0.16,
            startX: footX,
            startY: footY,
            targetX: footX,
            targetY: footY,
            footX: footX,
            footY: footY,
            footZ: 0,
            foothold: snapped || null,
            pendingFoothold: snapped || null,
            cooldown: 0,
            solved: null,
          };

          leg.solved = solveTwoBoneIK(
            { x: hipWorld.x, y: hipWorld.y, z: config.bodyElevation },
            { x: footX, y: footY, z: 0 },
            L1,
            L2
          );

          newLegs.push(leg);
          index += 1;
        }
      }

      legs = newLegs;
    }

    function updateLegGeometryScale() {
      const scale = clamp(config.limbScale, 0.55, 1.8);
      const pairCount = legs.length / 2;
      const bodyRx = 18 * Math.min(1.25, Math.max(0.85, scale));
      const bodyRy = (11 + pairCount * 1.4) * Math.min(1.25, Math.max(0.85, scale));

      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        const u = pairCount <= 1 ? 0 : (leg.pairIndex / (pairCount - 1)) * 2 - 1;
        const pairReachBoost = Math.abs(u) > 0.6 ? 1.12 : 1.0;
        const fanAngle = -u * 0.88;
        const restAngle = leg.sideSign * (Math.PI / 2) + leg.sideSign * fanAngle * -1;
        const restDist = (68 + (pairCount === 2 ? 8 : 0)) * scale * pairReachBoost;

        leg.hipLocalX = -u * (bodyRx * 0.72);
        leg.hipLocalY = leg.sideSign * (bodyRy * 0.64);
        leg.restLocalX = leg.hipLocalX + Math.cos(restAngle) * restDist;
        leg.restLocalY = leg.hipLocalY + Math.sin(restAngle) * restDist;
        leg.L1 = 44 * scale * pairReachBoost;
        leg.L2 = 62 * scale * pairReachBoost;
      }
    }

    function localToWorld(lx, ly) {
      const cos = Math.cos(body.angle);
      const sin = Math.sin(body.angle);
      return {
        x: body.x + lx * cos - ly * sin,
        y: body.y + lx * sin + ly * cos,
      };
    }

    /**
     * Re-scan terrain DOM words and links into the 120×120 px spatial hash grid.
     */
    function reindex() {
      terrainRootEl = resolveTerrainRoot(config.terrainRoot);
      const result = indexTerrain(terrainRootEl, grid);
      indexedLinks = result.links;

      // Keep body placed near indexed terrain on first spawn if far away
      if (grid.items.length > 0 && !target.hasPointer && stepCount === 0) {
        const terrainRect = terrainRootEl.getBoundingClientRect();
        const scrollX = window.scrollX || 0;
        const scrollY = window.scrollY || 0;
        const visibleTop = Math.max(scrollY + 80, terrainRect.top + scrollY + 60);
        const visibleBottom = Math.min(
          scrollY + window.innerHeight - 90,
          terrainRect.bottom + scrollY - 60
        );
        const centerDocX =
          terrainRect.left + scrollX + Math.max(80, terrainRect.width * 0.5);
        const centerDocY =
          visibleBottom > visibleTop
            ? (visibleTop + visibleBottom) * 0.5
            : Math.max(120, terrainRect.top + scrollY + 180);

        const spawnHit = grid.findNearestFoothold(centerDocX, centerDocY, 320);
        body.x = spawnHit ? spawnHit.docX : centerDocX;
        body.y = spawnHit ? spawnHit.docY : centerDocY;
        target.x = body.x;
        target.y = body.y;
      }

      if (legs.length === 0) {
        buildLegs();
      } else {
        // Refresh foothold references gently so planted feet stay fresh
        for (let i = 0; i < legs.length; i += 1) {
          const leg = legs[i];
          if (!leg.isStepping && leg.foothold) {
            const refreshed = grid.findNearestFoothold(leg.footX, leg.footY, 28);
            if (refreshed) {
              leg.foothold = refreshed;
              leg.footX = refreshed.docX;
              leg.footY = refreshed.docY;
            }
          }
        }
      }

      return result.count;
    }

    /**
     * Re-index dynamic/sticky terrain after scrolling and keep the chassis
     * inside the visible viewport when sticky runways shift coordinates.
     */
    function syncToViewport() {
      if (destroyed) return 0;
      const count = reindex();
      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      const outOfView =
        body.y < scrollY + 24 ||
        body.y > scrollY + viewH - 24 ||
        body.x < scrollX - 40 ||
        body.x > scrollX + viewW + 40;

      if (outOfView) {
        const centerX = scrollX + viewW * 0.5;
        const centerY = scrollY + viewH * 0.48;
        const hit = grid.findNearestFoothold(centerX, centerY, 360);
        body.x = hit ? hit.docX : centerX;
        body.y = hit ? hit.docY : centerY;
        body.vx = 0;
        body.vy = 0;
        target.x = body.x;
        target.y = body.y;
        roamTarget = null;
        currentLinkTarget = null;
        buildLegs();
      }
      return count;
    }

    /* ----------------------------------------------------------------------
       Behavior Steering (Hareket Davranış Modları)
       ---------------------------------------------------------------------- */

    function getTerrainBoundsInDoc() {
      const rect = terrainRootEl.getBoundingClientRect();
      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      const pad = 42;
      return {
        left: rect.left + scrollX + pad,
        right: Math.max(rect.left + scrollX + pad + 40, rect.right + scrollX - pad),
        top: rect.top + scrollY + pad,
        bottom: Math.max(rect.top + scrollY + pad + 40, rect.bottom + scrollY - pad),
      };
    }

    function pickRoamTarget() {
      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      const bounds = getTerrainBoundsInDoc();

      // Prefer footholds currently inside or near the viewport
      const visTop = Math.max(bounds.top, scrollY + 60);
      const visBottom = Math.min(bounds.bottom, scrollY + window.innerHeight - 90);
      const candidates = [];

      for (let i = 0; i < grid.items.length; i += 1) {
        const it = grid.items[i];
        if (it.docY >= visTop && it.docY <= visBottom) {
          const dist = Math.hypot(it.docX - body.x, it.docY - body.y);
          if (dist > 70 && dist < 560) {
            candidates.push(it);
          }
        }
      }

      if (candidates.length > 0) {
        const picked = candidates[Math.floor(Math.random() * candidates.length)];
        return { x: picked.docX, y: picked.docY };
      }

      // Fallback anywhere in terrain bounds
      if (grid.items.length > 0) {
        const picked = grid.items[Math.floor(Math.random() * grid.items.length)];
        return { x: picked.docX, y: picked.docY };
      }

      return {
        x: clamp(scrollX + viewW * (0.2 + Math.random() * 0.6), bounds.left, bounds.right),
        y: clamp(scrollY + viewH * (0.25 + Math.random() * 0.5), bounds.top, bounds.bottom),
      };
    }

    function pickNextLinkTarget() {
      if (indexedLinks.length === 0) {
        return pickRoamTarget();
      }

      const scrollY = window.scrollY || 0;
      const visTop = scrollY + 40;
      const visBottom = scrollY + window.innerHeight - 60;

      // Prefer unvisited visible links first
      let unvisitedVisible = [];
      let unvisitedAny = [];
      for (let i = 0; i < indexedLinks.length; i += 1) {
        const link = indexedLinks[i];
        if (!visitedLinkIds.has(link.el)) {
          unvisitedAny.push(link);
          if (link.docY >= visTop && link.docY <= visBottom) {
            unvisitedVisible.push(link);
          }
        }
      }

      let pool =
        unvisitedVisible.length > 0
          ? unvisitedVisible
          : unvisitedAny.length > 0
          ? unvisitedAny
          : indexedLinks;

      // If all visited, start a fresh patrol cycle
      if (unvisitedAny.length === 0 && visitedLinkIds.size > 0) {
        visitedLinkIds.clear();
      }

      // Pick nearest link in pool for cohesive traversal
      let best = pool[0];
      let bestDist = Infinity;
      for (let i = 0; i < pool.length; i += 1) {
        const d = Math.hypot(pool[i].docX - body.x, pool[i].docY - body.y);
        if (d > 24 && d < bestDist) {
          bestDist = d;
          best = pool[i];
        }
      }

      currentLinkTarget = best;
      return { x: best.docX, y: best.docY };
    }

    function updateChassisPhysics(dt) {
      let desiredX = target.x;
      let desiredY = target.y;

      if (config.mode === "waypoint") {
        if (waypoints.length > 0) {
          const wp = waypoints[Math.min(waypointIndex, waypoints.length - 1)];
          desiredX = wp.x;
          desiredY = wp.y;
          const distWp = Math.hypot(desiredX - body.x, desiredY - body.y);
          if (distWp < 26 && waypoints.length > 1) {
            waypointIndex = (waypointIndex + 1) % waypoints.length;
          }
        } else {
          desiredX = body.x;
          desiredY = body.y;
        }
      } else if (config.mode === "roam") {
        roamTimer -= dt;
        if (
          !roamTarget ||
          roamTimer <= 0 ||
          Math.hypot(roamTarget.x - body.x, roamTarget.y - body.y) < 34
        ) {
          roamTarget = pickRoamTarget();
          roamTimer = 2.6 + Math.random() * 2.4;
        }
        desiredX = roamTarget.x;
        desiredY = roamTarget.y;
      } else if (config.mode === "links") {
        if (linkPauseTimer > 0) {
          linkPauseTimer -= dt;
          desiredX = body.x;
          desiredY = body.y;
        } else {
          if (
            !currentLinkTarget ||
            Math.hypot(currentLinkTarget.docX - body.x, currentLinkTarget.docY - body.y) < 34
          ) {
            if (currentLinkTarget && currentLinkTarget.el) {
              visitedLinkIds.add(currentLinkTarget.el);
              activeLink = {
                text: currentLinkTarget.text,
                href: currentLinkTarget.href,
              };
              pushEvent("link", currentLinkTarget.text, currentLinkTarget.href);
            }
            linkPauseTimer = 0.65;
            const next = pickNextLinkTarget();
            desiredX = next.x;
            desiredY = next.y;
          } else {
            desiredX = currentLinkTarget.docX;
            desiredY = currentLinkTarget.docY;
          }
        }
      }

      // Motion speed scaled by user slider and reduced-motion preference
      const motionFactor = reducedMotion ? 0.45 : 1.0;
      const speedScale = clamp(config.speed, 0.25, 3.0) * motionFactor;
      const maxSpeed = 240 * speedScale;
      const stiffness = 10.2 * speedScale;
      const damping = 7.2 * Math.sqrt(speedScale);

      const dx = desiredX - body.x;
      const dy = desiredY - body.y;
      const dist = Math.hypot(dx, dy);

      // Smooth spring-damper acceleration (yay-sönümleyici hareket)
      let ax = dx * stiffness - body.vx * damping;
      let ay = dy * stiffness - body.vy * damping;

      // Gentle deadzone settle when right on cursor target
      if (dist < 10 && config.mode === "cursor") {
        ax = -body.vx * 11.5;
        ay = -body.vy * 11.5;
      }

      body.vx += ax * dt;
      body.vy += ay * dt;

      const curSpeed = Math.hypot(body.vx, body.vy);
      if (curSpeed > maxSpeed) {
        const s = maxSpeed / curSpeed;
        body.vx *= s;
        body.vy *= s;
      }

      body.x += body.vx * dt;
      body.y += body.vy * dt;

      // Smooth heading follows velocity (or target angle when nearly stationary)
      if (curSpeed > 18) {
        const moveAngle = Math.atan2(body.vy, body.vx);
        body.angle = lerpAngle(body.angle, moveAngle, clamp(dt * 7.2, 0, 1));
      } else if (dist > 28) {
        const lookAngle = Math.atan2(dy, dx);
        body.angle = lerpAngle(body.angle, lookAngle, clamp(dt * 3.2, 0, 1));
      }

      // Smooth optical eye gaze tracking in body-local space
      const lookX =
        config.mode === "links" && currentLinkTarget
          ? currentLinkTarget.docX
          : config.mode === "roam" && roamTarget
          ? roamTarget.x
          : desiredX;
      const lookY =
        config.mode === "links" && currentLinkTarget
          ? currentLinkTarget.docY
          : config.mode === "roam" && roamTarget
          ? roamTarget.y
          : desiredY;
      const gx = lookX - body.x;
      const gy = lookY - body.y;
      const gDist = Math.hypot(gx, gy);
      let targetGazeX = 0;
      let targetGazeY = 0;
      if (gDist > 8) {
        const cosA = Math.cos(-body.angle);
        const sinA = Math.sin(-body.angle);
        const localX = (gx * cosA - gy * sinA) / gDist;
        const localY = (gx * sinA + gy * cosA) / gDist;
        targetGazeX = clamp(localX, -1, 1);
        targetGazeY = clamp(localY, -1, 1);
      }
      const gazeRate = clamp(dt * 9.5, 0, 1);
      body.gazeX = lerp(body.gazeX, targetGazeX, gazeRate);
      body.gazeY = lerp(body.gazeY, targetGazeY, gazeRate);

      // Subtle vertical landing recoil spring (adım basma yaylanması)
      const recoilAcc = -body.recoilZ * 145 - body.recoilVz * 15.5;
      body.recoilVz += recoilAcc * dt;
      body.recoilZ += body.recoilVz * dt;
      body.recoilZ = clamp(body.recoilZ, -10, 6);

      // Idle breathing & eye blinking (disabled bob under reduced motion)
      if (!reducedMotion) {
        body.breathPhase += dt * (curSpeed < 14 ? 2.1 : 3.4);
      }
      body.blinkTimer -= dt;
      if (body.blinkTimer <= 0) {
        body.isBlinking = !body.isBlinking;
        body.blinkTimer = body.isBlinking ? 0.12 : 2.2 + Math.random() * 3.2;
      }
    }

    /* ----------------------------------------------------------------------
       Gait Scheduler & Velocity-Lead Foothold Scoring
       (Yürüyüş Döngüsü ve Hız Öngörülü Kelime Seçimi)
       ---------------------------------------------------------------------- */

    function getOccupiedFootholdIds(ignoreLegIndex) {
      const ids = new Set();
      for (let i = 0; i < legs.length; i += 1) {
        if (i === ignoreLegIndex) continue;
        const other = legs[i];
        const ref = other.isStepping ? other.pendingFoothold : other.foothold;
        if (ref && ref.id != null) {
          ids.add(ref.id);
        }
      }
      return ids;
    }

    function scoreFoothold(item, idealX, idealY, occupiedIds) {
      const dist = Math.hypot(item.docX - idealX, item.docY - idealY);
      let score = dist;

      // Avoid planting two legs onto the exact same word box
      if (occupiedIds.has(item.id)) {
        score += 140;
      }

      // Subtle semantic attraction to interesting DOM anchors
      if (config.mode === "links" && item.kind === "link") {
        score -= 48;
      } else if (item.kind === "link") {
        score -= 18;
      } else if (item.kind === "heading" || item.kind === "pill") {
        score -= 10;
      }

      return score;
    }

    function chooseBestFoothold(leg, idealX, idealY) {
      const searchRadius = Math.max(92, 112 * config.limbScale);
      const candidates = grid.queryNearby(idealX, idealY, searchRadius);
      if (candidates.length === 0) {
        return null;
      }

      const occupiedIds = getOccupiedFootholdIds(leg.index);
      let best = null;
      let bestScore = Infinity;

      for (let i = 0; i < candidates.length; i += 1) {
        const c = candidates[i];
        const s = scoreFoothold(c, idealX, idealY, occupiedIds);
        if (s < bestScore) {
          bestScore = s;
          best = c;
        }
      }

      return best;
    }

    function canLegStepByGait(leg, steppingLegs) {
      const maxSimultaneous =
        config.gait === "tripod"
          ? Math.max(2, Math.ceil(legs.length / 2))
          : config.gait === "ripple"
          ? Math.max(1, Math.min(3, Math.floor(legs.length / 3)))
          : 1; // wave gait moves sequentially

      if (steppingLegs.length >= maxSimultaneous) {
        return false;
      }

      if (config.gait === "tripod") {
        // Only one parity group swings at a time
        for (let i = 0; i < steppingLegs.length; i += 1) {
          if (steppingLegs[i].tripodGroup !== leg.tripodGroup) {
            return false;
          }
        }
        return true;
      }

      if (config.gait === "ripple") {
        // Adjacent legs on the same side never swing simultaneously
        for (let i = 0; i < steppingLegs.length; i += 1) {
          const other = steppingLegs[i];
          if (
            other.side === leg.side &&
            Math.abs(other.pairIndex - leg.pairIndex) <= 1
          ) {
            return false;
          }
        }
        return true;
      }

      // Wave: strictly one leg at a time (sequential sweep)
      return steppingLegs.length === 0;
    }

    function pushEvent(kind, text, href) {
      const entry = {
        kind: kind,
        text: text,
        href: href || null,
        ts: Date.now(),
      };
      recentEvents.unshift(entry);
      if (recentEvents.length > MAX_RECENT_EVENTS) {
        recentEvents.length = MAX_RECENT_EVENTS;
      }
    }

    function handleFootLand(leg) {
      stepCount += 1;
      leg.isStepping = false;
      leg.progress = 1;
      leg.footZ = 0;
      leg.footX = leg.targetX;
      leg.footY = leg.targetY;
      leg.foothold = leg.pendingFoothold || null;
      leg.cooldown = 0.04;

      // Subtle landing recoil impulse on chassis
      body.recoilVz -= reducedMotion ? 10 : 28;

      if (leg.foothold) {
        activeWord = leg.foothold.text;

        if (leg.foothold.kind === "link") {
          activeLink = {
            text: leg.foothold.text,
            href: leg.foothold.href,
          };
          if (leg.foothold.el) {
            visitedLinkIds.add(leg.foothold.el);
          }
        }

        // Canvas kinetic word-box impact pulse / chromatic glitch
        if (config.glitch && !reducedMotion) {
          impactPulses.push({
            left: leg.foothold.left,
            top: leg.foothold.top,
            w: leg.foothold.w,
            h: leg.foothold.h,
            kind: leg.foothold.kind,
            life: 1.0,
            maxLife: 0.48,
            jitterX: (Math.random() - 0.5) * 4,
            jitterY: (Math.random() - 0.5) * 2,
          });
          if (impactPulses.length > MAX_IMPACT_PULSES) {
            impactPulses.shift();
          }
        }

        // Log notable steps cleanly in event feed
        if (
          recentEvents.length === 0 ||
          recentEvents[0].text !== leg.foothold.text
        ) {
          pushEvent(leg.foothold.kind, leg.foothold.text, leg.foothold.href);
        }
      }

      // Fading catenary silk strand connecting recent footholds
      if (config.silk) {
        const curPos = { x: leg.footX, y: leg.footY };
        if (lastFootholdPos) {
          const span = Math.hypot(
            curPos.x - lastFootholdPos.x,
            curPos.y - lastFootholdPos.y
          );
          if (span > 26 && span < 260) {
            silkStrands.push({
              x1: lastFootholdPos.x,
              y1: lastFootholdPos.y,
              x2: curPos.x,
              y2: curPos.y,
              sag: clamp(span * 0.14, 5, 22),
              life: 1.0,
              maxLife: 2.8,
            });
            if (silkStrands.length > MAX_SILK_STRANDS) {
              silkStrands.shift();
            }
          }
        }
        lastFootholdPos = curPos;
      }

      // Optional subtle mechanical servo click
      if (config.sound) {
        audio.playStep(leg.sideIndex, leg.foothold ? leg.foothold.kind : "word");
      }

      // Fire user callback if supplied
      if (typeof config.onStep === "function") {
        try {
          config.onStep({
            legIndex: leg.index,
            foothold: leg.foothold,
            telemetry: getTelemetry(),
          });
        } catch (_err) {
          // Keep animation loop safe from callback errors
        }
      }
    }

    function updateLegsAndIK(dt) {
      const speedFactor = clamp(config.speed, 0.25, 3.0) * (reducedMotion ? 0.55 : 1.0);
      const baseStepThreshold = 34 * clamp(config.limbScale, 0.7, 1.5);
      const velocityLeadTime = clamp(0.14 / Math.max(0.5, speedFactor * 0.5), 0.08, 0.28);
      const elevation = getBodyElevation();

      // 1. Advance currently stepping legs
      const steppingLegs = [];
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        if (leg.cooldown > 0) leg.cooldown = Math.max(0, leg.cooldown - dt);

        if (leg.isStepping) {
          leg.progress += dt / Math.max(0.06, leg.stepDuration);
          if (leg.progress >= 1) {
            handleFootLand(leg);
          } else {
            const t = leg.progress;
            // Smoothstep horizontal glide + parabolic vertical lift
            const ease = t * t * (3 - 2 * t);
            leg.footX = lerp(leg.startX, leg.targetX, ease);
            leg.footY = lerp(leg.startY, leg.targetY, ease);
            leg.footZ = Math.sin(Math.PI * t) * config.stepHeight;
            steppingLegs.push(leg);
          }
        }
      }

      // 2. Evaluate stride error and schedule new steps using chosen gait
      const candidates = [];
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        if (leg.isStepping || leg.cooldown > 0) continue;

        const restWorld = localToWorld(leg.restLocalX, leg.restLocalY);
        const err = Math.hypot(leg.footX - restWorld.x, leg.footY - restWorld.y);
        const emergency = err > (leg.L1 + leg.L2) * 1.12;
        if (err > baseStepThreshold || emergency) {
          candidates.push({ leg: leg, restWorld: restWorld, err: err, emergency: emergency });
        }
      }

      // Prioritize most-stretched legs first
      candidates.sort(function (a, b) {
        return b.err - a.err;
      });

      for (let i = 0; i < candidates.length; i += 1) {
        const c = candidates[i];
        const leg = c.leg;
        if (!c.emergency && !canLegStepByGait(leg, steppingLegs)) {
          continue;
        }

        const idealX = c.restWorld.x + body.vx * velocityLeadTime;
        const idealY = c.restWorld.y + body.vy * velocityLeadTime;
        const picked = chooseBestFoothold(leg, idealX, idealY);

        leg.startX = leg.footX;
        leg.startY = leg.footY;
        leg.targetX = picked ? picked.docX : idealX;
        leg.targetY = picked ? picked.docY : idealY;
        leg.pendingFoothold = picked || null;
        leg.isStepping = true;
        leg.progress = 0;
        const bodySpeed = Math.hypot(body.vx, body.vy);
        leg.stepDuration = clamp(
          (0.22 - bodySpeed * 0.00035) / Math.max(0.55, speedFactor * 0.8),
          0.085,
          0.26
        );
        steppingLegs.push(leg);
      }

      // 3. Solve 2.5D analytical IK for every leg
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        const hipWorld = localToWorld(leg.hipLocalX, leg.hipLocalY);
        leg.solved = solveTwoBoneIK(
          { x: hipWorld.x, y: hipWorld.y, z: elevation },
          { x: leg.footX, y: leg.footY, z: leg.footZ },
          leg.L1,
          leg.L2
        );
      }

      // 4. Decay FX pools
      for (let i = impactPulses.length - 1; i >= 0; i -= 1) {
        impactPulses[i].life -= dt / impactPulses[i].maxLife;
        if (impactPulses[i].life <= 0) {
          impactPulses.splice(i, 1);
        }
      }
      for (let i = silkStrands.length - 1; i >= 0; i -= 1) {
        silkStrands[i].life -= dt / silkStrands[i].maxLife;
        if (silkStrands[i].life <= 0) {
          silkStrands.splice(i, 1);
        }
      }
    }

    /* ----------------------------------------------------------------------
       Canvas Renderer (2.5D Gölgeler, Örümcek Bot, İpek, Glitch ve X-Ray)
       ---------------------------------------------------------------------- */

    function toScreen(docX, docY, z, origin) {
      return {
        x: docX - origin.originX,
        y: docY - origin.originY - (z || 0) * PERSPECTIVE_Z_SCALE,
      };
    }

    function drawImpactPulses(origin) {
      if (!config.glitch || impactPulses.length === 0) return;

      for (let i = 0; i < impactPulses.length; i += 1) {
        const p = impactPulses[i];
        const alpha = clamp(p.life, 0, 1);
        const sx = p.left - origin.originX;
        const sy = p.top - origin.originY;
        const pad = (1 - alpha) * 6;

        // Chromatic RGB ghost offset flash
        if (alpha > 0.45) {
          const offset = alpha * 3.2;
          ctx.save();
          ctx.strokeStyle = hexToRgba(palette.glitchA, alpha * 0.55);
          ctx.lineWidth = 1.4;
          ctx.strokeRect(
            sx - pad + p.jitterX - offset,
            sy - pad * 0.5 + p.jitterY,
            p.w + pad * 2,
            p.h + pad
          );
          ctx.strokeStyle = hexToRgba(palette.glitchB, alpha * 0.5);
          ctx.strokeRect(
            sx - pad + p.jitterX + offset,
            sy - pad * 0.5 + p.jitterY,
            p.w + pad * 2,
            p.h + pad
          );
          ctx.restore();
        }

        // Crisp kinetic press highlight
        ctx.save();
        ctx.fillStyle = hexToRgba(
          p.kind === "link" ? palette.primary : palette.secondary,
          alpha * 0.16
        );
        ctx.strokeStyle = hexToRgba(palette.primary, alpha * 0.85);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect
          ? ctx.roundRect(sx - 2, sy - 1, p.w + 4, p.h + 2, 4)
          : ctx.rect(sx - 2, sy - 1, p.w + 4, p.h + 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawSilkStrands(origin) {
      if (!config.silk || silkStrands.length === 0) return;

      ctx.save();
      ctx.lineWidth = 1.05;
      for (let i = 0; i < silkStrands.length; i += 1) {
        const s = silkStrands[i];
        const a = clamp(s.life, 0, 1);
        const p1 = toScreen(s.x1, s.y1, 1, origin);
        const p2 = toScreen(s.x2, s.y2, 1, origin);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5 + s.sag;

        ctx.strokeStyle = hexToRgba(palette.silk, a * 0.42);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawWaypoints(origin) {
      if (config.mode !== "waypoint" || waypoints.length === 0) return;

      ctx.save();
      // Dashed path connecting queued waypoints
      ctx.strokeStyle = hexToRgba(palette.primary, 0.45);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      for (let i = 0; i < waypoints.length; i += 1) {
        const p = toScreen(waypoints[i].x, waypoints[i].y, 0, origin);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < waypoints.length; i += 1) {
        const p = toScreen(waypoints[i].x, waypoints[i].y, 0, origin);
        const isNext = i === waypointIndex;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isNext ? 8 : 6, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(palette.primary, isNext ? 0.28 : 0.14);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(palette.primary, isNext ? 0.95 : 0.6);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = palette.isLight ? "#0f172a" : "#f8fafc";
        ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), p.x, p.y + 0.5);
      }
      ctx.restore();
    }

    function drawXRayUnderlay(origin) {
      const queryRadius = Math.max(150, 185 * config.limbScale);
      const nearby = grid.queryNearby(body.x, body.y, queryRadius);
      const bodyScreen = toScreen(body.x, body.y, 0, origin);

      ctx.save();

      // 1. Spatial query radius ring (uzamsal arama yarıçapı)
      ctx.strokeStyle = hexToRgba(palette.xrayBox, 0.35);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(bodyScreen.x, bodyScreen.y, queryRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Nearby indexed DOM word/link bounding boxes
      ctx.lineWidth = 1;
      for (let i = 0; i < nearby.length; i += 1) {
        const it = nearby[i];
        const sx = it.left - origin.originX;
        const sy = it.top - origin.originY;
        const boxColor =
          it.kind === "link"
            ? palette.xrayLink
            : it.kind === "heading"
            ? palette.xrayHeading
            : palette.xrayBox;
        ctx.strokeStyle = hexToRgba(boxColor, it.kind === "link" ? 0.62 : 0.28);
        ctx.fillStyle = hexToRgba(boxColor, it.kind === "link" ? 0.08 : 0.025);
        ctx.fillRect(sx, sy, it.w, it.h);
        ctx.strokeRect(sx, sy, it.w, it.h);
      }

      // 3. Translucent support polygon connecting planted feet (destek çokgeni)
      const planted = [];
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        if (!leg.isStepping && leg.solved) {
          planted.push(toScreen(leg.footX, leg.footY, 0, origin));
        }
      }
      if (planted.length >= 3) {
        const cx =
          planted.reduce(function (sum, p) {
            return sum + p.x;
          }, 0) / planted.length;
        const cy =
          planted.reduce(function (sum, p) {
            return sum + p.y;
          }, 0) / planted.length;
        planted.sort(function (a, b) {
          return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx);
        });

        ctx.beginPath();
        ctx.moveTo(planted[0].x, planted[0].y);
        for (let i = 1; i < planted.length; i += 1) {
          ctx.lineTo(planted[i].x, planted[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = hexToRgba(palette.primary, 0.11);
        ctx.strokeStyle = hexToRgba(palette.primary, 0.52);
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 4]);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 4. Ideal rest target markers & step-trigger vectors
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        const restWorld = localToWorld(leg.restLocalX, leg.restLocalY);
        const rp = toScreen(restWorld.x, restWorld.y, 0, origin);
        const fp = toScreen(leg.footX, leg.footY, 0, origin);

        ctx.strokeStyle = hexToRgba(palette.secondary, 0.45);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(fp.x, fp.y);
        ctx.lineTo(rp.x, rp.y);
        ctx.stroke();

        // Crosshair at ideal rest position
        ctx.beginPath();
        ctx.moveTo(rp.x - 4, rp.y);
        ctx.lineTo(rp.x + 4, rp.y);
        ctx.moveTo(rp.x, rp.y - 4);
        ctx.lineTo(rp.x, rp.y + 4);
        ctx.stroke();
      }

      ctx.restore();
    }

    /**
     * Draw a smooth tapered mechanical limb capsule from (x1,y1,r1) to (x2,y2,r2).
     */
    function traceTaperedSegment(x1, y1, r1, x2, y2, r2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 0.001) {
        ctx.beginPath();
        ctx.arc(x1, y1, Math.max(r1, r2), 0, Math.PI * 2);
        return;
      }
      const angle = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.arc(x1, y1, r1, angle + Math.PI * 0.5, angle - Math.PI * 0.5, false);
      ctx.arc(x2, y2, r2, angle - Math.PI * 0.5, angle + Math.PI * 0.5, false);
      ctx.closePath();
    }

    function drawShadows(origin) {
      const elevation = Math.max(6, getBodyElevation());
      const scale = clamp(config.limbScale, 0.65, 1.6);
      const elevRatio = clamp(elevation / 44, 0.15, 1.25);

      ctx.save();
      // Chassis ground shadow dynamically scaled by hover elevation (z)
      const shadowOffsetX = 2 + elevation * 0.22;
      const shadowOffsetY = 4 + elevation * 0.34;
      const shadowCenter = toScreen(
        body.x + shadowOffsetX,
        body.y + shadowOffsetY,
        0,
        origin
      );
      const shadowAlpha = (palette.isLight ? 0.2 : 0.42) * (1.05 - elevRatio * 0.32);

      ctx.save();
      ctx.translate(shadowCenter.x, shadowCenter.y);
      ctx.rotate(body.angle);
      ctx.fillStyle = hexToRgba("#020617", clamp(shadowAlpha, 0.1, 0.48));
      ctx.beginPath();
      ctx.ellipse(
        -5.5 * scale,
        0,
        (23 + elevation * 0.38) * scale,
        (13.5 + elevation * 0.22) * scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Elevation-scaled leg shadows + lifting claw contact dots at z = 0
      const baseLegAlpha = palette.isLight ? 0.16 : 0.3;
      ctx.lineCap = "round";
      for (let i = 0; i < legs.length; i += 1) {
        const leg = legs[i];
        const s = leg.solved;
        if (!s) continue;

        const footLiftRatio = clamp(s.foot.z / Math.max(12, config.stepHeight), 0, 1);
        const avgZ = (s.hip.z + s.knee.z + s.foot.z) / 3;
        const heightFade = clamp(1 - avgZ / 95, 0.35, 1);

        const hp = toScreen(s.hip.x + s.hip.z * 0.12, s.hip.y + s.hip.z * 0.18, 0, origin);
        const kp = toScreen(s.knee.x + s.knee.z * 0.12, s.knee.y + s.knee.z * 0.18, 0, origin);
        const fp = toScreen(s.foot.x + s.foot.z * 0.12, s.foot.y + s.foot.z * 0.18, 0, origin);

        // Femur ground shadow
        ctx.strokeStyle = hexToRgba("#020617", baseLegAlpha * heightFade);
        ctx.lineWidth = (2.8 + elevation * 0.04) * scale;
        ctx.beginPath();
        ctx.moveTo(hp.x, hp.y);
        ctx.lineTo(kp.x, kp.y);
        ctx.stroke();

        // Tibia ground shadow (softens as foot lifts during swing)
        ctx.strokeStyle = hexToRgba(
          "#020617",
          baseLegAlpha * heightFade * (1 - footLiftRatio * 0.4)
        );
        ctx.lineWidth = (2.0 + footLiftRatio * 1.4) * scale;
        ctx.beginPath();
        ctx.moveTo(kp.x, kp.y);
        ctx.lineTo(fp.x, fp.y);
        ctx.stroke();

        // Claw ground contact shadow ellipse (sharp when planted, softer when lifted)
        const clawShadowR = (2.6 + footLiftRatio * 2.8) * scale;
        ctx.fillStyle = hexToRgba(
          "#020617",
          (palette.isLight ? 0.2 : 0.36) * (1 - footLiftRatio * 0.58)
        );
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, clawShadowR * 1.2, clawShadowR * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawLegs(origin) {
      const scale = clamp(config.limbScale, 0.65, 1.6);

      // Depth-sort legs by hip Y so overlapping limbs layer naturally
      const ordered = legs.slice().sort(function (a, b) {
        return (a.solved ? a.solved.hip.y : 0) - (b.solved ? b.solved.hip.y : 0);
      });

      for (let i = 0; i < ordered.length; i += 1) {
        const leg = ordered[i];
        const s = leg.solved;
        if (!s) continue;

        const hp = toScreen(s.hip.x, s.hip.y, s.hip.z, origin);
        const kp = toScreen(s.knee.x, s.knee.y, s.knee.z, origin);
        const fp = toScreen(s.foot.x, s.foot.y, s.foot.z, origin);

        // Contact ring on DOM word box when planted
        if (!leg.isStepping) {
          ctx.save();
          ctx.strokeStyle = hexToRgba(palette.primary, 0.52);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, 4.4 * Math.min(1.2, scale), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();

        if (config.xray) {
          // Faint silhouette under crisp X-Ray bone vectors
          traceTaperedSegment(hp.x, hp.y, 3.0 * scale, kp.x, kp.y, 2.0 * scale);
          ctx.fillStyle = hexToRgba(palette.secondary, 0.14);
          ctx.fill();

          traceTaperedSegment(kp.x, kp.y, 1.9 * scale, fp.x, fp.y, 0.8 * scale);
          ctx.fillStyle = hexToRgba(palette.primary, 0.14);
          ctx.fill();

          ctx.lineCap = "round";
          ctx.strokeStyle = hexToRgba(palette.secondary, 0.95);
          ctx.lineWidth = 2.2 * scale;
          ctx.beginPath();
          ctx.moveTo(hp.x, hp.y);
          ctx.lineTo(kp.x, kp.y);
          ctx.stroke();

          ctx.strokeStyle = hexToRgba(palette.primary, 0.95);
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(kp.x, kp.y);
          ctx.lineTo(fp.x, fp.y);
          ctx.stroke();
        } else {
          // 1. Coxa / hip pivot socket ring
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, 3.6 * scale, 0, Math.PI * 2);
          ctx.fillStyle = palette.bodyFill;
          ctx.fill();
          ctx.strokeStyle = hexToRgba(palette.legInner, 0.85);
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // 2. Tapered armored femur (L1: thicker coxa → narrower knee)
          traceTaperedSegment(hp.x, hp.y, 3.8 * scale, kp.x, kp.y, 2.5 * scale);
          ctx.fillStyle = palette.legOuter;
          ctx.fill();
          ctx.strokeStyle = hexToRgba(palette.primary, 0.35);
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Specular ridge along femur upper edge
          const fdx = kp.x - hp.x;
          const fdy = kp.y - hp.y;
          const flen = Math.max(1, Math.hypot(fdx, fdy));
          const fnx = -fdy / flen;
          const fny = fdx / flen;
          ctx.strokeStyle = hexToRgba(palette.legInner, 0.72);
          ctx.lineWidth = 1.1 * scale;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(hp.x + fnx * 0.9 * scale, hp.y + fny * 0.9 * scale);
          ctx.lineTo(kp.x + fnx * 0.6 * scale, kp.y + fny * 0.6 * scale);
          ctx.stroke();

          // 3. Tapered slender tibia (L2: knee → sharp claw tip)
          traceTaperedSegment(kp.x, kp.y, 2.4 * scale, fp.x, fp.y, 0.85 * scale);
          ctx.fillStyle = palette.legOuter;
          ctx.fill();
          ctx.strokeStyle = hexToRgba(palette.primary, 0.68);
          ctx.lineWidth = 0.95;
          ctx.stroke();
        }

        // 4. Articulated knee servo cap + center pin (diz eklemi)
        const kneeR = (config.xray ? 4.3 : 4.0) * scale;
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, kneeR, 0, Math.PI * 2);
        ctx.fillStyle = palette.bodyFill;
        ctx.fill();
        ctx.strokeStyle = leg.isStepping ? palette.secondary : palette.primary;
        ctx.lineWidth = 1.45;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 1.3 * scale, 0, Math.PI * 2);
        ctx.fillStyle = leg.isStepping ? palette.secondary : palette.primary;
        ctx.fill();

        // 5. Sharp triangular tarsus claw tip pointing into foothold
        const tAngle = Math.atan2(fp.y - kp.y, fp.x - kp.x);
        const clawLen = 4.2 * scale;
        const clawW = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(fp.x + Math.cos(tAngle) * clawLen * 0.45, fp.y + Math.sin(tAngle) * clawLen * 0.45);
        ctx.lineTo(
          fp.x - Math.cos(tAngle) * clawLen + Math.sin(tAngle) * clawW,
          fp.y - Math.sin(tAngle) * clawLen - Math.cos(tAngle) * clawW
        );
        ctx.lineTo(
          fp.x - Math.cos(tAngle) * clawLen - Math.sin(tAngle) * clawW,
          fp.y - Math.sin(tAngle) * clawLen + Math.cos(tAngle) * clawW
        );
        ctx.closePath();
        ctx.fillStyle = leg.isStepping ? palette.secondary : palette.primary;
        ctx.fill();

        // Live X-Ray joint angles θ₁ / θ₂ at knee
        if (config.xray) {
          const text = "θ₁ " + s.theta1Deg.toFixed(0) + "° · θ₂ " + s.theta2Deg.toFixed(0) + "°";
          ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
          const tw = ctx.measureText(text).width + 6;
          const lx = kp.x + (leg.sideSign > 0 ? 7 : -tw - 7);
          const ly = kp.y - 11;
          ctx.fillStyle = palette.labelBg;
          ctx.fillRect(lx, ly, tw, 13);
          ctx.strokeStyle = hexToRgba(palette.primary, 0.45);
          ctx.lineWidth = 0.8;
          ctx.strokeRect(lx, ly, tw, 13);
          ctx.fillStyle = palette.labelText;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(text, lx + 3, ly + 6.5);
        }

        ctx.restore();
      }
    }

    function drawChassis(origin) {
      const elevation = getBodyElevation();
      const scale = clamp(config.limbScale, 0.65, 1.6);
      const center = toScreen(body.x, body.y, elevation, origin);

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(body.angle);

      // Articulated front pedipalps (ön duyargalar)
      const twitch = Math.sin(body.breathPhase * 2.1) * 0.08;
      ctx.strokeStyle = palette.bodyStroke;
      ctx.lineWidth = 2 * scale;
      ctx.lineCap = "round";
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(15 * scale, side * 5 * scale);
        ctx.quadraticCurveTo(
          23 * scale,
          side * (9 + twitch * 12) * scale,
          26 * scale,
          side * 4 * scale
        );
        ctx.stroke();
      }

      // Rear segmented abdomen (arka gövde)
      ctx.fillStyle = palette.bodyFill;
      ctx.strokeStyle = palette.bodyStroke;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-18 * scale, 0, 14 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Abdomen core LED & ribs
      ctx.strokeStyle = hexToRgba(palette.primary, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-22 * scale, -7 * scale);
      ctx.lineTo(-22 * scale, 7 * scale);
      ctx.moveTo(-15 * scale, -9 * scale);
      ctx.lineTo(-15 * scale, 9 * scale);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-18 * scale, 0, 3.2 * scale, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(palette.primary, 0.88);
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = config.xray ? 12 : 8;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Forward cephalothorax carapace (ön zırhlı gövde)
      ctx.fillStyle = palette.bodyFill;
      ctx.strokeStyle = palette.bodyStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(2 * scale, 0, 16 * scale, 12.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner metallic ridge line
      ctx.strokeStyle = hexToRgba(palette.secondary, 0.48);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(1 * scale, 0, 9.5 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Twin tracking optical sensor eyes (hedefi takip eden optik gözler)
      const eyeSocketH = body.isBlinking ? 0.9 * scale : 2.9 * scale;
      const eyeSocketW = 2.9 * scale;
      const pupilShiftX = body.gazeX * 1.15 * scale;
      const pupilShiftY = body.gazeY * 1.15 * scale;

      for (let side = -1; side <= 1; side += 2) {
        const ex = 11.4 * scale;
        const ey = side * 4.3 * scale;

        // Dark socket bezel
        ctx.fillStyle = palette.isLight ? "rgba(15, 23, 42, 0.9)" : "#020617";
        ctx.beginPath();
        ctx.ellipse(ex, ey, eyeSocketW * 1.18, Math.max(1.2 * scale, eyeSocketH * 1.18), 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing iris tracking target
        ctx.fillStyle = palette.eye;
        ctx.shadowColor = palette.eye;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(
          ex + pupilShiftX * 0.55,
          ey + pupilShiftY * 0.55,
          eyeSocketW * 0.86,
          eyeSocketH * 0.86,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        // Tiny bright specular catchlight / pupil when open
        if (!body.isBlinking) {
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(
            ex + pupilShiftX + 0.55 * scale,
            ey + pupilShiftY - 0.35 * scale,
            0.9 * scale,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      // Secondary corner optics tracking subtly
      ctx.fillStyle = palette.secondary;
      ctx.beginPath();
      ctx.arc(9.8 * scale + pupilShiftX * 0.3, -8.0 * scale + pupilShiftY * 0.25, 1.3 * scale, 0, Math.PI * 2);
      ctx.arc(9.8 * scale + pupilShiftX * 0.3, 8.0 * scale + pupilShiftY * 0.25, 1.3 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Tiny chassis debug marker when X-Ray is enabled
      if (config.xray) {
        ctx.save();
        ctx.fillStyle = palette.labelBg;
        ctx.strokeStyle = hexToRgba(palette.primary, 0.6);
        ctx.lineWidth = 1;
        const badge =
          config.gait.toUpperCase() +
          " · " +
          legs.length +
          "L · " +
          grid.items.length +
          " nodes";
        ctx.font = "600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
        const bw = ctx.measureText(badge).width + 10;
        const bx = center.x - bw / 2;
        const by = center.y - 36 * scale;
        ctx.fillRect(bx, by, bw, 16);
        ctx.strokeRect(bx, by, bw, 16);
        ctx.fillStyle = palette.labelText;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badge, center.x, by + 8);
        ctx.restore();
      }
    }

    function render() {
      if (!ctx) return;
      syncCanvasSize();
      ctx.clearRect(0, 0, viewW, viewH);

      const origin = getCanvasOriginInDoc();
      drawImpactPulses(origin);
      drawSilkStrands(origin);
      if (config.xray) {
        drawXRayUnderlay(origin);
      }
      drawWaypoints(origin);
      drawShadows(origin);
      drawLegs(origin);
      drawChassis(origin);
    }

    /* ----------------------------------------------------------------------
       Main rAF Loop & Event Handlers
       ---------------------------------------------------------------------- */

    function tick(now) {
      if (!running || destroyed) return;
      if (!lastFrameTime) lastFrameTime = now;
      const rawDt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const dt = Math.min(rawDt, 0.05); // Clamp dt to prevent tab-switch jumps

      updateChassisPhysics(dt);
      updateLegsAndIK(dt);
      render();

      rafId = window.requestAnimationFrame(tick);
    }

    function onPointerMove(e) {
      if (config.mode !== "cursor") return;
      const px = e.clientX;
      const py = e.clientY;
      target.x = (window.scrollX || 0) + px;
      target.y = (window.scrollY || 0) + py;
      target.hasPointer = true;
    }

    function onTouchMove(e) {
      if (config.mode !== "cursor" || !e.touches || !e.touches[0]) return;
      target.x = (window.scrollX || 0) + e.touches[0].clientX;
      target.y = (window.scrollY || 0) + e.touches[0].clientY;
      target.hasPointer = true;
    }

    function onResize() {
      syncCanvasSize();
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (!destroyed) reindex();
      }, 180);
    }

    function onScroll() {
      if (!running && !destroyed) {
        render();
      }
    }

    function observeThemeChanges() {
      if (!window.MutationObserver) return;
      themeObserver = new MutationObserver(function () {
        palette = detectPalette();
        if (overlayHud) {
          applyHudPalette(overlayHud, palette);
        }
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-mode", "data-theme", "class"],
      });
      if (document.body) {
        themeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: ["data-mode", "data-theme", "class"],
        });
      }
    }

    /* ----------------------------------------------------------------------
       Public Controller Methods (Dışa Açık Kontrolcü Arayüzü)
       ---------------------------------------------------------------------- */

    function start() {
      if (destroyed) return;
      if (running) return;
      palette = detectPalette();
      reducedMotion = prefersReducedMotion();
      syncCanvasSize();
      if (grid.items.length === 0) {
        reindex();
      } else if (legs.length === 0) {
        buildLegs();
      }

      running = true;
      lastFrameTime = 0;

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });

      if (!themeObserver) {
        observeThemeChanges();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    }

    function destroy() {
      stop();
      destroyed = true;
      window.clearTimeout(resizeTimer);
      if (themeObserver) {
        themeObserver.disconnect();
        themeObserver = null;
      }
      audio.dispose();
      grid.clear();
      legs.length = 0;
      if (ctx) {
        ctx.clearRect(0, 0, viewW, viewH);
      }
      if (ownCanvas && canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }

    function setConfig(partial) {
      if (!partial || typeof partial !== "object") return;
      const prevLegCount = config.legCount;
      const prevLimbScale = config.limbScale;
      const prevTerrainRoot = config.terrainRoot;

      Object.assign(config, partial);

      if (partial.legCount !== undefined) {
        config.legCount = VALID_LEG_COUNTS.includes(Number(partial.legCount))
          ? Number(partial.legCount)
          : prevLegCount;
      }
      if (partial.gait !== undefined && !VALID_GAITS.includes(partial.gait)) {
        config.gait = "tripod";
      }
      if (partial.mode !== undefined) {
        config.mode = VALID_MODES.includes(partial.mode) ? partial.mode : "cursor";
        if (config.mode === "roam") {
          roamTarget = pickRoamTarget();
          roamTimer = 2.5;
        } else if (config.mode === "links") {
          currentLinkTarget = null;
          linkPauseTimer = 0;
          pickNextLinkTarget();
        }
      }
      if (partial.sound !== undefined) {
        audio.setEnabled(config.sound);
      }
      if (partial.terrainRoot !== undefined && partial.terrainRoot !== prevTerrainRoot) {
        reindex();
      }
      if (config.legCount !== prevLegCount) {
        buildLegs();
      } else if (config.limbScale !== prevLimbScale) {
        updateLegGeometryScale();
      }
      if (!running && !destroyed) {
        render();
      }
    }

    function getConfig() {
      return { ...config };
    }

    function setTarget(docX, docY) {
      if (Number.isFinite(docX) && Number.isFinite(docY)) {
        target.x = docX;
        target.y = docY;
        target.hasPointer = true;
      }
    }

    function addWaypoint(docX, docY) {
      if (Number.isFinite(docX) && Number.isFinite(docY)) {
        waypoints.push({ x: docX, y: docY });
      }
    }

    function clearWaypoints() {
      waypoints.length = 0;
      waypointIndex = 0;
    }

    function getTelemetry() {
      let swingingCount = 0;
      const legData = legs.map(function (leg) {
        if (leg.isStepping) swingingCount += 1;
        const s = leg.solved;
        return {
          index: leg.index,
          side: leg.side,
          isStepping: leg.isStepping,
          progress: Math.round(leg.progress * 100) / 100,
          theta1Deg: s ? s.theta1Deg : 0,
          theta2Deg: s ? s.theta2Deg : 0,
          hip: s ? s.hip : { x: body.x, y: body.y, z: config.bodyElevation },
          knee: s ? s.knee : { x: body.x, y: body.y, z: config.bodyElevation },
          foot: s ? s.foot : { x: leg.footX, y: leg.footY, z: leg.footZ },
          foothold: leg.foothold
            ? {
                text: leg.foothold.text,
                kind: leg.foothold.kind,
                href: leg.foothold.href,
                docX: leg.foothold.docX,
                docY: leg.foothold.docY,
              }
            : null,
        };
      });

      return {
        x: Math.round(body.x),
        y: Math.round(body.y),
        vx: Math.round(body.vx * 10) / 10,
        vy: Math.round(body.vy * 10) / 10,
        angle: Math.round(((body.angle * 180) / Math.PI) * 10) / 10,
        mode: config.mode,
        legCount: config.legCount,
        gait: config.gait,
        footholdCount: grid.items.length,
        stepCount: stepCount,
        visitedLinksCount: visitedLinkIds.size,
        activeWord: activeWord,
        activeLink: activeLink,
        swingingCount: swingingCount,
        legs: legData,
        recentEvents: recentEvents.slice(0, 12),
      };
    }

    // Perform initial index so footholdCount is immediately populated
    reindex();

    return {
      start: start,
      stop: stop,
      destroy: destroy,
      isRunning: function () {
        return running && !destroyed;
      },
      setConfig: setConfig,
      getConfig: getConfig,
      reindex: reindex,
      syncToViewport: syncToViewport,
      setTarget: setTarget,
      addWaypoint: addWaypoint,
      clearWaypoints: clearWaypoints,
      getTelemetry: getTelemetry,
      findNearestFoothold: function (docX, docY, maxRadius, preferredKind) {
        return grid.findNearestFoothold(docX, docY, maxRadius, preferredKind);
      },
      queryNearby: function (docX, docY, radius) {
        return grid.queryNearby(docX, docY, radius);
      },
    };
  }

  /* ------------------------------------------------------------------------
     Portfolio Overlay Singleton & Mini-HUD
     (Portföy Üzerinde Tekil Örümcek Katmanı ve Mini Kontrol Paneli)
     ------------------------------------------------------------------------ */

  let overlayController = null;
  let overlayHud = null;

  function applyHudPalette(hudEl, pal) {
    if (!hudEl || !pal) return;
    hudEl.style.setProperty("--dc-accent", pal.primary);
    hudEl.classList.toggle("dc-hud-light", Boolean(pal.isLight));
  }

  /**
   * Swap a button's visible label WITHOUT destroying nested children such as a
   * `<kbd>Alt+C</kbd>` shortcut badge (iç içe elemanları bozmadan etiketi değiştir).
   */
  function setButtonLabel(btn, label) {
    const labelSpan = btn.querySelector(".ws-crawler-label");
    if (labelSpan) {
      labelSpan.textContent = label;
      return;
    }
    if (btn.children.length === 0) {
      btn.textContent = label;
      return;
    }
    // Has element children: rewrite the first non-empty text node only
    for (let i = 0; i < btn.childNodes.length; i += 1) {
      const node = btn.childNodes[i];
      if (node.nodeType === 3 && node.nodeValue.trim()) {
        node.nodeValue = label + " ";
        return;
      }
    }
    btn.insertBefore(document.createTextNode(label + " "), btn.firstChild);
  }

  function syncReleaseButtons(active) {
    const buttons = document.querySelectorAll("[data-release-crawler]");
    for (let i = 0; i < buttons.length; i += 1) {
      const btn = buttons[i];
      // Remember the author's original label only when it is plain text
      if (!btn.dataset.dcOriginalLabel && btn.children.length === 0) {
        btn.dataset.dcOriginalLabel = btn.textContent.trim();
      }
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("is-crawler-active", Boolean(active));

      const nextLabel = active
        ? btn.getAttribute("data-active-label")
        : btn.getAttribute("data-idle-label") || btn.dataset.dcOriginalLabel;
      if (nextLabel) {
        setButtonLabel(btn, nextLabel);
      }
    }
  }

  function dispatchStateEvent(active) {
    try {
      window.dispatchEvent(
        new CustomEvent("domcrawler:state", { detail: { active: Boolean(active) } })
      );
    } catch (_err) {
      // Ignore legacy dispatch edge cases
    }
  }

  function buildMiniHud(controller) {
    const hud = document.createElement("aside");
    hud.className = "dc-hud";
    hud.setAttribute("aria-label", "DOMCrawler Overlay Controls");
    applyHudPalette(hud, detectPalette());

    const badge = document.createElement("span");
    badge.className = "dc-hud-badge";
    const dot = document.createElement("span");
    dot.className = "dc-hud-dot";
    dot.setAttribute("aria-hidden", "true");
    const badgeText = document.createElement("span");
    badgeText.textContent = "DOMCrawler";
    badge.appendChild(dot);
    badge.appendChild(badgeText);
    hud.appendChild(badge);

    const sep1 = document.createElement("span");
    sep1.className = "dc-hud-sep";
    sep1.setAttribute("aria-hidden", "true");
    hud.appendChild(sep1);

    const modes = [
      { id: "cursor", label: "Cursor" },
      { id: "roam", label: "Roam" },
      { id: "links", label: "Links" },
    ];
    const modeButtons = [];

    function updateHudActiveStates() {
      const cfg = controller.getConfig();
      for (let i = 0; i < modeButtons.length; i += 1) {
        const entry = modeButtons[i];
        const isOn = cfg.mode === entry.id;
        entry.el.classList.toggle("is-active", isOn);
        entry.el.setAttribute("aria-pressed", isOn ? "true" : "false");
      }
      xrayBtn.classList.toggle("is-active", Boolean(cfg.xray));
      xrayBtn.setAttribute("aria-pressed", cfg.xray ? "true" : "false");
    }

    modes.forEach(function (m) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dc-hud-btn";
      btn.textContent = m.label;
      btn.addEventListener("click", function () {
        controller.setConfig({ mode: m.id });
        updateHudActiveStates();
      });
      modeButtons.push({ id: m.id, el: btn });
      hud.appendChild(btn);
    });

    const xrayBtn = document.createElement("button");
    xrayBtn.type = "button";
    xrayBtn.className = "dc-hud-btn";
    xrayBtn.textContent = "X-Ray";
    xrayBtn.addEventListener("click", function () {
      const next = !controller.getConfig().xray;
      controller.setConfig({ xray: next });
      updateHudActiveStates();
    });
    hud.appendChild(xrayBtn);

    const sep2 = document.createElement("span");
    sep2.className = "dc-hud-sep";
    sep2.setAttribute("aria-hidden", "true");
    hud.appendChild(sep2);

    const labLink = document.createElement("a");
    labLink.className = "dc-hud-link";
    labLink.href = ROOT_URL + "projects/dom-crawler/index.html";
    labLink.textContent = "Full Lab →";
    hud.appendChild(labLink);

    const dockBtn = document.createElement("button");
    dockBtn.type = "button";
    dockBtn.className = "dc-hud-btn dc-hud-dock";
    dockBtn.textContent = "Dock ✕";
    dockBtn.setAttribute("aria-label", "Dock and remove DOMCrawler overlay");
    dockBtn.addEventListener("click", function () {
      dockOverlay();
    });
    hud.appendChild(dockBtn);

    updateHudActiveStates();
    return hud;
  }

  function releaseOverlay(options) {
    if (overlayController) {
      syncReleaseButtons(true);
      dispatchStateEvent(true);
      return overlayController;
    }

    const opts = options && typeof options === "object" ? options : {};
    overlayController = createCrawler({
      overlayMode: true,
      terrainRoot: opts.terrainRoot || document.querySelector("main") || document.body,
      legCount: opts.legCount || 8,
      gait: opts.gait || "tripod",
      mode: opts.mode || "cursor",
      speed: opts.speed || 1.0,
      stepHeight: opts.stepHeight || 28,
      limbScale: opts.limbScale || 1.0,
      bodyElevation: opts.bodyElevation || 24,
      xray: Boolean(opts.xray),
      silk: opts.silk !== false,
      glitch: opts.glitch !== false,
      sound: Boolean(opts.sound),
    });

    overlayHud = buildMiniHud(overlayController);
    document.body.appendChild(overlayHud);
    overlayController.start();

    syncReleaseButtons(true);
    dispatchStateEvent(true);
    return overlayController;
  }

  function dockOverlay() {
    if (overlayController) {
      overlayController.destroy();
      overlayController = null;
    }
    if (overlayHud && overlayHud.parentNode) {
      overlayHud.parentNode.removeChild(overlayHud);
    }
    overlayHud = null;
    syncReleaseButtons(false);
    dispatchStateEvent(false);
  }

  function toggleOverlay(options) {
    if (overlayController) {
      dockOverlay();
      return false;
    }
    releaseOverlay(options);
    return true;
  }

  function isOverlayActive() {
    return Boolean(overlayController);
  }

  function syncOverlayToViewport() {
    if (!overlayController || typeof overlayController.syncToViewport !== "function") {
      return 0;
    }
    return overlayController.syncToViewport();
  }

  // Expose public API cleanly on window.DOMCrawler
  global.DOMCrawler = {
    __version: "1.0.0",
    create: createCrawler,
    releaseOverlay: releaseOverlay,
    dockOverlay: dockOverlay,
    toggleOverlay: toggleOverlay,
    isOverlayActive: isOverlayActive,
    syncOverlayToViewport: syncOverlayToViewport,
    detectPalette: detectPalette,
    solveTwoBoneIK: solveTwoBoneIK,
  };
})(window);
