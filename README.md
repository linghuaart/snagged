# SNAGGED

<p align="center">
  <img src="./assets/og-snagged.png" alt="SNAGGED — Interactive 3D Hosiery &amp; Fabric Physics" width="720" />
</p>

<p align="center">
  <strong>Interactive 3D sheer tights, hosiery denier translucency, snagging ladder-run &amp; pleated skirt physics studio.</strong><br/>
  Built with pure Three.js r174, custom GLSL shaders, articulated skeletal spring-dampers, and 100% procedural WebAudio DSP.<br/>
  <a href="https://snagged.fogboard.com/">Live Studio (snagged.fogboard.com)</a> ·
  <a href="#origin-inspiration--copyright-attribution">Origin &amp; Copyright Attribution</a> ·
  <a href="#brand-collaborations--support">Brand Collab &amp; Coffee</a>
</p>

> **18+ Artistic Content Notice:** SNAGGED is an interactive 3D textile, sheer hosiery, and lighting study. It contains **no explicit pornography or graphic anatomical depictions**, but because its editorial fashion styling includes sheer tights, lace briefs, and French garter belts, it is intended for audiences aged **18+**.

---

## Features

- **Real-Time Viscoelastic Nylon & Ladder-Run Physics (`src/stocking.js`)**
  - Pinch and pull any intact knit or torn edge; brisk outward pulls lower the breaking threshold and split into up to **32 analytical shader-rendered snags** (16 per leg) with curled borders, bridging filaments, and tapering vertical runs.
  - Smooth undo (`Ctrl / ⌘ + Z`) and full mend animation (`R`).
- **Articulated Anthropomorphic Leg Recoil (`src/anatomy.js`, `src/main.js`)**
  - Instead of rigid whole-body sliding, pulling on either leg bends that hip and knee organically with damped spring physics while the waist stays composed, coupling reflex snap-back waves directly into the pleated skirt (`src/skirt.js`).
- **4 Procedural Leg Silhouettes & 3 Living Standing Poses**
  - `Editorial Classic`, `Runway Slender`, `Plush Hourglass`, and `Toned Athletic` silhouettes rebuilt cleanly from Catmull-Rom anatomical profiles.
  - `Poised Upright`, `Contrapposto`, and `Soft Inward` standing stances with subtle idle breath and hover-caress micro-response.
- **8 Hosiery Weaves, 8D–60D Live Denier & 3 Welt/Garter Modes (`src/textiles.js`)**
  - Ink Black, Pearl Ivory, Fine Fishnet, White Floral Lace, Caramel Sheer, Sheer Pinstripe, Liquid Gloss Black (dual-lobe anisotropic specular), and Burgundy Wine.
  - Switch between Seamless Sheer Tights, Satin Stay-Up (with soft-tissue compression groove), and 4-Strap French Garter Belt with metallic clasps.
  - 5 pleated wool & cotton skirt styles with ambient breeze harmonics and restrained localized pleat lifting.
- **Discrete 3-Take Acoustic Cloth ASMR & Pre-Tear Breath Sweep (`src/audio.js`)**
  - Travel-triggered non-repeating 3-take foley strokes (`nylon.wav`, `heavy.wav`, `cotton.wav`, `snap.wav`, `rip.wav`) + seamless looping late-night jazz (`night-blues.mp3`), enhanced with a pre-tear low-pass breath sweep (`20 kHz → 1.15 kHz`) that snaps open on rupture.
  - Also includes [`scripts/generate-audio.mjs`](./scripts/generate-audio.mjs), a 100% procedural MIT audio generator for commercial forks or self-hosters who want fully synthesized replacement audio.
- **Viral Sharing & Multi-Market Localization (`src/i18n.js`)**
  - Deep-link outfit encoding (`?c=&d=&s=&a=&l=&p=&m=&lang=`), local `1080×1350` (4:5) & `1080×1920` (9:16) lookbook PNG card export, and native `EN / 中文 / 日本語 / 한국어` UI + market presets (`?market=global|jp|kr|cn`).

---

## Origin, Inspiration & Copyright Attribution

We believe strongly in transparent open-source ethics and clear intellectual property boundaries:

