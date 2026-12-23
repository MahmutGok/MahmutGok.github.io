# DESIGN.md — Warm Matte Dark System (Portfolio Hub)

This file locks the visual rules for `index.html` and `404.html` so future edits stay consistent instead of falling back to generic dark-indigo AI defaults. The four theme worlds in `themes/` keep their own palettes; this document governs the Hub.

## 1. Color Tokens

| Token | Hex / Value | Role |
| --- | --- | --- |
| `--bg` | `#0c0b0a` | Primary page canvas (warm matte charcoal) |
| `--bg-elevated` | `#141210` | Nested wells, code blocks, inset surfaces |
| `--surface` | `#1a1714` | Cards, panels, table containers |
| `--surface-hover` | `#221e1a` | Hover state for interactive cards |
| `--text` | `#e7e2da` | Body copy (warm bone) |
| `--text-bright` | `#f7f3ec` | Headings and emphasized labels (alabaster) |
| `--muted` | `#9e9589` | Secondary copy, captions, metadata (warm stone) |
| `--accent` | `#e08e45` | Primary accent, links, active states (burnished copper) |
| `--accent-soft` | `rgba(224, 142, 69, 0.14)` | Soft accent tint for badges and hover chips |
| `--border` | `#2b2621` | Default hairline borders and dividers |
| `--border-bright` | `#423a32` | Focused/hovered card borders |

Rule: keep `--accent` (`#e08e45`) reserved for links, primary CTAs, active tabs, and focus rings. Theme-world miniature previews (`.preview-scuba`, `.preview-bunker`, `.preview-orbital`, `.preview-architect`) and `DOMCrawler` accents (`#f43f5e`) keep their own colors.

## 2. Typography

Loaded from Google Fonts with `display=swap` and clean local fallbacks:

- **Display & Headings (`h1`, `h2`, `h3`, `.logo`):** `'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif` (tight tracking `-0.025em` on headings).
- **Body & UI:** `'IBM Plex Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (`line-height: 1.65`).
- **Code, Telemetry, Badges & `kbd`:** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.

## 3. Layout, Spacing & Surfaces

- Max content width: `960px` centered with `20px` horizontal padding.
- Sticky header with warm translucent charcoal (`rgba(12, 11, 10, 0.88)`) and `1px` `--border` bottom rule.
- Corner radii: `12–16px` for major cards/panels, `8–9px` for buttons and inputs, `5–6px` for mono badges.
- Bottom clearance: `padding-bottom: 92px` on `body` (`104px` on `404.html`) so the floating bottom-right World Switcher never covers footer links.
- Tables scroll inside `overflow-x: auto` wrappers so `390px` mobile viewports have zero page-level horizontal overflow.

## 4. Motion & Accessibility

- Respect `prefers-reduced-motion: reduce` (disable transitions and non-essential motion).
- Visible `:focus-visible` ring using `--accent`.
- Never hide content at `opacity: 0` waiting for JS scroll observers.
- Keep subtle ambient lighting matte and understated (no heavy neon glows or distracting floating blobs).

## 5. Copy Rules (`no-ai-slop`)

- Write in plain, concrete engineering language backed by real commits, numbers, and links.
- Avoid filler buzzwords (`delve`, `leverage`, `seamless`, `cutting-edge`, `robust`, `revolutionary`, `tapestry`, `empower`).
- Avoid binary-contrast setups (`not just X, it's Y`) and overuse of em dashes (`—`) inside body prose.
- Keep real limitations and failed tests visible alongside working results.
