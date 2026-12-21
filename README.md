# Mahmut Gök — Portfolio Hub & Theme Lab

Personal portfolio website for **Mahmut Gök** (1st-year Computer Engineering student), built with plain HTML5, CSS3, and ES6+ JavaScript — zero frameworks, zero build steps, and works directly from `file://`, a local HTTP server, or GitHub Pages.

**Live Site:** https://mahmutgok.github.io

## Structure

- **`index.html` / `style.css` — `00 · Hub & Classic`**  
  Root Showcase Launcher introducing all four interactive portfolio themes, spotlighting **DOMCrawler** as the #1 flagship project, displaying secondary projects (**AlgoLab**, **StudySprint**, **Nashi App**), and preserving the **Labs & Research Archive** behind filter tabs (`All`, `Benchmarks`, `Multimodal`, `Reviews`).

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

- **`shared/` — Floating World Switcher, Polish Layer & DOMCrawler Overlay Engine**  
  - `world-switcher.css` and `world-switcher.js` inject a compact, accessible bottom-right dock across every page. It derives `ROOT_URL` dynamically from its own `<script>` `src` so relative navigation works identically on `file:///`, `http://127.0.0.1:8090/`, and `https://mahmutgok.github.io/`. Includes keyboard shortcuts `Alt+0` through `Alt+6`, `Esc` / outside-click close, `aria-current="page"` highlighting, and lazy-loading for `shared/dom-crawler.{css,js}` via any `[data-release-crawler]` button or **`Alt+C`**.
  - `favicon.svg` provides the custom geometric `MG` monogram + IK node emblem.
  - `polish.css` and `polish.js` (auto-injected once by `world-switcher.js` across all 7 pages) add cross-document **View Transitions** (`@view-transition`), a world-accent top **Scroll-Progress Bar**, an accessible full-resolution **Gallery Lightbox** (`←` / `→` / `Esc`), and one-click **Copy Email** buttons beside `mailto:gokmahmut11@gmail.com` links with toast feedback.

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
| `Alt+C` | Release / Dock DOMCrawler overlay on the current portfolio page |

## Labs & Research Archive

Fresh **Dec 2026** reruns sit alongside preserved **Nov 2026** NEXA Week 3 outputs:

- **CS-TR-10 Turkish Engineering Benchmark (Dec 2026)** — 10 objective debugging & systems items verified in Python 3.13.5 and `javac`/`java`, tested live across 5 models (`Gemini Helium Low` 10/10 in 4s, `Gemini Hydrogen Low` 9/10 in 5s, `Gemini Neon High` 10/10 in 18s, `Gemini Hydrogen XHigh` 10/10 in 31s, `Gemini Carbon High` 10/10 in 69s). Full log + honestly noted unavailable endpoints: `assets/week3/cs-tr-10-dec2026.json`.
- **MIHENK Turkish Prompt Benchmark (Nov 2026 Baseline)** — 5-model comparison across 10 items (`GPT-OSS 20B` 8/10 strict, `Gemini Flash-Lite`, `Gemini Flash`, `Gemini Pro`, `Gemini 4 Neon`).
- **Multimodal 16:9 Gallery** — Google Imagen / Nano Banana, FLUX.1-schnell, SD 3.5 Large Turbo, NVIDIA SANA, plus side-by-side videos: **Video 1** (`vid-ltx-video.mp4` — Lightricks LTX-Video Distilled T2V, 2/5) and **Video 2** (`vid-video2.mp4` — Lightricks LTX-2.3 I2V seeded with Google Imagen's output, 4/5, 44.5s, with audio).
- **Reviews & Datasets** — `1 in 8 Billion (1in8b.life)` analysis, `TurkishMMLU`, and `GSM8K`.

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
