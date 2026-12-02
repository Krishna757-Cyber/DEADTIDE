# Design: 3D Explorer & Autopsy (`explorer-3d`)

## Components
- `src/world/WorldCanvas.tsx`: persistent R3F `<Canvas>` with visibility pause and lazy chunk loading.
- `src/world/ExplorerScene.tsx`: instanced lanterns per state shape, ghost-net shader lattices, drift current quads, seabed slabs, troika labels (`.woff`/`.ttf`), camera dolly controller.
- `src/world/QualityManager.tsx`: `detect-gpu` + rolling frame-time monitor.
- `src/ui/LiteExplorer.tsx`: 2D SVG + CSS parallax equivalent for Lite/reduced-motion mode.
- `src/ui/ListLens.tsx`: accessible sortable/filterable table (semantic source of truth).
- `src/ui/DepthGauge.tsx`: slim floating left capsule synced to camera depth.
- `src/ui/BottomDock.tsx`: lenses (`Health`, `Drift`, `Seabed`, `List`), search, legend.
- `src/ui/AutopsyDrawer.tsx`: right-docked HUD glass panel with 5 evidence-backed tabs.
