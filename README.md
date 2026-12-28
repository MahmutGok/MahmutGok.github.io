# Mahmut Gök — Portfolio Hub & Theme Lab

Personal portfolio website for **Mahmut Gök** (1st-year Computer Engineering student). The interactive web demos and themes here are prototyped with AI assistance using plain HTML5, CSS3, and JavaScript, without frameworks or build steps, so they stay easy to inspect and run directly from `file://`, a local HTTP server, or GitHub Pages.

**Live Site:** https://mahmutgok.github.io

## Structure

- **`index.html` / `style.css` / `motion.js` — `00 · Hub & Classic`**  
  Root showcase introducing the four interactive portfolio themes, **DOMCrawler**, **PacketPulse**, **QuantDesk**, **AlgoLab**, **StudySprint**, **Nashi App**, short engineering study notes (`#notes` + `rss.xml`), categorized skills, an interactive GitHub activity heatmap (`#activity`), an `EN / TR` toggle, and the **Labs & Research Archive** behind filter tabs (`All`, `Benchmarks`, `Multimodal`, `Reviews`).

- **`v2/` — `V2 · Kinetic Scroll Showcase`**  
  Alternate 7-act scroll-driven portfolio version where vertical scrolling animates an Iris Portal, horizontal theme filmstrip, live 2.5D IK canvas, 3D project deck, `CS-TR-10` race, multimodal curtain wipe, and marquee finale.

- **`themes/scuba/` — `01 · Abyssal Dive`**  
  Scuba & ocean depth-zone portfolio scrolling from `0m` to `4,000m` with a sticky dive computer HUD (`ATA` pressure, water temperature, `EAN32` gas mix), bubble/marine-snow canvas, and sonar ping trigger.

- **`themes/bunker/` — `02 · Tactical Hangar`**  
  Dual-mode engineering HUD toggling between **Wayne Bunker** (obsidian & tungsten amber) and **Stark Penthouse** (slate-titanium & arc cyan), featuring chamfered panels, a sub-level elevator scroll indicator, encrypted archive drawers, and a `/` quick-jump command palette.

- **`themes/orbital/` — `03 · Voyager Flight Deck`**  
  Spaceflight telemetry portfolio with an Anti-Gravity starfield canvas, SVG orbital trajectory tracker, and sector navigation.

- **`themes/architect/` — `04 · Drafting Blueprint`**  
  Dual drafting interface pairing a light architectural vellum sheet view with a Night CRT oscilloscope mode.

