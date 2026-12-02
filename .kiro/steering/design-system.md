# Design System Steering: The Drowned Necropolis

## Art Direction
The dependency tree is a drowned city seen on a dive:
- Root app = lighthouse buoy at the surface.
- Every package = a lantern in the water.
- Depth = time since last release (log-scaled months: surface = this month, seabed = 5+ years among stone slabs).
- Ghost net = translucent lattice that drifts and snags lanterns around it. Everything else stays quiet.

## State Shapes & 2D Glyphs (Never Color Alone)
- **Alive**: smooth orb, slow pulse.
- **Fading**: dim orb, flickering ring.
- **Ghost net**: translucent lattice around a dim core.
- **Haunted**: orb with a jittering static ring and heat shimmer.
- **Possessed**: orb inside an inverted-color shell.
- **Unknown**: dashed wireframe orb.

## HUD & Surfaces
- Surfaces use HUD glass with a 1px waterline highlight on the top edge.
- Panel form follows role:
  - **Autopsy**: tall window docked right, rounded on its left edge only.
  - **Depth Gauge & Dock**: slim floating capsules.
  - **Passport**: paper booklet with ink stamps (`Verified`, `Suggested`, `Unknown`).
- No grids of identical rounded cards.
- Avoid generic tells: no all-caps eyebrow labels, no single accented word in a headline, no middle-dot meta strings, no arrows on buttons, no fade-up on every section.

## Motion
- Slow water easing: `cubic-bezier(0.22, 0.61, 0.36, 1)`, 400–900 ms.
- One orchestrated moment on first load (wordmark surfacing). After that, motion only answers a user action. Ambient drift lives only in the canvas.

## Themes (`src/theme/tokens.ts`)
Single source of truth generating CSS variables on `:root[data-theme]` and 3D uniforms via `useSceneTheme()`.
- **Abyss (dark)**: `water-top #0B4F5C`, `water-mid #06293A`, `water-floor #02080F`, `ink #E6F6F4`, `panel rgba(8,30,44,0.62)`. Alive `#4FFFC9`, Fading `#F5C451`, Ghost `#AFC6D4`, Haunted `#FF5A3C`, Possessed `#9B6BFF`, Unknown `#6B7C8F`.
- **Daybreak (light)**: `water-top #EAF9F7`, `water-mid #A9E3DE`, `water-floor #6FB8BC`, `ink #0B2A36`, `panel rgba(255,255,255,0.72)`. Alive `#00A98F`, Fading `#C98A00`, Ghost `#5E7C8C`, Haunted `#D1381B`, Possessed `#6A3FD8`, Unknown `#6B7C8F`. Dark ink lattices for ghost nets.
- Every state color includes a `-text` variant achieving >= 4.5:1 contrast on its panel.
- **Custom (Tidepool Lab)**: OKLCH-derived state colors from Water, Glow, and Alert with enforced AA/3:1 contrast.
- Theme transition: 900 ms wave wipe (View Transitions API with crossfade fallback) + shader uniform interpolation.

## Typography (Self-hosted via Fontsource)
- **Display**: `Unbounded` (700–900), line-height 0.95, tracking -0.02em.
- **Body & UI**: `Instrument Sans` (400–700), line-height 1.6, max measure < 62ch.
- **Code & Data**: `JetBrains Mono` (package names, versions, advisory IDs only).
- **Hindi (`lang="hi"`)**: `Noto Sans Devanagari` replaces display & text (display weight 800, line-height +0.2).
- Scale: 1.25 ratio on 17px base; hero `clamp(3rem, 9vw, 8.5rem)`. Tabular numerals for data; sentence case everywhere.
- In-scene troika text must load `.woff` or `.ttf` (not `.woff2`).
