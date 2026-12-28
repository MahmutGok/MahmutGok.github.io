/**
 * PacketPulse — High-DPI Canvas 2D Renderers (Zero-Dependency)
 * Warm Matte Dark network & cryptography visualizations:
 *   1. drawTopologyCanvas(canvas, snapshot, opts?)
 *   2. drawAvalancheMatrix(canvas, compareResult, opts?)
 *   3. drawDiffieHellmanCanvas(canvas, dhState, opts?)
 *
 * Exposes: window.PacketVisuals
 */
(function (global) {
  "use strict";

  // ==========================================================================
  // Design Tokens — Warm Matte Dark Palette
  // ==========================================================================
  var COLORS = Object.freeze({
    bg: "#0c0b0a",
    surface: "#141210",
    surfaceAlt: "#1a1714",
    slate: "#26221e",
    border: "rgba(244, 239, 232, 0.12)",
    borderStrong: "rgba(244, 239, 232, 0.24)",
    gridDot: "rgba(244, 239, 232, 0.045)",
    text: "#f4efe8",
    muted: "#a39a8e",
    dim: "#6f675d",
    copper: "#e08e45",
    copperGlow: "rgba(224, 142, 69, 0.35)",
    copperSoft: "rgba(224, 142, 69, 0.16)",
    cyan: "#38bdf8",
    cyanGlow: "rgba(56, 189, 248, 0.35)",
    cyanSoft: "rgba(56, 189, 248, 0.15)",
    emerald: "#34d399",
    emeraldGlow: "rgba(52, 211, 153, 0.34)",
    emeraldSoft: "rgba(52, 211, 153, 0.14)",
    crimson: "#f43f5e",
    crimsonGlow: "rgba(244, 63, 94, 0.38)",
    crimsonSoft: "rgba(244, 63, 94, 0.14)",
    amber: "#f59e0b",
    amberGlow: "rgba(245, 158, 11, 0.32)",
    amberSoft: "rgba(245, 158, 11, 0.14)"
  });

  var FONTS = Object.freeze({
    display: '"Space Grotesk", "IBM Plex Sans", system-ui, -apple-system, sans-serif',
    sans: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  });

  var DEFAULT_NODES = [
    { id: "client", label: "CLIENT", ip: "198.51.100.14", role: "Endpoint" },
    { id: "firewall", label: "FIREWALL", ip: "10.0.4.1", role: "Packet Filter" },
    { id: "router", label: "ROUTER", ip: "10.0.4.254", role: "L3 Gateway" },
    { id: "server", label: "SERVER", ip: "10.0.4.80", role: "HTTPS :443" }
  ];

  // Per-canvas state for firewall drop ring burst transitions
  var canvasAnimState = typeof WeakMap === "function" ? new WeakMap() : null;

  // ==========================================================================
  // Utility & Canvas Helpers
  // ==========================================================================
  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function isFiniteNum(val) {
    return typeof val === "number" && isFinite(val);
  }

  function fontStr(weight, sizePx, family) {
    return (weight ? weight + " " : "") + sizePx + "px " + (family || FONTS.mono);
  }

  function setupCanvas(canvas, defaultHeight) {
    if (!canvas || typeof canvas.getContext !== "function") return null;
    var rect = typeof canvas.getBoundingClientRect === "function"
      ? canvas.getBoundingClientRect()
      : { width: 0, height: 0 };

    var prevLogicalW = canvas.dataset ? Number(canvas.dataset.ppLogicalW) : 0;
    var prevLogicalH = canvas.dataset ? Number(canvas.dataset.ppLogicalH) : 0;

    var rawW = canvas.clientWidth || rect.width || prevLogicalW || canvas.width || 600;
    var rawH = canvas.clientHeight || rect.height || prevLogicalH || canvas.height || (defaultHeight || 300);

    var width = Math.max(200, Math.round(rawW));
    var height = Math.max(160, Math.round(rawH));

    if (canvas.dataset) {
      canvas.dataset.ppLogicalW = String(width);
      canvas.dataset.ppLogicalH = String(height);
    }

    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var targetW = Math.round(width * dpr);
    var targetH = Math.round(height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    var ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = "middle";
    return { ctx: ctx, width: width, height: height, dpr: dpr };
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth) {
    var str = String(text == null ? "" : text);
    if (!maxWidth || maxWidth <= 0) return "";
    if (ctx.measureText(str).width <= maxWidth) return str;
    var ellipsis = "\u2026";
    var lo = 0;
    var hi = str.length;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      var candidate = str.slice(0, mid) + ellipsis;
      if (ctx.measureText(candidate).width <= maxWidth) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return lo > 0 ? str.slice(0, lo) + ellipsis : "";
  }

  function drawBackdrop(ctx, w, h, showGrid) {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    if (showGrid) {
      ctx.fillStyle = COLORS.gridDot;
      var step = w < 440 ? 18 : 22;
      for (var gx = step; gx < w; gx += step) {
        for (var gy = step; gy < h; gy += step) {
          ctx.fillRect(gx, gy, 1.2, 1.2);
        }
      }
    }

    // Subtle inset hairline frame
    ctx.strokeStyle = "rgba(244, 239, 232, 0.06)";
    ctx.lineWidth = 1;
    roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 8);
    ctx.stroke();
  }

  function drawPlaceholder(ctx, w, h, title, subtitle) {
    drawBackdrop(ctx, w, h, true);
    var boxW = Math.min(w - 36, 360);
    var boxH = 74;
    var bx = (w - boxW) / 2;
    var by = (h - boxH) / 2;
    ctx.fillStyle = COLORS.surface;
    roundRect(ctx, bx, by, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.text;
    ctx.font = fontStr("600", 12, FONTS.display);
    ctx.fillText(fitText(ctx, title, boxW - 24), w / 2, by + 27);

    ctx.fillStyle = COLORS.muted;
    ctx.font = fontStr("", 10, FONTS.mono);
    ctx.fillText(fitText(ctx, subtitle, boxW - 24), w / 2, by + 50);
  }

  function drawBadge(ctx, x, y, text, fg, bg, borderColor, font, padX, height) {
    ctx.font = font || fontStr("600", 9, FONTS.mono);
    var px = padX != null ? padX : 7;
    var bh = height != null ? height : 18;
    var tw = ctx.measureText(text).width;
    var bw = tw + px * 2;
    ctx.fillStyle = bg;
    roundRect(ctx, x, y, bw, bh, bh / 2);
    ctx.fill();
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.fillText(text, x + bw / 2, y + bh / 2 + 0.5);
    return bw;
  }

  function getAnimTimeSec(reducedMotion) {
    if (reducedMotion) return 0;
    var now = (global.performance && typeof global.performance.now === "function")
      ? global.performance.now()
      : Date.now();
    return now / 1000;
  }

  function getCanvasState(canvas) {
    if (!canvasAnimState) return null;
    var st = canvasAnimState.get(canvas);
    if (!st) {
      st = { lastBlocked: 0, burstUntil: 0, burstStart: 0 };
      canvasAnimState.set(canvas, st);
    }
    return st;
  }

  // ==========================================================================
  // Vector Icons (crisp Canvas 2D strokes — zero emoji inconsistency)
  // ==========================================================================
  function drawClientIcon(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // Laptop screen
    roundRect(ctx, cx - s * 0.72, cy - s * 0.55, s * 1.44, s * 0.9, 2);
    ctx.stroke();
    // Base deck
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.95, cy + s * 0.52);
    ctx.lineTo(cx + s * 0.95, cy + s * 0.52);
    ctx.stroke();
    // Prompt dot inside screen
    ctx.fillStyle = color;
    ctx.fillRect(cx - s * 0.35, cy - s * 0.14, s * 0.45, 1.5);
    ctx.restore();
  }

  function drawFirewallIcon(ctx, cx, cy, s, color, shielded) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.82);
    ctx.lineTo(cx + s * 0.72, cy - s * 0.5);
    ctx.lineTo(cx + s * 0.62, cy + s * 0.2);
    ctx.quadraticCurveTo(cx + s * 0.35, cy + s * 0.68, cx, cy + s * 0.86);
    ctx.quadraticCurveTo(cx - s * 0.35, cy + s * 0.68, cx - s * 0.62, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.72, cy - s * 0.5);
    ctx.closePath();
    if (shielded) {
      ctx.fillStyle = COLORS.emeraldSoft;
      ctx.fill();
    }
    ctx.stroke();

    // Inner checkmark when protected, brick cross when passive
    ctx.beginPath();
    if (shielded) {
      ctx.moveTo(cx - s * 0.28, cy + s * 0.02);
      ctx.lineTo(cx - s * 0.06, cy + s * 0.26);
      ctx.lineTo(cx + s * 0.32, cy - s * 0.2);
    } else {
      ctx.moveTo(cx - s * 0.34, cy - s * 0.05);
      ctx.lineTo(cx + s * 0.34, cy - s * 0.05);
      ctx.moveTo(cx, cy - s * 0.34);
      ctx.lineTo(cx, cy + s * 0.28);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRouterIcon(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    // Bidirectional arrows inside hub
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.38, cy - s * 0.16);
    ctx.lineTo(cx + s * 0.34, cy - s * 0.16);
    ctx.moveTo(cx + s * 0.18, cy - s * 0.32);
    ctx.lineTo(cx + s * 0.34, cy - s * 0.16);
    ctx.lineTo(cx + s * 0.18, cy);

    ctx.moveTo(cx + s * 0.38, cy + s * 0.18);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.18);
    ctx.moveTo(cx - s * 0.18, cy + s * 0.02);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.18);
    ctx.lineTo(cx - s * 0.18, cy + s * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  function drawServerIcon(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.45;
    var w = s * 1.4;
    var h = s * 0.42;
    for (var i = 0; i < 3; i++) {
      var ry = cy - s * 0.7 + i * (h + s * 0.12);
      roundRect(ctx, cx - w / 2, ry, w, h, 2);
      ctx.stroke();
      // Status LED dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx - w / 2 + s * 0.24, ry + h / 2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Drive slot lines
      ctx.fillRect(cx - s * 0.1, ry + h / 2 - 0.7, s * 0.56, 1.4);
    }
    ctx.restore();
  }

  function drawLockIcon(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    // Shackle
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.2, s * 0.34, Math.PI, 0, false);
    ctx.lineTo(cx + s * 0.34, cy + s * 0.02);
    ctx.moveTo(cx - s * 0.34, cy - s * 0.2);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.02);
    ctx.stroke();
    // Body
    roundRect(ctx, cx - s * 0.52, cy + s * 0.02, s * 1.04, s * 0.72, 2);
    ctx.stroke();
    // Keyhole
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.34, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEyeIcon(ctx, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.85, cy);
    ctx.quadraticCurveTo(cx, cy - s * 0.68, cx + s * 0.85, cy);
    ctx.quadraticCurveTo(cx, cy + s * 0.68, cx - s * 0.85, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 1. Topology & Live Packet Renderer
  // ==========================================================================
  function classifyPacket(pkt, compact) {
    var flags = String((pkt && pkt.flags) || "");
    var proto = String((pkt && pkt.proto) || "");
    var upper = flags.toUpperCase();
    var upperProto = proto.toUpperCase();
    var isDropped = pkt && pkt.status === "dropped";
    var isMalicious = Boolean(pkt && pkt.malicious);

    var label = flags || proto || "PKT";
    if (compact) {
      if (upper === "CLIENTHELLO") label = "CH";
      else if (upper.indexOf("SERVERHELLO") !== -1) label = "SH+C";
      else if (upper === "FINISHED") label = "FIN";
      else if (upper.indexOf("AES-GCM") !== -1) label = "AES";
      else if (upper === "HTTP 200") label = "200";
      else if (upper === "SYN-ACK") label = "S-A";
      else if (upper.length > 6) label = upper.slice(0, 6);
    } else {
      if (upper === "CLIENTHELLO") label = "C.Hello";
      else if (upper.indexOf("SERVERHELLO") !== -1) label = "S.Hello";
      else if (upper.indexOf("AES-GCM") !== -1) label = "AES-GCM";
    }

    if (isDropped) {
      return {
        fg: "#fda4af",
        bg: "rgba(244, 63, 94, 0.16)",
        border: "rgba(244, 63, 94, 0.55)",
        dot: COLORS.crimson,
        label: compact ? "X" : "DROP",
        isDropped: true,
        isMalicious: isMalicious
      };
    }
    if (isMalicious) {
      return {
        fg: "#ffe4e6",
        bg: "rgba(244, 63, 94, 0.24)",
        border: COLORS.crimson,
        dot: COLORS.crimson,
        label: label || "SYN",
        isDropped: false,
        isMalicious: true
      };
    }
    if (upperProto.indexOf("TLS") !== -1 ||
        upper === "CLIENTHELLO" ||
        upper.indexOf("SERVERHELLO") !== -1 ||
        upper === "FINISHED" ||
        upper.indexOf("AES-GCM") !== -1) {
      var isServerTls = upper.indexOf("SERVERHELLO") !== -1 || upper.indexOf("AES-GCM") !== -1;
      return {
        fg: isServerTls ? "#fde68a" : "#fed7aa",
        bg: isServerTls ? COLORS.amberSoft : COLORS.copperSoft,
        border: isServerTls ? COLORS.amber : COLORS.copper,
        dot: isServerTls ? COLORS.amber : COLORS.copper,
        label: label,
        isDropped: false,
        isMalicious: false
      };
    }
    if (upper === "SYN-ACK" || upper === "ACK" || upper.indexOf("HTTP") !== -1 || upper === "200 OK") {
      return {
        fg: "#d1fae5",
        bg: COLORS.emeraldSoft,
        border: COLORS.emerald,
        dot: COLORS.emerald,
        label: label,
        isDropped: false,
        isMalicious: false
      };
    }
    if (upper.indexOf("SYN") !== -1) {
      return {
        fg: "#e0f2fe",
        bg: COLORS.cyanSoft,
        border: COLORS.cyan,
        dot: COLORS.cyan,
        label: label,
        isDropped: false,
        isMalicious: false
      };
    }
    return {
      fg: COLORS.text,
      bg: COLORS.surfaceAlt,
      border: COLORS.borderStrong,
      dot: COLORS.muted,
      label: label,
      isDropped: false,
      isMalicious: false
    };
  }

  function resolveNodes(snapshot) {
    var list = (snapshot && Array.isArray(snapshot.nodes) && snapshot.nodes.length >= 4)
      ? snapshot.nodes
      : DEFAULT_NODES;
    var byId = {};
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n && n.id) byId[String(n.id).toLowerCase()] = n;
    }
    var ordered = [];
    for (var j = 0; j < DEFAULT_NODES.length; j++) {
      var def = DEFAULT_NODES[j];
      var match = byId[def.id] || list[j] || def;
      ordered.push({
        id: def.id,
        label: String(match.label || def.label).toUpperCase(),
        ip: match.ip || def.ip,
        role: match.role || def.role
      });
    }
    return ordered;
  }

  function drawTopologyCanvas(canvas, snapshot, opts) {
    var setup = setupCanvas(canvas, 310);
    if (!setup) return;
    var ctx = setup.ctx;
    var w = setup.width;
    var h = setup.height;
    var options = opts || {};
    var isTr = options.lang === "tr";
    var reducedMotion = Boolean(options.reducedMotion);
    var tSec = getAnimTimeSec(reducedMotion);

    if (!snapshot || typeof snapshot !== "object") {
      drawPlaceholder(
        ctx,
        w,
        h,
        isTr ? "Ağ Topolojisi Hazır" : "Network Topology Ready",
        isTr ? "Simülasyonu başlatmak için bir akış tetikleyin" : "Trigger a handshake or flood to inspect live packets"
      );
      return;
    }

    var compact = w < 540;
    var tiny = w < 395;
    drawBackdrop(ctx, w, h, true);

    var nodes = resolveNodes(snapshot);
    var packets = Array.isArray(snapshot.packets) ? snapshot.packets : [];
    var synQueue = isFiniteNum(snapshot.synQueue) ? Math.max(0, snapshot.synQueue) : 0;
    var maxSynQueue = isFiniteNum(snapshot.maxSynQueue) && snapshot.maxSynQueue > 0 ? snapshot.maxSynQueue : 16;
    var synCookies = Boolean(snapshot.synCookiesEnabled);
    var rateLimit = Boolean(snapshot.rateLimitEnabled);
    var hasDefense = synCookies || rateLimit;
    var floodActive = Boolean(snapshot.floodActive);
    var stats = snapshot.stats && typeof snapshot.stats === "object" ? snapshot.stats : {};
    var blockedByFw = isFiniteNum(stats.blockedByFw) ? stats.blockedByFw : 0;
    var hasRecentDropInList = Array.isArray(snapshot.recentDrops) && snapshot.recentDrops.length > 0;

    // Detect firewall drop burst state
    var hasDroppedPacket = false;
    for (var pi = 0; pi < packets.length; pi++) {
      if (packets[pi] && packets[pi].status === "dropped") {
        hasDroppedPacket = true;
        break;
      }
    }
    var st = getCanvasState(canvas);
    var burstActive = false;
    var burstProgress = 0;
    if (st) {
      if (blockedByFw > st.lastBlocked || hasRecentDropInList || hasDroppedPacket) {
        if (blockedByFw > st.lastBlocked || hasRecentDropInList) {
          st.burstStart = tSec;
          st.burstUntil = tSec + 0.85;
        } else if (hasDroppedPacket && tSec >= st.burstUntil) {
          st.burstStart = tSec;
          st.burstUntil = tSec + 0.55;
        }
      }
      st.lastBlocked = blockedByFw;
      if (!reducedMotion && tSec < st.burstUntil) {
        burstActive = true;
        burstProgress = clamp((tSec - st.burstStart) / Math.max(0.2, st.burstUntil - st.burstStart), 0, 1);
      } else if (reducedMotion && (hasDroppedPacket || hasRecentDropInList)) {
        burstActive = true;
        burstProgress = 0.45;
      }
    }

    // ------------------------------------------------------------------------
    // Top status bar
    // ------------------------------------------------------------------------
    var topY = 20;
    var statusColor = COLORS.emerald;
    var statusText;
    if (floodActive && !hasDefense) {
      statusColor = COLORS.crimson;
      statusText = isTr
        ? (tiny ? "SYN SELİ" : "SYN SELİ · SAVUNMASIZ")
        : (tiny ? "SYN FLOOD" : "SYN FLOOD · UNDEFENDED");
    } else if (floodActive && hasDefense) {
      statusColor = COLORS.amber;
      statusText = isTr
        ? (tiny ? "SALDIRI FİLTRELENİYOR" : "SYN SELİ · FİLTRELENİYOR")
        : (tiny ? "FILTERING FLOOD" : "SYN FLOOD · FILTERING");
    } else if (packets.length > 0) {
      statusColor = COLORS.cyan;
      statusText = isTr ? "TRAFİK AKTİF" : "TRAFFIC ACTIVE";
    } else {
      statusColor = COLORS.emerald;
      statusText = isTr ? "HAT HAZIR" : "LINK READY";
    }

    var dotPulse = (floodActive && !hasDefense && !reducedMotion)
      ? 0.55 + 0.45 * Math.sin(tSec * 8)
      : 1;
    ctx.save();
    ctx.globalAlpha = dotPulse;
    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.arc(16, topY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = statusColor;
    ctx.font = fontStr("600", tiny ? 9 : 10, FONTS.mono);
    ctx.fillText(statusText, 25, topY + 0.5);

    // Right defense pills
    var rightX = w - 12;
    if (tiny) {
      var fwTag = hasDefense
        ? (isTr ? "SAVUNMA: AÇIK" : "DEF: ON")
        : (isTr ? "SAVUNMA: KAPALI" : "DEF: OFF");
      ctx.font = fontStr("600", 8.5, FONTS.mono);
      var tagW = ctx.measureText(fwTag).width + 12;
      drawBadge(
        ctx,
        rightX - tagW,
        topY - 9,
        fwTag,
        hasDefense ? COLORS.emerald : COLORS.muted,
        hasDefense ? COLORS.emeraldSoft : COLORS.surfaceAlt,
        hasDefense ? "rgba(52,211,153,0.45)" : COLORS.border,
        fontStr("600", 8.5, FONTS.mono),
        6,
        18
      );
    } else {
      var rlText = "RATE-LIMIT: " + (rateLimit ? "ON" : "OFF");
      ctx.font = fontStr("600", 9, FONTS.mono);
      var rlW = ctx.measureText(rlText).width + 14;
      drawBadge(
        ctx,
        rightX - rlW,
        topY - 9,
        rlText,
        rateLimit ? COLORS.cyan : COLORS.dim,
        rateLimit ? COLORS.cyanSoft : COLORS.surface,
        rateLimit ? "rgba(56,189,248,0.42)" : COLORS.border,
        fontStr("600", 9, FONTS.mono),
        7,
        18
      );
      rightX -= rlW + 6;
      var scText = "SYN COOKIES: " + (synCookies ? "ON" : "OFF");
      var scW = ctx.measureText(scText).width + 14;
      drawBadge(
        ctx,
        rightX - scW,
        topY - 9,
        scText,
        synCookies ? COLORS.emerald : COLORS.dim,
        synCookies ? COLORS.emeraldSoft : COLORS.surface,
        synCookies ? "rgba(52,211,153,0.45)" : COLORS.border,
        fontStr("600", 9, FONTS.mono),
        7,
        18
      );
    }

    // Subtle header rule
    ctx.strokeStyle = "rgba(244, 239, 232, 0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, 36.5);
    ctx.lineTo(w - 12, 36.5);
    ctx.stroke();

    // ------------------------------------------------------------------------
    // Layout geometry for 4 horizontal nodes
    // ------------------------------------------------------------------------
    var padX = tiny ? 12 : compact ? 18 : 34;
    var usableW = w - padX * 2;
    var minGap = tiny ? 18 : compact ? 26 : 44;
    var nodeW = Math.floor((usableW - minGap * 3) / 4);
    nodeW = clamp(nodeW, tiny ? 64 : 84, 152);
    var gap = (usableW - nodeW * 4) / 3;
    var nodeH = tiny ? 86 : compact ? 92 : 102;
    var legendH = tiny ? 34 : 26;
    var midAvailTop = 44;
    var midAvailBottom = h - legendH - 8;
    var busY = Math.round((midAvailTop + midAvailBottom) / 2);

    var nodeRects = [];
    var nodeCenters = {};
    for (var ni = 0; ni < 4; ni++) {
      var nx = padX + ni * (nodeW + gap);
      var ny = busY - nodeH / 2;
      var cx = nx + nodeW / 2;
      var info = {
        index: ni,
        id: nodes[ni].id,
        label: nodes[ni].label,
        ip: nodes[ni].ip,
        role: nodes[ni].role,
        x: nx,
        y: ny,
        w: nodeW,
        h: nodeH,
        cx: cx,
        cy: busY
      };
      nodeRects.push(info);
      nodeCenters[info.id] = info;
    }

    // ------------------------------------------------------------------------
    // Network bus links & directional chevrons
    // ------------------------------------------------------------------------
    for (var li = 0; li < 3; li++) {
      var leftNode = nodeRects[li];
      var rightNode = nodeRects[li + 1];
      var x1 = leftNode.x + leftNode.w;
      var x2 = rightNode.x;
      var segLen = x2 - x1;

      var segColor = "rgba(244, 239, 232, 0.22)";
      var railTint = "rgba(244, 239, 232, 0.05)";
      if (floodActive && !hasDefense) {
        segColor = "rgba(244, 63, 94, 0.65)";
        railTint = "rgba(244, 63, 94, 0.12)";
      } else if (floodActive && hasDefense) {
        if (li === 0) {
          segColor = "rgba(245, 158, 11, 0.62)";
          railTint = "rgba(245, 158, 11, 0.11)";
        } else {
          segColor = "rgba(52, 211, 153, 0.48)";
          railTint = "rgba(52, 211, 153, 0.08)";
        }
      }

      // Soft rail bed
      ctx.strokeStyle = railTint;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, busY);
      ctx.lineTo(x2, busY);
      ctx.stroke();

      // Dashed crisp line
      ctx.save();
      ctx.strokeStyle = segColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      if (!reducedMotion) {
        ctx.lineDashOffset = -(tSec * (floodActive ? 34 : 16));
      }
      ctx.beginPath();
      ctx.moveTo(x1, busY);
      ctx.lineTo(x2, busY);
      ctx.stroke();
      ctx.restore();

      // Subtle directional chevrons along the segment
      var chevCount = segLen >= 68 ? 2 : 1;
      ctx.save();
      ctx.strokeStyle = segColor;
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (var ci = 0; ci < chevCount; ci++) {
        var frac = reducedMotion
          ? (ci + 1) / (chevCount + 1)
          : ((tSec * 0.45 + ci / chevCount + li * 0.17) % 1);
        var mx = x1 + 6 + frac * Math.max(4, segLen - 12);
        ctx.globalAlpha = reducedMotion ? 0.55 : Math.sin(frac * Math.PI) * 0.85;
        ctx.beginPath();
        ctx.moveTo(mx - 3, busY - 4);
        ctx.lineTo(mx + 1.5, busY);
        ctx.lineTo(mx - 3, busY + 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // Expanding crimson burst rings (Firewall blocks & Server overflow drops)
    // ------------------------------------------------------------------------
    var fwNode = nodeCenters.firewall;
    var renderedBurst = false;
    if (Array.isArray(snapshot.recentDrops) && snapshot.recentDrops.length > 0) {
      var maxRings = Math.min(3, snapshot.recentDrops.length);
      for (var rd = 0; rd < maxRings; rd++) {
        var dropEvt = snapshot.recentDrops[snapshot.recentDrops.length - 1 - rd];
        if (!dropEvt) continue;
        var targetNode = nodeCenters[String(dropEvt.nodeId || "firewall").toLowerCase()] || fwNode;
        if (!targetNode) continue;
        var dur = isFiniteNum(dropEvt.duration) && dropEvt.duration > 0 ? dropEvt.duration : 0.7;
        var age = isFiniteNum(dropEvt.age) ? dropEvt.age : 0.25;
        var dp = reducedMotion ? 0.45 : clamp(age / dur, 0, 1);
        var dRad = (nodeW * 0.48) + dp * (compact ? 22 : 34);
        var dAlpha = reducedMotion ? 0.42 : (1 - dp) * 0.72;
        ctx.save();
        ctx.strokeStyle = COLORS.crimson;
        ctx.globalAlpha = dAlpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(targetNode.cx, targetNode.cy, dRad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        renderedBurst = true;
      }
    }
    if (!renderedBurst && fwNode && burstActive) {
      var ringR = (nodeW * 0.48) + burstProgress * (compact ? 22 : 34);
      var ringAlpha = reducedMotion ? 0.45 : (1 - burstProgress) * 0.72;
      ctx.save();
      ctx.strokeStyle = COLORS.crimson;
      ctx.globalAlpha = ringAlpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fwNode.cx, fwNode.cy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // Draw the 4 Node Cards
    // ------------------------------------------------------------------------
    for (var k = 0; k < nodeRects.length; k++) {
      var nd = nodeRects[k];
      var cardBorder = COLORS.borderStrong;
      var cardBg = COLORS.surface;
      var accent = COLORS.text;
      var glowColor = null;

      if (nd.id === "client") {
        accent = COLORS.cyan;
      } else if (nd.id === "firewall") {
        if (hasDefense) {
          accent = COLORS.emerald;
          cardBorder = "rgba(52, 211, 153, 0.55)";
          glowColor = COLORS.emeraldGlow;
        } else if (floodActive) {
          accent = COLORS.amber;
          cardBorder = "rgba(245, 158, 11, 0.65)";
          glowColor = COLORS.amberGlow;
        } else {
          accent = COLORS.amber;
        }
      } else if (nd.id === "router") {
        accent = COLORS.copper;
      } else if (nd.id === "server") {
        var qRatio = clamp(synQueue / maxSynQueue, 0, 1);
        if (qRatio >= 0.75 || (floodActive && !hasDefense)) {
          accent = COLORS.crimson;
          cardBorder = "rgba(244, 63, 94, 0.65)";
          glowColor = COLORS.crimsonGlow;
        } else if (qRatio >= 0.4) {
          accent = COLORS.amber;
          cardBorder = "rgba(245, 158, 11, 0.55)";
        } else {
          accent = COLORS.emerald;
          cardBorder = "rgba(52, 211, 153, 0.42)";
        }
      }

      // Shield ring / warning aura behind Firewall node
      if (nd.id === "firewall" && (hasDefense || (floodActive && !hasDefense))) {
        ctx.save();
        var auraPulse = reducedMotion ? 1 : (0.72 + 0.28 * Math.sin(tSec * (hasDefense ? 2.6 : 6.5)));
        ctx.strokeStyle = hasDefense ? COLORS.emerald : COLORS.crimson;
        ctx.globalAlpha = auraPulse * (hasDefense ? 0.36 : 0.44);
        ctx.lineWidth = 2;
        roundRect(ctx, nd.x - 5, nd.y - 5, nd.w + 10, nd.h + 10, 13);
        ctx.stroke();

        if (hasDefense) {
          ctx.strokeStyle = COLORS.cyan;
          ctx.globalAlpha = auraPulse * 0.22;
          ctx.lineWidth = 1;
          roundRect(ctx, nd.x - 8, nd.y - 8, nd.w + 16, nd.h + 16, 15);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      if (glowColor) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = cardBg;
      roundRect(ctx, nd.x, nd.y, nd.w, nd.h, 10);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1.25;
      roundRect(ctx, nd.x, nd.y, nd.w, nd.h, 10);
      ctx.stroke();

      // Accent top bar inside card
      ctx.fillStyle = accent;
      roundRect(ctx, nd.x + 12, nd.y + 0.5, nd.w - 24, 2.2, 1);
      ctx.fill();

      // Vector icon
      var iconY = nd.y + (tiny ? 24 : 27);
      var iconScale = tiny ? 10 : 12;
      if (nd.id === "client") drawClientIcon(ctx, nd.cx, iconY, iconScale, accent);
      else if (nd.id === "firewall") drawFirewallIcon(ctx, nd.cx, iconY, iconScale, accent, hasDefense);
      else if (nd.id === "router") drawRouterIcon(ctx, nd.cx, iconY, iconScale, accent);
      else if (nd.id === "server") drawServerIcon(ctx, nd.cx, iconY, iconScale, accent);

      // Node Label
      ctx.textAlign = "center";
      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", tiny ? 8.5 : compact ? 9.5 : 10.5, FONTS.display);
      var displayName = nd.label;
      if (tiny && nd.id === "firewall") displayName = "FW";
      ctx.fillText(fitText(ctx, displayName, nd.w - 8), nd.cx, nd.y + (tiny ? 46 : 51));

      // IP subtitle (on non-server or above meter)
      if (nd.id === "server") {
        // SYN QUEUE Meter inside server card bottom
        var barPad = tiny ? 6 : 10;
        var barW = nd.w - barPad * 2;
        var barH = tiny ? 6 : 7;
        var barX = nd.x + barPad;
        var barY = nd.y + nd.h - (tiny ? 16 : 19);
        var ratio = clamp(synQueue / maxSynQueue, 0, 1);
        var qColor = ratio >= 0.75 ? COLORS.crimson : ratio >= 0.4 ? COLORS.amber : COLORS.emerald;

        ctx.textAlign = "left";
        ctx.fillStyle = COLORS.muted;
        ctx.font = fontStr("600", tiny ? 7 : 8, FONTS.mono);
        ctx.fillText(tiny ? "SYN Q" : "SYN QUEUE", barX, barY - 7);

        ctx.textAlign = "right";
        ctx.fillStyle = qColor;
        ctx.fillText(Math.round(synQueue) + "/" + Math.round(maxSynQueue), barX + barW, barY - 7);

        // Meter track
        ctx.fillStyle = COLORS.slate;
        roundRect(ctx, barX, barY, barW, barH, 3);
        ctx.fill();

        // Meter fill
        if (ratio > 0) {
          ctx.fillStyle = qColor;
          roundRect(ctx, barX, barY, Math.max(barH, barW * ratio), barH, 3);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = COLORS.muted;
        ctx.font = fontStr("", tiny ? 7.2 : compact ? 8 : 8.8, FONTS.mono);
        ctx.fillText(fitText(ctx, nd.ip, nd.w - 8), nd.cx, nd.y + (tiny ? 60 : 66));

        if (nd.id === "firewall") {
          var fwBadge = hasDefense
            ? (isTr ? "KALKAN" : "SHIELD")
            : (floodActive ? (isTr ? "UYARI" : "ALERT") : (isTr ? "PASİF" : "PASS"));
          if (blockedByFw > 0 && !tiny) {
            fwBadge = "BLK " + blockedByFw;
          }
          ctx.fillStyle = hasDefense ? COLORS.emerald : (floodActive ? COLORS.crimson : COLORS.dim);
          ctx.font = fontStr("600", tiny ? 7 : 8, FONTS.mono);
          ctx.fillText(fitText(ctx, fwBadge, nd.w - 8), nd.cx, nd.y + (tiny ? 73 : 82));
        } else {
          ctx.fillStyle = COLORS.dim;
          ctx.font = fontStr("", tiny ? 6.8 : 7.8, FONTS.mono);
          var roleText = nd.role;
          if (isTr) {
            if (nd.id === "client") roleText = "İstemci";
            else if (nd.id === "router") roleText = "Ağ Geçidi";
          }
          ctx.fillText(fitText(ctx, roleText, nd.w - 8), nd.cx, nd.y + (tiny ? 73 : 82));
        }
      }
    }

    // ------------------------------------------------------------------------
    // Draw In-Flight Packet Pills (malicious first, legitimate on top)
    // ------------------------------------------------------------------------
    var malPackets = [];
    var legitPackets = [];
    for (var i2 = 0; i2 < packets.length; i2++) {
      var pk = packets[i2];
      if (!pk) continue;
      if (pk.malicious || pk.status === "dropped") malPackets.push(pk);
      else legitPackets.push(pk);
    }
    var orderedPackets = malPackets.slice(-26).concat(legitPackets.slice(-16));
    var linkLaneCounts = {};
    var droppedCount = 0;

    for (var op = 0; op < orderedPackets.length; op++) {
      var pkt = orderedPackets[op];
      var fromId = String(pkt.fromNode || "client").toLowerCase();
      var toId = String(pkt.toNode || (pkt.status === "dropped" ? "firewall" : "server")).toLowerCase();
      var srcNode = nodeCenters[fromId];
      var dstNode = nodeCenters[toId];
      if (!srcNode || !dstNode) continue;

      var prog = clamp(isFiniteNum(pkt.progress) ? pkt.progress : 0.5, 0, 1);
      var forward = srcNode.index <= dstNode.index;
      var style = classifyPacket(pkt, compact);

      var startX = srcNode.id === dstNode.id ? srcNode.cx : (forward ? srcNode.x + srcNode.w : srcNode.x);
      var endX = srcNode.id === dstNode.id ? dstNode.cx : (forward ? dstNode.x : dstNode.x + dstNode.w);
      var px = startX + (endX - startX) * prog;

      // 3 strictly disjoint vertical lanes so flood & legit pills never collide:
      //   - Upper lane: legit forward handshake pills (SYN, C.Hello, ACK, FIN)
      //   - Center lane: malicious flood traffic hugging the bus rail
      //   - Lower lane: legit backward response pills (SYN-ACK, S.Hello, HTTP 200, AES)
      var laneKey = fromId + ">" + toId + (style.isMalicious ? ":m" : ":l");
      var slot = linkLaneCounts[laneKey] || 0;
      linkLaneCounts[laneKey] = slot + 1;

      var py;
      if (style.isMalicious) {
        if (slot === 0) {
          py = busY;
        } else {
          py = busY + ((slot % 3) - 1) * (tiny ? 8 : 10);
        }
      } else if (forward) {
        var fwdBase = tiny ? 44 : 56;
        var fwdStep = tiny ? 16 : 20;
        var fwdArc = Math.sin(prog * Math.PI) * 5;
        py = clamp(busY - fwdBase - (slot % 2) * fwdStep - fwdArc, 50, busY - (tiny ? 32 : 38));
      } else {
        var revBase = tiny ? 40 : 48;
        var revStep = tiny ? 16 : 20;
        var revArc = Math.sin(prog * Math.PI) * 5;
        py = clamp(busY + revBase + (slot % 2) * revStep + revArc, busY + (tiny ? 30 : 34), h - legendH - 14);
      }

      if (style.isDropped) {
        // Faded crimson marker + crisp X (staggered so simultaneous drops never stack labels)
        var dSlot = droppedCount++;
        var fade = clamp(1 - prog * 0.65, 0.3, 0.94);
        ctx.save();
        ctx.globalAlpha = fade;
        var baseDx = dstNode.id === "firewall" ? fwNode.x - 4 : px;
        var dx = clamp(baseDx - (dSlot % 3) * (tiny ? 10 : 18), padX + 8, w - padX - 8);
        var dSign = (dSlot % 2 === 0) ? -1 : 1;
        var dy = clamp(busY + dSign * (tiny ? 13 : 16), 52, h - legendH - 16);
        ctx.fillStyle = style.bg;
        ctx.strokeStyle = style.border;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(dx, dy, tiny ? 6.5 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = COLORS.crimson;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(dx - 3.2, dy - 3.2);
        ctx.lineTo(dx + 3.2, dy + 3.2);
        ctx.moveTo(dx + 3.2, dy - 3.2);
        ctx.lineTo(dx - 3.2, dy + 3.2);
        ctx.stroke();

        if (!compact && dSlot === 0) {
          ctx.fillStyle = "#fda4af";
          ctx.font = fontStr("700", 7.5, FONTS.mono);
          ctx.textAlign = "center";
          ctx.fillText("DROP", dx, dy - 13);
        }
        ctx.restore();
      } else if (style.isMalicious && slot >= 1) {
        // Compact crimson pulse dots along bus lane for dense flood waves
        ctx.save();
        ctx.fillStyle = COLORS.crimson;
        ctx.shadowColor = COLORS.crimsonGlow;
        ctx.shadowBlur = 5;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.arc(px, py, tiny ? 2.8 : 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Crisp capsule pill (smaller height on malicious bus-lane badge)
        ctx.save();
        var isMalPill = style.isMalicious;
        ctx.font = fontStr("700", isMalPill ? 7.5 : (tiny ? 7.5 : 8.5), FONTS.mono);
        var txt = isMalPill ? "SYN*" : style.label;
        var pillW = Math.max(isMalPill ? 28 : (tiny ? 24 : 32), ctx.measureText(txt).width + (isMalPill ? 9 : (tiny ? 9 : 12)));
        var pillH = isMalPill ? (tiny ? 12 : 14) : (tiny ? 14 : 17);
        var pillX = px - pillW / 2;
        var pillY = py - pillH / 2;

        ctx.shadowColor = style.border;
        ctx.shadowBlur = isMalPill ? 6 : 8;
        ctx.fillStyle = isMalPill ? "rgba(24, 12, 16, 0.92)" : style.bg;
        roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = style.border;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        ctx.fillStyle = style.fg;
        ctx.textAlign = "center";
        ctx.fillText(txt, px, py + 0.5);
        ctx.restore();
      }
    }

    // ------------------------------------------------------------------------
    // Bottom Compact Legend Bar
    // ------------------------------------------------------------------------
    var legY = h - (tiny ? 18 : 14);
    ctx.strokeStyle = "rgba(244, 239, 232, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, h - legendH + 0.5);
    ctx.lineTo(w - 12, h - legendH + 0.5);
    ctx.stroke();

    var items = [
      { color: COLORS.cyan, label: "SYN" },
      { color: COLORS.emerald, label: tiny ? "ACK/200" : "SYN-ACK / HTTP 200" },
      { color: COLORS.copper, label: "TLS 1.3" },
      { color: COLORS.crimson, label: isTr ? "Saldırı / Ret" : "Flood / Drop" }
    ];
    var lx = 14;
    ctx.font = fontStr("", tiny ? 8 : 9, FONTS.mono);
    ctx.textAlign = "left";
    for (var ii = 0; ii < items.length; ii++) {
      var item = items[ii];
      var itemW = 12 + ctx.measureText(item.label).width + (tiny ? 10 : 16);
      if (tiny && ii === 2 && lx + itemW > w - 10) {
        // Wrap onto second micro-row on very narrow widths
        lx = 14;
        legY = h - 8;
      }
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(lx + 3, legY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(item.label, lx + 9, legY + 0.5);
      lx += itemW;
    }

    // Optional live RTT readout on desktop
    if (w >= 620 && isFiniteNum(stats.avgRttMs)) {
      ctx.textAlign = "right";
      ctx.fillStyle = stats.avgRttMs > 120 ? COLORS.crimson : stats.avgRttMs > 60 ? COLORS.amber : COLORS.muted;
      ctx.font = fontStr("600", 9, FONTS.mono);
      ctx.fillText("RTT ~" + Math.round(stats.avgRttMs) + " ms", w - 14, legY + 0.5);
    }
  }

  // ==========================================================================
  // 2. SHA-256 Avalanche Matrix Renderer (16 × 16 = 256 bits)
  // ==========================================================================
  function drawAvalancheMatrix(canvas, compareResult, opts) {
    var setup = setupCanvas(canvas, 320);
    if (!setup) return;
    var ctx = setup.ctx;
    var w = setup.width;
    var h = setup.height;
    var options = opts || {};
    var isTr = options.lang === "tr";

    drawBackdrop(ctx, w, h, false);

    if (!compareResult || !Array.isArray(compareResult.diffMask) || compareResult.diffMask.length === 0) {
      drawPlaceholder(
        ctx,
        w,
        h,
        isTr ? "256-Bit Çığ Matrisi" : "256-Bit Avalanche Matrix",
        isTr ? "İki girdi girin veya 1 Bit Değiştir'e tıklayın" : "Enter two inputs or click Flip 1 Bit to compare"
      );
      return;
    }

    var compact = w < 420;
    var diffMask = compareResult.diffMask;
    var bitsA = Array.isArray(compareResult.bitsA) ? compareResult.bitsA : null;
    var bitsB = Array.isArray(compareResult.bitsB) ? compareResult.bitsB : null;
    var hamming = isFiniteNum(compareResult.hammingDistance) ? compareResult.hammingDistance : 0;
    var avalanchePct = isFiniteNum(compareResult.avalanchePct)
      ? compareResult.avalanchePct
      : (hamming / 256) * 100;

    // ------------------------------------------------------------------------
    // Header (Title + Hamming readout)
    // ------------------------------------------------------------------------
    var headerH = compact ? 44 : 34;
    var pctStr = isTr ? "%" + avalanchePct.toFixed(1) : avalanchePct.toFixed(1) + "%";
    var hammingLabel = "Hamming: " + hamming + " / 256 (" + pctStr + ")";
    var pctColor = hamming === 0
      ? COLORS.muted
      : (avalanchePct >= 40 && avalanchePct <= 60 ? COLORS.copper : COLORS.cyan);

    if (compact) {
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", 10, FONTS.display);
      ctx.fillText(isTr ? "256-BİT SHA-256 ÇIĞ MATRİSİ" : "256-BIT SHA-256 DIFF MATRIX", 12, 16);

      ctx.fillStyle = pctColor;
      ctx.font = fontStr("600", 10, FONTS.mono);
      ctx.fillText(hammingLabel, 12, 32);
    } else {
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", 10.5, FONTS.display);
      ctx.fillText(isTr ? "256-BİT SHA-256 FARK MATRİSİ" : "256-BIT SHA-256 DIFF MATRIX", 14, 18);

      ctx.textAlign = "right";
      ctx.fillStyle = pctColor;
      ctx.font = fontStr("600", 10.5, FONTS.mono);
      ctx.fillText(hammingLabel, w - 14, 18);
    }

    ctx.strokeStyle = "rgba(244, 239, 232, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, headerH);
    ctx.lineTo(w - 12, headerH);
    ctx.stroke();

    // ------------------------------------------------------------------------
    // 16 × 16 Grid Geometry
    // ------------------------------------------------------------------------
    var footerH = compact ? 38 : 30;
    var showAxes = w >= 320;
    var axisLeft = showAxes ? (compact ? 22 : 28) : 0;
    var axisTop = showAxes ? 16 : 6;
    var availW = w - 24 - axisLeft;
    var availH = h - headerH - footerH - axisTop - 10;
    var gridSize = Math.max(112, Math.floor(Math.min(availW, availH)));
    var gap = gridSize >= 240 ? 2.5 : 1.8;
    var cell = (gridSize - gap * 15) / 16;
    var totalW = cell * 16 + gap * 15;
    var totalH = cell * 16 + gap * 15;
    var originX = Math.round((w - (totalW + axisLeft)) / 2) + axisLeft;
    var originY = Math.round(headerH + axisTop + (availH - totalH) / 2);

    // Optional byte/nibble column headers
    if (showAxes) {
      ctx.fillStyle = COLORS.dim;
      ctx.font = fontStr("", compact ? 7 : 8, FONTS.mono);
      ctx.textAlign = "center";
      ctx.fillText("BYTE 0 (bits 0\u20137)", originX + (cell * 8 + gap * 7) / 2, originY - 9);
      ctx.fillText("BYTE 1 (bits 8\u201315)", originX + (cell * 8 + gap * 8) + (cell * 8 + gap * 7) / 2, originY - 9);

      // Row byte offset markers (2 bytes per row, hex 00..1E)
      ctx.textAlign = "right";
      for (var rh = 0; rh < 16; rh++) {
        if (compact && rh % 2 !== 0) continue;
        var byteIdx = (rh * 2).toString(16).toUpperCase();
        if (byteIdx.length < 2) byteIdx = "0" + byteIdx;
        var ryCenter = originY + rh * (cell + gap) + cell / 2;
        ctx.fillText(byteIdx, originX - 6, ryCenter + 0.5);
      }
    }

    // Draw cells
    var cellRad = Math.max(1.2, cell * 0.22);
    for (var row = 0; row < 16; row++) {
      for (var col = 0; col < 16; col++) {
        var idx = row * 16 + col;
        var cx = originX + col * (cell + gap);
        var cy = originY + row * (cell + gap);
        var flipped = diffMask[idx] === 1;

        if (!flipped) {
          ctx.fillStyle = COLORS.slate;
          roundRect(ctx, cx, cy, cell, cell, cellRad);
          ctx.fill();
          ctx.strokeStyle = "rgba(244, 239, 232, 0.05)";
          ctx.lineWidth = 0.6;
          ctx.stroke();
        } else {
          // 0 -> 1 in bright copper, 1 -> 0 in bright cyan (or copper if bits unavailable)
          var toOne = (bitsA && bitsB) ? (bitsA[idx] === 0 && bitsB[idx] === 1) : true;
          var fillCol = toOne ? COLORS.copper : COLORS.cyan;
          var innerCol = toOne ? "rgba(255, 232, 200, 0.26)" : "rgba(224, 242, 254, 0.28)";

          ctx.fillStyle = fillCol;
          roundRect(ctx, cx, cy, cell, cell, cellRad);
          ctx.fill();

          // Subtle inner glow sheen
          if (cell >= 6) {
            ctx.fillStyle = innerCol;
            roundRect(ctx, cx + cell * 0.14, cy + cell * 0.14, cell * 0.72, cell * 0.34, Math.max(0.8, cellRad * 0.55));
            ctx.fill();
          }
        }
      }
    }

    // Faint byte-boundary & 64-bit word-boundary guide lines
    ctx.save();
    // Vertical byte boundary (between col 7 and col 8)
    var midByteX = originX + 8 * cell + 7.5 * gap;
    ctx.strokeStyle = "rgba(244, 239, 232, 0.22)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(midByteX, originY - 2);
    ctx.lineTo(midByteX, originY + totalH + 2);
    ctx.stroke();

    // Subtle nibble guides (col 4 and col 12)
    ctx.strokeStyle = "rgba(244, 239, 232, 0.1)";
    ctx.setLineDash([2, 4]);
    var nibCols = [4, 12];
    for (var nc = 0; nc < nibCols.length; nc++) {
      var nxLine = originX + nibCols[nc] * cell + (nibCols[nc] - 0.5) * gap;
      ctx.beginPath();
      ctx.moveTo(nxLine, originY);
      ctx.lineTo(nxLine, originY + totalH);
      ctx.stroke();
    }

    // Horizontal 64-bit word boundaries (rows 4, 8, 12)
    ctx.strokeStyle = "rgba(244, 239, 232, 0.16)";
    ctx.setLineDash([3, 4]);
    var wordRows = [4, 8, 12];
    for (var wr = 0; wr < wordRows.length; wr++) {
      var wyLine = originY + wordRows[wr] * cell + (wordRows[wr] - 0.5) * gap;
      ctx.beginPath();
      ctx.moveTo(originX - 2, wyLine);
      ctx.lineTo(originX + totalW + 2, wyLine);
      ctx.stroke();
    }
    ctx.restore();

    // ------------------------------------------------------------------------
    // Bottom Swatch Legend
    // ------------------------------------------------------------------------
    var legTop = h - footerH;
    ctx.strokeStyle = "rgba(244, 239, 232, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, legTop + 0.5);
    ctx.lineTo(w - 12, legTop + 0.5);
    ctx.stroke();

    var ly = legTop + footerH / 2 + 0.5;
    var sw = 9;
    var lx = 14;
    ctx.font = fontStr("", compact ? 8.2 : 9, FONTS.mono);
    ctx.textAlign = "left";

    var swatches = [
      { color: COLORS.slate, border: COLORS.borderStrong, label: isTr ? "0-diff (aynı)" : "0-diff (same)" },
      { color: COLORS.copper, border: null, label: isTr ? "1-diff (0\u21921)" : "1-diff (0\u21921)" },
      { color: COLORS.cyan, border: null, label: isTr ? "1-diff (1\u21920)" : "1-diff (1\u21920)" }
    ];
    for (var si = 0; si < swatches.length; si++) {
      var swItem = swatches[si];
      ctx.fillStyle = swItem.color;
      roundRect(ctx, lx, ly - sw / 2, sw, sw, 2);
      ctx.fill();
      if (swItem.border) {
        ctx.strokeStyle = swItem.border;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(swItem.label, lx + sw + 5, ly + 0.5);
      lx += sw + 5 + ctx.measureText(swItem.label).width + (compact ? 10 : 14);
    }

    if (!compact && w >= 450) {
      ctx.textAlign = "right";
      ctx.fillStyle = COLORS.dim;
      ctx.font = fontStr("", 8.5, FONTS.mono);
      ctx.fillText(isTr ? "İdeal çığ: ~50% (128 bit)" : "Ideal avalanche: ~50% (128 bits)", w - 14, ly + 0.5);
    }
  }

  // ==========================================================================
  // 3. Diffie-Hellman Key Exchange Schematic Renderer
  // ==========================================================================
  function drawArrow(ctx, x1, y1, x2, y2, color, headSize) {
    var hs = headSize || 5.5;
    var angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hs * Math.cos(angle - Math.PI / 6), y2 - hs * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - hs * Math.cos(angle + Math.PI / 6), y2 - hs * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function fmtVal(val) {
    if (val === undefined || val === null) return "--";
    return String(val);
  }

  function drawDiffieHellmanCanvas(canvas, dhState, opts) {
    var setup = setupCanvas(canvas, 320);
    if (!setup) return;
    var ctx = setup.ctx;
    var w = setup.width;
    var h = setup.height;
    var options = opts || {};
    var isTr = options.lang === "tr";
    var reducedMotion = Boolean(options.reducedMotion);
    var tSec = getAnimTimeSec(reducedMotion);

    drawBackdrop(ctx, w, h, true);

    if (!dhState || typeof dhState !== "object") {
      drawPlaceholder(
        ctx,
        w,
        h,
        isTr ? "Diffie-Hellman Şeması Hazır" : "Diffie-Hellman Exchange Ready",
        isTr ? "Gizli a/b anahtarlarını ayarlayıp değişimi görün" : "Adjust Alice/Bob secrets to inspect the public wire"
      );
      return;
    }

    var compact = w < 520;
    var tiny = w < 390;

    var p = fmtVal(dhState.p);
    var g = fmtVal(dhState.g);
    var aSec = fmtVal(dhState.aliceSecret);
    var bSec = fmtVal(dhState.bobSecret);
    var pubA = fmtVal(dhState.alicePublic);
    var pubB = fmtVal(dhState.bobPublic);
    var kAlice = fmtVal(dhState.aliceShared);
    var kBob = fmtVal(dhState.bobShared);
    var match = Boolean(dhState.match);
    var eveSees = dhState.eveSees && typeof dhState.eveSees === "object"
      ? dhState.eveSees
      : { p: p, g: g, A: pubA, B: pubB };

    // ------------------------------------------------------------------------
    // Header
    // ------------------------------------------------------------------------
    var headerH = 34;
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.text;
    ctx.font = fontStr("700", tiny ? 9.5 : 10.5, FONTS.display);
    ctx.fillText(
      tiny
        ? (isTr ? "DH ANAHTAR DEĞİŞİMİ" : "DIFFIE-HELLMAN")
        : (isTr ? "DIFFIE-HELLMAN ANAHTAR DEĞİŞİMİ" : "DIFFIE-HELLMAN KEY EXCHANGE"),
      14,
      18
    );

    var pubBadge = isTr ? "AÇIK: p=" + p + " g=" + g : "PUBLIC: p=" + p + " g=" + g;
    ctx.font = fontStr("600", tiny ? 8 : 8.8, FONTS.mono);
    var pbW = Math.min(w * 0.45, ctx.measureText(pubBadge).width + 14);
    var pbText = fitText(ctx, pubBadge, pbW - 10);
    drawBadge(
      ctx,
      w - 12 - (ctx.measureText(pbText).width + 14),
      9,
      pbText,
      COLORS.amber,
      COLORS.amberSoft,
      "rgba(245,158,11,0.42)",
      fontStr("600", tiny ? 8 : 8.8, FONTS.mono),
      7,
      18
    );

    ctx.strokeStyle = "rgba(244, 239, 232, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, headerH);
    ctx.lineTo(w - 12, headerH);
    ctx.stroke();

    // ------------------------------------------------------------------------
    // 3-Column Schematic Geometry
    // ------------------------------------------------------------------------
    var padX = tiny ? 10 : compact ? 14 : 24;
    var gap = tiny ? 10 : compact ? 18 : 28;
    var availW = w - padX * 2 - gap * 2;
    var sideW = Math.floor(availW * (tiny ? 0.31 : 0.29));
    var midW = availW - sideW * 2;

    var aliceX = padX;
    var midX = aliceX + sideW + gap;
    var bobX = midX + midW + gap;
    var aliceCx = aliceX + sideW / 2;
    var midCx = midX + midW / 2;
    var bobCx = bobX + sideW / 2;

    var topRowY = headerH + 16;
    var sharedBadgeH = tiny ? 48 : 54;
    var sharedY = h - sharedBadgeH - 14;
    var mainCardH = Math.max(122, sharedY - topRowY - 18);

    // ------------------------------------------------------------------------
    // Alice (Left) & Bob (Right) Cards
    // ------------------------------------------------------------------------
    function drawEndpointCard(x, y, cw, ch, name, roleColor, secretName, secretVal, pubLabel, pubVal) {
      // Main card container
      ctx.fillStyle = COLORS.surface;
      roundRect(ctx, x, y, cw, ch, 10);
      ctx.fill();
      ctx.strokeStyle = COLORS.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Header band
      ctx.fillStyle = roleColor;
      ctx.beginPath();
      ctx.arc(x + (tiny ? 10 : 14), y + 17, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", tiny ? 9.5 : 11, FONTS.display);
      ctx.fillText(name, x + (tiny ? 18 : 23), y + 17.5);

      // Private Emerald Lock Card inside
      var lockPad = tiny ? 6 : 10;
      var lockX = x + lockPad;
      var lockY = y + 32;
      var lockW = cw - lockPad * 2;
      var lockH = Math.min(68, Math.max(54, ch - 78));

      ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
      roundRect(ctx, lockX, lockY, lockW, lockH, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      drawLockIcon(ctx, x + cw / 2, lockY + 14, tiny ? 8 : 9.5, COLORS.emerald);

      ctx.textAlign = "center";
      ctx.fillStyle = COLORS.emerald;
      ctx.font = fontStr("600", tiny ? 6.8 : 7.8, FONTS.mono);
      ctx.fillText(isTr ? "GİZLİ ANAHTAR" : "PRIVATE", x + cw / 2, lockY + (tiny ? 29 : 31));

      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", tiny ? 9.5 : 12, FONTS.mono);
      ctx.fillText(fitText(ctx, secretName + " = " + secretVal, lockW - 8), x + cw / 2, lockY + lockH - (tiny ? 12 : 14));

      // Public value line below lock card
      var pubY = lockY + lockH + (ch - (lockY - y + lockH)) / 2;
      ctx.fillStyle = COLORS.muted;
      ctx.font = fontStr("", tiny ? 7 : 8.2, FONTS.mono);
      ctx.fillText(fitText(ctx, pubLabel, cw - 8), x + cw / 2, pubY - 7);

      ctx.fillStyle = roleColor;
      ctx.font = fontStr("700", tiny ? 8.5 : 10, FONTS.mono);
      ctx.fillText(fitText(ctx, pubVal, cw - 8), x + cw / 2, pubY + 7);
    }

    drawEndpointCard(
      aliceX, topRowY, sideW, mainCardH,
      "ALICE", COLORS.copper, "a", aSec,
      compact ? "A = g^a mod p" : "Public A = g^a mod p",
      "A = " + pubA
    );
    drawEndpointCard(
      bobX, topRowY, sideW, mainCardH,
      "BOB", COLORS.cyan, "b", bSec,
      compact ? "B = g^b mod p" : "Public B = g^b mod p",
      "B = " + pubB
    );

    // ------------------------------------------------------------------------
    // Public Wire Arrows & Eve Intercept Taps
    // (draw vertical tap lines BEFORE pill labels so text stays crisp)
    // ------------------------------------------------------------------------
    var wireTopY = topRowY + (tiny ? 14 : 18);
    var arrowAtoBY = wireTopY;
    var arrowBtoAY = wireTopY + (tiny ? 22 : 28);
    var wireLeftX = aliceX + sideW + 3;
    var wireRightX = bobX - 3;
    var eveY = arrowBtoAY + (tiny ? 24 : 26);
    var eveH = Math.max(66, (topRowY + mainCardH) - eveY);

    // Subtle vertical intercept tap lines connecting wires -> Eve frame
    ctx.save();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(midCx - 16, arrowAtoBY);
    ctx.lineTo(midCx - 16, eveY);
    ctx.moveTo(midCx + 16, arrowBtoAY);
    ctx.lineTo(midCx + 16, eveY);
    ctx.stroke();
    ctx.restore();

    // Top Arrow: Alice -> Bob (A = g^a mod p)
    drawArrow(ctx, wireLeftX, arrowAtoBY, wireRightX, arrowAtoBY, COLORS.copper, 5.5);
    var labelA = compact ? "A = " + pubA : "A = g^a mod p (" + pubA + ")";
    ctx.font = fontStr("700", tiny ? 7.5 : 8.5, FONTS.mono);
    var fittedA = fitText(ctx, labelA, wireRightX - wireLeftX - 18);
    var laW = ctx.measureText(fittedA).width + 10;
    ctx.fillStyle = COLORS.bg;
    roundRect(ctx, midCx - laW / 2, arrowAtoBY - 15, laW, 14, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.copper;
    ctx.textAlign = "center";
    ctx.fillText(fittedA, midCx, arrowAtoBY - 8);

    // Moving copper photon dot on A->B wire
    if (!reducedMotion) {
      var p1 = (tSec * 0.48) % 1;
      var dot1X = wireLeftX + 6 + p1 * (wireRightX - wireLeftX - 12);
      ctx.save();
      ctx.fillStyle = COLORS.copper;
      ctx.shadowColor = COLORS.copperGlow;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(dot1X, arrowAtoBY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bottom Arrow: Bob -> Alice (B = g^b mod p)
    drawArrow(ctx, wireRightX, arrowBtoAY, wireLeftX, arrowBtoAY, COLORS.cyan, 5.5);
    var labelB = compact ? "B = " + pubB : "B = g^b mod p (" + pubB + ")";
    ctx.font = fontStr("700", tiny ? 7.5 : 8.5, FONTS.mono);
    var fittedB = fitText(ctx, labelB, wireRightX - wireLeftX - 18);
    var lbW = ctx.measureText(fittedB).width + 10;
    ctx.fillStyle = COLORS.bg;
    roundRect(ctx, midCx - lbW / 2, arrowBtoAY + 2, lbW, 14, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.cyan;
    ctx.textAlign = "center";
    ctx.fillText(fittedB, midCx, arrowBtoAY + 9);

    if (!reducedMotion) {
      var p2 = (tSec * 0.48 + 0.5) % 1;
      var dot2X = wireRightX - 6 - p2 * (wireRightX - wireLeftX - 12);
      ctx.save();
      ctx.fillStyle = COLORS.cyan;
      ctx.shadowColor = COLORS.cyanGlow;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(dot2X, arrowBtoAY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // Center Eve Eavesdropper Intercept Frame (below the two arrows)
    // ------------------------------------------------------------------------

    ctx.save();
    ctx.fillStyle = "rgba(244, 63, 94, 0.06)";
    roundRect(ctx, midX, eveY, midW, eveH, 9);
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 158, 11, 0.62)";
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();

    drawEyeIcon(ctx, midCx, eveY + 14, tiny ? 7.5 : 8.5, COLORS.amber);
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.amber;
    ctx.font = fontStr("700", tiny ? 7.5 : 8.8, FONTS.display);
    ctx.fillText(isTr ? (tiny ? "EVE (DİNLER)" : "EVE · AÇIK KANAL") : (tiny ? "EVE (SNIFFS)" : "EVE · INTERCEPT"), midCx, eveY + 27);

    // Exposed p, g, A, B grid inside Eve box
    var eveLine1 = "p=" + fmtVal(eveSees.p) + "  g=" + fmtVal(eveSees.g);
    var eveLine2 = "A=" + fmtVal(eveSees.A) + "  B=" + fmtVal(eveSees.B);
    ctx.fillStyle = COLORS.text;
    ctx.font = fontStr("600", tiny ? 7.5 : 9, FONTS.mono);
    var midRowY = eveY + Math.max(43, eveH * 0.62);
    ctx.fillText(fitText(ctx, eveLine1, midW - 10), midCx, midRowY - 6);
    ctx.fillStyle = "#fde68a";
    ctx.fillText(fitText(ctx, eveLine2, midW - 10), midCx, midRowY + 8);

    // ------------------------------------------------------------------------
    // Bottom Row: Synchronized Shared Secret K (Alice / Eve ? / Bob)
    // ------------------------------------------------------------------------
    // Vertical flow connectors down to Shared Secret badges
    var kColor = match ? COLORS.emerald : COLORS.crimson;
    var kBg = match ? COLORS.emeraldSoft : COLORS.crimsonSoft;
    var kBorder = match ? COLORS.emerald : COLORS.crimson;

    drawArrow(ctx, aliceCx, topRowY + mainCardH, aliceCx, sharedY - 2, kColor, 4.5);
    drawArrow(ctx, bobCx, topRowY + mainCardH, bobCx, sharedY - 2, kColor, 4.5);

    // Subtle dashed horizontal sync indicator between Alice K and Bob K behind Eve
    ctx.save();
    ctx.strokeStyle = match ? "rgba(52, 211, 153, 0.35)" : "rgba(244, 63, 94, 0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(aliceX + sideW, sharedY + sharedBadgeH / 2);
    ctx.lineTo(midX, sharedY + sharedBadgeH / 2);
    ctx.moveTo(midX + midW, sharedY + sharedBadgeH / 2);
    ctx.lineTo(bobX, sharedY + sharedBadgeH / 2);
    ctx.stroke();
    ctx.restore();

    function drawSharedBadge(x, y, cw, ch, value, subLabel) {
      ctx.save();
      if (match) {
        ctx.shadowColor = COLORS.emeraldGlow;
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = kBg;
      roundRect(ctx, x, y, cw, ch, 8);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = kBorder;
      ctx.lineWidth = 1.25;
      roundRect(ctx, x, y, cw, ch, 8);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = kColor;
      ctx.font = fontStr("600", tiny ? 6.8 : 7.8, FONTS.mono);
      ctx.fillText(fitText(ctx, subLabel, cw - 8), x + cw / 2, y + (tiny ? 14 : 16));

      ctx.fillStyle = COLORS.text;
      ctx.font = fontStr("700", tiny ? 9.5 : 12, FONTS.mono);
      ctx.fillText(fitText(ctx, "K = " + value, cw - 8), x + cw / 2, y + ch - (tiny ? 16 : 18));
    }

    drawSharedBadge(
      aliceX, sharedY, sideW, sharedBadgeH, kAlice,
      isTr ? "ORTAK SIR K" : "SHARED SECRET K"
    );
    drawSharedBadge(
      bobX, sharedY, sideW, sharedBadgeH, kBob,
      isTr ? "ORTAK SIR K" : "SHARED SECRET K"
    );

    // Eve's inability badge (?)
    ctx.save();
    ctx.fillStyle = COLORS.crimsonSoft;
    roundRect(ctx, midX, sharedY, midW, sharedBadgeH, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 63, 94, 0.55)";
    ctx.lineWidth = 1.15;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.crimson;
    ctx.font = fontStr("700", tiny ? 11 : 13, FONTS.mono);
    ctx.fillText("K = ?", midCx, sharedY + (tiny ? 18 : 19));

    ctx.fillStyle = COLORS.muted;
    ctx.font = fontStr("", tiny ? 6.8 : 8, FONTS.mono);
    ctx.fillText(
      fitText(ctx, isTr ? (tiny ? "Bulamaz (a,b yok)" : "Hesaplayamaz · a,b gizli") : (tiny ? "No a,b · Blind" : "Cannot derive · a,b hidden"), midW - 10),
      midCx,
      sharedY + sharedBadgeH - (tiny ? 13 : 14)
    );
  }

  // ==========================================================================
  // Public Namespace Export
  // ==========================================================================
  global.PacketVisuals = {
    drawTopologyCanvas: drawTopologyCanvas,
    drawAvalancheMatrix: drawAvalancheMatrix,
    drawDiffieHellmanCanvas: drawDiffieHellmanCanvas
  };
})(window);
