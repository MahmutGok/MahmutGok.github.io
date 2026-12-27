/**
 * QuantDesk — Core Quantitative Finance & Simulation Engine
 * Zero-dependency vanilla ES6+ module (no DOM access).
 *
 * Exposes `window.QuantEngine`:
 *  - createRng(seed)              : Deterministic Mulberry32 PRNG in [0, 1)
 *  - sampleNormal(rng)            : Box-Muller standard normal N(0, 1) sampler
 *  - OrderBook                    : Price-Time Priority (FIFO) limit order book & matching engine
 *  - MarketMakerSim               : Avellaneda-Stoikov inventory-skewed market-making simulator
 *  - blackScholes(S, K, T, r, s)  : Analytical European Call/Put pricer & full Greeks
 *  - runMonteCarlo(opts)          : Antithetic Geometric Brownian Motion (GBM) Monte Carlo pricer & VaR/CVaR
 */
(function (global) {
  "use strict";

  const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);
  const INV_SQRT_2 = 1 / Math.SQRT2;

  /* =========================================================================
   * Shared Numeric & Statistical Utilities
   * ========================================================================= */

  function clamp(value, min, max) {
    if (!Number.isFinite(value)) return min;
    if (value < min) return min;
    if (value > max) return max;
    return value;
  }

  function roundTo(value, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  function finiteOr(value, fallback) {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
  }

  /**
   * Abramowitz & Stegun (7.1.26) approximation of the error function erf(x).
   * Maximum absolute error < 1.5e-7 across all real x.
   */
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const poly =
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
        0.254829592) *
      t;
    const y = 1 - poly * Math.exp(-ax * ax);
    return sign * y;
  }

  function normCdf(x) {
    return 0.5 * (1 + erf(x * INV_SQRT_2));
  }

  function normPdf(x) {
    return INV_SQRT_2PI * Math.exp(-0.5 * x * x);
  }

  function quantileSorted(sorted, q) {
    const n = sorted.length;
    if (n === 0) return 0;
    if (n === 1) return sorted[0];
    const pos = clamp(q, 0, 1) * (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }

  /* =========================================================================
   * 1. Deterministic PRNG (Mulberry32) & 2. Box-Muller Normal Sampler
   * ========================================================================= */

  /**
   * Mulberry32 deterministic 32-bit PRNG returning a uniform float in [0, 1).
   * @param {number} seed
   * @returns {() => number}
   */
  function createRng(seed = 42) {
    let state = (Math.floor(finiteOr(seed, 42)) >>> 0);
    return function nextRandom() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Box-Muller transform sampling Z ~ N(0, 1).
   * Guards u1 >= 1e-12 so Math.log never returns -Infinity.
   * @param {() => number} [rng]
   * @returns {number}
   */
  function sampleNormal(rng) {
    const rand = typeof rng === "function" ? rng : Math.random;
    const u1 = Math.max(1e-12, rand());
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  /* =========================================================================
   * 3. Price-Time Priority (FIFO) Order Book & Matching Engine
   * ========================================================================= */

  function normalizeSide(side) {
    if (typeof side !== "string") return null;
    const s = side.trim().toLowerCase();
    if (s === "buy" || s === "bid") return "buy";
    if (s === "sell" || s === "ask") return "sell";
    return null;
  }

  /** Bids: highest price first; ties broken by oldest sequence (FIFO). */
  function compareBids(a, b) {
    if (b.price !== a.price) return b.price - a.price;
    return a.seq - b.seq;
  }

  /** Asks: lowest price first; ties broken by oldest sequence (FIFO). */
  function compareAsks(a, b) {
    if (a.price !== b.price) return a.price - b.price;
    return a.seq - b.seq;
  }

  class OrderBook {
    constructor(opts = {}) {
      const cfg = opts && typeof opts === "object" ? opts : {};
      this.initialSeed = Math.floor(finiteOr(cfg.seed, 42));
      this.initialMid = finiteOr(cfg.initialMid, 100);
      if (this.initialMid <= 0) this.initialMid = 100;
      this.tickSize = finiteOr(cfg.tickSize, 0.05);
      if (this.tickSize <= 0) this.tickSize = 0.05;

      this.maxHistory = 120;
      this.maxTradeTape = 80;

      this._initState(this.initialSeed);
      this.seedBook(12);
    }

    _initState(seed) {
      this.rng = createRng(seed);
      this.bids = [];
      this.asks = [];
      this.trades = [];
      this.midHistory = [];
      this.cumNotional = 0;
      this.cumVolume = 0;
      this.nextSeq = 0;
      this.nextTradeSeq = 0;
      this.eventCount = 0;
      this.lastMid = this._snapPrice(this.initialMid);
    }

    _snapPrice(rawPrice) {
      const snapped = Math.round(rawPrice / this.tickSize) * this.tickSize;
      const rounded = roundTo(snapped, 2);
      const minTick = roundTo(this.tickSize, 2) || 0.01;
      return Math.max(minTick, rounded);
    }

    _getPreTradeMid() {
      if (this.bids.length > 0 && this.asks.length > 0) {
        return roundTo((this.bids[0].price + this.asks[0].price) * 0.5, 4);
      }
      if (this.bids.length > 0) return this.bids[0].price;
      if (this.asks.length > 0) return this.asks[0].price;
      return this.lastMid;
    }

    _getVwap() {
      if (this.cumVolume > 0) {
        return this.cumNotional / this.cumVolume;
      }
      return this._getPreTradeMid();
    }

    _recordMidPoint() {
      const mid = this._getPreTradeMid();
      if (Number.isFinite(mid) && mid > 0) {
        this.lastMid = mid;
        this.midHistory.push(roundTo(mid, 4));
        if (this.midHistory.length > this.maxHistory) {
          this.midHistory.shift();
        }
      }
    }

    _pushTrade(trade) {
      this.trades.unshift(trade);
      if (this.trades.length > this.maxTradeTape) {
        this.trades.pop();
      }
    }

    _insertResting(order) {
      if (order.side === "buy") {
        this.bids.push(order);
        this.bids.sort(compareBids);
      } else {
        this.asks.push(order);
        this.asks.sort(compareAsks);
      }
    }

    /**
     * Seeds symmetric multi-level bid/ask depth around the reference mid-price.
     * Always enforces strict bestBid < bestAsk.
     * @param {number} [levels=12]
     */
    seedBook(levels = 12) {
      const depth = Math.max(0, Math.floor(finiteOr(levels, 12)));
      this.bids = [];
      this.asks = [];

      const center = this._snapPrice(this.lastMid || this.initialMid);
      const minTick = roundTo(this.tickSize, 2) || 0.01;

      for (let lvl = 1; lvl <= depth; lvl++) {
        const rawBid = center - lvl * this.tickSize;
        const askPrice = this._snapPrice(center + lvl * this.tickSize);

        // Add 1 to 3 resting bot orders per price level so FIFO queues & orderCount feel authentic
        const bidOrders = 1 + Math.floor(this.rng() * 3);
        if (rawBid >= minTick * 0.5) {
          const bidPrice = this._snapPrice(rawBid);
          if (bidPrice < askPrice) {
            for (let k = 0; k < bidOrders; k++) {
              const qty = Math.max(1, Math.round((8 + lvl * 2.5) * (0.55 + this.rng() * 0.9)));
              const seq = ++this.nextSeq;
              this.bids.push({
                id: "ORD-" + seq,
                side: "buy",
                price: bidPrice,
                qty,
                remainingQty: qty,
                owner: "bot",
                seq,
                ts: this.eventCount,
              });
            }
          }
        }

        const askOrders = 1 + Math.floor(this.rng() * 3);
        for (let k = 0; k < askOrders; k++) {
          const qty = Math.max(1, Math.round((8 + lvl * 2.5) * (0.55 + this.rng() * 0.9)));
          const seq = ++this.nextSeq;
          this.asks.push({
            id: "ORD-" + seq,
            side: "sell",
            price: askPrice,
            qty,
            remainingQty: qty,
            owner: "bot",
            seq,
            ts: this.eventCount,
          });
        }
      }

      this.bids.sort(compareBids);
      this.asks.sort(compareAsks);

      if (this.midHistory.length === 0) {
        this._recordMidPoint();
      } else {
        this.lastMid = this._getPreTradeMid();
      }

      return this.getSnapshot(Math.max(12, depth));
    }

    /**
     * Submits a limit order. Crosses any marketable resting opposite orders FIFO first,
     * then rests any unfilled remainder on the book in strict price-time order.
     */
    submitLimit(side, price, qty, owner = "user") {
      const normSide = normalizeSide(side);
      const rawPrice = Number(price);
      const rawQty = Number(qty);

      if (
        !normSide ||
        !Number.isFinite(rawPrice) ||
        rawPrice <= 0 ||
        !Number.isFinite(rawQty) ||
        rawQty <= 0
      ) {
        return {
          orderId: null,
          trades: [],
          filledQty: 0,
          remainingQty: 0,
          avgFillPrice: 0,
          slippageBps: 0,
        };
      }

      const limitPrice = this._snapPrice(rawPrice);
      const orderQty = roundTo(rawQty, 4);
      const preMid = this._getPreTradeMid();

      const seq = ++this.nextSeq;
      const orderId = "ORD-" + seq;
      const ts = ++this.eventCount;

      let remaining = orderQty;
      let fillNotional = 0;
      const trades = [];

      const opposite = normSide === "buy" ? this.asks : this.bids;

      while (remaining > 1e-9 && opposite.length > 0) {
        const bestOpposite = opposite[0];
        const marketable =
          normSide === "buy"
            ? bestOpposite.price <= limitPrice + 1e-9
            : bestOpposite.price >= limitPrice - 1e-9;

        if (!marketable) break;

        const fillQty = roundTo(Math.min(remaining, bestOpposite.remainingQty), 4);
        const execPrice = bestOpposite.price;

        remaining = roundTo(remaining - fillQty, 4);
        if (remaining < 1e-9) remaining = 0;

        bestOpposite.remainingQty = roundTo(bestOpposite.remainingQty - fillQty, 4);
        if (bestOpposite.remainingQty <= 1e-9) {
          bestOpposite.remainingQty = 0;
          opposite.shift();
        }

        fillNotional += execPrice * fillQty;
        this.cumNotional += execPrice * fillQty;
        this.cumVolume += fillQty;

        const trade = {
          id: "TRD-" + ++this.nextTradeSeq,
          side: normSide,
          price: execPrice,
          qty: fillQty,
          aggressor: owner,
          makerOrderId: bestOpposite.id,
          makerOwner: bestOpposite.owner,
          ts,
        };
        trades.push(trade);
        this._pushTrade(trade);
      }

      if (remaining > 0) {
        this._insertResting({
          id: orderId,
          side: normSide,
          price: limitPrice,
          qty: orderQty,
          remainingQty: remaining,
          owner,
          seq,
          ts,
        });
      }

      const filledQty = roundTo(orderQty - remaining, 4);
      const avgFillPrice = filledQty > 0 ? roundTo(fillNotional / filledQty, 4) : 0;
      const slippageBps =
        filledQty > 0 && preMid > 0
          ? roundTo(
              ((normSide === "buy" ? avgFillPrice - preMid : preMid - avgFillPrice) / preMid) *
                10000,
              4
            )
          : 0;

      this._recordMidPoint();

      return {
        orderId,
        trades,
        filledQty,
        remainingQty: remaining,
        avgFillPrice,
        slippageBps,
      };
    }

    /**
     * Submits a market order sweeping resting opposite levels FIFO until filled
     * or the opposite side of the book is exhausted.
     */
    submitMarket(side, qty, owner = "user") {
      const normSide = normalizeSide(side);
      const rawQty = Number(qty);

      if (!normSide || !Number.isFinite(rawQty) || rawQty <= 0) {
        return {
          trades: [],
          filledQty: 0,
          unfilledQty: 0,
          avgFillPrice: 0,
          vwap: roundTo(this._getVwap(), 4),
          slippageBps: 0,
          levelsSwept: 0,
        };
      }

      const orderQty = roundTo(rawQty, 4);
      const preMid = this._getPreTradeMid();
      const ts = ++this.eventCount;

      let remaining = orderQty;
      let fillNotional = 0;
      const trades = [];
      const sweptPrices = new Set();

      const opposite = normSide === "buy" ? this.asks : this.bids;

      while (remaining > 1e-9 && opposite.length > 0) {
        const bestOpposite = opposite[0];
        const fillQty = roundTo(Math.min(remaining, bestOpposite.remainingQty), 4);
        const execPrice = bestOpposite.price;

        sweptPrices.add(execPrice);

        remaining = roundTo(remaining - fillQty, 4);
        if (remaining < 1e-9) remaining = 0;

        bestOpposite.remainingQty = roundTo(bestOpposite.remainingQty - fillQty, 4);
        if (bestOpposite.remainingQty <= 1e-9) {
          bestOpposite.remainingQty = 0;
          opposite.shift();
        }

        fillNotional += execPrice * fillQty;
        this.cumNotional += execPrice * fillQty;
        this.cumVolume += fillQty;

        const trade = {
          id: "TRD-" + ++this.nextTradeSeq,
          side: normSide,
          price: execPrice,
          qty: fillQty,
          aggressor: owner,
          makerOrderId: bestOpposite.id,
          makerOwner: bestOpposite.owner,
          ts,
        };
        trades.push(trade);
        this._pushTrade(trade);
      }

      const filledQty = roundTo(orderQty - remaining, 4);
      const avgFillPrice = filledQty > 0 ? roundTo(fillNotional / filledQty, 4) : 0;
      const slippageBps =
        filledQty > 0 && preMid > 0
          ? roundTo(
              ((normSide === "buy" ? avgFillPrice - preMid : preMid - avgFillPrice) / preMid) *
                10000,
              4
            )
          : 0;

      this._recordMidPoint();

      return {
        trades,
        filledQty,
        unfilledQty: remaining,
        avgFillPrice,
        vwap: roundTo(this._getVwap(), 4),
        slippageBps,
        levelsSwept: sweptPrices.size,
      };
    }

    /**
     * Cancels a resting order by ID. Returns true if found and removed.
     */
    cancelOrder(orderId) {
      if (!orderId) return false;
      for (let i = 0; i < this.bids.length; i++) {
        if (this.bids[i].id === orderId) {
          this.bids.splice(i, 1);
          this.eventCount++;
          return true;
        }
      }
      for (let i = 0; i < this.asks.length; i++) {
        if (this.asks[i].id === orderId) {
          this.asks.splice(i, 1);
          this.eventCount++;
          return true;
        }
      }
      return false;
    }

    /**
     * Replenishes thin book sides with passive bot orders and trims stale far-out bot quotes
     * so synthetic order flow never empties the book and always preserves bestBid < bestAsk.
     */
    _replenishLiquidity() {
      const minTick = roundTo(this.tickSize, 2) || 0.01;
      const minLevels = 10;

      let bestBid = this.bids.length > 0 ? this.bids[0].price : null;
      let bestAsk = this.asks.length > 0 ? this.asks[0].price : null;

      if (bestBid === null && bestAsk === null) {
        const center = this._snapPrice(this.lastMid || this.initialMid);
        bestBid = this._snapPrice(Math.max(minTick, center - this.tickSize));
        bestAsk = this._snapPrice(bestBid + 2 * this.tickSize);
      } else if (bestBid === null) {
        bestBid = this._snapPrice(Math.max(minTick, bestAsk - 2 * this.tickSize));
      } else if (bestAsk === null) {
        bestAsk = this._snapPrice(bestBid + 2 * this.tickSize);
      }

      if (bestBid >= bestAsk) {
        bestAsk = this._snapPrice(bestBid + this.tickSize);
      }

      // If spread widened far beyond normal, step a passive bot quote inside without crossing
      if (bestAsk - bestBid > 6 * this.tickSize + 1e-9) {
        const innerBid = this._snapPrice(bestBid + this.tickSize);
        const innerAsk = this._snapPrice(bestAsk - this.tickSize);
        if (innerBid < bestAsk) {
          this._addBotResting("buy", innerBid, 10 + Math.floor(this.rng() * 18));
          bestBid = this.bids[0].price;
        }
        if (innerAsk > bestBid) {
          this._addBotResting("sell", innerAsk, 10 + Math.floor(this.rng() * 18));
          bestAsk = this.asks[0].price;
        }
      }

      // Count distinct active levels per side
      const bidPrices = new Set(this.bids.map((o) => o.price));
      const askPrices = new Set(this.asks.map((o) => o.price));

      for (let step = 0; step < 14 && bidPrices.size < minLevels; step++) {
        const rawP = bestBid - step * this.tickSize;
        if (rawP < minTick * 0.5) break;
        const p = this._snapPrice(rawP);
        if (p < bestAsk && !bidPrices.has(p)) {
          this._addBotResting("buy", p, 12 + Math.floor(this.rng() * 25));
          bidPrices.add(p);
        }
      }

      for (let step = 0; step < 14 && askPrices.size < minLevels; step++) {
        const p = this._snapPrice(bestAsk + step * this.tickSize);
        if (p > bestBid && !askPrices.has(p)) {
          this._addBotResting("sell", p, 12 + Math.floor(this.rng() * 25));
          askPrices.add(p);
        }
      }

      // Prune stale far-away bot orders (never touch user orders)
      const mid = (this.bids[0].price + this.asks[0].price) * 0.5;
      const maxBand = 24 * this.tickSize;
      if (this.bids.length > 48) {
        this.bids = this.bids.filter(
          (o) => o.owner === "user" || mid - o.price <= maxBand
        );
      }
      if (this.asks.length > 48) {
        this.asks = this.asks.filter(
          (o) => o.owner === "user" || o.price - mid <= maxBand
        );
      }
    }

    _addBotResting(side, price, qty) {
      const seq = ++this.nextSeq;
      this._insertResting({
        id: "ORD-" + seq,
        side,
        price,
        qty,
        remainingQty: qty,
        owner: "bot",
        seq,
        ts: this.eventCount,
      });
    }

    /**
     * Generates one synthetic order-flow event (limit add, market sweep, or bot cancel),
     * replenishes thin depth, updates midHistory, and returns { event, trades, snapshot }.
     */
    stepFlow({ volatility = 0.25, toxicity = 0 } = {}) {
      const vol = clamp(finiteOr(volatility, 0.25), 0.02, 2.0);
      const tox = clamp(finiteOr(toxicity, 0), -1, 1);

      if (this.bids.length === 0 || this.asks.length === 0) {
        this._replenishLiquidity();
      }

      const pBuy = clamp(0.5 + 0.35 * tox, 0.1, 0.9);
      const side = this.rng() < pBuy ? "buy" : "sell";
      const roll = this.rng();

      let event = null;
      let trades = [];

      if (roll < 0.36) {
        // Synthetic market order (aggressor flow)
        const baseQty = 4 + Math.floor(this.rng() * (14 + vol * 28));
        const res = this.submitMarket(side, baseQty, "bot");
        trades = res.trades;
        event = {
          type: "market",
          side,
          qty: baseQty,
          filledQty: res.filledQty,
          avgFillPrice: res.avgFillPrice,
        };
      } else if (roll < 0.84) {
        // Synthetic limit order near the touch (occasionally tightening spread or nudging mid)
        const bestBid = this.bids[0].price;
        const bestAsk = this.asks[0].price;
        const spreadTicks = Math.round((bestAsk - bestBid) / this.tickSize);
        const offsetTicks = Math.floor(Math.pow(this.rng(), 1.6) * (4 + vol * 6));

        let rawPrice;
        if (spreadTicks >= 2 && this.rng() < 0.35) {
          // Join inside the spread to tighten it
          rawPrice = side === "buy" ? bestBid + this.tickSize : bestAsk - this.tickSize;
        } else if (this.rng() < 0.12 * vol) {
          // Occasional aggressive limit crossing 1 tick into opposite side
          rawPrice = side === "buy" ? bestAsk : bestBid;
        } else {
          rawPrice =
            side === "buy"
              ? bestBid - offsetTicks * this.tickSize
              : bestAsk + offsetTicks * this.tickSize;
        }

        const price = this._snapPrice(rawPrice);
        const qty = 5 + Math.floor(this.rng() * 24);
        const res = this.submitLimit(side, price, qty, "bot");
        trades = res.trades;
        event = {
          type: "limit",
          side,
          price,
          qty,
          orderId: res.orderId,
          filledQty: res.filledQty,
        };
      } else {
        // Synthetic bot cancel (strictly ignores user orders)
        const pool = (side === "buy" ? this.bids : this.asks).filter((o) => o.owner === "bot");
        if (pool.length > 4) {
          const victim = pool[Math.floor(this.rng() * pool.length)];
          this.cancelOrder(victim.id);
          event = {
            type: "cancel",
            side: victim.side,
            price: victim.price,
            qty: victim.remainingQty,
            orderId: victim.id,
          };
        } else {
          // Fallback to passive limit add if side is already light
          const refPrice = side === "buy" ? this.bids[0].price : this.asks[0].price;
          const price = this._snapPrice(refPrice);
          const qty = 8 + Math.floor(this.rng() * 16);
          const res = this.submitLimit(side, price, qty, "bot");
          trades = res.trades;
          event = {
            type: "limit",
            side,
            price,
            qty,
            orderId: res.orderId,
            filledQty: res.filledQty,
          };
        }
        this._recordMidPoint();
      }

      this._replenishLiquidity();

      // Ensure midHistory stays synced after replenishment
      const latestMid = this._getPreTradeMid();
      if (Number.isFinite(latestMid) && latestMid > 0) {
        this.lastMid = latestMid;
        if (this.midHistory.length > 0) {
          this.midHistory[this.midHistory.length - 1] = roundTo(latestMid, 4);
        } else {
          this.midHistory.push(roundTo(latestMid, 4));
        }
      }

      return {
        event,
        trades,
        snapshot: this.getSnapshot(12),
      };
    }

    /**
     * Resets the order book cleanly with fresh seeded depth.
     */
    reset(seed) {
      if (seed !== undefined && seed !== null && Number.isFinite(Number(seed))) {
        this.initialSeed = Math.floor(Number(seed));
      }
      this._initState(this.initialSeed);
      return this.seedBook(12);
    }

    _aggregateLevels(orders, depthLevels) {
      const levels = [];
      let cumulative = 0;

      for (let i = 0; i < orders.length; i++) {
        const ord = orders[i];
        if (ord.remainingQty <= 0) continue;

        const last = levels.length > 0 ? levels[levels.length - 1] : null;
        if (last && last.price === ord.price) {
          last.qty = roundTo(last.qty + ord.remainingQty, 4);
          last.orderCount += 1;
          if (ord.owner === "user") last.hasUser = true;
        } else {
          if (levels.length >= depthLevels) break;
          levels.push({
            price: ord.price,
            qty: roundTo(ord.remainingQty, 4),
            totalQty: 0,
            orderCount: 1,
            hasUser: ord.owner === "user",
          });
        }
      }

      for (let i = 0; i < levels.length; i++) {
        cumulative = roundTo(cumulative + levels[i].qty, 4);
        levels[i].totalQty = cumulative;
      }

      return levels;
    }

    /**
     * Returns an immutable UI-ready snapshot with strict bestBid < bestAsk and zero NaN values.
     */
    getSnapshot(depthLevels = 12) {
      const maxLvl = Math.max(1, Math.floor(finiteOr(depthLevels, 12)));
      const bids = this._aggregateLevels(this.bids, maxLvl);
      const asks = this._aggregateLevels(this.asks, maxLvl);

      const minTick = roundTo(this.tickSize, 2) || 0.01;
      let bestBid =
        bids.length > 0
          ? bids[0].price
          : this._snapPrice(Math.max(minTick, this.lastMid - this.tickSize));
      let bestAsk =
        asks.length > 0
          ? asks[0].price
          : this._snapPrice(Math.max(bestBid + this.tickSize, this.lastMid + this.tickSize));

      if (bestBid >= bestAsk) {
        if (asks.length > 0 && bids.length === 0) {
          bestBid = this._snapPrice(Math.max(minTick, bestAsk - this.tickSize));
        }
        if (bestBid >= bestAsk) {
          bestAsk = this._snapPrice(bestBid + this.tickSize);
        }
      }

      const midPrice = roundTo((bestBid + bestAsk) * 0.5, 4);
      const spread = roundTo(Math.max(0, bestAsk - bestBid), 4);
      const spreadBps = midPrice > 0 ? roundTo((spread / midPrice) * 10000, 4) : 0;

      // Stoikov top-of-book micro-price weighted by opposite side depth
      const topBidQty = bids.length > 0 ? bids[0].qty : 0;
      const topAskQty = asks.length > 0 ? asks[0].qty : 0;
      const microPrice =
        topBidQty + topAskQty > 0
          ? roundTo((bestBid * topAskQty + bestAsk * topBidQty) / (topBidQty + topAskQty), 4)
          : midPrice;

      // Order Book Imbalance (OBI) across top 5 visible levels
      const obiDepth = 5;
      let bidVol = 0;
      let askVol = 0;
      for (let i = 0; i < Math.min(obiDepth, bids.length); i++) bidVol += bids[i].qty;
      for (let i = 0; i < Math.min(obiDepth, asks.length); i++) askVol += asks[i].qty;
      const obi =
        bidVol + askVol > 0 ? roundTo((bidVol - askVol) / (bidVol + askVol), 4) : 0;

      const vwap = roundTo(this.cumVolume > 0 ? this.cumNotional / this.cumVolume : midPrice, 4);

      const userOrders = [];
      for (let i = 0; i < this.bids.length; i++) {
        const o = this.bids[i];
        if (o.owner === "user") {
          userOrders.push({
            id: o.id,
            side: o.side,
            price: o.price,
            qty: o.qty,
            remainingQty: o.remainingQty,
            ts: o.ts,
          });
        }
      }
      for (let i = 0; i < this.asks.length; i++) {
        const o = this.asks[i];
        if (o.owner === "user") {
          userOrders.push({
            id: o.id,
            side: o.side,
            price: o.price,
            qty: o.qty,
            remainingQty: o.remainingQty,
            ts: o.ts,
          });
        }
      }

      const trades = this.trades.slice(0, 40).map((t) => ({
        id: t.id,
        side: t.side,
        price: t.price,
        qty: t.qty,
        aggressor: t.aggressor,
        ts: t.ts,
      }));

      return {
        bestBid,
        bestAsk,
        midPrice,
        microPrice,
        spread,
        spreadBps,
        obi,
        vwap,
        bids,
        asks,
        userOrders,
        trades,
        midHistory: this.midHistory.slice(),
        eventCount: this.eventCount,
      };
    }
  }

  /* =========================================================================
   * 4. Avellaneda-Stoikov Market-Making Simulator
   * ========================================================================= */

  class MarketMakerSim {
    constructor(opts = {}) {
      const cfg = opts && typeof opts === "object" ? opts : {};
      this.initialSeed = Math.floor(finiteOr(cfg.seed, 101));
      this.initialMid = Math.max(1, finiteOr(cfg.initialMid, 100));
      this.dt = 1 / 2520; // ~10 bars per trading day (252 trading days/year)
      this.maxHistory = 240;

      this.params = {
        halfSpreadBps: 14,
        gamma: 0.12,
        volatility: 0.28,
        quoteSize: 10,
        maxInventory: 120,
      };
      this.setParams(cfg);
      this._initState(this.initialSeed);
    }

    setParams(partial) {
      if (!partial || typeof partial !== "object") return { ...this.params };
      if (partial.halfSpreadBps !== undefined) {
        this.params.halfSpreadBps = clamp(finiteOr(partial.halfSpreadBps, 14), 1, 200);
      }
      if (partial.gamma !== undefined) {
        this.params.gamma = clamp(finiteOr(partial.gamma, 0.12), 0, 2.0);
      }
      if (partial.volatility !== undefined) {
        this.params.volatility = clamp(finiteOr(partial.volatility, 0.28), 0.02, 2.0);
      }
      if (partial.quoteSize !== undefined) {
        this.params.quoteSize = Math.max(1, Math.round(clamp(finiteOr(partial.quoteSize, 10), 1, 100)));
      }
      if (partial.maxInventory !== undefined) {
        this.params.maxInventory = Math.max(
          10,
          Math.round(clamp(finiteOr(partial.maxInventory, 120), 10, 1000))
        );
      }
      // Refresh active quotes immediately when parameters change
      if (this.midPrice !== undefined) {
        this._computeQuotes();
      }
      return { ...this.params };
    }

    _initState(seed) {
      this.rng = createRng(seed);
      this.stepCount = 0;
      this.midPrice = this.initialMid;
      this.cash = 0;
      this.inventory = 0;
      this.avgEntryPrice = 0;
      this.realizedPnL = 0;
      this.unrealizedPnL = 0;
      this.totalEquity = 0;
      this.peakEquity = 0;
      this.maxDrawdown = 0;
      this.sharpe = 0;
      this.fills = 0;
      this.shockRemaining = 0;
      this.shockDirection = 0;
      this.stepDeltas = [];
      this.history = [];

      this._computeQuotes();
      this._appendHistory();
    }

    _sigmaPerStep() {
      return this.params.volatility * Math.sqrt(this.dt);
    }

    /**
     * Avellaneda-Stoikov inspired reservation price & symmetric half-spread around it:
     *   r = S - q * gamma * (sigmaPerStep^2 * 400)
     *   bid = r - halfSpread, ask = r + halfSpread
     * Skew naturally shifts both quotes down when long (q > 0) and up when short (q < 0).
     */
    _computeQuotes() {
      const sigmaStep = this._sigmaPerStep();
      const skewCoeff = sigmaStep * sigmaStep * 400;
      const reservationPrice = Math.max(
        0.05,
        this.midPrice - this.inventory * this.params.gamma * skewCoeff
      );
      const halfSpread = this.midPrice * (this.params.halfSpreadBps / 10000);

      this.reservationPrice = roundTo(reservationPrice, 4);
      this.bidQuote = roundTo(Math.max(0.01, reservationPrice - halfSpread), 4);
      this.askQuote = roundTo(Math.max(this.bidQuote + 0.01, reservationPrice + halfSpread), 4);
    }

    /**
     * Average-cost position accounting.
     * Guarantees exact identity: realizedPnL + unrealizedPnL === cash + inventory * midPrice.
     * @param {number} signedQty  Positive for buy (bid fill), negative for sell (ask fill)
     * @param {number} fillPrice
     */
    _applyFill(signedQty, fillPrice) {
      if (signedQty === 0) return;
      this.cash -= signedQty * fillPrice;
      this.fills += 1;

      if (this.inventory === 0 || Math.sign(this.inventory) === Math.sign(signedQty)) {
        const newInv = this.inventory + signedQty;
        this.avgEntryPrice = (this.inventory * this.avgEntryPrice + signedQty * fillPrice) / newInv;
        this.inventory = newInv;
      } else {
        const prevSign = Math.sign(this.inventory);
        const closedQty = Math.min(Math.abs(this.inventory), Math.abs(signedQty));
        this.realizedPnL += prevSign * closedQty * (fillPrice - this.avgEntryPrice);

        const newInv = this.inventory + signedQty;
        if (Math.abs(newInv) < 1e-12) {
          this.inventory = 0;
          this.avgEntryPrice = 0;
        } else if (Math.sign(newInv) === prevSign) {
          this.inventory = newInv;
          // avgEntryPrice unchanged when partially reducing an existing position
        } else {
          this.inventory = newInv;
          this.avgEntryPrice = fillPrice;
        }
      }
    }

    _updateMetrics(prevEquity) {
      this.unrealizedPnL =
        this.inventory !== 0 ? this.inventory * (this.midPrice - this.avgEntryPrice) : 0;
      this.totalEquity = this.realizedPnL + this.unrealizedPnL;

      if (this.totalEquity > this.peakEquity) {
        this.peakEquity = this.totalEquity;
      }
      const drawdown = this.peakEquity - this.totalEquity;
      if (drawdown > this.maxDrawdown) {
        this.maxDrawdown = drawdown;
      }

      const delta = this.totalEquity - prevEquity;
      this.stepDeltas.push(delta);
      if (this.stepDeltas.length > this.maxHistory) {
        this.stepDeltas.shift();
      }

      if (this.stepDeltas.length >= 5) {
        let sum = 0;
        for (let i = 0; i < this.stepDeltas.length; i++) sum += this.stepDeltas[i];
        const mean = sum / this.stepDeltas.length;

        let sqDiff = 0;
        for (let i = 0; i < this.stepDeltas.length; i++) {
          const d = this.stepDeltas[i] - mean;
          sqDiff += d * d;
        }
        const variance = sqDiff / (this.stepDeltas.length - 1);
        const std = Math.sqrt(variance);
        this.sharpe = std > 1e-9 ? clamp((mean / std) * Math.sqrt(252), -20, 20) : 0;
      } else {
        this.sharpe = 0;
      }
    }

    _appendHistory() {
      this.history.push({
        step: this.stepCount,
        mid: roundTo(this.midPrice, 4),
        equity: roundTo(this.totalEquity, 4),
        inventory: this.inventory,
        bidQuote: this.bidQuote,
        askQuote: this.askQuote,
      });
      if (this.history.length > this.maxHistory) {
        this.history.shift();
      }
    }

    /**
     * Injects a directional toxicity / flash shock burst for `steps` ticks.
     * @param {number} [dir=-1]  -1 for downward crash, +1 for upward squeeze
     * @param {number} [steps=18]
     */
    triggerShock(dir = -1, steps = 18) {
      const normalizedDir = dir >= 0 ? 1 : -1;
      const count = Math.max(1, Math.min(120, Math.floor(finiteOr(steps, 18))));
      this.shockDirection = normalizedDir;
      this.shockRemaining = Math.max(this.shockRemaining, count);
      return this.getState();
    }

    /**
     * Advances the market-making simulation by one discrete step:
     * 1. Quotes are live at current reservation price +/- half-spread (respecting +/-maxInventory)
     * 2. Uninformed + toxic order flow arrives against our live quotes
     * 3. Latent mid-price evolves via GBM + directional shock drift
     * 4. PnL, drawdown, and Sharpe are marked to the new mid-price
     */
    step({ shockDir = 0 } = {}) {
      const prevEquity = this.totalEquity;
      this.stepCount += 1;

      // Determine active directional toxicity for this tick
      let activeShockDir = 0;
      if (shockDir !== 0 && Number.isFinite(Number(shockDir))) {
        activeShockDir = Number(shockDir) > 0 ? 1 : -1;
      } else if (this.shockRemaining > 0) {
        activeShockDir = this.shockDirection || -1;
        this.shockRemaining -= 1;
        if (this.shockRemaining === 0) {
          this.shockDirection = 0;
        }
      }

      // Compute active quotes before this tick's arrivals
      this._computeQuotes();
      const liveBid = this.bidQuote;
      const liveAsk = this.askQuote;

      const midBefore = this.midPrice;
      const bidDistBps = ((midBefore - liveBid) / midBefore) * 10000;
      const askDistBps = ((liveAsk - midBefore) / midBefore) * 10000;

      // Exponential arrival intensity lambda(delta) = base * exp(-kappa * deltaBps)
      // Quotes closer to mid (or inside mid via inventory skew) receive higher fill probability.
      const kappa = 0.055;
      let bidFillProb = clamp(0.46 * Math.exp(-kappa * Math.max(-25, bidDistBps)), 0.02, 0.88);
      let askFillProb = clamp(0.46 * Math.exp(-kappa * Math.max(-25, askDistBps)), 0.02, 0.88);

      // Toxic adverse selection: informed flow aggressively picks off the stale side,
      // especially when our quoted spread is tight.
      const spreadDefense = clamp(18 / Math.max(4, this.params.halfSpreadBps), 0.45, 2.2);
      if (activeShockDir < 0) {
        // Bearish informed sellers smash our bid; uninformed buyers back away from our ask
        bidFillProb = clamp(bidFillProb + 0.36 * spreadDefense, 0.05, 0.96);
        askFillProb = clamp(askFillProb * 0.25, 0.01, 0.4);
      } else if (activeShockDir > 0) {
        // Bullish informed buyers lift our ask; uninformed sellers back away from our bid
        askFillProb = clamp(askFillProb + 0.36 * spreadDefense, 0.05, 0.96);
        bidFillProb = clamp(bidFillProb * 0.25, 0.01, 0.4);
      }

      // Execute bid fill if inventory headroom permits (strictly respects +maxInventory)
      const bidRoom = this.params.maxInventory - this.inventory;
      if (bidRoom > 0 && this.rng() < bidFillProb) {
        const fillQty = Math.min(this.params.quoteSize, bidRoom);
        this._applyFill(fillQty, liveBid);
      }

      // Execute ask fill if inventory headroom permits (strictly respects -maxInventory)
      const askRoom = this.params.maxInventory + this.inventory;
      if (askRoom > 0 && this.rng() < askFillProb) {
        const fillQty = Math.min(this.params.quoteSize, askRoom);
        this._applyFill(-fillQty, liveAsk);
      }

      // Advance latent mid-price (GBM + shock drift)
      const sigmaStep = this._sigmaPerStep();
      const z = sampleNormal(this.rng);
      const shockDrift = activeShockDir !== 0 ? activeShockDir * (0.0028 + 0.55 * sigmaStep) : 0;
      const logReturn = -0.5 * sigmaStep * sigmaStep + sigmaStep * z + shockDrift;

      this.midPrice = roundTo(Math.max(1.0, midBefore * Math.exp(logReturn)), 4);

      // Mark equity to new mid-price and refresh quotes for display
      this._updateMetrics(prevEquity);
      this._computeQuotes();
      this._appendHistory();

      return this.getState();
    }

    reset(seed) {
      if (seed !== undefined && seed !== null && Number.isFinite(Number(seed))) {
        this.initialSeed = Math.floor(Number(seed));
      }
      this._initState(this.initialSeed);
      return this.getState();
    }

    getState() {
      return {
        stepCount: this.stepCount,
        midPrice: roundTo(this.midPrice, 4),
        reservationPrice: this.reservationPrice,
        bidQuote: this.bidQuote,
        askQuote: this.askQuote,
        bidActive: this.inventory < this.params.maxInventory,
        askActive: this.inventory > -this.params.maxInventory,
        inventory: this.inventory,
        maxInventory: this.params.maxInventory,
        cash: this.cash,
        avgEntryPrice: this.avgEntryPrice,
        realizedPnL: this.realizedPnL,
        unrealizedPnL: this.unrealizedPnL,
        totalEquity: this.totalEquity,
        peakEquity: this.peakEquity,
        maxDrawdown: this.maxDrawdown,
        sharpe: roundTo(this.sharpe, 4),
        fills: this.fills,
        shockRemaining: this.shockRemaining,
        params: { ...this.params },
        history: this.history.slice(),
      };
    }
  }

  /* =========================================================================
   * 5. Analytical Black-Scholes European Option Pricing & Greeks
   * ========================================================================= */

  /**
   * Computes exact Black-Scholes European Call & Put prices and analytical Greeks.
   * Satisfies Put-Call Parity: call - put = S - K * exp(-r * T) within < 1e-6.
   *
   * Greek conventions returned:
   *  - deltaCall, deltaPut : dV/dS
   *  - gamma               : d2V/dS2
   *  - vega                : raw dV/d(sigma) (per 1.00 = 100% vol); vegaPerPct = vega / 100
   *  - thetaCall, thetaPut : annualized dV/dt; thetaCallDay / thetaPutDay = theta / 365
   *  - rhoCall, rhoPut     : raw dV/dr (per 1.00 = 100% rate); rhoCallPct / rhoPutPct = rho / 100
   */
  function blackScholes(S, K, T, r, sigma) {
    const spot = Math.max(1e-6, finiteOr(S, 100));
    const strike = Math.max(1e-6, finiteOr(K, 100));
    const time = Math.max(1e-6, finiteOr(T, 1));
    const rate = finiteOr(r, 0.05);
    const vol = Math.max(1e-4, finiteOr(sigma, 0.25));

    const sqrtT = Math.sqrt(time);
    const volSqrtT = vol * sqrtT;
    const d1 = (Math.log(spot / strike) + (rate + 0.5 * vol * vol) * time) / volSqrtT;
    const d2 = d1 - volSqrtT;

    const df = Math.exp(-rate * time);
    const nd1 = normCdf(d1);
    const nd2 = normCdf(d2);
    const nNegD1 = normCdf(-d1);
    const nNegD2 = normCdf(-d2);
    const pdfD1 = normPdf(d1);

    const call = Math.max(0, spot * nd1 - strike * df * nd2);
    const put = Math.max(0, strike * df * nNegD2 - spot * nNegD1);

    const deltaCall = nd1;
    const deltaPut = nd1 - 1;
    const gamma = pdfD1 / (spot * volSqrtT);
    const vega = spot * pdfD1 * sqrtT;
    const thetaCall = -(spot * pdfD1 * vol) / (2 * sqrtT) - rate * strike * df * nd2;
    const thetaPut = -(spot * pdfD1 * vol) / (2 * sqrtT) + rate * strike * df * nNegD2;
    const rhoCall = strike * time * df * nd2;
    const rhoPut = -strike * time * df * nNegD2;

    return {
      call,
      put,
      d1,
      d2,
      greeks: {
        deltaCall,
        deltaPut,
        gamma,
        vega,
        vegaPerPct: vega / 100,
        thetaCall,
        thetaPut,
        thetaCallDay: thetaCall / 365,
        thetaPutDay: thetaPut / 365,
        rhoCall,
        rhoPut,
        rhoCallPct: rhoCall / 100,
        rhoPutPct: rhoPut / 100,
      },
    };
  }

  /* =========================================================================
   * 6. Antithetic Geometric Brownian Motion (GBM) Monte Carlo Engine
   * ========================================================================= */

  /**
   * Simulates exact log-normal GBM paths with antithetic variates for variance reduction,
   * computes percentile fan (P10/P50/P90), 24-bin terminal distribution histogram,
   * 95% Value-at-Risk (VaR) & Conditional VaR (CVaR / Expected Shortfall),
   * and compares discounted Monte Carlo Call/Put prices against analytical Black-Scholes.
   */
  function runMonteCarlo({
    S = 100,
    K = 100,
    T = 1,
    r = 0.05,
    sigma = 0.25,
    paths = 250,
    steps = 60,
    seed = 42,
  } = {}) {
    const spot = Math.max(1e-4, finiteOr(S, 100));
    const strike = Math.max(1e-4, finiteOr(K, 100));
    const time = Math.max(1e-4, finiteOr(T, 1));
    const rate = finiteOr(r, 0.05);
    const vol = Math.max(1e-4, finiteOr(sigma, 0.25));
    const totalPaths = Math.max(2, Math.min(5000, Math.floor(finiteOr(paths, 250))));
    const numSteps = Math.max(1, Math.min(500, Math.floor(finiteOr(steps, 60))));
    const usedSeed = Math.floor(finiteOr(seed, 42));

    const rng = createRng(usedSeed);
    const dt = time / numSteps;
    const drift = (rate - 0.5 * vol * vol) * dt;
    const volSqrtDt = vol * Math.sqrt(dt);

    // Column-major slices [step][pathIdx] for fast cross-sectional quantile computation
    const stepMatrix = new Array(numSteps + 1);
    for (let t = 0; t <= numSteps; t++) {
      stepMatrix[t] = new Float64Array(totalPaths);
    }

    // Decide which up to 40 evenly distributed path indices to retain for charting
    const sampleLimit = Math.min(40, totalPaths);
    const sampleIndexSet = new Set();
    for (let i = 0; i < sampleLimit; i++) {
      sampleIndexSet.add(Math.floor((i * totalPaths) / sampleLimit));
    }
    const pathsSample = [];

    const terminals = new Array(totalPaths);

    // Antithetic variate pairs (+Z, -Z) cut Monte Carlo standard error significantly
    for (let p = 0; p < totalPaths; p += 2) {
      const hasPair = p + 1 < totalPaths;
      const keepA = sampleIndexSet.has(p);
      const keepB = hasPair && sampleIndexSet.has(p + 1);

      const pathA = keepA ? new Array(numSteps + 1) : null;
      const pathB = keepB ? new Array(numSteps + 1) : null;

      let sA = spot;
      let sB = spot;

      stepMatrix[0][p] = sA;
      if (pathA) pathA[0] = sA;
      if (hasPair) {
        stepMatrix[0][p + 1] = sB;
        if (pathB) pathB[0] = sB;
      }

      for (let t = 1; t <= numSteps; t++) {
        const z = sampleNormal(rng);
        sA = sA * Math.exp(drift + volSqrtDt * z);
        stepMatrix[t][p] = sA;
        if (pathA) pathA[t] = sA;

        if (hasPair) {
          sB = sB * Math.exp(drift - volSqrtDt * z);
          stepMatrix[t][p + 1] = sB;
          if (pathB) pathB[t] = sB;
        }
      }

      terminals[p] = sA;
      if (pathA) pathsSample.push(pathA);
      if (hasPair) {
        terminals[p + 1] = sB;
        if (pathB) pathsSample.push(pathB);
      }
    }

    // Compute P10, P50, P90 percentile fan curves across all time steps
    const p10 = new Array(numSteps + 1);
    const p50 = new Array(numSteps + 1);
    const p90 = new Array(numSteps + 1);

    p10[0] = spot;
    p50[0] = spot;
    p90[0] = spot;

    const scratch = new Float64Array(totalPaths);
    for (let t = 1; t <= numSteps; t++) {
      scratch.set(stepMatrix[t]);
      scratch.sort();
      p10[t] = quantileSorted(scratch, 0.1);
      p50[t] = quantileSorted(scratch, 0.5);
      p90[t] = quantileSorted(scratch, 0.9);
    }

    // Risk metrics: 95% VaR and CVaR (Expected Shortfall) on terminal spot distribution
    const sortedTerminals = terminals.slice().sort((a, b) => a - b);
    const q05Price = quantileSorted(sortedTerminals, 0.05);
    const var95 = Math.max(0, spot - q05Price);

    const tailCount = Math.max(1, Math.floor(totalPaths * 0.05));
    let tailSum = 0;
    for (let i = 0; i < tailCount; i++) {
      tailSum += sortedTerminals[i];
    }
    const meanTail = tailSum / tailCount;
    const cvar95 = Math.max(var95, Math.max(0, spot - meanTail));

    // 24-bin terminal price histogram
    const binCount = 24;
    let minVal = sortedTerminals[0];
    let maxVal = sortedTerminals[totalPaths - 1];
    if (maxVal <= minVal) {
      minVal = Math.max(0, minVal - 1);
      maxVal = maxVal + 1;
    }
    const binWidth = (maxVal - minVal) / binCount;
    const histogram = new Array(binCount);
    for (let b = 0; b < binCount; b++) {
      const bMin = minVal + b * binWidth;
      const bMax = minVal + (b + 1) * binWidth;
      const center = (bMin + bMax) * 0.5;
      histogram[b] = {
        min: bMin,
        max: bMax,
        count: 0,
        isVarTail: bMax <= q05Price || center <= q05Price,
      };
    }

    for (let i = 0; i < totalPaths; i++) {
      const idx = Math.min(binCount - 1, Math.max(0, Math.floor((terminals[i] - minVal) / binWidth)));
      histogram[idx].count += 1;
    }

    // Guarantee leftmost occupied bin is marked as VaR tail if q05 fell inside its left edge
    if (!histogram.some((b) => b.isVarTail && b.count > 0)) {
      const firstPopulated = histogram.find((b) => b.count > 0);
      if (firstPopulated) firstPopulated.isVarTail = true;
    }

    // Discounted Monte Carlo European Call & Put pricing vs analytical Black-Scholes
    let callPayoffSum = 0;
    let putPayoffSum = 0;
    for (let i = 0; i < totalPaths; i++) {
      const sT = terminals[i];
      if (sT > strike) callPayoffSum += sT - strike;
      else putPayoffSum += strike - sT;
    }

    const df = Math.exp(-rate * time);
    const mcCall = df * (callPayoffSum / totalPaths);
    const mcPut = df * (putPayoffSum / totalPaths);

    const bs = blackScholes(spot, strike, time, rate, vol);
    const callErrAbs = Math.abs(mcCall - bs.call);
    const callErrPct = bs.call > 1e-8 ? (callErrAbs / bs.call) * 100 : 0;
    const putErrAbs = Math.abs(mcPut - bs.put);
    const putErrPct = bs.put > 1e-8 ? (putErrAbs / bs.put) * 100 : 0;

    return {
      S: spot,
      K: strike,
      T: time,
      r: rate,
      sigma: vol,
      steps: numSteps,
      totalPaths,
      seed: usedSeed,
      pathsSample,
      p10,
      p50,
      p90,
      terminals,
      histogram,
      q05Price,
      var95,
      cvar95,
      mcCall,
      mcPut,
      bs,
      callErrAbs,
      callErrPct,
      putErrAbs,
      putErrPct,
    };
  }

  /* =========================================================================
   * Public Namespace Export
   * ========================================================================= */

  global.QuantEngine = {
    createRng,
    sampleNormal,
    OrderBook,
    MarketMakerSim,
    blackScholes,
    runMonteCarlo,
  };
})(typeof window !== "undefined" ? window : globalThis);
