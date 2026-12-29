/* ==========================================================================
   QuantDesk — Interactive UI Controller (Arayüz Denetleyicisi)
   Zero-dependency ES6+ IIFE wiring window.QuantEngine and window.QuantCharts
   across three simulation desks, bilingual EN/TR mentor guides, and
   accessible ARIA controls.
   ========================================================================== */

(function () {
  "use strict";

  const Engine = window.QuantEngine;
  const Charts = window.QuantCharts;

  if (!Engine || !Charts) {
    console.error("[QuantDesk] QuantEngine or QuantCharts failed to load.");
    return;
  }

  /* ------------------------------------------------------------------------
     1. Bilingual Copy & Interview Prep Knowledge Base (EN / TR)
     ------------------------------------------------------------------------ */
  const I18N = {
    en: {
      backHub: "Portfolio Hub",
      honestBadge: "AI-Assisted Quant Prototype · Educational Simulation",
      brandSub: "Order Book Microstructure · Market Making · Stochastic Option Pricing",
      drawerBtn: "How It Works & Interview Prep",
      drawerTitle: "How It Works & Interview Prep",
      tabOrderbook: "Order Book & Matching",
      tabMarketmaker: "Market-Making Bot",
      tabPricing: "Monte Carlo & Black-Scholes",
      kpiBestBid: "Best Bid",
      kpiBestAsk: "Best Ask",
      kpiMid: "Mid-Price",
      kpiSpread: "Spread (bps)",
      kpiObi: "OBI",
      kpiVwap: "VWAP",
      kpiEquity: "Total Equity",
      kpiInventory: "Inventory (q)",
      kpiRealized: "Realized PnL",
      kpiUnrealized: "Unrealized PnL",
      kpiDrawdown: "Max Drawdown",
      kpiSharpe: "Sim Sharpe",
      btnPlay: "Play",
      btnPause: "Pause",
      btnStep: "Step +1",
      btnReset: "Reset",
      lblSpeed: "Speed",
      speedSlow: "Slow",
      speedNormal: "Normal",
      speedFast: "Fast",
      lblVol: "Volatility (σ)",
      statusLive: "Live",
      statusPaused: "Paused",
      obLadderTitle: "Limit Order Book (FIFO)",
      obLadderHint: "Click any price level to copy it into the Limit Order Ticket. Highlighted rows contain your resting orders.",
      colPrice: "Price ($)",
      colSize: "Size",
      colCumul: "Cumul.",
      colSeq: "#",
      colSide: "Side",
      colQty: "Qty",
      colActor: "Flow",
      obTapeTitle: "Live Trade Tape",
      obTicketTitle: "Order Ticket",
      obTickSize: "Tick $0.05",
      typeLimit: "Limit",
      typeMarket: "Market",
      sideBuy: "Buy",
      sideSell: "Sell",
      lblLimitPrice: "Limit Price ($)",
      lblQty: "Quantity",
      lblQuickQty: "Quick Size",
      obRestingTitle: "Your Resting Orders",
      obDepthTitle: "Cumulative Depth Mountain",
      legBids: "Bids",
      legMid: "Mid",
      legAsks: "Asks",
      btnShockDown: "⚡ Toxicity Shock (-)",
      btnShockUp: "⚡ Toxicity Shock (+)",
      lblPresets: "Presets",
      presetNaive: "Naive Tight γ=0",
      presetBalanced: "Balanced Skew",
      presetDefensive: "Defensive",
      lblHalfSpread: "Half-Spread (bps)",
      lblGamma: "Risk Aversion (γ)",
      lblQuoteSize: "Quote Size",
      qBid: "Bid Quote",
      qRes: "Reservation r",
      qMid: "Mid-Price",
      qAsk: "Ask Quote",
      qFills: "Fills / Steps",
      mmChartTitle: "Equity Curve & Inventory Skew Telemetry",
      legEquity: "Equity",
      legLong: "Long q",
      legShort: "Short q",
      mcParamsTitle: "Option & GBM Parameters",
      lblSeed: "Seed",
      btnRerun: "Re-Run",
      btnNewSeed: "New Seed",
      lblSpot: "Spot (S)",
      lblStrike: "Strike (K)",
      lblExpiry: "Expiry (T yrs)",
      lblRate: "Risk-Free (r %)",
      lblPaths: "Paths (N)",
      cardCall: "European Call",
      cardPut: "European Put",
      lblBsExact: "Black-Scholes Exact",
      lblMcSim: "Monte Carlo Sim",
      lblConvErr: "Convergence Error",
      mcFanTitle: "GBM Price Paths Fan",
      mcHistTitle: "Terminal Distribution & 95% Tail",
      legDist: "Terminal S_T",
      legTail: "5% VaR Tail",
      footerNote:
        "QuantDesk · Built by Mahmut Gök with AI assistance · Educational simulation only (synthetic order flow, no live brokerage feed, not financial advice).",
      guideTab1: "01 · Order Book",
      guideTab2: "02 · Market Maker",
      guideTab3: "03 · Pricing & Risk",
      emptyResting: "No resting limit orders. Submit a passive Limit order to join the FIFO queue.",
      cancelBtn: "Cancel",
      submitLimitBuy: "Submit Limit Buy",
      submitLimitSell: "Submit Limit Sell",
      submitMarketBuy: "Submit Market Buy",
      submitMarketSell: "Submit Market Sell",
      parityOk: "Put-Call Parity Verified",
      parityWarn: "Parity Check Warning",
      pausedSide: "PAUSED (CAP)",
      qaTitle: "Quant Interview Questions",
    },
    tr: {
      backHub: "Portföy Hub",
      honestBadge: "AI Destekli Quant Prototipi · Eğitim Simülasyonu",
      brandSub: "Emir Defteri Mikroyapısı · Piyasa Yapıcı · Stokastik Opsiyon Fiyatlama",
      drawerBtn: "Nasıl Çalışır & Mülakat Notları",
      drawerTitle: "Nasıl Çalışır & Mülakat Hazırlığı",
      tabOrderbook: "Emir Defteri & Eşleştirme",
      tabMarketmaker: "Piyasa Yapıcı Bot",
      tabPricing: "Monte Carlo & Black-Scholes",
      kpiBestBid: "En İyi Alış (Bid)",
      kpiBestAsk: "En İyi Satış (Ask)",
      kpiMid: "Orta Fiyat (Mid)",
      kpiSpread: "Makas (bps)",
      kpiObi: "OBI Dengesi",
      kpiVwap: "VWAP",
      kpiEquity: "Toplam Özsermaye",
      kpiInventory: "Envanter (q)",
      kpiRealized: "Gerçekleşen PnL",
      kpiUnrealized: "Açık Pozisyon PnL",
      kpiDrawdown: "Maks. Düşüş (DD)",
      kpiSharpe: "Sim. Sharpe",
      btnPlay: "Başlat",
      btnPause: "Duraklat",
      btnStep: "Adım +1",
      btnReset: "Sıfırla",
      lblSpeed: "Hız",
      speedSlow: "Yavaş",
      speedNormal: "Normal",
      speedFast: "Hızlı",
      lblVol: "Oynaklık (σ)",
      statusLive: "Canlı",
      statusPaused: "Duraklatıldı",
      obLadderTitle: "Limit Emir Defteri (FIFO)",
      obLadderHint: "Fiyatı bilet formuna kopyalamak için herhangi bir kademeye tıklayın. Vurgulu satırlarda kendi bekleyen emirleriniz bulunur.",
      colPrice: "Fiyat ($)",
      colSize: "Adet",
      colCumul: "Kümül.",
      colSeq: "#",
      colSide: "Yön",
      colQty: "Adet",
      colActor: "Akış",
      obTapeTitle: "Canlı İşlem Bandı (Tape)",
      obTicketTitle: "Emir Bileti",
      obTickSize: "Adım $0.05",
      typeLimit: "Limit",
      typeMarket: "Piyasa",
      sideBuy: "Al (Buy)",
      sideSell: "Sat (Sell)",
      lblLimitPrice: "Limit Fiyat ($)",
      lblQty: "Miktar",
      lblQuickQty: "Hızlı Miktar",
      obRestingTitle: "Bekleyen Emirleriniz",
      obDepthTitle: "Kümülatif Derinlik Dağı",
      legBids: "Alışlar",
      legMid: "Mid",
      legAsks: "Satışlar",
      btnShockDown: "⚡ Toksik Akış Şoku (-)",
      btnShockUp: "⚡ Toksik Akış Şoku (+)",
      lblPresets: "Hazır Ayarlar",
      presetNaive: "Dar Makas γ=0",
      presetBalanced: "Dengeli Skew",
      presetDefensive: "Savunmacı",
      lblHalfSpread: "Yarı-Makas (bps)",
      lblGamma: "Riskten Kaçınma (γ)",
      lblQuoteSize: "Kote Adedi",
      qBid: "Alış Kotesi (Bid)",
      qRes: "Rezervasyon r",
      qMid: "Orta Fiyat",
      qAsk: "Satış Kotesi (Ask)",
      qFills: "İşlem / Adım",
      mmChartTitle: "Özsermaye Eğrisi & Envanter Kayması",
      legEquity: "Özsermaye",
      legLong: "Uzun q",
      legShort: "Kısa q",
      mcParamsTitle: "Opsiyon & GBM Parametreleri",
      lblSeed: "Tohum (Seed)",
      btnRerun: "Yeniden Çalıştır",
      btnNewSeed: "Yeni Tohum",
      lblSpot: "Spot (S)",
      lblStrike: "Kullanım (K)",
      lblExpiry: "Vade (T yıl)",
      lblRate: "Risksiz Faiz (r %)",
      lblPaths: "Yol Sayısı (N)",
      cardCall: "Avrupa Alım (Call)",
      cardPut: "Avrupa Satım (Put)",
      lblBsExact: "Black-Scholes Tam",
      lblMcSim: "Monte Carlo Sim.",
      lblConvErr: "Yakınsama Hatası",
      mcFanTitle: "GBM Fiyat Yolları Yelpazesi",
      mcHistTitle: "Vade Sonu Dağılım & %95 Kuyruk",
      legDist: "Vade Sonu S_T",
      legTail: "%5 VaR Kuyruğu",
      footerNote:
        "QuantDesk · Mahmut Gök tarafından AI desteğiyle üretilen eğitim simülasyonu (sentetik akış, canlı borsa bağlantısı yoktur, yatırım tavsiyesi değildir).",
      guideTab1: "01 · Emir Defteri",
      guideTab2: "02 · Piyasa Yapıcı",
      guideTab3: "03 · Fiyatlama & Risk",
      emptyResting: "Bekleyen limit emriniz yok. FIFO kuyruğuna girmek için pasif bir Limit emir gönderin.",
      cancelBtn: "İptal",
      submitLimitBuy: "Limit Alım Gönder",
      submitLimitSell: "Limit Satım Gönder",
      submitMarketBuy: "Piyasa Alım Gönder",
      submitMarketSell: "Piyasa Satım Gönder",
      parityOk: "Put-Call Paritesi Doğrulandı",
      parityWarn: "Parite Uyuşmazlığı",
      pausedSide: "DURAKLATILDI",
      qaTitle: "Quant Mülakat Soruları",
    },
  };

  const GUIDES = {
    orderbook: {
      en: {
        heading: "01 · Limit Order Book & FIFO Matching",
        body:
          "Modern electronic exchanges match buyers and sellers using Price-Time Priority (FIFO). Best prices match first (highest bid, lowest ask); when two orders share the exact same price level, the earlier timestamp executes first. Market orders remove liquidity immediately and pay the spread plus slippage across deeper levels.",
        formula:
          "Mid = (BestBid + BestAsk) / 2\nSpread (bps) = ((BestAsk - BestBid) / Mid) × 10,000\nOBI = (BidVol - AskVol) / (BidVol + AskVol)  ∈ [-1, +1]",
        terms: ["FIFO Price-Time Priority", "Slippage (bps)", "Order Book Imbalance (OBI)", "VWAP", "Passive vs. Aggressive Flow"],
        qas: [
          {
            q: "Why does a large Market Order experience higher slippage than the quoted spread?",
            a: "A quoted bid-ask spread only reflects the top-of-book size. Once a market order exhausts the best level, the matching engine sweeps into progressively worse price levels, raising the volume-weighted average fill price (execution VWAP) relative to pre-trade mid.",
          },
          {
            q: "What signal does Order Book Imbalance (OBI) capture, and when does it fail?",
            a: "Positive OBI means heavier resting bid liquidity than ask liquidity, which often precedes short-horizon upward mid-price drift. It fails during spoofing or sudden cancellations, where displayed resting liquidity vanishes before trades arrive.",
          },
        ],
      },
      tr: {
        heading: "01 · Limit Emir Defteri & FIFO Eşleştirme",
        body:
          "Modern elektronik borsalar alıcı ve satıcıları Fiyat-Zaman Önceliği (FIFO Price-Time Priority) ile eşleştirir. En iyi fiyat önce işlenir (en yüksek bid, en düşük ask); aynı fiyattaki emirlerde ise kuyruğa önce giren emir ilk dolum alır. Piyasa emirleri (Market Order) anında likidite tüketir ve makas (spread) artı kayma (slippage) öder.",
        formula:
          "Mid = (BestBid + BestAsk) / 2\nSpread (bps) = ((BestAsk - BestBid) / Mid) × 10,000\nOBI = (BidVol - AskVol) / (BidVol + AskVol)  ∈ [-1, +1]",
        terms: ["FIFO Price-Time Priority", "Slippage (Kayma)", "Order Book Imbalance (OBI)", "VWAP", "Maker / Taker Akışı"],
        qas: [
          {
            q: "Büyük bir Piyasa Emri (Market Order) neden sadece ekrandaki spread kadar değil, daha fazla slippage (kayma) öder?",
            a: "Ekrandaki en iyi bid-ask makası yalnızca ilk kademedeki miktar için geçerlidir. Emir ilk kademeyi tükettiğinde eşleştirme motoru (matching engine) bir sonraki daha pahalı kademeleri süpürür ve ortalama gerçekleşme fiyatı (VWAP) işlem öncesi mid-price'tan uzaklaşır.",
          },
          {
            q: "Order Book Imbalance (OBI) neyi ölçer ve ne zaman yanıltıcı olur?",
            a: "Pozitif OBI, alış tarafında satıştan daha yoğun bekleyen hacim olduğunu gösterir ve kısa ufukta yukarı fiyat baskısına işaret edebilir. Ancak emirler gerçekleşmeden hızla iptal edilirse (cancellation / spoofing) OBI sinyali bozulur.",
          },
        ],
      },
    },
    marketmaker: {
      en: {
        heading: "02 · Avellaneda-Stoikov Market-Making Bot",
        body:
          "A market maker quotes both Bid and Ask prices to earn the bid-ask spread while trying to stay close to flat inventory (q ≈ 0). Holding inventory exposes the desk to adverse selection: informed traders lift your ask right before a rally or hit your bid before a drop. Inventory skew shifts your reservation price away from mid to attract mean-reverting fills.",
        formula:
          "Reservation Price:  r = Mid - q · γ · σ²_eff\nQuotes:  Bid = r - δ,   Ask = r + δ\nTotal Equity = Realized PnL + q · (Mid - AvgEntry)",
        terms: ["Avellaneda-Stoikov Skew", "Reservation Price (r)", "Adverse Selection", "Inventory Risk (γ)", "Toxicity Shock"],
        qas: [
          {
            q: "Why does setting Risk Aversion γ = 0 perform poorly during a Toxicity Shock?",
            a: "With γ = 0, the bot quotes symmetrically around mid regardless of its inventory. During a downward toxicity shock, informed sellers repeatedly hit the bot's bid, piling up long inventory at falling prices until mark-to-market losses overwhelm spread revenue.",
          },
          {
            q: "How does inventory skew reduce risk without turning off quoting completely?",
            a: "When the bot is long (q > 0), subtracting q·γ·σ² shifts both bid and ask lower. The lower ask becomes more attractive to incoming buyers (helping unload inventory) while the lower bid reduces the chance of buying even more.",
          },
        ],
      },
      tr: {
        heading: "02 · Avellaneda-Stoikov Piyasa Yapıcı Bot",
        body:
          "Piyasa yapıcı (Market Maker) aynı anda hem alış (Bid) hem satış (Ask) fiyatı vererek spread kazanır ve envanterini sıfıra yakın tutmaya çalışır. Envanter taşımak ters seçim (Adverse Selection) riski yaratır: bilgili akış (toxic flow) fiyat düşmeden önce sizin bid'inize satar. Envanter kayması (Inventory Skew), rezervasyon fiyatını kaydırarak pozisyonu dengeye çeker.",
        formula:
          "Rezervasyon Fiyatı:  r = Mid - q · γ · σ²_eff\nKotasyonlar:  Bid = r - δ,   Ask = r + δ\nToplam Özsermaye = Realized PnL + q · (Mid - AvgEntry)",
        terms: ["Avellaneda-Stoikov Inventory Skew", "Adverse Selection (Ters Seçim)", "Reservation Price (r)", "Risk Aversion (γ)", "Max Drawdown"],
        qas: [
          {
            q: "Riskten kaçınma katsayısı γ = 0 seçildiğinde Toksik Akış Şoku (Toxicity Shock) sırasında bot neden hızla zarar eder?",
            a: "γ = 0 iken bot envanteri büyüse bile orta fiyat etrafında simetrik kote verir. Düşüş yönlü toksik şokta bilgili satıcılar sürekli botun alış kotesine satar; bot düşen piyasada uzun (long) envanter biriktirir ve mark-to-market zararı spread gelirini ezer.",
          },
          {
            q: "Inventory Skew (envanter kayması) kotasyonu tamamen kapatmadan riski nasıl azaltır?",
            a: "Bot uzun pozisyondayken (q > 0), rezervasyon fiyatı r aşağı çekilir. Satış (Ask) fiyatı ucuzladığı için alıcıları çekip envanteri boşaltmayı hızlandırır; alış (Bid) fiyatı ise geriye çekildiği için daha fazla mal alma olasılığı düşer.",
          },
        ],
      },
    },
    pricing: {
      en: {
        heading: "03 · Monte Carlo GBM, Black-Scholes & Tail Risk",
        body:
          "Under Geometric Brownian Motion (GBM), log-returns follow a normal distribution sampled here via deterministic Mulberry32 + Box-Muller transforms with antithetic variates. Discounting average option payoffs across N paths converges toward the closed-form Black-Scholes formula at rate O(1/√N). Greeks quantify local sensitivities, while VaR 95% and CVaR 95% measure 5% downside tail loss.",
        formula:
          "S_{t+Δt} = S_t · exp((r - ½σ²)Δt + σ√Δt · Z)\nPut-Call Parity:  C - P = S - K · e^(-rT)\nCVaR 95% = E[Loss | Loss ≥ VaR 95%]  ≥  VaR 95%",
        terms: ["Geometric Brownian Motion (GBM)", "Box-Muller Transform", "Black-Scholes & Put-Call Parity", "Greeks (Δ, Γ, ν, Θ, ρ)", "VaR vs. CVaR"],
        qas: [
          {
            q: "Why do risk teams report CVaR (Expected Shortfall) alongside VaR 95%?",
            a: "VaR 95% only marks the 5th-percentile loss threshold—it says nothing about how severe losses get beyond that cutoff. CVaR averages all losses in the worst 5% tail, is coherent (sub-additive across portfolios), and is always ≥ VaR.",
          },
          {
            q: "How does Put-Call Parity act as a sanity check for an option pricing engine?",
            a: "By no-arbitrage, a European Call minus a European Put with the same strike K and expiry T must equal S - K·e^(-rT). Any residual above floating-point tolerance immediately flags a bug in the CDF, discounting, or sign convention.",
          },
        ],
      },
      tr: {
        heading: "03 · Monte Carlo GBM, Black-Scholes & Kuyruk Riski",
        body:
          "Geometrik Brown Hareketi (GBM) altında log-getiriler normal dağılır; burada deterministik Mulberry32 PRNG, Box-Muller dönüşümü ve antithetic variates ile örneklenir. N adet simüle yolun iskonto edilmiş ortalama getirisi O(1/√N) hızıyla kapalı form Black-Scholes fiyatına yakınsar. Greeks yerel duyarlılıkları, VaR 95% ve CVaR 95% ise %5'lik düşüş kuyruğu riskini ölçer.",
        formula:
          "S_{t+Δt} = S_t · exp((r - ½σ²)Δt + σ√Δt · Z)\nPut-Call Paritesi:  C - P = S - K · e^(-rT)\nCVaR 95% = E[Kayıp | Kayıp ≥ VaR 95%]  ≥  VaR 95%",
        terms: ["Geometric Brownian Motion (GBM)", "Box-Muller Dönüşümü", "Black-Scholes Put-Call Parity", "Greeks (Δ, Γ, ν, Θ, ρ)", "VaR vs. CVaR"],
        qas: [
          {
            q: "Risk ekipleri neden tek başına VaR 95% yerine CVaR (Expected Shortfall) de raporlar?",
            a: "VaR 95% yalnızca en kötü %5'lik eşik değerini söyler; o eşiğin ötesindeki uç kayıpların büyüklüğünü gizler. CVaR en kötü %5'lik kuyruktaki tüm kayıpların ortalamasını alır, tutarlı (coherent) bir risk ölçüsüdür ve her zaman CVaR ≥ VaR eşitsizliğini sağlar.",
          },
          {
            q: "Put-Call Parity (Alım-Satım Paritesi) bir fiyatlama motorunu nasıl doğrular?",
            a: "Arbitrajsız piyasa koşuluna göre aynı kullanım fiyatı K ve vade T için C - P = S - K·e^(-rT) özdeşliği kesin olarak sağlanmalıdır. Kayan nokta hassasiyetinin üstünde bir fark çıkması normal CDF veya iskonto hesabında hata olduğunu hemen ele verir.",
          },
        ],
      },
    },
  };

  /* ------------------------------------------------------------------------
     2. Shared Formatting & Safe Utility Helpers
     ------------------------------------------------------------------------ */
  function getStoredLang() {
    try {
      return window.localStorage.getItem("mg-lang") === "tr" ? "tr" : "en";
    } catch (_err) {
      return "en";
    }
  }

  function storeLang(lang) {
    try {
      window.localStorage.setItem("mg-lang", lang);
    } catch (_err) {
      // Ignore storage restrictions
    }
  }

  function fmtPrice(v) {
    return Number.isFinite(v) ? "$" + v.toFixed(2) : "—";
  }

  function fmtSignedCurrency(v) {
    if (!Number.isFinite(v)) return "—";
    const sign = v > 0 ? "+" : v < 0 ? "-" : "";
    return sign + "$" + Math.abs(v).toFixed(2);
  }

  function fmtSignedNum(v, decimals) {
    if (!Number.isFinite(v)) return "—";
    const d = typeof decimals === "number" ? decimals : 2;
    const sign = v > 0 ? "+" : "";
    return sign + v.toFixed(d);
  }

  function setSignedClass(el, value) {
    if (!el) return;
    el.classList.remove("is-bid", "is-ask", "is-bright");
    if (!Number.isFinite(value) || Math.abs(value) < 1e-9) {
      el.classList.add("is-bright");
    } else if (value > 0) {
      el.classList.add("is-bid");
    } else {
      el.classList.add("is-ask");
    }
  }

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     3. Application State & Engine Instances
     ------------------------------------------------------------------------ */
  let currentLang = getStoredLang();
  let activeTab = "orderbook";
  let activeGuide = "orderbook";
  let drawerOpen = false;
  let lastFocusBeforeDrawer = null;

  // Tab 1: Order Book
  const orderBook = new Engine.OrderBook({ seed: 42, initialMid: 100, tickSize: 0.05 });
  orderBook.seedBook(12);
  for (let i = 0; i < 12; i += 1) {
    orderBook.stepFlow({ volatility: 0.25, toxicity: 0 });
  }
  let obPlaying = !prefersReducedMotion;
  let obTimer = null;
  let obSpeedKey = "normal";
  let obVol = 0.25;
  let obTicketType = "limit"; // "limit" | "market"
  let obTicketSide = "buy";   // "buy" | "sell"
  let obLastSnap = orderBook.getSnapshot(12);

  const OB_SPEED_MS = {
    slow: 850,
    normal: 420,
    fast: 170,
  };

  // Tab 2: Market-Making Bot
  const MM_PRESETS = {
    naive: { halfSpreadBps: 6, gamma: 0, volatility: 0.28, quoteSize: 12 },
    balanced: { halfSpreadBps: 14, gamma: 0.12, volatility: 0.28, quoteSize: 10 },
    defensive: { halfSpreadBps: 26, gamma: 0.30, volatility: 0.28, quoteSize: 6 },
  };
  let mmSeed = 101;
  const mmSim = new Engine.MarketMakerSim({
    seed: mmSeed,
    halfSpreadBps: 14,
    gamma: 0.12,
    volatility: 0.28,
    quoteSize: 10,
    maxInventory: 120,
  });
  // Pre-seed 28 steps so Tab 2 immediately displays a rich curve on visit
  for (let i = 0; i < 28; i += 1) {
    mmSim.step();
  }
  let mmPlaying = false;
  let mmTimer = null;
  let mmLastState = mmSim.getState();

  // Tab 3: Monte Carlo & Black-Scholes
  const mcParams = {
    S: 100,
    K: 100,
    T: 1.0,
    sigma: 0.25,
    r: 0.05,
    paths: 250,
    steps: 60,
    seed: 42,
  };
  let mcLastResult = Engine.runMonteCarlo(mcParams);

  /* ------------------------------------------------------------------------
     4. DOM Element Cache
     ------------------------------------------------------------------------ */
  const el = {
    tabs: Array.from(document.querySelectorAll('.qd-tab[role="tab"]')),
    panels: {
      orderbook: document.getElementById("panel-orderbook"),
      marketmaker: document.getElementById("panel-marketmaker"),
      pricing: document.getElementById("panel-pricing"),
    },
    langToggle: document.getElementById("lang-toggle"),
    langOpts: Array.from(document.querySelectorAll("[data-lang-opt]")),

    // Drawer
    drawerToggle: document.getElementById("drawer-toggle"),
    drawerBackdrop: document.getElementById("drawer-backdrop"),
    drawer: document.getElementById("mentor-drawer"),
    drawerKicker: document.getElementById("drawer-kicker"),
    drawerClose: document.getElementById("drawer-close"),
    drawerTabs: Array.from(document.querySelectorAll(".qd-dtab[data-guide]")),
    drawerContent: document.getElementById("drawer-content"),

    // Tab 1
    obKpiBid: document.getElementById("ob-kpi-bid"),
    obKpiAsk: document.getElementById("ob-kpi-ask"),
    obKpiMid: document.getElementById("ob-kpi-mid"),
    obKpiSpread: document.getElementById("ob-kpi-spread"),
    obKpiObi: document.getElementById("ob-kpi-obi"),
    obKpiVwap: document.getElementById("ob-kpi-vwap"),
    obPlay: document.getElementById("ob-play"),
    obPlayLabel: document.getElementById("ob-play-label"),
    obStep: document.getElementById("ob-step"),
    obReset: document.getElementById("ob-reset"),
    obSpeed: document.getElementById("ob-speed"),
    obVol: document.getElementById("ob-vol"),
    obVolVal: document.getElementById("ob-vol-val"),
    obStatus: document.getElementById("ob-status"),
    obStatusText: document.getElementById("ob-status-text"),
    obEventsMeta: document.getElementById("ob-events-meta"),
    obAsks: document.getElementById("ob-asks"),
    obBids: document.getElementById("ob-bids"),
    obSpreadMid: document.getElementById("ob-spread-mid"),
    obSpreadDetail: document.getElementById("ob-spread-detail"),
    obTapeCount: document.getElementById("ob-tape-count"),
    obTapeBody: document.getElementById("ob-tape-body"),
    obTicketForm: document.getElementById("ob-ticket-form"),
    obTypeBtns: Array.from(document.querySelectorAll("[data-order-type]")),
    obSideBtns: Array.from(document.querySelectorAll("[data-order-side]")),
    obPrice: document.getElementById("ob-price"),
    obQty: document.getElementById("ob-qty"),
    obQtyPresets: Array.from(document.querySelectorAll("[data-qty-preset]")),
    obEstimate: document.getElementById("ob-estimate"),
    obSubmitBtn: document.getElementById("ob-submit-btn"),
    obFillBanner: document.getElementById("ob-fill-banner"),
    obUserCount: document.getElementById("ob-user-count"),
    obUserOrders: document.getElementById("ob-user-orders"),
    canvasDepth: document.getElementById("chart-depth"),

    // Tab 2
    mmKpiEquity: document.getElementById("mm-kpi-equity"),
    mmKpiInv: document.getElementById("mm-kpi-inv"),
    mmKpiRealized: document.getElementById("mm-kpi-realized"),
    mmKpiUnrealized: document.getElementById("mm-kpi-unrealized"),
    mmKpiDd: document.getElementById("mm-kpi-dd"),
    mmKpiSharpe: document.getElementById("mm-kpi-sharpe"),
    mmPlay: document.getElementById("mm-play"),
    mmPlayLabel: document.getElementById("mm-play-label"),
    mmStep: document.getElementById("mm-step"),
    mmReset: document.getElementById("mm-reset"),
    mmShockDown: document.getElementById("mm-shock-down"),
    mmShockUp: document.getElementById("mm-shock-up"),
    mmShockBadge: document.getElementById("mm-shock-badge"),
    mmPresetBtns: Array.from(document.querySelectorAll("[data-mm-preset]")),
    mmSpread: document.getElementById("mm-spread"),
    mmSpreadVal: document.getElementById("mm-spread-val"),
    mmGamma: document.getElementById("mm-gamma"),
    mmGammaVal: document.getElementById("mm-gamma-val"),
    mmVol: document.getElementById("mm-vol"),
    mmVolVal: document.getElementById("mm-vol-val"),
    mmSize: document.getElementById("mm-size"),
    mmSizeVal: document.getElementById("mm-size-val"),
    mmQBid: document.getElementById("mm-q-bid"),
    mmQRes: document.getElementById("mm-q-res"),
    mmQMid: document.getElementById("mm-q-mid"),
    mmQAsk: document.getElementById("mm-q-ask"),
    mmQFills: document.getElementById("mm-q-fills"),
    canvasMm: document.getElementById("chart-mm"),

    // Tab 3
    mcSeed: document.getElementById("mc-seed"),
    mcRerun: document.getElementById("mc-rerun"),
    mcNewSeed: document.getElementById("mc-new-seed"),
    mcSpot: document.getElementById("mc-spot"),
    mcSpotVal: document.getElementById("mc-spot-val"),
    mcStrike: document.getElementById("mc-strike"),
    mcStrikeVal: document.getElementById("mc-strike-val"),
    mcExpiry: document.getElementById("mc-expiry"),
    mcExpiryVal: document.getElementById("mc-expiry-val"),
    mcVol: document.getElementById("mc-vol"),
    mcVolVal: document.getElementById("mc-vol-val"),
    mcRate: document.getElementById("mc-rate"),
    mcRateVal: document.getElementById("mc-rate-val"),
    mcPaths: document.getElementById("mc-paths"),
    mcPathsVal: document.getElementById("mc-paths-val"),
    mcBsCall: document.getElementById("mc-bs-call"),
    mcMcCall: document.getElementById("mc-mc-call"),
    mcErrCall: document.getElementById("mc-err-call"),
    mcBsPut: document.getElementById("mc-bs-put"),
    mcMcPut: document.getElementById("mc-mc-put"),
    mcErrPut: document.getElementById("mc-err-put"),
    mcParityBadge: document.getElementById("mc-parity-badge"),
    mcParityDetail: document.getElementById("mc-parity-detail"),
    mcGDelta: document.getElementById("mc-g-delta"),
    mcGGamma: document.getElementById("mc-g-gamma"),
    mcGVega: document.getElementById("mc-g-vega"),
    mcGTheta: document.getElementById("mc-g-theta"),
    mcGRho: document.getElementById("mc-g-rho"),
    mcGVar: document.getElementById("mc-g-var"),
    mcGCvar: document.getElementById("mc-g-cvar"),
    canvasMc: document.getElementById("chart-mc"),
    canvasHist: document.getElementById("chart-hist"),
  };

  /* ------------------------------------------------------------------------
     5. Tab 1 — Order Book Rendering & Controls
     ------------------------------------------------------------------------ */
  function buildLadderRow(level, side, maxTotal) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("role", "listitem");
    btn.className =
      "qd-ladder-row " +
      (side === "ask" ? "is-ask-row" : "is-bid-row") +
      (level.hasUser ? " has-user" : "");
    btn.dataset.price = level.price.toFixed(2);

    const fill = document.createElement("div");
    fill.className = "qd-depth-fill";
    const pct = Math.min(100, Math.max(4, (level.totalQty / maxTotal) * 100));
    fill.style.width = pct.toFixed(1) + "%";

    const priceSpan = document.createElement("span");
    priceSpan.className = "qd-price-cell " + (side === "ask" ? "is-ask" : "is-bid");
    priceSpan.textContent = "$" + level.price.toFixed(2);
    if (level.hasUser) {
      const youTag = document.createElement("span");
      youTag.className = "qd-you-tag";
      youTag.textContent = "YOU";
      priceSpan.appendChild(youTag);
    }

    const qtySpan = document.createElement("span");
    qtySpan.className = "ta-right";
    qtySpan.textContent = String(Math.round(level.qty));

    const cumSpan = document.createElement("span");
    cumSpan.className = "ta-right is-muted";
    cumSpan.textContent = String(Math.round(level.totalQty));

    btn.appendChild(fill);
    btn.appendChild(priceSpan);
    btn.appendChild(qtySpan);
    btn.appendChild(cumSpan);

    btn.addEventListener("click", function () {
      if (el.obPrice) {
        el.obPrice.value = level.price.toFixed(2);
        updateTicketUI();
      }
    });

    return btn;
  }

  function renderOrderBook() {
    const snap = obLastSnap;
    const t = I18N[currentLang];

    // KPIs
    el.obKpiBid.textContent = fmtPrice(snap.bestBid);
    el.obKpiAsk.textContent = fmtPrice(snap.bestAsk);
    el.obKpiMid.textContent = fmtPrice(snap.midPrice);
    el.obKpiSpread.textContent = Number.isFinite(snap.spreadBps)
      ? snap.spreadBps.toFixed(1) + " bps"
      : "—";
    el.obKpiObi.textContent = fmtSignedNum(snap.obi, 2);
    setSignedClass(el.obKpiObi, snap.obi);
    el.obKpiVwap.textContent = fmtPrice(snap.vwap);

    // Status & meta
    el.obEventsMeta.textContent =
      (snap.eventCount || 0) + (currentLang === "tr" ? " olay" : " events");
    el.obStatus.setAttribute("data-state", obPlaying ? "live" : "paused");
    el.obStatusText.textContent = obPlaying ? t.statusLive : t.statusPaused;
    el.obPlay.setAttribute("aria-pressed", String(obPlaying));
    el.obPlayLabel.textContent = obPlaying ? t.btnPause : t.btnPlay;

    // Spread divider
    el.obSpreadMid.textContent = "MID " + fmtPrice(snap.midPrice);
    el.obSpreadDetail.textContent =
      "SPREAD " +
      (Number.isFinite(snap.spread) ? "$" + snap.spread.toFixed(2) : "—") +
      " (" +
      (Number.isFinite(snap.spreadBps) ? snap.spreadBps.toFixed(1) : "0.0") +
      " bps)";

    // Ladder (show top 8 levels each side so ladder stays compact & scannable)
    const asks = Array.isArray(snap.asks) ? snap.asks.slice(0, 8) : [];
    const bids = Array.isArray(snap.bids) ? snap.bids.slice(0, 8) : [];
    const maxAskTotal = asks.length ? asks[asks.length - 1].totalQty : 1;
    const maxBidTotal = bids.length ? bids[bids.length - 1].totalQty : 1;
    const maxTotal = Math.max(maxAskTotal, maxBidTotal, 1);

    el.obAsks.textContent = "";
    // Highest ask at top, best (lowest) ask closest to spread bar
    asks
      .slice()
      .reverse()
      .forEach(function (lvl) {
        el.obAsks.appendChild(buildLadderRow(lvl, "ask", maxTotal));
      });

    el.obBids.textContent = "";
    // Best (highest) bid closest to spread bar
    bids.forEach(function (lvl) {
      el.obBids.appendChild(buildLadderRow(lvl, "bid", maxTotal));
    });

    // Trade Tape (most recent 16 trades)
    const trades = Array.isArray(snap.trades) ? snap.trades.slice(0, 16) : [];
    el.obTapeCount.textContent =
      trades.length + (currentLang === "tr" ? " işlem" : " fills");
    el.obTapeBody.textContent = "";

    trades.forEach(function (tr) {
      const row = document.createElement("tr");
      const isUser = tr.aggressor === "user" || tr.owner === "user";
      if (isUser) {
        row.className = "is-user-trade";
      }

      const tdId = document.createElement("td");
      tdId.className = "is-muted";
      tdId.textContent = String(tr.id != null ? tr.id : "—");

      const tdSide = document.createElement("td");
      tdSide.className = tr.side === "buy" ? "is-bid" : "is-ask";
      tdSide.textContent = tr.side === "buy" ? "BUY" : "SELL";

      const tdPrice = document.createElement("td");
      tdPrice.className = "ta-right is-bright";
      tdPrice.textContent = fmtPrice(tr.price);

      const tdQty = document.createElement("td");
      tdQty.className = "ta-right";
      tdQty.textContent = String(Math.round(tr.qty));

      const tdActor = document.createElement("td");
      tdActor.className = "ta-right";
      const pill = document.createElement("span");
      pill.className = "qd-actor-pill" + (isUser ? " is-user" : "");
      pill.textContent = isUser ? "USER" : "FLOW";
      tdActor.appendChild(pill);

      row.appendChild(tdId);
      row.appendChild(tdSide);
      row.appendChild(tdPrice);
      row.appendChild(tdQty);
      row.appendChild(tdActor);
      el.obTapeBody.appendChild(row);
    });

    // Resting User Orders
    const userOrders = Array.isArray(snap.userOrders) ? snap.userOrders : [];
    el.obUserCount.textContent =
      userOrders.length + (currentLang === "tr" ? " aktif" : " active");
    el.obUserOrders.textContent = "";

    if (!userOrders.length) {
      const empty = document.createElement("p");
      empty.className = "qd-resting-empty";
      empty.textContent = t.emptyResting;
      el.obUserOrders.appendChild(empty);
    } else {
      userOrders.forEach(function (ord) {
        const item = document.createElement("div");
        item.className = "qd-resting-item mono";

        const info = document.createElement("span");
        const sideSpan = document.createElement("strong");
        sideSpan.className = ord.side === "buy" ? "is-bid" : "is-ask";
        sideSpan.textContent = ord.side === "buy" ? "BUY " : "SELL ";

        const rem = ord.remainingQty != null ? ord.remainingQty : ord.qty;
        const details = document.createTextNode(
          Math.round(rem) + " @ $" + ord.price.toFixed(2)
        );
        info.appendChild(sideSpan);
        info.appendChild(details);

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "qd-cancel-btn";
        cancelBtn.textContent = t.cancelBtn;
        cancelBtn.addEventListener("click", function () {
          orderBook.cancelOrder(ord.id);
          obLastSnap = orderBook.getSnapshot(12);
          renderOrderBook();
        });

        item.appendChild(info);
        item.appendChild(cancelBtn);
        el.obUserOrders.appendChild(item);
      });
    }

    updateTicketEstimate();

    if (activeTab === "orderbook") {
      Charts.drawDepthChart(el.canvasDepth, snap);
    }
  }

  function updateTicketEstimate() {
    const qty = Math.max(1, Math.round(Number(el.obQty.value) || 0));
    const price = Number(el.obPrice.value);
    const snap = obLastSnap;
    const isTr = currentLang === "tr";

    if (obTicketType === "market") {
      const top = obTicketSide === "buy" ? snap.bestAsk : snap.bestBid;
      el.obEstimate.textContent = isTr
        ? "Tahmini: " + qty + " adet piyasa emri " + fmtPrice(top) + " seviyesinden süpürmeye başlar"
        : "Est.: Market " + obTicketSide.toUpperCase() + " " + qty + " sweeps from " + fmtPrice(top);
    } else if (Number.isFinite(price) && price > 0) {
      const crosses =
        (obTicketSide === "buy" && Number.isFinite(snap.bestAsk) && price >= snap.bestAsk) ||
        (obTicketSide === "sell" && Number.isFinite(snap.bestBid) && price <= snap.bestBid);
      if (crosses) {
        el.obEstimate.textContent = isTr
          ? "Agresif Limit: Karşı kademeyi keser (anında eşleşir), kalan kısım bekler."
          : "Crossing Limit: Takes resting liquidity immediately; remainder rests.";
      } else {
        el.obEstimate.textContent = isTr
          ? "Pasif Limit: " + fmtPrice(price) + " kademesinde FIFO kuyruğuna katılır."
          : "Passive Limit: Joins FIFO queue at " + fmtPrice(price) + " (0 slippage).";
      }
    } else {
      el.obEstimate.textContent = isTr ? "Geçerli bir fiyat girin." : "Enter a positive price.";
    }
  }

  function updateTicketUI() {
    const t = I18N[currentLang];

    el.obTypeBtns.forEach(function (btn) {
      const active = btn.dataset.orderType === obTicketType;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", String(active));
    });

    el.obSideBtns.forEach(function (btn) {
      const side = btn.dataset.orderSide;
      const active = side === obTicketSide;
      btn.classList.toggle("is-bid-active", active && side === "buy");
      btn.classList.toggle("is-ask-active", active && side === "sell");
      btn.setAttribute("aria-checked", String(active));
    });

    el.obPrice.disabled = obTicketType === "market";

    el.obSubmitBtn.classList.toggle("is-buy", obTicketSide === "buy");
    el.obSubmitBtn.classList.toggle("is-sell", obTicketSide === "sell");

    if (obTicketType === "limit") {
      el.obSubmitBtn.textContent = obTicketSide === "buy" ? t.submitLimitBuy : t.submitLimitSell;
    } else {
      el.obSubmitBtn.textContent = obTicketSide === "buy" ? t.submitMarketBuy : t.submitMarketSell;
    }

    const currentQty = String(Math.round(Number(el.obQty.value) || 0));
    el.obQtyPresets.forEach(function (chip) {
      chip.classList.toggle("is-active", chip.dataset.qtyPreset === currentQty);
    });

    updateTicketEstimate();
  }

  function showFillBanner(message, isWarn) {
    el.obFillBanner.textContent = message;
    el.obFillBanner.classList.toggle("is-warn", Boolean(isWarn));
    el.obFillBanner.hidden = false;
  }

  function stepOrderBook() {
    orderBook.stepFlow({ volatility: obVol, toxicity: 0 });
    obLastSnap = orderBook.getSnapshot(12);
    renderOrderBook();
  }

  function syncOrderBookLoop() {
    if (obTimer !== null) {
      window.clearInterval(obTimer);
      obTimer = null;
    }
    if (obPlaying && activeTab === "orderbook") {
      obTimer = window.setInterval(stepOrderBook, OB_SPEED_MS[obSpeedKey] || 420);
    }
  }

  /* ------------------------------------------------------------------------
     6. Tab 2 — Market-Making Bot Rendering & Controls
     ------------------------------------------------------------------------ */
  function renderMarketMaker() {
    const st = mmLastState;
    const t = I18N[currentLang];

    el.mmKpiEquity.textContent = fmtSignedCurrency(st.totalEquity);
    setSignedClass(el.mmKpiEquity, st.totalEquity);

    el.mmKpiInv.textContent =
      (st.inventory > 0 ? "+" : "") + Math.round(st.inventory) + " / ±" + st.maxInventory;
    setSignedClass(el.mmKpiInv, st.inventory);

    el.mmKpiRealized.textContent = fmtSignedCurrency(st.realizedPnL);
    setSignedClass(el.mmKpiRealized, st.realizedPnL);

    el.mmKpiUnrealized.textContent = fmtSignedCurrency(st.unrealizedPnL);
    setSignedClass(el.mmKpiUnrealized, st.unrealizedPnL);

    el.mmKpiDd.textContent = Number.isFinite(st.maxDrawdown)
      ? "-$" + Math.abs(st.maxDrawdown).toFixed(2)
      : "—";

    el.mmKpiSharpe.textContent = Number.isFinite(st.sharpe) ? st.sharpe.toFixed(2) : "0.00";
    setSignedClass(el.mmKpiSharpe, st.sharpe);

    // Playback state
    el.mmPlay.setAttribute("aria-pressed", String(mmPlaying));
    el.mmPlayLabel.textContent = mmPlaying ? t.btnPause : t.btnPlay;

    // Shock countdown pill
    if (st.shockRemaining > 0) {
      el.mmShockBadge.hidden = false;
      el.mmShockBadge.textContent =
        (currentLang === "tr" ? "ŞOK KALAN: " : "SHOCK: ") + st.shockRemaining;
    } else {
      el.mmShockBadge.hidden = true;
    }

    // Quote readout bar
    el.mmQBid.textContent = Number.isFinite(st.bidQuote) ? fmtPrice(st.bidQuote) : t.pausedSide;
    el.mmQRes.textContent = fmtPrice(st.reservationPrice);
    el.mmQMid.textContent = fmtPrice(st.midPrice);
    el.mmQAsk.textContent = Number.isFinite(st.askQuote) ? fmtPrice(st.askQuote) : t.pausedSide;
    el.mmQFills.textContent = (st.fills || 0) + " / " + (st.stepCount || 0);

    if (activeTab === "marketmaker") {
      Charts.drawMarketMakerChart(el.canvasMm, st);
    }
  }

  function applyMmSlidersToSim() {
    const halfSpreadBps = Number(el.mmSpread.value);
    const gamma = Number(el.mmGamma.value);
    const volatility = Number(el.mmVol.value);
    const quoteSize = Number(el.mmSize.value);

    el.mmSpreadVal.textContent = halfSpreadBps + " bps";
    el.mmGammaVal.textContent = gamma.toFixed(2);
    el.mmVolVal.textContent = Math.round(volatility * 100) + "%";
    el.mmSizeVal.textContent = String(quoteSize);

    mmSim.setParams({ halfSpreadBps, gamma, volatility, quoteSize });
    mmLastState = mmSim.getState();
    renderMarketMaker();
  }

  function stepMarketMaker() {
    mmSim.step();
    mmLastState = mmSim.getState();
    renderMarketMaker();
  }

  function syncMarketMakerLoop() {
    if (mmTimer !== null) {
      window.clearInterval(mmTimer);
      mmTimer = null;
    }
    if (mmPlaying && activeTab === "marketmaker") {
      mmTimer = window.setInterval(stepMarketMaker, 190);
    }
  }

  /* ------------------------------------------------------------------------
     7. Tab 3 — Monte Carlo & Black-Scholes Rendering & Controls
     ------------------------------------------------------------------------ */
  function readMcParamsFromInputs() {
    mcParams.S = Number(el.mcSpot.value) || 100;
    mcParams.K = Number(el.mcStrike.value) || 100;
    mcParams.T = Number(el.mcExpiry.value) || 1.0;
    mcParams.sigma = (Number(el.mcVol.value) || 25) / 100;
    mcParams.r = (Number(el.mcRate.value) || 5) / 100;
    mcParams.paths = Math.min(500, Math.max(50, Math.round(Number(el.mcPaths.value) || 250)));
    const parsedSeed = Math.floor(Number(el.mcSeed.value));
    mcParams.seed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : 42;

    el.mcSpotVal.textContent = "$" + mcParams.S;
    el.mcStrikeVal.textContent = "$" + mcParams.K;
    el.mcExpiryVal.textContent = mcParams.T.toFixed(2) + " y";
    el.mcVolVal.textContent = Math.round(mcParams.sigma * 100) + "%";
    el.mcRateVal.textContent = (mcParams.r * 100).toFixed(2) + "%";
    el.mcPathsVal.textContent = String(mcParams.paths);
  }

  function renderMonteCarlo() {
    const res = mcLastResult;
    const bs = res.bs;
    const g = bs.greeks;
    const t = I18N[currentLang];

    // Analytical vs MC Cards
    el.mcBsCall.textContent = fmtPrice(bs.call);
    el.mcMcCall.textContent = fmtPrice(res.mcCall);
    el.mcErrCall.textContent =
      "$" +
      (Number.isFinite(res.callErrAbs) ? res.callErrAbs.toFixed(3) : "0.000") +
      " (" +
      (Number.isFinite(res.callErrPct) ? res.callErrPct.toFixed(2) : "0.00") +
      "%)";

    el.mcBsPut.textContent = fmtPrice(bs.put);
    el.mcMcPut.textContent = fmtPrice(res.mcPut);
    el.mcErrPut.textContent =
      "$" +
      (Number.isFinite(res.putErrAbs) ? res.putErrAbs.toFixed(3) : "0.000") +
      " (" +
      (Number.isFinite(res.putErrPct) ? res.putErrPct.toFixed(2) : "0.00") +
      "%)";

    // Put-Call Parity Check: |C - P - (S - K*e^(-rT))|
    const lhs = bs.call - bs.put;
    const rhs = res.S - res.K * Math.exp(-res.r * res.T);
    const residual = Math.abs(lhs - rhs);
    const parityOk = residual < 1e-5;
    el.mcParityBadge.textContent = parityOk ? t.parityOk : t.parityWarn;
    el.mcParityDetail.textContent =
      "LHS " +
      fmtSignedNum(lhs, 4) +
      " · RHS " +
      fmtSignedNum(rhs, 4) +
      " · |Δ| = " +
      residual.toExponential(2);

    // Greeks Strip
    const vegaPct = Number.isFinite(g.vegaPerPct) ? g.vegaPerPct : g.vega / 100;
    const thetaCallDay = Number.isFinite(g.thetaCallDay) ? g.thetaCallDay : g.thetaCall / 365;
    const thetaPutDay = Number.isFinite(g.thetaPutDay) ? g.thetaPutDay : g.thetaPut / 365;
    const rhoCallPct = Number.isFinite(g.rhoCallPct) ? g.rhoCallPct : g.rhoCall / 100;
    const rhoPutPct = Number.isFinite(g.rhoPutPct) ? g.rhoPutPct : g.rhoPut / 100;

    el.mcGDelta.textContent = g.deltaCall.toFixed(3) + " / " + g.deltaPut.toFixed(3);
    el.mcGGamma.textContent = g.gamma.toFixed(4);
    el.mcGVega.textContent = "$" + vegaPct.toFixed(3);
    el.mcGTheta.textContent =
      fmtSignedNum(thetaCallDay, 3) + " / " + fmtSignedNum(thetaPutDay, 3);
    el.mcGRho.textContent =
      fmtSignedNum(rhoCallPct, 3) + " / " + fmtSignedNum(rhoPutPct, 3);
    el.mcGVar.textContent = fmtPrice(res.var95);
    el.mcGCvar.textContent = fmtPrice(res.cvar95);

    if (activeTab === "pricing") {
      Charts.drawMonteCarloChart(el.canvasMc, res);
      Charts.drawHistogramChart(el.canvasHist, res);
    }
  }

  function recomputeMonteCarlo() {
    readMcParamsFromInputs();
    mcLastResult = Engine.runMonteCarlo(mcParams);
    renderMonteCarlo();
  }

  /* ------------------------------------------------------------------------
     8. Bilingual Mentor & Interview Prep Drawer
     ------------------------------------------------------------------------ */
  function renderDrawerContent() {
    const guide = GUIDES[activeGuide] && GUIDES[activeGuide][currentLang];
    if (!guide) return;

    const t = I18N[currentLang];
    el.drawerKicker.textContent =
      (currentLang === "tr" ? "ÇALIŞMA & MÜLAKAT REHBERİ · TR" : "STUDY & INTERVIEW GUIDE · EN");

    el.drawerTabs.forEach(function (btn) {
      const isSelected = btn.dataset.guide === activeGuide;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    el.drawerContent.textContent = "";

    const h3 = document.createElement("h3");
    h3.className = "qd-guide-heading";
    h3.textContent = guide.heading;

    const bodyP = document.createElement("p");
    bodyP.className = "qd-guide-text";
    bodyP.textContent = guide.body;

    const formula = document.createElement("pre");
    formula.className = "qd-formula-box";
    formula.textContent = guide.formula;

    const termsWrap = document.createElement("div");
    termsWrap.className = "qd-terms-list";
    guide.terms.forEach(function (term) {
      const pill = document.createElement("span");
      pill.className = "qd-term-pill mono";
      pill.textContent = term;
      termsWrap.appendChild(pill);
    });

    const qaHead = document.createElement("h4");
    qaHead.className = "qd-qa-heading mono";
    qaHead.textContent = t.qaTitle;

    el.drawerContent.appendChild(h3);
    el.drawerContent.appendChild(bodyP);
    el.drawerContent.appendChild(formula);
    el.drawerContent.appendChild(termsWrap);
    el.drawerContent.appendChild(qaHead);

    guide.qas.forEach(function (item, idx) {
      const details = document.createElement("details");
      details.className = "qd-qa-item";
      if (idx === 0) {
        details.open = true;
      }

      const summary = document.createElement("summary");
      summary.textContent = item.q;

      const ans = document.createElement("p");
      ans.className = "qd-qa-answer";
      ans.textContent = item.a;

      details.appendChild(summary);
      details.appendChild(ans);
      details.addEventListener("toggle", function () {
        if (details.open && typeof details.scrollIntoView === "function") {
          details.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "nearest",
          });
        }
      });
      el.drawerContent.appendChild(details);
    });
  }

  function setDrawerOpen(nextOpen) {
    if (drawerOpen === nextOpen) return;
    drawerOpen = nextOpen;
    el.drawerToggle.setAttribute("aria-expanded", String(drawerOpen));

    if (drawerOpen) {
      lastFocusBeforeDrawer = document.activeElement;
      activeGuide = activeTab;
      renderDrawerContent();
      document.body.classList.add("qd-drawer-open");
      el.drawerBackdrop.hidden = false;
      el.drawer.hidden = false;
      el.drawerClose.focus();
    } else {
      document.body.classList.remove("qd-drawer-open");
      el.drawerBackdrop.hidden = true;
      el.drawer.hidden = true;
      if (
        lastFocusBeforeDrawer &&
        document.contains(lastFocusBeforeDrawer) &&
        typeof lastFocusBeforeDrawer.focus === "function"
      ) {
        lastFocusBeforeDrawer.focus();
      } else {
        el.drawerToggle.focus();
      }
      lastFocusBeforeDrawer = null;
    }
  }

  /* ------------------------------------------------------------------------
     9. Language Sync (EN / TR + localStorage["mg-lang"] + mg:lang-change)
     ------------------------------------------------------------------------ */
  function applyLanguage(lang) {
    currentLang = lang === "tr" ? "tr" : "en";
    document.documentElement.lang = currentLang;

    const dict = I18N[currentLang];
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      const key = node.getAttribute("data-i18n");
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        node.textContent = dict[key];
      }
    });

    el.langOpts.forEach(function (opt) {
      opt.classList.toggle("is-active", opt.dataset.langOpt === currentLang);
    });

    updateTicketUI();
    renderOrderBook();
    renderMarketMaker();
    renderMonteCarlo();
    if (drawerOpen) {
      renderDrawerContent();
    }
  }

  /* ------------------------------------------------------------------------
     10. Tab Switching & Redraw Scheduling
     ------------------------------------------------------------------------ */
  function redrawActiveCharts() {
    window.requestAnimationFrame(function () {
      if (activeTab === "orderbook") {
        Charts.drawDepthChart(el.canvasDepth, obLastSnap);
      } else if (activeTab === "marketmaker") {
        Charts.drawMarketMakerChart(el.canvasMm, mmLastState);
      } else if (activeTab === "pricing") {
        Charts.drawMonteCarloChart(el.canvasMc, mcLastResult);
        Charts.drawHistogramChart(el.canvasHist, mcLastResult);
      }
    });
  }

  function switchTab(nextTab, moveFocus) {
    if (!el.panels[nextTab]) return;
    activeTab = nextTab;

    el.tabs.forEach(function (tabBtn) {
      const isSelected = tabBtn.dataset.tab === activeTab;
      tabBtn.classList.toggle("is-active", isSelected);
      tabBtn.setAttribute("aria-selected", String(isSelected));
      tabBtn.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (isSelected && moveFocus) {
        tabBtn.focus();
      }
    });

    Object.keys(el.panels).forEach(function (key) {
      el.panels[key].hidden = key !== activeTab;
    });

    syncOrderBookLoop();
    syncMarketMakerLoop();

    if (drawerOpen) {
      activeGuide = activeTab;
      renderDrawerContent();
    }

    redrawActiveCharts();
  }

  /* ------------------------------------------------------------------------
     11. Event Wiring
     ------------------------------------------------------------------------ */
  // Accessible ARIA Tablist navigation (click + ArrowLeft/ArrowRight/Home/End)
  el.tabs.forEach(function (tabBtn, idx) {
    tabBtn.addEventListener("click", function () {
      switchTab(tabBtn.dataset.tab, false);
    });

    tabBtn.addEventListener("keydown", function (event) {
      let nextIdx = null;
      if (event.key === "ArrowRight") nextIdx = (idx + 1) % el.tabs.length;
      else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + el.tabs.length) % el.tabs.length;
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = el.tabs.length - 1;

      if (nextIdx !== null) {
        event.preventDefault();
        switchTab(el.tabs[nextIdx].dataset.tab, true);
      }
    });
  });

  // Language toggle + external mg:lang-change listener (Ctrl+K sync)
  el.langToggle.addEventListener("click", function () {
    const next = currentLang === "en" ? "tr" : "en";
    storeLang(next);
    applyLanguage(next);
    window.dispatchEvent(new CustomEvent("mg:lang-change", { detail: { lang: next } }));
  });

  window.addEventListener("mg:lang-change", function (event) {
    const next = event && event.detail && event.detail.lang;
    if (next && next !== currentLang) {
      applyLanguage(next);
    }
  });

  // Drawer controls
  el.drawerToggle.addEventListener("click", function () {
    setDrawerOpen(!drawerOpen);
  });
  el.drawerClose.addEventListener("click", function () {
    setDrawerOpen(false);
  });
  el.drawerBackdrop.addEventListener("click", function () {
    setDrawerOpen(false);
  });
  el.drawerTabs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeGuide = btn.dataset.guide;
      renderDrawerContent();
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawerOpen) {
      event.preventDefault();
      setDrawerOpen(false);
    }
  });

  // Tab 1 Controls
  el.obPlay.addEventListener("click", function () {
    obPlaying = !obPlaying;
    syncOrderBookLoop();
    renderOrderBook();
  });

  el.obStep.addEventListener("click", function () {
    stepOrderBook();
  });

  el.obReset.addEventListener("click", function () {
    orderBook.reset(42);
    for (let i = 0; i < 8; i += 1) {
      orderBook.stepFlow({ volatility: obVol, toxicity: 0 });
    }
    obLastSnap = orderBook.getSnapshot(12);
    el.obPrice.value = Number.isFinite(obLastSnap.midPrice)
      ? obLastSnap.midPrice.toFixed(2)
      : "100.00";
    el.obFillBanner.hidden = true;
    renderOrderBook();
  });

  el.obSpeed.addEventListener("change", function () {
    obSpeedKey = el.obSpeed.value;
    syncOrderBookLoop();
  });

  el.obVol.addEventListener("input", function () {
    obVol = Number(el.obVol.value) || 0.25;
    el.obVolVal.textContent = Math.round(obVol * 100) + "%";
  });

  el.obTypeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      obTicketType = btn.dataset.orderType;
      updateTicketUI();
    });
  });

  el.obSideBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      obTicketSide = btn.dataset.orderSide;
      updateTicketUI();
    });
  });

  el.obQtyPresets.forEach(function (chip) {
    chip.addEventListener("click", function () {
      el.obQty.value = chip.dataset.qtyPreset;
      updateTicketUI();
    });
  });

  el.obPrice.addEventListener("input", updateTicketEstimate);
  el.obQty.addEventListener("input", updateTicketUI);

  el.obTicketForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const qty = Math.max(1, Math.min(500, Math.round(Number(el.obQty.value) || 0)));
    el.obQty.value = String(qty);
    const isTr = currentLang === "tr";

    if (obTicketType === "market") {
      const res = orderBook.submitMarket(obTicketSide, qty, "user");
      obLastSnap = orderBook.getSnapshot(12);
      renderOrderBook();

      if (res.filledQty > 0) {
        const slip = Number.isFinite(res.slippageBps) ? res.slippageBps.toFixed(1) : "0.0";
        const msg = isTr
          ? "Piyasa " +
            (obTicketSide === "buy" ? "ALIM" : "SATIM") +
            ": " +
            res.filledQty +
            " adet @ " +
            fmtPrice(res.avgFillPrice) +
            " · Slippage " +
            slip +
            " bps · " +
            res.levelsSwept +
            " kademe"
          : "Market " +
            obTicketSide.toUpperCase() +
            ": Filled " +
            res.filledQty +
            " @ " +
            fmtPrice(res.avgFillPrice) +
            " · Slippage " +
            slip +
            " bps · " +
            res.levelsSwept +
            " lvl(s)";
        showFillBanner(msg, false);
      } else {
        showFillBanner(
          isTr ? "Karşı tarafta eşleşecek likidite yok." : "No resting liquidity available to fill.",
          true
        );
      }
      return;
    }

    const price = Number(el.obPrice.value);
    if (!Number.isFinite(price) || price <= 0) {
      showFillBanner(isTr ? "Geçerli bir limit fiyat girin." : "Enter a valid positive limit price.", true);
      return;
    }

    const res = orderBook.submitLimit(obTicketSide, price, qty, "user");
    obLastSnap = orderBook.getSnapshot(12);
    renderOrderBook();

    const slip = Number.isFinite(res.slippageBps) ? res.slippageBps.toFixed(1) : "0.0";
    if (res.filledQty > 0 && res.remainingQty > 0) {
      showFillBanner(
        isTr
          ? "Kısmi Dolum: " + res.filledQty + " @ " + fmtPrice(res.avgFillPrice) + " (slip " + slip + " bps) · Kalan " + res.remainingQty + " defterde bekliyor."
          : "Partial Fill: " + res.filledQty + " @ " + fmtPrice(res.avgFillPrice) + " (slip " + slip + " bps) · " + res.remainingQty + " resting on book.",
        false
      );
    } else if (res.filledQty > 0) {
      showFillBanner(
        isTr
          ? "Tam Dolum: " + res.filledQty + " @ " + fmtPrice(res.avgFillPrice) + " · Slippage " + slip + " bps."
          : "Filled Limit: " + res.filledQty + " @ " + fmtPrice(res.avgFillPrice) + " · Slippage " + slip + " bps.",
        false
      );
    } else {
      showFillBanner(
        isTr
          ? "Deftere Eklendi: " + (obTicketSide === "buy" ? "ALIM " : "SATIM ") + res.remainingQty + " @ " + fmtPrice(price) + " (FIFO kuyruğu)."
          : "Resting on Book: " + obTicketSide.toUpperCase() + " " + res.remainingQty + " @ " + fmtPrice(price) + " (FIFO queue).",
        false
      );
    }
  });

  // Tab 2 Controls
  el.mmPlay.addEventListener("click", function () {
    mmPlaying = !mmPlaying;
    syncMarketMakerLoop();
    renderMarketMaker();
  });

  el.mmStep.addEventListener("click", function () {
    stepMarketMaker();
  });

  el.mmReset.addEventListener("click", function () {
    mmSim.reset(mmSeed);
    for (let i = 0; i < 16; i += 1) {
      mmSim.step();
    }
    mmLastState = mmSim.getState();
    renderMarketMaker();
  });

  el.mmShockDown.addEventListener("click", function () {
    mmSim.triggerShock(-1, 18);
    // Advance 3 immediate steps so visual impact is instant even when paused
    for (let i = 0; i < 3; i += 1) {
      mmSim.step();
    }
    mmLastState = mmSim.getState();
    renderMarketMaker();
  });

  el.mmShockUp.addEventListener("click", function () {
    mmSim.triggerShock(1, 18);
    for (let i = 0; i < 3; i += 1) {
      mmSim.step();
    }
    mmLastState = mmSim.getState();
    renderMarketMaker();
  });

  el.mmPresetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const key = btn.dataset.mmPreset;
      const preset = MM_PRESETS[key];
      if (!preset) return;

      el.mmPresetBtns.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });

      el.mmSpread.value = String(preset.halfSpreadBps);
      el.mmGamma.value = String(preset.gamma);
      el.mmVol.value = String(preset.volatility);
      el.mmSize.value = String(preset.quoteSize);
      applyMmSlidersToSim();
    });
  });

  [el.mmSpread, el.mmGamma, el.mmVol, el.mmSize].forEach(function (input) {
    input.addEventListener("input", function () {
      el.mmPresetBtns.forEach(function (b) {
        b.classList.remove("is-active");
      });
      applyMmSlidersToSim();
    });
  });

  // Tab 3 Controls
  [el.mcSpot, el.mcStrike, el.mcExpiry, el.mcVol, el.mcRate, el.mcPaths].forEach(function (input) {
    input.addEventListener("input", recomputeMonteCarlo);
  });

  el.mcSeed.addEventListener("change", recomputeMonteCarlo);
  el.mcRerun.addEventListener("click", recomputeMonteCarlo);
  el.mcNewSeed.addEventListener("click", function () {
    const nextSeed = ((Math.floor(Number(el.mcSeed.value) || 42) * 1664525 + 1013904223) >>> 0) % 99991 + 1;
    el.mcSeed.value = String(nextSeed);
    recomputeMonteCarlo();
  });

  /* ------------------------------------------------------------------------
     12. ResizeObserver & Initial Boot
     ------------------------------------------------------------------------ */
  if (typeof window.ResizeObserver === "function") {
    const ro = new window.ResizeObserver(function () {
      redrawActiveCharts();
    });
    document.querySelectorAll(".qd-canvas-stage").forEach(function (stage) {
      ro.observe(stage);
    });
  } else {
    window.addEventListener("resize", redrawActiveCharts);
  }

  // Initialize Order Ticket default price to current best mid
  if (Number.isFinite(obLastSnap.midPrice)) {
    el.obPrice.value = obLastSnap.midPrice.toFixed(2);
  }

  applyLanguage(currentLang);
  applyMmSlidersToSim();
  recomputeMonteCarlo();
  syncOrderBookLoop();
  redrawActiveCharts();
})();
