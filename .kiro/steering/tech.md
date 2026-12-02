# Technical Stack Steering

## Core Stack
- **Build & Runtime**: Vite, React 18, TypeScript (`strict: true`), `pnpm`.
- **3D & Animation**: `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `detect-gpu`.
- **Scroll & DOM Motion**: `gsap` (ScrollTrigger) + `lenis` for landing scroll; `framer-motion` for DOM panels only.
- **State & Validation**: `zustand`, `zod`.
- **i18n & Offline**: `i18next`, `react-i18next`, `vite-plugin-pwa`, IndexedDB (offline Passport snapshot).
- **Fonts**: `@fontsource/unbounded`, `@fontsource/instrument-sans`, `@fontsource/jetbrains-mono`, `@fontsource/noto-sans-devanagari` (+ `.woff`/`.ttf` for troika in-scene labels).
- **Testing**: `vitest` + `fast-check` (property tests), `@playwright/test` + `@axe-core/playwright`.

## Backend / Proxy (`/api`)
- Static site deployed on Vercel + `/api` serverless functions acting as a thin caching proxy to:
  - `deps.dev` API
  - `OSV` API
  - `OpenSSF Scorecard` (via deps.dev)
  - `npm` registry
  - `PyPI` JSON API
- Proxy implements retry, exponential backoff, in-memory/edge caching, and surfaces a visible `"rate limited, retry in N seconds"` state to the UI.
- Privacy: manifests are parsed in the browser; only package names and versions reach `/api`; nothing is stored server-side; no analytics.

## Engine Purity
- `src/engine/` must be **100% pure TypeScript** (no `fetch`, no React, no DOM, no side effects, deterministic seeded PRNG where needed).
- Functions: `parseManifest`, `classify`, `riskScore`, `drift`, `blastRadius`, `compilePassport`, `fixSnippet`, `layout`.
- Cap graph at 800 nodes per scan and surface a clear notice when capped.