1. **Original Concept Inspiration:**
   - SNAGGED was inspired by the remarkable interactive WebGL study **[Filament (`https://play.liyue.io/filament/`)](https://play.liyue.io/filament/)**. Seeing how thoughtfully Filament paired restrained editorial studio aesthetics with tactile hosiery-stretching and skirt-lifting interactions motivated us to study real-time cloth simulation, Fresnel sheer-fabric shading, and discrete cloth foley design.
   - All credit for the original interactive concept and visual inspiration belongs strictly to the creators of **Filament (`play.liyue.io/filament/`)**. SNAGGED is an independent community open-source project and is **not affiliated with, endorsed by, or derived from any proprietary source code of `play.liyue.io`**.

2. **Clean-Room Code Re-Engineering & Non-Commercial Audio Attribution:**
   - Every JavaScript module, GLSL vertex/fragment shader, procedural 3D anatomical mesh, skirt simulation, UI layout, and SNAGGED brand asset in this repository was **written independently from scratch** as a learning and architectural engineering exercise.
   - **Audio Attribution (Non-Commercial Showcase):** For authentic tactile fidelity in this non-commercial showcase, the audio files currently in [`audio/`](./audio) (`nylon.wav`, `heavy.wav`, `cotton.wav`, `snap.wav`, `rip.wav`, `night-blues.mp3`) are sourced from and credited to **[Filament (`play.liyue.io/filament/`)](https://play.liyue.io/filament/)** and remain the property of their respective copyright holders. If you fork SNAGGED for commercial distribution—or if any rights holder requests removal—run `npm run gen:audio` ([`scripts/generate-audio.mjs`](./scripts/generate-audio.mjs)) to replace all audio files with 100% procedurally synthesized MIT audio, or contact `linghuavip@gmail.com`.

3. **Major Original Additions in SNAGGED:**
   - Articulated per-leg hip/knee spring-damper kinematics and reflex recoil coupled into skirt pleats.
   - Four procedural leg-shape silhouettes (`classic`, `slender`, `curvy`, `athletic`) and three standing poses (`upright`, `contrapposto`, `shy`).
   - French garter belt straps, champagne-gold clasps, Chantilly lace T-back shader, lumbar dimples, and soft-tissue welt indentation.
   - Liquid-gloss anisotropic specular & burgundy wine sheer shaders, hover-caress micro-shiver, and pre-tear low-pass audio breath sweep.
   - Expanded 32-tear viscoelastic pull-speed rupture model (`MAX_TEARS = 16` per leg).
   - 4-language internationalization (`EN / ZH / JA / KO`), deep-link outfit sharing, 4:5 / 9:16 editorial PNG card export, and SSR SEO/GEO Denier Atlas architecture.

4. **License:**
   - All original code, shaders, scripts (`scripts/generate-audio.mjs`), and SNAGGED branding artwork authored in this repository are licensed under the **[MIT License](./LICENSE)**.
   - Vendored runtime [`vendor/three/`](./vendor/three) contains minified builds of **[Three.js r174](https://github.com/mrdoob/three.js)** (Copyright © Three.js Authors, MIT License).
   - The acoustic foley and music files in [`audio/`](./audio) are excluded from the MIT grant and credited solely to `play.liyue.io/filament/` for non-commercial showcase purposes.

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/linghuaart/snagged.git
cd snagged

# 2. Start local dev server (zero build step required)
npm start
# -> Open http://127.0.0.1:4173/

# Optional: Regenerate all 100% procedural audio assets (requires ffmpeg in PATH)
npm run gen:audio

# Optional: Build self-contained static bundle into dist/
npm run build
```

---

## Project Architecture

```text
snagged/
├── index.html               # Full-viewport 3D stage + SSR SEO/GEO Denier Atlas below the fold
├── styles.css               # Studio glass UI, responsive dialogs & content-visibility lazy sections
├── assets/                  # SNAGGED brand marks, OG card (1200x630), icons & Coffee QR
├── audio/                   # 100% procedurally generated 3-take cloth WAVs + ambient jazz MP3
├── vendor/three/            # Vendored Three.js r174 minified ESM (zero CDN/node_modules runtime dep)
├── scripts/
│   ├── serve.mjs            # Zero-dependency local HTTP server with audio Range support
│   ├── build-dist.mjs       # Clean static production packager -> dist/
│   └── generate-audio.mjs   # Deterministic DSP foley & jazz music synthesizer (MIT)
└── src/
    ├── main.js              # Scene loop, articulated leg physics, share cards & dialog wiring
    ├── anatomy.js           # Procedural anatomical profiles, 4 leg shapes, 3 poses, garter & lace
    ├── stocking.js          # Viscoelastic cloth mesh, 32 analytical tears & liquid-silk GLSL
    ├── skirt.js             # Pleated wool/cotton physics, idle wind & thigh-recoil wave coupling
    ├── textiles.js          # Procedural fabric textures & live swatch renderer
    ├── hand.js              # Sculpted satin gloved pinch hand
    ├── audio.js             # WebAudio 3-take foley scheduler & pre-tear breath low-pass filter
    ├── controls.js          # Pointer/touch/pinch/keyboard controller & scroll-friendly wheel logic
    └── i18n.js              # EN / ZH / JA / KO localization & regional market presets
```

---

## Brand Collaborations & Support

- **Hosiery, Tights & Apparel Brand Partnerships:** Interested in showcasing real denier translucency, bespoke lace weaves, or co-branded interactive 3D lookbooks on [snagged.fogboard.com](https://snagged.fogboard.com/)? Reach out directly at **linghuavip@gmail.com**.
- **Buy Me a Coffee:** Open the top-right **Studio Menu → Brand Collab & Coffee** inside [snagged.fogboard.com](https://snagged.fogboard.com/) to support upcoming regional editions (Tokyo Denier Split, Seoul Gloss & Pencil Skirt Slit, Noir Backseam ASMR).
