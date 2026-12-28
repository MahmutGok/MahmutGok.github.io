# PacketPulse — Interactive Network & Cybersecurity Lab

Live demo: [https://mahmutgok.github.io/projects/packetpulse/](https://mahmutgok.github.io/projects/packetpulse/)

PacketPulse is a zero-dependency browser simulation built to explore core networking and cybersecurity concepts visually, without external libraries or backend services.

> **Note:** This is an **AI-assisted systems prototype built for education**. All packet flows, firewall evaluations, hashes, and Diffie-Hellman exchanges run locally on synthetic data inside your browser. It performs no real network scans and is not intended for production cryptography.

## What You Can Explore

1. **01 · Live Packet & DDoS Lab**
   - Trace authentic **TCP 3-way handshakes** (`SYN` → `SYN-ACK` → `ACK` → `HTTP 200`) and **TLS 1.3** (`ClientHello` → `ServerHello+Cert` → `Finished` → `AES-GCM Data`) across `Client → Firewall → Router → Server`.
   - Toggle a spoofed **SYN Flood** to watch the server's SYN queue saturate and latency spike.
   - Enable **SYN Cookies + Rate-Limit** to intercept spoofed traffic at the firewall and recover server health.
   - Inspect the latest 15 frames in the horizontal-scrollable Packet Wire Inspector.

2. **02 · Firewall & CIDR Sandbox**
   - Evaluate packets against an ordered ruleset where the first enabled match wins.
   - Inspect 4 built-in presets (SSH brute force, public HTTPS, lateral SMB scan, DNS burst) or enter custom IPv4/protocol/port tests.
   - Click any step or rule to inspect the **32-bit binary CIDR mask breakdown** (`IP`, `Mask`, `IP & Mask`, `Network`).
   - Toggle rules on/off, reorder priorities, add custom rules, delete custom rules, or reset to defaults.

3. **03 · Crypto & Hash Lab**
   - **SHA-256 Avalanche Lab:** Pure-JS synchronous FIPS 180-4 SHA-256 with a `Flip 1 Bit` button, nibble-diff highlighting, Hamming distance KPIs, and a 16×16 bit-flip canvas.
   - **Diffie-Hellman Key Exchange:** Pick a prime group preset, adjust Alice (`a`) and Bob (`b`) private exponents, watch Eve intercept `p, g, A, B` on the public wire, and verify `K = B^a mod p = A^b mod p`.

Includes bilingual **EN / TR** switching (synced with `localStorage["mg-lang"]`), keyboard-accessible ARIA tabs, a slide-out **How It Works & CS Notes** drawer, and `prefers-reduced-motion` support.

## Files

- `index.html` — Layout, ARIA tabs, forms, canvas stages, and mentor drawer markup.
- `style.css` — Warm Matte Dark stylesheet with responsive breakpoints (`1280px`, `1024px`, `390px`).
- `engine.js` — Pure-JS simulation engine (network topology, IPv4/CIDR firewall, SHA-256, Diffie-Hellman).
- `visuals.js` — High-DPI Canvas 2D renderers for topology, avalanche matrix, and key exchange schematic.
- `app.js` — DOM bindings, EN/TR localization, keyboard support, reduced-motion loop, and drawer state.
- `README.md` — Project overview and honest scope note.
