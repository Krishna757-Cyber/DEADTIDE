# Requirements: Scan Pipeline & Proxy (`scan-pipeline`)

## Overview
Browser-side manifest parsing, live API resolution via `/api` caching proxy and `mcp/deps-osv`, and bundled dated snapshot support.

## Acceptance Criteria
1. **API Proxy (`/api`)**:
   - Thin caching proxy to `deps.dev`, `OSV`, `OpenSSF Scorecard` (via `deps.dev`), `npm` registry, and `PyPI` JSON.
   - Implements retry, exponential backoff, in-memory/edge caching, and surfaces a visible `"rate limited, retry in N seconds"` state.
   - Privacy: only package names and versions reach `/api`; nothing is stored server-side.
2. **Resolution Pipeline (`src/data`)**:
   - Resolves direct dependencies via `deps.dev` `GetDependencies` merged under a root `"your app"` node, capped at 800 nodes.
   - Fetches release dates, advisories (deps.dev advisory keys -> OSV details), OpenSSF Scorecard, and registry metadata (maintainers, publishers, deprecation).
   - Every fact becomes an `EvidenceRecord` with exact `source`, `url`, `field`, `value`, `fetchedAt`, `snapshot`.
   - Missing or failed fields become `Unknown` (partial results allowed).
3. **Stale & Snapshot Rule**:
   - **Property Test 4**: Snapshot data or data older than 24 hours (`fetchedAt`) is never labelled current.
4. **MCP & CLI**:
   - `mcp/deps-osv` exposes `get_package`, `get_dependencies`, `get_advisories`, `get_scorecard` backed by the same shared fetchers.
   - `pnpm scan <fixture>` runs end-to-end from CLI.
5. **Scan UI (`src/routes/Scan.tsx`)**:
   - Paste area, file drop, ecosystem auto-detect, 3 bundled sample projects, and sonar sweep tied to `resolved N of M`.
