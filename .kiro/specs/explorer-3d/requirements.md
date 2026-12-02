# Requirements: 3D Explorer & Autopsy (`explorer-3d`)

## Overview
Full-bleed 3D underwater dependency explorer (`src/world`) with Depth Gauge, Lenses (`Health`, `Drift`, `Seabed`, `List`), Autopsy right-docked drawer, and Lite 2D SVG mode.

## Acceptance Criteria
1. **Persistent WorldCanvas**:
   - Single `<Canvas>` behind all routes; switches scene by route (`Landing`, `Explorer`, `StudioPreview`); pauses when tab/canvas is hidden.
2. **Visual & State Encoding**:
   - Distinct 3D instanced geometry per state (`Alive`, `Fading`, `Ghost net`, `Haunted`, `Possessed`, `Unknown`) plus 2D glyphs—never color alone.
   - Procedural depth-gradient backdrop, god rays, seabed caustics, marine snow, ghost-net shader lattice, and animated drift currents along real edges.
3. **Interaction & Keyboard Accessibility**:
   - Damped orbit, scroll to dive, click/`Enter` to select (700 ms camera dolly), hover tooltip, arrow keys to nearest neighbor, `/` search, `Esc` close, `?` shortcuts.
   - Over 600 nodes cluster into expandable shoals by scope/prefix.
   - `role="img"` + live text summary on canvas; **List lens** is a sortable, filterable semantic table.
4. **Quality Tiers & Lite Mode**:
   - `detect-gpu` + live frame-time monitor adjusting DPR and particle counts (Low 600, Medium 2000, High 5000; <150 draw calls).
   - Lite mode (manual toggle, or forced by `prefers-reduced-motion` / no WebGL2) renders 2D SVG graph with CSS parallax using the same data and panels.
5. **Autopsy Drawer**:
   - Docked right, rounded on left edge only; shows name, version, state badges, risk 0–100, and tabs: `Evidence`, `Vulnerabilities` (with `"Original advisory (English)"` label), `Signals` (`"signals, not proof"`), `Blast radius` (`"Show where the risk flows"`), `Resurrect` (`"Copy fix"`, verbatim deprecation message, registry search link).
   - **Property Test 1 & 3** upheld in UI links and drift highlight.
