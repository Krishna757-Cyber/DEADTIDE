# DEADTIDE — Kiro Build Log

## M0: Foundation, Steering, and Specs
- **Initialized**: MIT `LICENSE`, `.gitignore` (explicitly preserving `.kiro/`).
- **Steering (`.kiro/steering/`)**: Created `product.md`, `evidence-rule.md`, `design-system.md`, `a11y.md`, `i18n.md`, `tech.md`, `structure.md`.
- **Specs (`.kiro/specs/`)**: Created `requirements.md`, `design.md`, and `tasks.md` for `engine`, `scan-pipeline`, `explorer-3d`, `landing-descent`, `theme-system`, `passport-i18n`, `pwa-offline`. Every spec maps acceptance criteria to the 7 `fast-check` property tests.
- **Hooks & Agents**: Configured 4 hooks in `.kiro/hooks/`, `evidence-auditor` in `.kiro/agents/evidence-auditor.md`, and `deps-osv` MCP server registration in `.kiro/settings/mcp.json`.

### Next
- Run M0 API spike (CORS, rate limits, exact fields) and document in `docs/API_NOTES.md`, plus capture dated fixture snapshots.
- Proceed to M1 (`engine`, `/api` proxy, `mcp/deps-osv`, `pnpm scan`, property tests) upon confirmation.

## M1–M4 Verification & Contrast Bug Caught by Property Test 6
- **Bug caught by `fast-check` (`tests/theme.prop.test.ts`)**:
  - Original `enforceContrast` chose `#FFFFFF` vs `#06151C` using `relativeLuminance(bg) < 0.5` instead of comparing actual contrast ratios against white vs black (`~0.179` crossover), and custom Light mode originally left dark `waterHex` intact causing dark canvas text over dark water.
  - Fixed `buildCustomTheme` to enforce water polarity matching `baseMode`, compute `canvasInk` / `canvasInkMuted` against both `waterTop` and `waterMid`, and verify `btnPrimaryBg` / `btnPrimaryInk` exceed `4.6:1` contrast.
- **Visual & 3D Upgrade**:
  - Added full-dome `WaterBackdrop` depth shader, volumetric `GodRays`, undulating `SeabedNecropolis` caustics, `LighthouseBuoy`, `HeroGhostNet` wave-sway wireframe shader, and scroll-driven `CatmullRomCurve3` landing camera.
  - Upgraded `.hud-glass` specular top highlights, button contrast tokens, and `Landing` real snapshot cluster.

## Editorial Typography, Premium 3D Ecosystem, & Human-Centred Copy Upgrade
- **Typography (`src/styles.css`)**: Switched to `Space Grotesk` (headings & wordmark), `Inter` (body copy), `IBM Plex Mono` (package metadata & stamps), and `Noto Sans Devanagari` (`lang="hi"`).
- **3D Ecosystem (`src/world/WorldCanvas.tsx`, `src/engine/layout.ts`)**: Added concentric geodesic wireframe dependency spheres, translucent physical glass crystals, curved `QuadraticBezierLine` dependency conduits with hover connection highlighting, orbiting fractured fragments on `Haunted`/`Possessed` nodes, cursor-responsive depth parallax, soft shadows, and centered Explorer framing above the bottom dock.
- **UI/UX & Human Copy (`src/i18n/`, `src/routes/`, `src/ui/`)**: Redesigned Explorer Bottom Dock into a compact non-bloated control bar + slim state strip, refined glass cards with hover elevation, added Framer Motion scroll/panel reveals (respecting `prefers-reduced-motion`), and rewrote UI/Landing/Autopsy/Passport copy in clear, reassuring security-engineer language across EN/HI/ES.

## Photorealistic 3D Interface, PBR Textures, & NASA Ocean Media Backdrop
- **PBR & Underwater Assets (`public/textures/`)**: Added seamless `seabed-albedo.jpg`, `seabed-normal.jpg`, `water-caustics.jpg`, and `ocean-depth-backdrop.jpg`, plus canvas-generated soft radial glow sprites (`createSoftGlowTexture`) and braided fiber weave (`createNetWeaveTexture`) in `src/world/RealisticMaterials.ts`.
- **3D Ocean & Physical Instruments (`src/world/WorldCanvas.tsx`, `src/world/OceanSurface.tsx`)**:
  - Removed intrusive full-screen low-poly wireframe spheres and fixed wordmark `feTurbulence` distortion so `DEADTIDE` remains razor-sharp.
  - Added overhead Gerstner-wave `OceanSurface`, `<Environment>` with `<Lightformer>` reflections, exponential underwater `fogExp2`, normal-mapped sculpted ocean floor with animated solar caustics, brushed-titanium `LighthouseBuoy`, physical glass bathysphere lanterns, faceted obsidian `Possessed` containment pods, and woven-fiber `HeroGhostNet`.
- **NASA Ocean Media Integration (`src/data/nasaMedia.ts`, `src/data/atmosphereStore.ts`, `src/ui/ThemeStudioDrawer.tsx`)**: Queries `images-api.nasa.gov/search` for real ocean observation video/images with offline fallback to `/textures/ocean-depth-backdrop.jpg` and source attribution inside Atmosphere Studio.

## Cinematic Underwater Ruins & Beveled Glass Constellation Ecosystem
- **Photorealistic Ruins Backdrops (`public/textures/`)**: Added `abyss-ruins-backdrop.jpg` and `daybreak-ruins-backdrop.jpg` with sunken temple columns, ocean surface caustics, and volumetric light shafts.
- **Edge-Faded Seabed & Rising Bubbles (`src/world/RealisticMaterials.ts`, `src/world/WorldCanvas.tsx`)**: Applied radial alpha vignette fading to the normal-mapped seabed so there are zero hard tile edges, plus rising micro-bubble sprites (`createBubbleTexture`).
- **Hero Constellation Sphere & Glass Package Cubes (`src/world/WorldCanvas.tsx`)**: Replaced flat spheres/blocks with beveled physical glass `RoundedBox` cubes featuring glowing `Edges`, inner 3D package cores, and a central refractive glass `CentralConstellationCore` sphere.
- **Sea-Glass HUD & Nav Icons (`src/styles.css`, `src/ui/TopBar.tsx`, `src/theme/tokens.ts`)**: Tuned Abyss as the default emerald-teal theme, added luminous mint border glows to frosted HUD panels, and added clean icons to primary navigation tabs.

## Seamless 360° Curved Panorama Dome & Hero Readability Fix
- **360° Curved Dome (`src/world/shaders.ts`, `src/world/WorldCanvas.tsx`)**: Replaced the flat backdrop plane (`planeGeometry`) with a full 360° spherical dome (`createCurvedPanoramaDomeMaterial`) using mirrored triangle-wave azimuth UV wrapping and smooth zenith/nadir feathering, anchored to camera X/Z with gentle scroll Y parallax so the sunken ruins fit every frame during scroll and 360° Explorer orbit with zero cut-off edges.
- **Feathered Sunbeams & Hero Sea-Glass Card (`src/world/WorldCanvas.tsx`, `src/routes/Landing.tsx`)**: Replaced harsh textured ray planes with smooth feathered `createGodRayMaterial` rays and wrapped the Beat 0 hero block inside a translucent frosted `.hud-glass` container for crisp contrast in both Daybreak and Abyss.
