/**
 * QuantDesk — Canvas Charting Engine (Zero-Dependency)
 * Warm Matte Dark Quant Terminal renderer for Order Book Depth,
 * Avellaneda-Stoikov Market-Making PnL/Inventory, Monte Carlo GBM Fan,
 * and Terminal Price Distribution + VaR 95% Histogram.
 *
 * Exposes: window.QuantCharts = {
 *   drawDepthChart,
 *   drawMarketMakerChart,
 *   drawMonteCarloChart,
 *   drawHistogramChart
 * }
 */
(function (global) {
  "use strict";

  // ============================================================================
  // Visual Design Tokens (Warm Matte Dark Quant Terminal)
  // ============================================================================
  const THEME = Object.freeze({
    bg: "#100e0c",
    surface: "#1a1714",
    grid: "rgba(255, 248, 240, 0.06)",
    axisLine: "rgba(255, 248, 240, 0.14)",
    zeroLine: "rgba(255, 248, 240, 0.24)",
    border: "#2b2621",
    muted: "#9e9589",
    text: "#e7e2da",
    bright: "#f7f3ec",
    accent: "#e08e45", // Burnished copper
    bid: "#34d399", // Emerald
    ask: "#f43f5e", // Crimson
    pathStroke: "rgba(231, 226, 218, 0.14)",
    bandFill: "rgba(224, 142, 69, 0.10)",
    bandStroke: "rgba(224, 142, 69, 0.68)",
    midTrace: "rgba(158, 149, 137, 0.62)",
    font: '11px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSmall: '10px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontBold: '600 11px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSmallBold: '600 10px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  });

  // ============================================================================
  // Numeric, Formatting & Geometry Helpers
  // ============================================================================
  function isFiniteNum(value) {
    return typeof value === "number" && Number.isFinite(value);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function fmtPrice(value, decimals) {
    if (!isFiniteNum(value)) return "--";
    const d = typeof decimals === "number" ? decimals : 2;
    const sign = value < 0 ? "-" : "";
    return sign + "$" + Math.abs(value).toFixed(d);
  }

  function fmtSignedCurrency(value, decimals) {
    if (!isFiniteNum(value)) return "--";
    const d = typeof decimals === "number" ? decimals : 2;
    const abs = Math.abs(value);
    const formatted = abs >= 1000 ? (abs / 1000).toFixed(1) + "k" : abs.toFixed(d);
    if (abs < 1e-9) return "$0.00";
    return (value > 0 ? "+$" : "-$") + formatted;
  }

  function fmtCompact(value) {
    if (!isFiniteNum(value)) return "--";
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1e6) return sign + (abs / 1e6).toFixed(1) + "M";
    if (abs >= 1e3) return sign + (abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1) + "k";
    if (Math.abs(abs - Math.round(abs)) < 1e-6) return sign + Math.round(abs).toString();
    return sign + abs.toFixed(1);
  }

  /**
   * Computes clean "1-2-5" human-readable axis ticks for [min, max].
   */
  function computeNiceTicks(min, max, targetCount) {
    const count = Math.max(2, targetCount || 5);
    if (!isFiniteNum(min) || !isFiniteNum(max)) return [];
    if (Math.abs(max - min) < 1e-12) return [min];

    const rawStep = (max - min) / (count - 1);
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    let niceNorm;
    if (normalized <= 1.2) niceNorm = 1;
    else if (normalized <= 2.4) niceNorm = 2;
    else if (normalized <= 3.6) niceNorm = 2.5;
    else if (normalized <= 6.5) niceNorm = 5;
    else niceNorm = 10;

    const step = niceNorm * magnitude;
    const start = Math.ceil((min - step * 1e-6) / step) * step;
    const ticks = [];
    const maxTicks = count + 4;
    for (let v = start, i = 0; v <= max + step * 1e-6 && i < maxTicks; v += step, i++) {
      // Avoid -0 display artifact
      ticks.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    }
    if (ticks.length < 2) {
      return [min, (min + max) / 2, max];
    }
    return ticks;
  }

  /**
   * High-DPI canvas setup. Safely returns null when hidden (0x0) or invalid
   * so background tabs never throw or allocate invalid buffers.
   */
  function setupCanvas(canvas) {
    if (!canvas || typeof canvas.getContext !== "function") return null;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (!isFiniteNum(width) || !isFiniteNum(height) || width <= 0 || height <= 0) {
      return null;
    }

    const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    const pixelW = Math.max(1, Math.round(width * dpr));
    const pixelH = Math.max(1, Math.round(height * dpr));

    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = THEME.bg;
    ctx.fillRect(0, 0, width, height);

    return { ctx, width, height, dpr };
  }

  /**
   * Draws a rounded pill badge for crosshair labels and right-margin readouts.
   */
  function drawPill(ctx, text, cx, cy, opts) {
    const options = opts || {};
    const font = options.font || THEME.fontSmallBold;
    const padX = options.padX !== undefined ? options.padX : 6;
    const pillH = options.height !== undefined ? options.height : 17;
    const radius = options.radius !== undefined ? options.radius : 3;
    const bg = options.bg || THEME.surface;
    const border = options.border || THEME.border;
    const color = options.color || THEME.bright;

    ctx.save();
    ctx.font = font;
    const textW = ctx.measureText(text).width;
    const boxW = textW + padX * 2;
    const x = cx - boxW / 2;
    const y = cy - pillH / 2;

    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + boxW - radius, y);
    ctx.quadraticCurveTo(x + boxW, y, x + boxW, y + radius);
    ctx.lineTo(x + boxW, y + pillH - radius);
    ctx.quadraticCurveTo(x + boxW, y + pillH, x + boxW - radius, y + pillH);
    ctx.lineTo(x + radius, y + pillH);
    ctx.quadraticCurveTo(x, y + pillH, x, y + pillH - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();

    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();

    return { x, y, width: boxW, height: pillH };
  }

  /**
   * Renders a clean empty-state frame when no data is available yet.
   */
  function drawEmptyState(ctx, width, height, message) {
    ctx.save();
    ctx.strokeStyle = THEME.grid;
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    ctx.font = THEME.font;
    ctx.fillStyle = THEME.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message || "No data available", width / 2, height / 2);
    ctx.restore();
  }

  /**
   * Resolves vertical collisions among right-margin value badges so labels
   * stay readable even when two curves terminate near the same pixel row.
   */
  function layoutVerticalBadges(items, minY, maxY, minGap) {
    if (!items.length) return [];
    const sorted = items
      .map(function (item) {
        return Object.assign({}, item, { y: clamp(item.idealY, minY, maxY) });
      })
      .sort(function (a, b) {
        return a.y - b.y;
      });

    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].y - sorted[i - 1].y < minGap) {
        sorted[i].y = sorted[i - 1].y + minGap;
      }
    }
    if (sorted[sorted.length - 1].y > maxY) {
      sorted[sorted.length - 1].y = maxY;
      for (let i = sorted.length - 2; i >= 0; i--) {
        if (sorted[i + 1].y - sorted[i].y < minGap) {
          sorted[i].y = sorted[i + 1].y - minGap;
        }
      }
    }
    for (let i = 0; i < sorted.length; i++) {
      sorted[i].y = clamp(sorted[i].y, minY, maxY);
    }
    return sorted;
  }

  // ============================================================================
  // 1. Order Book Stepped Depth Mountain Chart
  // ============================================================================
  function drawDepthChart(canvas, snapshot) {
    const env = setupCanvas(canvas);
    if (!env) return;
    const { ctx, width, height } = env;

    const rawBids = snapshot && Array.isArray(snapshot.bids) ? snapshot.bids : [];
    const rawAsks = snapshot && Array.isArray(snapshot.asks) ? snapshot.asks : [];

    // Normalize & sort bids descending (bestBid first), asks ascending (bestAsk first)
    const bids = rawBids
      .filter(function (b) {
        return b && isFiniteNum(b.price) && (isFiniteNum(b.totalQty) || isFiniteNum(b.qty));
      })
      .map(function (b) {
        return {
          price: b.price,
          totalQty: isFiniteNum(b.totalQty) ? Math.max(0, b.totalQty) : Math.max(0, b.qty)
        };
      })
      .sort(function (a, b) {
        return b.price - a.price;
      });

    const asks = rawAsks
      .filter(function (a) {
        return a && isFiniteNum(a.price) && (isFiniteNum(a.totalQty) || isFiniteNum(a.qty));
      })
      .map(function (a) {
        return {
          price: a.price,
          totalQty: isFiniteNum(a.totalQty) ? Math.max(0, a.totalQty) : Math.max(0, a.qty)
        };
      })
      .sort(function (a, b) {
        return a.price - b.price;
      });

    if (bids.length === 0 && asks.length === 0) {
      drawEmptyState(ctx, width, height, "Order book empty — awaiting liquidity");
      return;
    }

    const pad = {
      top: 32,
      right: 16,
      bottom: 26,
      left: width < 360 ? 44 : 52
    };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);
    const plotRight = pad.left + plotW;
    const plotBottom = pad.top + plotH;

    // Resolve mid-price and symmetric X-axis bounds around mid-price
    const bestBid = isFiniteNum(snapshot && snapshot.bestBid)
      ? snapshot.bestBid
      : bids.length
      ? bids[0].price
      : NaN;
    const bestAsk = isFiniteNum(snapshot && snapshot.bestAsk)
      ? snapshot.bestAsk
      : asks.length
      ? asks[0].price
      : NaN;

    let midPrice = isFiniteNum(snapshot && snapshot.midPrice) ? snapshot.midPrice : NaN;
    if (!isFiniteNum(midPrice)) {
      if (isFiniteNum(bestBid) && isFiniteNum(bestAsk)) {
        midPrice = (bestBid + bestAsk) / 2;
      } else if (isFiniteNum(bestBid)) {
        midPrice = bestBid;
      } else {
        midPrice = bestAsk;
      }
    }

    const lowestBidPrice = bids.length ? bids[bids.length - 1].price : midPrice;
    const highestAskPrice = asks.length ? asks[asks.length - 1].price : midPrice;
    const leftSpan = Math.max(0, midPrice - lowestBidPrice);
    const rightSpan = Math.max(0, highestAskPrice - midPrice);
    const minSpan = Math.max(0.1, Math.abs(midPrice) * 0.002);
    const halfSpan = Math.max(leftSpan, rightSpan, minSpan) * 1.06;

    const minPrice = midPrice - halfSpan;
    const maxPrice = midPrice + halfSpan;

    let maxVol = 0;
    for (let i = 0; i < bids.length; i++) {
      if (bids[i].totalQty > maxVol) maxVol = bids[i].totalQty;
    }
    for (let i = 0; i < asks.length; i++) {
      if (asks[i].totalQty > maxVol) maxVol = asks[i].totalQty;
    }
    maxVol = maxVol > 0 ? maxVol * 1.12 : 10;

    function xOf(price) {
      return pad.left + ((price - minPrice) / (maxPrice - minPrice)) * plotW;
    }
    function yOf(vol) {
      return plotBottom - (vol / maxVol) * plotH;
    }

    // Horizontal gridlines & cumulative volume Y-axis ticks
    const yTicks = computeNiceTicks(0, maxVol, 5);
    ctx.save();
    ctx.font = THEME.font;
    ctx.lineWidth = 1;
    for (let i = 0; i < yTicks.length; i++) {
      const val = yTicks[i];
      const y = yOf(val);
      if (y < pad.top - 1 || y > plotBottom + 1) continue;
      ctx.strokeStyle = i === 0 ? THEME.axisLine : THEME.grid;
      ctx.beginPath();
      ctx.moveTo(pad.left, Math.round(y) + 0.5);
      ctx.lineTo(plotRight, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(fmtCompact(val), pad.left - 8, y);
    }

    // Vertical gridlines & price X-axis ticks
    const xTickTarget = clamp(Math.floor(plotW / 86), 3, 7);
    const xTicks = computeNiceTicks(minPrice, maxPrice, xTickTarget);
    for (let i = 0; i < xTicks.length; i++) {
      const price = xTicks[i];
      const x = xOf(price);
      if (x < pad.left + 8 || x > plotRight - 8) continue;
      ctx.strokeStyle = THEME.grid;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, pad.top);
      ctx.lineTo(Math.round(x) + 0.5, plotBottom);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(fmtPrice(price, 2), x, plotBottom + 7);
    }
    ctx.restore();

    // Helper to build and render one stepped cumulative side
    function drawSide(levels, isBid) {
      if (!levels.length) return;
      const strokeColor = isBid ? THEME.bid : THEME.ask;
      const grad = ctx.createLinearGradient(0, pad.top, 0, plotBottom);
      if (isBid) {
        grad.addColorStop(0, "rgba(52, 211, 153, 0.28)");
        grad.addColorStop(1, "rgba(52, 211, 153, 0.03)");
      } else {
        grad.addColorStop(0, "rgba(244, 63, 94, 0.28)");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.03)");
      }

      // Build stepped vertices from best level outward
      const pts = [];
      for (let i = 0; i < levels.length; i++) {
        const px = clamp(xOf(levels[i].price), pad.left, plotRight);
        const py = clamp(yOf(levels[i].totalQty), pad.top, plotBottom);
        if (i === 0) {
          pts.push({ x: px, y: plotBottom });
          pts.push({ x: px, y: py });
        } else {
          // Horizontal shelf from previous level's depth to this price, then step up
          pts.push({ x: px, y: pts[pts.length - 1].y });
          pts.push({ x: px, y: py });
        }
      }
      // Subtle outer shelf to plot edge for institutional depth feel
      const outerX = isBid ? pad.left : plotRight;
      const lastPt = pts[pts.length - 1];
      if ((isBid && lastPt.x > outerX) || (!isBid && lastPt.x < outerX)) {
        pts.push({ x: outerX, y: lastPt.y });
      }

      // Fill area under stepped mountain
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(pts[pts.length - 1].x, plotBottom);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Stroke stepped profile (skip the bottom baseline drop)
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = "miter";
      ctx.stroke();

      // Crisp best-level marker dot
      ctx.beginPath();
      ctx.arc(pts[1].x, pts[1].y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
      ctx.restore();
    }

    drawSide(bids, true);
    drawSide(asks, false);

    // Vertical dashed copper mid-price crosshair
    const midX = clamp(xOf(midPrice), pad.left, plotRight);
    ctx.save();
    ctx.strokeStyle = THEME.accent;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(Math.round(midX) + 0.5, pad.top - 4);
    ctx.lineTo(Math.round(midX) + 0.5, plotBottom);
    ctx.stroke();
    ctx.restore();

    // Top crosshair label: MID $100.00 · SPREAD X bps
    let spreadBps = snapshot && isFiniteNum(snapshot.spreadBps) ? snapshot.spreadBps : NaN;
    if (!isFiniteNum(spreadBps) && isFiniteNum(bestBid) && isFiniteNum(bestAsk) && midPrice > 0) {
      spreadBps = ((bestAsk - bestBid) / midPrice) * 10000;
    }
    const spreadText = isFiniteNum(spreadBps) ? spreadBps.toFixed(1) : "--";
    const midLabel = "MID " + fmtPrice(midPrice, 2) + " · SPREAD " + spreadText + " bps";

    ctx.save();
    ctx.font = THEME.fontSmallBold;
    const estW = ctx.measureText(midLabel).width + 14;
    const pillCx = clamp(midX, pad.left + estW / 2, plotRight - estW / 2);
    ctx.restore();

    drawPill(ctx, midLabel, pillCx, 13, {
      bg: "rgba(26, 23, 20, 0.94)",
      border: "rgba(224, 142, 69, 0.55)",
      color: THEME.bright,
      font: THEME.fontSmallBold,
      height: 18,
      padX: 7
    });

    // Subtle side corner legend tags
    if (plotW > 240) {
      ctx.save();
      ctx.font = THEME.fontSmallBold;
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(52, 211, 153, 0.85)";
      ctx.textAlign = "left";
      ctx.fillText("BIDS", pad.left + 6, pad.top + 4);

      ctx.fillStyle = "rgba(244, 63, 94, 0.85)";
      ctx.textAlign = "right";
      ctx.fillText("ASKS", plotRight - 6, pad.top + 4);
      ctx.restore();
    }
  }

  // ============================================================================
  // 2. Market-Maker Dual-Pane Chart (Top 66% Equity + Mid, Bottom 30% Inventory)
  // ============================================================================
  function drawMarketMakerChart(canvas, mmState) {
    const env = setupCanvas(canvas);
    if (!env) return;
    const { ctx, width, height } = env;

    const history = mmState && Array.isArray(mmState.history) ? mmState.history : [];
    const pad = {
      top: 22,
      right: width < 380 ? 58 : 70,
      bottom: 22,
      left: width < 380 ? 48 : 56
    };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const innerH = Math.max(40, height - pad.top - pad.bottom);

    // Dual-pane geometry: Top ~65% Equity/Mid, clean separator gap, Bottom ~30% Inventory
    const paneGap = Math.max(15, Math.round(innerH * 0.055));
    const usableH = Math.max(36, innerH - paneGap);
    const topH = Math.max(20, Math.round(usableH * 0.68));
    const botTop = pad.top + topH + paneGap;
    const botH = Math.max(16, usableH - topH);
    const topBottom = pad.top + topH;
    const botBottom = botTop + botH;
    const plotRight = pad.left + plotW;

    if (history.length === 0) {
      drawEmptyState(ctx, width, height, "Press Play or Step to simulate market-making PnL");
      return;
    }

    const n = history.length;
    function xOfIndex(i) {
      if (n <= 1) return pad.left + plotW * 0.5;
      return pad.left + (i / (n - 1)) * plotW;
    }

    // ---- Top Pane Ranges: Equity & Secondary Mid-Price ----
    let eqMin = 0;
    let eqMax = 0;
    let midMin = Infinity;
    let midMax = -Infinity;
    let maxObsInv = 0;

    for (let i = 0; i < n; i++) {
      const h = history[i];
      if (!h) continue;
      if (isFiniteNum(h.equity)) {
        if (h.equity < eqMin) eqMin = h.equity;
        if (h.equity > eqMax) eqMax = h.equity;
      }
      if (isFiniteNum(h.mid)) {
        if (h.mid < midMin) midMin = h.mid;
        if (h.mid > midMax) midMax = h.mid;
      }
      if (isFiniteNum(h.inventory)) {
        const absInv = Math.abs(h.inventory);
        if (absInv > maxObsInv) maxObsInv = absInv;
      }
    }

    if (eqMax - eqMin < 1) {
      eqMin -= 2;
      eqMax += 2;
    } else {
      const eqPad = (eqMax - eqMin) * 0.14;
      eqMin -= eqPad;
      eqMax += eqPad;
    }

    if (!isFiniteNum(midMin) || !isFiniteNum(midMax)) {
      const fallbackMid = isFiniteNum(mmState && mmState.midPrice) ? mmState.midPrice : 100;
      midMin = fallbackMid - 0.5;
      midMax = fallbackMid + 0.5;
    } else if (midMax - midMin < 0.05) {
      midMin -= 0.5;
      midMax += 0.5;
    } else {
      const midPad = (midMax - midMin) * 0.16;
      midMin -= midPad;
      midMax += midPad;
    }

    const maxInvParam =
      isFiniteNum(mmState && mmState.maxInventory) && mmState.maxInventory > 0
        ? mmState.maxInventory
        : 100;
    const invBound = Math.max(maxInvParam, maxObsInv, 1);

    function yOfEq(val) {
      return topBottom - ((val - eqMin) / (eqMax - eqMin)) * topH;
    }
    function yOfMid(val) {
      return topBottom - ((val - midMin) / (midMax - midMin)) * topH;
    }
    function yOfInv(val) {
      const midY = botTop + botH / 2;
      return midY - (clamp(val, -invBound, invBound) / invBound) * (botH * 0.44);
    }

    // ---- Gridlines & Pane Headers ----
    const eqTicks = computeNiceTicks(eqMin, eqMax, 4);
    ctx.save();
    ctx.font = THEME.font;
    ctx.lineWidth = 1;
    for (let i = 0; i < eqTicks.length; i++) {
      const v = eqTicks[i];
      const y = yOfEq(v);
      if (y < pad.top - 1 || y > topBottom + 1) continue;
      ctx.strokeStyle = THEME.grid;
      ctx.beginPath();
      ctx.moveTo(pad.left, Math.round(y) + 0.5);
      ctx.lineTo(plotRight, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(fmtSignedCurrency(v, Math.abs(v) >= 100 ? 0 : 1), pad.left - 8, y);
    }

    // Vertical X-axis step ticks shared by both panes
    const xTickCount = clamp(Math.floor(plotW / 90), 3, 6);
    for (let k = 0; k < xTickCount; k++) {
      const idx = n === 1 ? 0 : Math.round((k / (xTickCount - 1)) * (n - 1));
      const x = xOfIndex(idx);
      ctx.strokeStyle = THEME.grid;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, pad.top);
      ctx.lineTo(Math.round(x) + 0.5, topBottom);
      ctx.moveTo(Math.round(x) + 0.5, botTop);
      ctx.lineTo(Math.round(x) + 0.5, botBottom);
      ctx.stroke();

      const stepVal =
        history[idx] && isFiniteNum(history[idx].step) ? history[idx].step : idx;
      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("t=" + stepVal, x, botBottom + 6);
    }

    // Pane titles
    ctx.font = THEME.fontSmallBold;
    ctx.textBaseline = "bottom";
    ctx.textAlign = "left";
    ctx.fillStyle = THEME.accent;
    ctx.fillText("EQUITY (PnL)", pad.left, pad.top - 5);

    const eqLabelW = ctx.measureText("EQUITY (PnL)").width;
    ctx.fillStyle = THEME.muted;
    ctx.fillText("  ·  -- MID-PRICE", pad.left + eqLabelW, pad.top - 5);

    ctx.fillStyle = THEME.muted;
    ctx.fillText("INVENTORY (q)", pad.left, botTop - 3);
    ctx.restore();

    // ---- Top Pane: $0 Baseline ----
    const yZero = clamp(yOfEq(0), pad.top, topBottom);
    ctx.save();
    ctx.strokeStyle = THEME.zeroLine;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.round(yZero) + 0.5);
    ctx.lineTo(plotRight, Math.round(yZero) + 0.5);
    ctx.stroke();
    ctx.restore();

    // ---- Top Pane: Secondary Mid-Price Dashed Trace ----
    ctx.save();
    ctx.beginPath();
    let startedMid = false;
    for (let i = 0; i < n; i++) {
      const m = history[i] && history[i].mid;
      if (!isFiniteNum(m)) continue;
      const x = xOfIndex(i);
      const y = yOfMid(m);
      if (!startedMid) {
        ctx.moveTo(x, y);
        startedMid = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = THEME.midTrace;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.restore();

    // ---- Top Pane: Equity Curve + Positive/Negative Baseline Shading ----
    const eqPts = [];
    for (let i = 0; i < n; i++) {
      const eq = history[i] && history[i].equity;
      if (!isFiniteNum(eq)) continue;
      eqPts.push({ x: xOfIndex(i), y: yOfEq(eq), value: eq });
    }

    if (eqPts.length >= 2) {
      function traceEquityArea() {
        ctx.beginPath();
        ctx.moveTo(eqPts[0].x, yZero);
        for (let i = 0; i < eqPts.length; i++) {
          ctx.lineTo(eqPts[i].x, eqPts[i].y);
        }
        ctx.lineTo(eqPts[eqPts.length - 1].x, yZero);
        ctx.closePath();
      }

      // Positive fill (above $0 baseline)
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, pad.top, plotW, Math.max(0, yZero - pad.top));
      ctx.clip();
      traceEquityArea();
      const posGrad = ctx.createLinearGradient(0, pad.top, 0, yZero);
      posGrad.addColorStop(0, "rgba(224, 142, 69, 0.24)");
      posGrad.addColorStop(1, "rgba(224, 142, 69, 0.02)");
      ctx.fillStyle = posGrad;
      ctx.fill();
      ctx.restore();

      // Negative fill (below $0 baseline)
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, yZero, plotW, Math.max(0, topBottom - yZero));
      ctx.clip();
      traceEquityArea();
      const negGrad = ctx.createLinearGradient(0, yZero, 0, topBottom);
      negGrad.addColorStop(0, "rgba(244, 63, 94, 0.04)");
      negGrad.addColorStop(1, "rgba(244, 63, 94, 0.24)");
      ctx.fillStyle = negGrad;
      ctx.fill();
      ctx.restore();

      // Equity stroke
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(eqPts[0].x, eqPts[0].y);
      for (let i = 1; i < eqPts.length; i++) {
        ctx.lineTo(eqPts[i].x, eqPts[i].y);
      }
      ctx.strokeStyle = THEME.accent;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    } else if (eqPts.length === 1) {
      ctx.save();
      ctx.fillStyle = THEME.accent;
      ctx.beginPath();
      ctx.arc(eqPts[0].x, eqPts[0].y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Highlight latest equity point
    if (eqPts.length > 0) {
      const lastEqPt = eqPts[eqPts.length - 1];
      ctx.save();
      ctx.fillStyle = THEME.accent;
      ctx.beginPath();
      ctx.arc(lastEqPt.x, lastEqPt.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Right-side value badges for top pane (Equity & Mid-Price)
    const lastEntry = history[n - 1] || {};
    const latestEq = isFiniteNum(mmState && mmState.totalEquity)
      ? mmState.totalEquity
      : isFiniteNum(lastEntry.equity)
      ? lastEntry.equity
      : 0;
    const latestMid = isFiniteNum(mmState && mmState.midPrice)
      ? mmState.midPrice
      : isFiniteNum(lastEntry.mid)
      ? lastEntry.mid
      : NaN;

    const rightBadges = [
      {
        text: fmtSignedCurrency(latestEq, Math.abs(latestEq) >= 100 ? 0 : 1),
        idealY: yOfEq(latestEq),
        border: "rgba(224, 142, 69, 0.65)",
        color: THEME.accent,
        bg: "rgba(26, 23, 20, 0.96)"
      }
    ];
    if (isFiniteNum(latestMid)) {
      rightBadges.push({
        text: fmtPrice(latestMid, 2),
        idealY: yOfMid(latestMid),
        border: "rgba(158, 149, 137, 0.45)",
        color: THEME.text,
        bg: "rgba(20, 18, 16, 0.94)"
      });
    }

    const laidOutTopBadges = layoutVerticalBadges(rightBadges, pad.top + 9, topBottom - 9, 19);
    const badgeCenterX = plotRight + (width - plotRight) / 2;
    for (let i = 0; i < laidOutTopBadges.length; i++) {
      const b = laidOutTopBadges[i];
      drawPill(ctx, b.text, badgeCenterX, b.y, {
        bg: b.bg,
        border: b.border,
        color: b.color,
        font: THEME.fontSmallBold,
        height: 16,
        padX: 5
      });
    }

    // ---- Bottom Pane (30%): Inventory (q) Bars ----
    const invZeroY = botTop + botH / 2;
    const invTopBoundY = yOfInv(maxInvParam);
    const invBotBoundY = yOfInv(-maxInvParam);

    ctx.save();
    // ±maxInventory guide lines
    ctx.strokeStyle = "rgba(255, 248, 240, 0.09)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.round(invTopBoundY) + 0.5);
    ctx.lineTo(plotRight, Math.round(invTopBoundY) + 0.5);
    ctx.moveTo(pad.left, Math.round(invBotBoundY) + 0.5);
    ctx.lineTo(plotRight, Math.round(invBotBoundY) + 0.5);
    ctx.stroke();

    // Zero midline
    ctx.strokeStyle = THEME.zeroLine;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.round(invZeroY) + 0.5);
    ctx.lineTo(plotRight, Math.round(invZeroY) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left ±maxInventory and 0 labels
    ctx.font = THEME.fontSmall;
    ctx.fillStyle = THEME.muted;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("+" + fmtCompact(maxInvParam), pad.left - 8, invTopBoundY);
    ctx.fillText("0", pad.left - 8, invZeroY);
    ctx.fillText("-" + fmtCompact(maxInvParam), pad.left - 8, invBotBoundY);

    // Inventory vertical bars
    const slotW = plotW / Math.max(1, n);
    const barW = clamp(slotW * 0.72, 1.5, 9);
    for (let i = 0; i < n; i++) {
      const inv = history[i] && isFiniteNum(history[i].inventory) ? history[i].inventory : 0;
      const cx = xOfIndex(i);
      const yVal = yOfInv(inv);
      const bx = cx - barW / 2;

      if (inv > 1e-6) {
        const h = Math.max(1.5, invZeroY - yVal);
        ctx.fillStyle = "rgba(52, 211, 153, 0.82)";
        ctx.fillRect(bx, invZeroY - h, barW, h);
      } else if (inv < -1e-6) {
        const h = Math.max(1.5, yVal - invZeroY);
        ctx.fillStyle = "rgba(244, 63, 94, 0.82)";
        ctx.fillRect(bx, invZeroY, barW, h);
      } else {
        ctx.fillStyle = "rgba(158, 149, 137, 0.35)";
        ctx.fillRect(bx, invZeroY - 0.5, barW, 1);
      }
    }
    ctx.restore();

    // Right-side inventory badge
    const latestInv = isFiniteNum(mmState && mmState.inventory)
      ? mmState.inventory
      : isFiniteNum(lastEntry.inventory)
      ? lastEntry.inventory
      : 0;
    const invColor = latestInv > 0 ? THEME.bid : latestInv < 0 ? THEME.ask : THEME.muted;
    const invSign = latestInv > 0 ? "+" : "";
    const invText = "q " + invSign + Math.round(latestInv);
    drawPill(ctx, invText, badgeCenterX, clamp(yOfInv(latestInv), botTop + 9, botBottom - 9), {
      bg: "rgba(26, 23, 20, 0.96)",
      border: latestInv > 0 ? "rgba(52, 211, 153, 0.5)" : latestInv < 0 ? "rgba(244, 63, 94, 0.5)" : THEME.border,
      color: invColor,
      font: THEME.fontSmallBold,
      height: 16,
      padX: 5
    });
  }

  // ============================================================================
  // 3. Monte Carlo GBM Paths Fan + Confidence Band Chart
  // ============================================================================
  function drawMonteCarloChart(canvas, mcResult) {
    const env = setupCanvas(canvas);
    if (!env) return;
    const { ctx, width, height } = env;

    const pathsSample = mcResult && Array.isArray(mcResult.pathsSample) ? mcResult.pathsSample : [];
    const p10 = mcResult && Array.isArray(mcResult.p10) ? mcResult.p10 : [];
    const p50 = mcResult && Array.isArray(mcResult.p50) ? mcResult.p50 : [];
    const p90 = mcResult && Array.isArray(mcResult.p90) ? mcResult.p90 : [];

    const maxLen = Math.max(
      p50.length,
      p10.length,
      p90.length,
      pathsSample.length && Array.isArray(pathsSample[0]) ? pathsSample[0].length : 0
    );

    if (!mcResult || maxLen < 2) {
      drawEmptyState(ctx, width, height, "Run Monte Carlo simulation to inspect GBM paths");
      return;
    }

    const steps =
      isFiniteNum(mcResult.steps) && mcResult.steps > 0 ? mcResult.steps : maxLen - 1;
    const S = isFiniteNum(mcResult.S) ? mcResult.S : p50[0];
    const K = isFiniteNum(mcResult.K) ? mcResult.K : NaN;
    const totalPaths = isFiniteNum(mcResult.totalPaths) ? mcResult.totalPaths : pathsSample.length;

    const pad = {
      top: 26,
      right: width < 380 ? 58 : 68,
      bottom: 26,
      left: width < 380 ? 48 : 54
    };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);
    const plotRight = pad.left + plotW;
    const plotBottom = pad.top + plotH;

    // Scan min/max prices across sample paths (capped at 40), percentiles, S, and K
    const visiblePaths = pathsSample.slice(0, 40);
    let minVal = Infinity;
    let maxVal = -Infinity;

    function includeVal(v) {
      if (!isFiniteNum(v)) return;
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }

    includeVal(S);
    for (let i = 0; i < p10.length; i++) includeVal(p10[i]);
    for (let i = 0; i < p50.length; i++) includeVal(p50[i]);
    for (let i = 0; i < p90.length; i++) includeVal(p90[i]);
    for (let p = 0; p < visiblePaths.length; p++) {
      const path = visiblePaths[p];
      if (!Array.isArray(path)) continue;
      for (let t = 0; t < path.length; t++) includeVal(path[t]);
    }
    // Include K if within reasonable range so extreme OTM strikes don't collapse the fan
    if (isFiniteNum(K) && isFiniteNum(minVal) && isFiniteNum(maxVal)) {
      const span = Math.max(1, maxVal - minVal);
      if (K >= minVal - span * 0.5 && K <= maxVal + span * 0.5) {
        includeVal(K);
      }
    }

    if (!isFiniteNum(minVal) || !isFiniteNum(maxVal)) {
      drawEmptyState(ctx, width, height, "Invalid Monte Carlo path data");
      return;
    }
    if (maxVal - minVal < 1e-4) {
      minVal -= 5;
      maxVal += 5;
    } else {
      const yPad = (maxVal - minVal) * 0.08;
      minVal = Math.max(0, minVal - yPad);
      maxVal += yPad;
    }

    function xOfStep(stepIdx, denom) {
      const d = denom > 0 ? denom : steps;
      return pad.left + (stepIdx / Math.max(1, d)) * plotW;
    }
    function yOfPrice(price) {
      return plotBottom - ((price - minVal) / (maxVal - minVal)) * plotH;
    }

    // Horizontal gridlines & Y-axis price ticks
    const yTicks = computeNiceTicks(minVal, maxVal, 5);
    ctx.save();
    ctx.font = THEME.font;
    ctx.lineWidth = 1;
    for (let i = 0; i < yTicks.length; i++) {
      const val = yTicks[i];
      const y = yOfPrice(val);
      if (y < pad.top - 1 || y > plotBottom + 1) continue;
      ctx.strokeStyle = i === 0 ? THEME.axisLine : THEME.grid;
      ctx.beginPath();
      ctx.moveTo(pad.left, Math.round(y) + 0.5);
      ctx.lineTo(plotRight, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(fmtPrice(val, maxVal - minVal < 5 ? 2 : 0), pad.left - 8, y);
    }

    // Vertical gridlines & time-step X-axis ticks
    const xTickCount = clamp(Math.floor(plotW / 76), 3, 6);
    for (let k = 0; k < xTickCount; k++) {
      const tStep = Math.round((k / (xTickCount - 1)) * steps);
      const x = xOfStep(tStep, steps);
      ctx.strokeStyle = THEME.grid;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, pad.top);
      ctx.lineTo(Math.round(x) + 0.5, plotBottom);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("t=" + tStep, x, plotBottom + 7);
    }
    ctx.restore();

    // Layer 1: Up to 40 sample GBM paths (ultra-fine translucent warm lines)
    ctx.save();
    ctx.strokeStyle = THEME.pathStroke;
    ctx.lineWidth = 1;
    for (let p = 0; p < visiblePaths.length; p++) {
      const path = visiblePaths[p];
      if (!Array.isArray(path) || path.length < 2) continue;
      const denom = path.length - 1;
      ctx.beginPath();
      let started = false;
      for (let t = 0; t < path.length; t++) {
        if (!isFiniteNum(path[t])) continue;
        const x = xOfStep(t, denom);
        const y = clamp(yOfPrice(path[t]), pad.top, plotBottom);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();

    // Layer 2: Shaded P10..P90 confidence band
    const bandLen = Math.min(p10.length, p90.length);
    if (bandLen >= 2) {
      const bandDenom = bandLen - 1;
      ctx.save();
      ctx.beginPath();
      for (let t = 0; t < bandLen; t++) {
        const x = xOfStep(t, bandDenom);
        const y = clamp(yOfPrice(p90[t]), pad.top, plotBottom);
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let t = bandLen - 1; t >= 0; t--) {
        const x = xOfStep(t, bandDenom);
        const y = clamp(yOfPrice(p10[t]), pad.top, plotBottom);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = THEME.bandFill;
      ctx.fill();

      // Layer 3: Crisp dashed P90 & P10 boundaries
      ctx.strokeStyle = THEME.bandStroke;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);

      ctx.beginPath();
      for (let t = 0; t < bandLen; t++) {
        const x = xOfStep(t, bandDenom);
        const y = clamp(yOfPrice(p90[t]), pad.top, plotBottom);
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let t = 0; t < bandLen; t++) {
        const x = xOfStep(t, bandDenom);
        const y = clamp(yOfPrice(p10[t]), pad.top, plotBottom);
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Layer 4: Horizontal dashed emerald Strike K reference line
    if (isFiniteNum(K)) {
      const kInRange = K >= minVal && K <= maxVal;
      const yK = clamp(yOfPrice(K), pad.top + 2, plotBottom - 2);
      ctx.save();
      ctx.strokeStyle = THEME.bid;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, Math.round(yK) + 0.5);
      ctx.lineTo(plotRight, Math.round(yK) + 0.5);
      ctx.stroke();
      ctx.restore();

      const kPrefix = kInRange ? "K " : K > maxVal ? "↑ K " : "↓ K ";
      const kLabel = kPrefix + fmtPrice(K, 2);
      ctx.save();
      ctx.font = THEME.fontSmallBold;
      const kw = ctx.measureText(kLabel).width + 12;
      ctx.restore();
      const pillY = clamp(yK - 11, pad.top + 10, plotBottom - 10);
      drawPill(ctx, kLabel, pad.left + kw / 2 + 4, pillY, {
        bg: "rgba(16, 14, 12, 0.90)",
        border: "rgba(52, 211, 153, 0.55)",
        color: THEME.bid,
        font: THEME.fontSmallBold,
        height: 16,
        padX: 5
      });
    }

    // Layer 5: Bold copper Median (P50) curve
    if (p50.length >= 2) {
      const p50Denom = p50.length - 1;
      ctx.save();
      ctx.beginPath();
      for (let t = 0; t < p50.length; t++) {
        const x = xOfStep(t, p50Denom);
        const y = clamp(yOfPrice(p50[t]), pad.top, plotBottom);
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = THEME.accent;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      // Origin & terminal P50 anchor dots
      ctx.fillStyle = THEME.bright;
      ctx.beginPath();
      ctx.arc(xOfStep(0, p50Denom), clamp(yOfPrice(p50[0]), pad.top, plotBottom), 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.accent;
      ctx.beginPath();
      ctx.arc(
        xOfStep(p50Denom, p50Denom),
        clamp(yOfPrice(p50[p50Denom]), pad.top, plotBottom),
        3.2,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Right-margin terminal percentile badges (P90, P50, P10)
    const endBadges = [];
    if (p90.length && isFiniteNum(p90[p90.length - 1])) {
      const v90 = p90[p90.length - 1];
      endBadges.push({
        text: "P90 " + fmtPrice(v90, 0),
        idealY: yOfPrice(v90),
        border: "rgba(224, 142, 69, 0.42)",
        color: THEME.text,
        bg: "rgba(20, 18, 16, 0.94)"
      });
    }
    if (p50.length && isFiniteNum(p50[p50.length - 1])) {
      const v50 = p50[p50.length - 1];
      endBadges.push({
        text: "P50 " + fmtPrice(v50, 0),
        idealY: yOfPrice(v50),
        border: "rgba(224, 142, 69, 0.80)",
        color: THEME.accent,
        bg: "rgba(26, 23, 20, 0.96)"
      });
    }
    if (p10.length && isFiniteNum(p10[p10.length - 1])) {
      const v10 = p10[p10.length - 1];
      endBadges.push({
        text: "P10 " + fmtPrice(v10, 0),
        idealY: yOfPrice(v10),
        border: "rgba(224, 142, 69, 0.42)",
        color: THEME.muted,
        bg: "rgba(20, 18, 16, 0.94)"
      });
    }

    const laidOutEnd = layoutVerticalBadges(endBadges, pad.top + 9, plotBottom - 9, 18);
    const rightCenter = plotRight + (width - plotRight) / 2;
    for (let i = 0; i < laidOutEnd.length; i++) {
      const b = laidOutEnd[i];
      drawPill(ctx, b.text, rightCenter, b.y, {
        bg: b.bg,
        border: b.border,
        color: b.color,
        font: THEME.fontSmallBold,
        height: 16,
        padX: 4
      });
    }

    // Top compact legend strip
    ctx.save();
    ctx.font = THEME.fontSmallBold;
    ctx.textBaseline = "bottom";
    ctx.textAlign = "left";
    ctx.fillStyle = THEME.accent;
    ctx.fillText("P50 MEDIAN", pad.left, pad.top - 7);
    const w1 = ctx.measureText("P50 MEDIAN").width;
    ctx.fillStyle = THEME.muted;
    ctx.fillText("  ·  P10–P90 BAND", pad.left + w1, pad.top - 7);

    if (plotW > 220) {
      ctx.textAlign = "right";
      ctx.fillStyle = THEME.muted;
      ctx.fillText(
        "SHOWING " + visiblePaths.length + " / " + totalPaths + " PATHS",
        plotRight,
        pad.top - 7
      );
    }
    ctx.restore();
  }

  // ============================================================================
  // 4. Terminal Price Distribution Histogram + VaR 95% Tail Chart
  // ============================================================================
  function drawHistogramChart(canvas, mcResult) {
    const env = setupCanvas(canvas);
    if (!env) return;
    const { ctx, width, height } = env;

    const rawBins = mcResult && Array.isArray(mcResult.histogram) ? mcResult.histogram : [];
    const bins = rawBins.filter(function (b) {
      return b && isFiniteNum(b.min) && isFiniteNum(b.max) && isFiniteNum(b.count);
    });

    if (bins.length === 0) {
      drawEmptyState(ctx, width, height, "Run Monte Carlo simulation to view terminal histogram");
      return;
    }

    let maxCount = 0;
    let histMin = Infinity;
    let histMax = -Infinity;
    for (let i = 0; i < bins.length; i++) {
      if (bins[i].count > maxCount) maxCount = bins[i].count;
      if (bins[i].min < histMin) histMin = bins[i].min;
      if (bins[i].max > histMax) histMax = bins[i].max;
    }
    if (maxCount <= 0) {
      drawEmptyState(ctx, width, height, "Terminal distribution has zero samples");
      return;
    }

    const pad = {
      top: 38,
      right: 18,
      bottom: 26,
      left: width < 360 ? 38 : 44
    };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);
    const plotRight = pad.left + plotW;
    const plotBottom = pad.top + plotH;

    let xMin = histMin;
    let xMax = histMax;
    if (xMax - xMin < 1e-4) {
      xMin -= 1;
      xMax += 1;
    }
    const baseSpan = xMax - xMin;
    const S = isFiniteNum(mcResult.S) ? mcResult.S : NaN;
    const K = isFiniteNum(mcResult.K) ? mcResult.K : NaN;
    const q05Price = isFiniteNum(mcResult.q05Price) ? mcResult.q05Price : NaN;

    // Slightly expand X-range for nearby reference markers without squishing bars
    const refs = [S, K, q05Price];
    for (let i = 0; i < refs.length; i++) {
      const r = refs[i];
      if (!isFiniteNum(r)) continue;
      if (r < xMin && xMin - r <= baseSpan * 0.22) xMin = r - baseSpan * 0.03;
      if (r > xMax && r - xMax <= baseSpan * 0.22) xMax = r + baseSpan * 0.03;
    }

    const yMax = maxCount * 1.16;

    function xOf(price) {
      return pad.left + ((price - xMin) / (xMax - xMin)) * plotW;
    }
    function yOf(count) {
      return plotBottom - (count / yMax) * plotH;
    }

    // Horizontal gridlines & count Y-axis ticks
    const yTicks = computeNiceTicks(0, yMax, 4);
    ctx.save();
    ctx.font = THEME.font;
    ctx.lineWidth = 1;
    for (let i = 0; i < yTicks.length; i++) {
      const val = yTicks[i];
      const y = yOf(val);
      if (y < pad.top - 1 || y > plotBottom + 1) continue;
      ctx.strokeStyle = i === 0 ? THEME.axisLine : THEME.grid;
      ctx.beginPath();
      ctx.moveTo(pad.left, Math.round(y) + 0.5);
      ctx.lineTo(plotRight, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(fmtCompact(val), pad.left - 8, y);
    }

    // X-axis price ticks
    const xTickTarget = clamp(Math.floor(plotW / 80), 3, 6);
    const xTicks = computeNiceTicks(xMin, xMax, xTickTarget);
    for (let i = 0; i < xTicks.length; i++) {
      const price = xTicks[i];
      const x = xOf(price);
      if (x < pad.left + 8 || x > plotRight - 8) continue;
      ctx.strokeStyle = THEME.grid;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, pad.top);
      ctx.lineTo(Math.round(x) + 0.5, plotBottom);
      ctx.stroke();

      ctx.fillStyle = THEME.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(fmtPrice(price, xMax - xMin < 5 ? 2 : 0), x, plotBottom + 7);
    }
    ctx.restore();

    // Render histogram bars (warm bone/copper for normal, crimson for VaR 95% tail)
    ctx.save();
    for (let i = 0; i < bins.length; i++) {
      const bin = bins[i];
      if (bin.count <= 0) continue;
      const x1 = xOf(bin.min);
      const x2 = xOf(bin.max);
      const rawW = Math.max(1, x2 - x1);
      const gap = rawW > 5 ? 1.2 : rawW > 2.5 ? 0.6 : 0;
      const bx = x1 + gap / 2;
      const bw = Math.max(1, rawW - gap);
      const by = yOf(bin.count);
      const bh = Math.max(1, plotBottom - by);

      const grad = ctx.createLinearGradient(0, by, 0, plotBottom);
      if (bin.isVarTail === true) {
        grad.addColorStop(0, "rgba(244, 63, 94, 0.85)");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.28)");
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, bw, bh);

        ctx.fillStyle = THEME.ask;
        ctx.fillRect(bx, by, bw, Math.min(2, bh));
      } else {
        grad.addColorStop(0, "rgba(224, 142, 69, 0.66)");
        grad.addColorStop(0.55, "rgba(231, 226, 218, 0.34)");
        grad.addColorStop(1, "rgba(231, 226, 218, 0.14)");
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, bw, bh);

        ctx.fillStyle = "rgba(247, 243, 236, 0.55)";
        ctx.fillRect(bx, by, bw, Math.min(1.5, bh));
      }
    }
    ctx.restore();

    // Vertical reference markers: VaR 95% (q05Price), Spot S, Strike K
    const markers = [];
    const compact = width < 380;

    if (isFiniteNum(q05Price)) {
      const clamped = q05Price < xMin || q05Price > xMax;
      const prefix = q05Price < xMin ? "← " : q05Price > xMax ? "→ " : "";
      markers.push({
        id: "var",
        value: q05Price,
        lineX: clamp(xOf(q05Price), pad.left + 1, plotRight - 1),
        clamped: clamped,
        label: prefix + (compact ? "VaR " : "VaR95 ") + fmtPrice(q05Price, 1),
        color: THEME.ask,
        border: "rgba(244, 63, 94, 0.65)",
        order: 0
      });
    }
    if (isFiniteNum(S)) {
      const clamped = S < xMin || S > xMax;
      const prefix = S < xMin ? "← " : S > xMax ? "→ " : "";
      markers.push({
        id: "spot",
        value: S,
        lineX: clamp(xOf(S), pad.left + 1, plotRight - 1),
        clamped: clamped,
        label: prefix + "S " + fmtPrice(S, 1),
        color: THEME.bright,
        border: "rgba(231, 226, 218, 0.52)",
        order: 1
      });
    }
    if (isFiniteNum(K)) {
      const clamped = K < xMin || K > xMax;
      const prefix = K < xMin ? "← " : K > xMax ? "→ " : "";
      markers.push({
        id: "strike",
        value: K,
        lineX: clamp(xOf(K), pad.left + 1, plotRight - 1),
        clamped: clamped,
        label: prefix + "K " + fmtPrice(K, 1),
        color: THEME.bid,
        border: "rgba(52, 211, 153, 0.60)",
        order: 2
      });
    }

    // Draw vertical dashed lines first (interleave dash offset if S and K overlap)
    const spotMarker = markers.find(function (m) {
      return m.id === "spot";
    });
    ctx.save();
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      ctx.lineDashOffset =
        m.id === "strike" && spotMarker && Math.abs(m.lineX - spotMarker.lineX) < 1.5
          ? 3.5
          : 0;
      ctx.strokeStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(Math.round(m.lineX) + 0.5, pad.top);
      ctx.lineTo(Math.round(m.lineX) + 0.5, plotBottom);
      ctx.stroke();
    }
    ctx.restore();

    // Non-overlapping horizontal top-label layout (handles S === K cleanly!)
    ctx.save();
    ctx.font = THEME.fontSmallBold;
    for (let i = 0; i < markers.length; i++) {
      markers[i].pillW = ctx.measureText(markers[i].label).width + 10;
      markers[i].pillCx = clamp(
        markers[i].lineX,
        pad.left + markers[i].pillW / 2,
        plotRight - markers[i].pillW / 2
      );
      markers[i].pillRow = 0;
    }
    ctx.restore();

    markers.sort(function (a, b) {
      return a.lineX - b.lineX || a.order - b.order;
    });

    const minGap = 6;
    const totalPillWidth = markers.reduce(function (acc, m) {
      return acc + m.pillW;
    }, 0) + Math.max(0, markers.length - 1) * minGap;

    if (totalPillWidth <= plotW) {
      // Single-row horizontal collision relaxation
      for (let i = 1; i < markers.length; i++) {
        const prev = markers[i - 1];
        const curr = markers[i];
        const minCx = prev.pillCx + prev.pillW / 2 + minGap + curr.pillW / 2;
        if (curr.pillCx < minCx) curr.pillCx = minCx;
      }
      // Pull back from right edge if pushed past plotRight
      const last = markers[markers.length - 1];
      if (last) {
        const maxLastCx = plotRight - last.pillW / 2;
        if (last.pillCx > maxLastCx) {
          last.pillCx = maxLastCx;
          for (let i = markers.length - 2; i >= 0; i--) {
            const next = markers[i + 1];
            const curr = markers[i];
            const maxCx = next.pillCx - next.pillW / 2 - minGap - curr.pillW / 2;
            if (curr.pillCx > maxCx) curr.pillCx = maxCx;
          }
        }
      }
    } else {
      // Ultra-narrow mobile fallback: stagger overlapping pills across 2 vertical rows
      for (let i = 1; i < markers.length; i++) {
        const prev = markers[i - 1];
        const curr = markers[i];
        if (
          prev.pillRow === curr.pillRow &&
          Math.abs(curr.pillCx - prev.pillCx) < (prev.pillW + curr.pillW) / 2 + 4
        ) {
          curr.pillRow = prev.pillRow === 0 ? 1 : 0;
        }
      }
    }

    // Render top marker pills + subtle connector elbows when horizontally shifted
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const pillCy = m.pillRow === 0 ? 12 : 28;
      const pillBottom = pillCy + 8;

      if (Math.abs(m.pillCx - m.lineX) > 2 || m.pillRow === 0) {
        ctx.save();
        ctx.strokeStyle = m.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.pillCx, pillBottom);
        ctx.lineTo(m.lineX, pad.top);
        ctx.stroke();
        ctx.restore();
      }

      drawPill(ctx, m.label, m.pillCx, pillCy, {
        bg: "rgba(26, 23, 20, 0.95)",
        border: m.border,
        color: m.color,
        font: THEME.fontSmallBold,
        height: 16,
        padX: 5
      });
    }
  }

  // ============================================================================
  // Public API Export
  // ============================================================================
  global.QuantCharts = Object.freeze({
    drawDepthChart: drawDepthChart,
    drawMarketMakerChart: drawMarketMakerChart,
    drawMonteCarloChart: drawMonteCarloChart,
    drawHistogramChart: drawHistogramChart
  });
})(typeof window !== "undefined" ? window : globalThis);
