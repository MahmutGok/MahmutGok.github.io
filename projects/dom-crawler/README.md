# DOMCrawler — Procedural IK Web-Walker Lab

A zero-dependency, 100% client-side interactive laboratory exploring **2.5D procedural Inverse Kinematics (IK)** on real webpage typography. Built with Vanilla HTML5, CSS3, ES6+ Canvas, and the Web Audio API for Mahmut Gök's Computer Engineering portfolio.

## Concept

Instead of animating a spider sprite over a blank background, **DOMCrawler** scans live DOM text nodes and interactive elements inside `#crawler-terrain` using `TreeWalker` + `Range.getBoundingClientRect()`. Every word, heading, concept chip, and hyperlink becomes a walkable foothold indexed in **document coordinates** inside a **120×120 px Spatial Hash Grid** — so planted feet stay locked to exact words even while scrolling.

## Math & Architecture

1. **Analytical 2-Bone Inverse Kinematics (`Law of Cosines` / `Kosinüs Teoremi`)**
   - Solved per leg each frame in 3D `(x, y, z)` space with upper limb length `L₁`, lower limb length `L₂`, and hip elevation `z = bodyElevation`.
   - Distance is clamped to `[minReach, 0.995 · (L₁ + L₂)]` so `Math.acos` never produces `NaN`.
   - Projected onto the viewport canvas via `screenY = docY - scrollY - z · 0.55`.
2. **Zero-Mutation Spatial Indexing (`Spatial Hash Grid` / `Uzamsal Özet Izgarası`)**
   - No wrapper `<span>` tags are injected into the DOM.
   - Footholds are bucketed into `Math.floor(docX / 120), Math.floor(docY / 120)` keys for amortized `O(1)` neighborhood queries.
3. **Gait Cycle Scheduling (`Yürüyüş Döngüsü`)**
   - Supports **4, 6, 8, or 10 legs** with **Tripod**, **Ripple**, and **Wave** phase coordinators.
   - Swinging feet follow a parabolic arc `z(t) = sin(π · t) · stepHeight` toward velocity-lead foothold predictions.
4. **Telemetry & FX**
   - Live **IK X-Ray / Debug** overlay (bone vectors, `θ₁ / θ₂` knee angles, support polygon, spatial radius).
   - Optional **Silk Strands**, **Word Glitch / Impact** footfall pulses, and synthesized **Web Audio Servo Audio**.

## Lab Features & Controls

- **4 Terrain Presets**
  1. *Manifesto & Links* — headings, paragraphs, interactive `<a>` links, and concept chips.
  2. *Java / Python Code* — syntax-highlighted IK and `SpatialHashGrid` snippets.
  3. *Word Islands* — scattered typographic stepping stones that showcase long-reach leg stretches.
  4. *Custom Text* — live `<textarea>` where any pasted text is re-indexed instantly.
- **Behavior Modes**: `Follow Cursor`, `Click Waypoints` (+ `Clear Waypoints`), `Auto-Roam`, `Link Hunter`.
- **Morphology Controls**: Leg Count (`4 / 6 / 8 / 10`), Gait (`Tripod / Ripple / Wave`), Walk Speed (`0.4–2.5×`), Step Arc Height (`10–55px`), Limb Span (`0.7–1.45×`), Body Elevation (`12–44px`).
- **Live Telemetry & Index Feed**: `Footholds Indexed`, `Steps Taken`, `Links Crawled`, `Swinging Legs`, `Active Word`, live `Leg 0–1 θ₁ / θ₂` joint angles, gait phase bars, and a rolling feed of the last 12 stepped words/links.
- **Bilingual EN / TR Mentor Notes**: toggle explanations between English and Turkish with paired technical terms.

## Files

- `index.html` — Lab layout, telemetry strip, terrain stage, control deck, and mentor cards.
- `style.css` — Dark obsidian cyber-engineering styling (`#07090f`, `#38bdf8`, `#f43f5e`), responsive down to `390px` mobile.
- `lab.js` — Terrain preset switcher, `window.DOMCrawler` lifecycle controller, EN/TR dictionary, telemetry polling, and index feed.
- Uses shared engine assets: `../../shared/dom-crawler.{js,css}` and `../../shared/world-switcher.{js,css}`.

## Running Locally

Serve the repository root with Python's built-in HTTP server:

```bash
py -m http.server 8090
```

Then open:

```text
http://127.0.0.1:8090/projects/dom-crawler/index.html
```
