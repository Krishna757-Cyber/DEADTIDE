# Repository Structure Steering

```text
.kiro/                  # Steering, specs, hooks, agents, settings (ALWAYS committed)
  steering/
  specs/
  hooks/
  agents/
  settings/
mcp/
  deps-osv/             # Local MCP server exposing get_package, get_dependencies, get_advisories, get_scorecard
api/                    # Vercel serverless proxy functions (deps.dev, OSV, npm, PyPI)
src/
  engine/               # Pure TypeScript: parse, classify, score, drift, passport, layout
  data/                 # API clients, Zod schemas, evidence records, snapshot loader
  world/                # 3D scenes (Landing, Explorer, StudioPreview), shaders, picking, quality tiers
  theme/                # tokens.ts: single source of truth for CSS vars and shader uniforms
  ui/                   # Reusable accessible HUD, Autopsy, Passport, Theme Studio, List lens
  routes/               # Route views (Landing, Scan, Explorer, Passport, About)
  i18n/                 # en, hi, es catalogs, i18next setup, REVIEW.md
fixtures/               # 3 bundled dated sample projects + raw API snapshot fixtures
tests/                  # Vitest unit/property tests and Playwright + axe-core E2E tests
docs/                   # API_NOTES.md, KIRO_LOG.md
```

## Boundaries
- `src/engine` never imports from `src/ui`, `src/world`, `src/data` (except shared pure types), or React.
- `src/theme/tokens.ts` is the only place color/theme tokens are defined.
- Every `.kiro/` artifact is tracked in git and never added to `.gitignore`.
