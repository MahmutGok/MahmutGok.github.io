# QuantDesk — Interactive Quantitative Finance Lab

**QuantDesk** is a zero-dependency, browser-based quantitative finance learning lab built with vanilla HTML5, CSS3, HTML5 Canvas, and ES6+ JavaScript.

> **Honest Scope:** This is an **AI-Assisted Quant Prototype · Educational Simulation**. All order flow, market-making fills, and stochastic price paths are synthetic in-browser math models—there is no live brokerage or exchange connection, and nothing here is financial advice.

## Modules

1. **01 · Order Book & Matching (`OrderBook` + Depth Mountain)**
   - Implements a real **Price-Time Priority (FIFO)** matching engine (`submitLimit`, `submitMarket`, `cancelOrder`, `stepFlow`).
   - Displays live Best Bid, Best Ask, Mid-Price, Spread (bps), Order Book Imbalance (`OBI`), and execution `VWAP`.
   - Includes an interactive Order Ticket (Limit/Market, Buy/Sell, quick sizes `5 / 25 / 100`, click-to-fill price ladder, post-trade slippage feedback, and cancelable resting user orders) alongside a stepped cumulative depth chart.

2. **02 · Market-Making Bot (`MarketMakerSim` + Dual-Pane Telemetry)**
   - Simulates an **Avellaneda-Stoikov** inspired market maker that shifts its reservation price (`r = Mid - q · γ · σ²_eff`) to shed inventory risk.
   - Tracks `Total Equity`, `Inventory (q)`, `Realized PnL`, `Unrealized PnL`, `Max Drawdown`, and simulated annualized `Sharpe`.
   - Includes directional **Toxicity Shock (`-` / `+`)** triggers and quick presets (`Naive Tight γ=0`, `Balanced Skew`, `Defensive`) to demonstrate adverse selection vs. inventory skew in real time.

3. **03 · Monte Carlo & Black-Scholes (`runMonteCarlo` + `blackScholes`)**
   - Simulates log-normal **Geometric Brownian Motion (GBM)** paths using deterministic **Mulberry32** PRNG, **Box-Muller** standard normals, and antithetic variates.
   - Compares discounted Monte Carlo Call/Put estimates against closed-form **Black-Scholes** prices, verifies **Put-Call Parity** (`C - P = S - K·e^(-rT)`), displays full Greeks (`Δ`, `Γ`, `ν / 1%`, `Θ / day`, `ρ / 1%`), and highlights **VaR 95%** and **CVaR 95%** on a 24-bin terminal distribution histogram.

4. **Bilingual `EN / TR` Study & Interview Prep Drawer**
   - Syncs with the portfolio's `localStorage["mg-lang"]` and `mg:lang-change` event.
   - Explains each desk's math intuition and includes expandable quant interview questions in both English and Turkish.

## Architecture

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic shell, Warm Matte Dark layout, accessible ARIA tabs, and mentor drawer |
| `style.css` | Warm Matte Dark tokens (`DESIGN.md`), tabular numeric typography, responsive grids, reduced-motion support |
| `engine.js` | Pure headless math & simulation engine (`window.QuantEngine`) with zero DOM access |
| `charts.js` | HiDPI Canvas 2D renderers (`window.QuantCharts`) for depth, dual-pane equity/inventory, GBM fan, and VaR histogram |
| `app.js` | UI state, playback loops, order ticket, bilingual copy, and `ResizeObserver` chart redraws |

## Local Verification

Open via any local static server from the repository root (for example `py -m http.server 8090 --bind 127.0.0.1`) and visit `/projects/quantdesk/index.html`.