- **`projects/dom-crawler/` — `★ DOMCrawler IK Lab` (#1 Flagship Project)**  
  Standalone procedural Inverse-Kinematics web-walker lab where a spider-bot indexes real DOM words and links into a 2D Spatial Hash Grid and walks across their bounding boxes using 2.5D analytical two-bone IK (`Law of Cosines`). Includes 4 terrain presets (including live custom text), `4/6/8/10` legs, `Tripod / Ripple / Wave` gaits, **X-Ray Debug** skeleton overlay, silk strands, glitch impacts, servo audio, and bilingual **EN / TR** mentor notes.

- **`projects/algolab/` — `AlgoLab Studio` (Secondary Project)**  
  Standalone, client-side **Pathfinding & Sorting Studio** with interactive 2D grid drawing (walls, weighted terrain, draggable start/target, mazes), sorting presets, **Step +1** playback, Web Audio pitch tones, Big-O complexity cards, and bilingual **EN / TR** mentor notes.

- **`projects/quantdesk/` — `★ QuantDesk Lab` (Quantitative Finance Lab)**  
  Standalone, zero-dependency quantitative finance lab prototyped with AI assistance: live FIFO Limit Order Book matching engine, inventory-aware Market-Making Bot, Monte Carlo GBM path fan, Black-Scholes option pricer & Greeks, and bilingual **EN / TR** interview notes.

- **`projects/packetpulse/` — `★ PacketPulse Lab` (Network & Cybersecurity Lab)**  
  Standalone, zero-dependency network and cybersecurity lab prototyped with AI assistance: live TCP 3-way and TLS 1.3 handshake simulation, SYN flood & SYN-cookie defense, ordered CIDR firewall rule engine with 32-bit mask breakdown, SHA-256 avalanche visualizer, Diffie-Hellman key exchange, and bilingual **EN / TR** mentor notes.

- **`shared/` — Floating World Switcher, Command Palette, Polish Layer & DOMCrawler Overlay**  
  - `world-switcher.css` and `world-switcher.js` inject a bottom-right dock across every page, deriving `ROOT_URL` dynamically from its own `<script>` `src` so relative navigation works on `file:///`, localhost, and GitHub Pages. Supports `Alt+0` through `Alt+9` and `Alt+C`.
  - `command-hub.css` and `command-hub.js` add a global `Ctrl+K` / `Cmd+K` search palette and a one-screen `30s Summary` modal synced with the `EN / TR` toggle.
  - `favicon.svg` provides the geometric `MG` monogram + IK node emblem.
  - `polish.css` and `polish.js` add cross-document View Transitions (`@view-transition`), the top scroll-progress bar, a full-resolution Gallery Lightbox (`←` / `→` / `Esc`), and one-click Copy Email buttons beside `mailto:gokmahmut11@gmail.com` links.

- **`assets/week3/` — Preserved & Fresh Research Media**  
  Generated 16:9 image and video outputs (`img-*`, `vid-ltx-video.mp4`, `vid-video2.mp4`) plus the raw **`cs-tr-10-dec2026.json`** benchmark record used across the Hub and theme worlds.

## Keyboard Shortcuts

| Shortcut | Destination |
| --- | --- |
| `Alt+0` | Hub & Classic (`index.html`) |
| `Alt+1` | Abyssal Dive (`themes/scuba/index.html`) |
| `Alt+2` | Tactical Hangar (`themes/bunker/index.html`) |
| `Alt+3` | Voyager Flight Deck (`themes/orbital/index.html`) |
| `Alt+4` | Drafting Blueprint (`themes/architect/index.html`) |
| `Alt+5` | DOMCrawler IK Lab (`projects/dom-crawler/index.html`) |
| `Alt+6` | AlgoLab Studio (`projects/algolab/index.html`) |
| `Alt+7` | V2 Kinetic Scroll (`v2/index.html`) |
| `Alt+8` | QuantDesk Lab (`projects/quantdesk/index.html`) |
| `Alt+9` | PacketPulse Lab (`projects/packetpulse/index.html`) |
| `Alt+C` | Release / Dock DOMCrawler overlay on the current portfolio page |
| `Ctrl+K` / `Cmd+K` | Global command palette across worlds, sections, and actions |

## Labs & Research Archive

Fresh **Dec 2026** reruns sit alongside preserved **Nov 2026** NEXA Week 3 outputs:

- **CS-TR-10 Turkish Engineering Benchmark (Dec 2026):** 10 objective debugging & systems items verified in Python 3.13.5 and `javac`/`java`, tested live across 5 models (`Gemini Helium Low` 10/10 in 4s, `Gemini Hydrogen Low` 9/10 in 5s, `Gemini Neon High` 10/10 in 18s, `Gemini Hydrogen XHigh` 10/10 in 31s, `Gemini Carbon High` 10/10 in 69s). Full log and unavailable endpoints: `assets/week3/cs-tr-10-dec2026.json`.
- **MIHENK Turkish Prompt Benchmark (Nov 2026 Baseline):** 5-model comparison across 10 items (`GPT-OSS 20B` 8/10 strict, `Gemini Flash-Lite`, `Gemini Flash`, `Gemini Pro`, `Gemini 4 Neon`).
- **Multimodal 16:9 Gallery:** Google Imagen / Nano Banana, FLUX.1-schnell, SD 3.5 Large Turbo, NVIDIA SANA, plus side-by-side videos: **Video 1** (`vid-ltx-video.mp4`, Lightricks LTX-Video Distilled T2V, 2/5) and **Video 2** (`vid-video2.mp4`, Lightricks LTX-2.3 I2V seeded with Google Imagen's output, 4/5, 44.5s, with audio).
- **Reviews & Datasets:** `1 in 8 Billion (1in8b.life)` analysis, `TurkishMMLU`, and `GSM8K`.

## Run Locally

Start a simple static server with Python from the repository root:

```powershell
py -m http.server 8090
```

Then open [http://127.0.0.1:8090/](http://127.0.0.1:8090/) in your browser. You can also open `index.html` directly via `file:///`.

## Contact

- GitHub: https://github.com/MahmutGok
- LinkedIn: https://www.linkedin.com/in/mahmut-gok
- Hugging Face: https://huggingface.co/GokMahm0t
- Email: gokmahmut11@gmail.com
