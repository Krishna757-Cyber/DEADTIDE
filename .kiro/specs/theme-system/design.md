# Design: Theme System & Tidepool Lab (`theme-system`)

## Modules
- `src/theme/tokens.ts`: Abyss, Daybreak, preset definitions, OKLCH contrast-enforcing solver, CSS variable applicator, URL serializer/deserializer.
- `src/theme/useSceneTheme.ts`: React hook providing reactive Three.js uniforms and lerped transitions.
- `src/ui/ThemeStudioDrawer.tsx`: accessible drawer with live `StudioPreview` canvas, controls, and `"Copy theme link"`.
