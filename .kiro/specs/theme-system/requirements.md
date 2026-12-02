# Requirements: Theme System & Tidepool Lab (`theme-system`)

## Overview
Unified theme token system (`src/theme/tokens.ts`) driving both `:root[data-theme]` CSS variables and 3D shader uniforms (`useSceneTheme()`), plus the Tidepool Lab Theme Studio drawer.

## Acceptance Criteria
1. **Built-in Themes**:
   - `Abyss` (dark) and `Daybreak` (light) matching exact palette tokens; default follows `prefers-color-scheme` and persists in `localStorage` inside `try/catch`.
   - Every state color has a `-text` variant achieving >= 4.5:1 contrast on its panel.
2. **Custom Themes (Tidepool Lab)**:
   - Drawer reachable from any page: base mode, Water/Glow/Alert pickers, sliders for Depth fog, Light rays, Particle density (capped by quality tier), Motion (`Off`, `Calm`, `Full`), scene presets (`Open Ocean`, `Sunken Necropolis`, `Trench Lights`), and 5 presets (`Abyss`, `Daybreak`, `Bioluminescent`, `Blood Moon`, `Ink and Bone`).
   - Live 3D preview inside drawer, Reset, and `"Copy theme link"` (URL-encoded theme).
3. **Contrast Guarantee**:
   - **Property Test 6**: Any valid custom theme input derives OKLCH state colors yielding WCAG AA text pairs (>= 4.5:1) and >= 3:1 graphic pairs.
4. **Transitions**:
   - 900 ms wave wipe radiating from toggle position (View Transitions API with crossfade fallback) + shader uniform interpolation.
