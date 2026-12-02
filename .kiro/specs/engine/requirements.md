# Requirements: Engine (`engine`)

## Overview
Pure, deterministic TypeScript dependency analysis, scoring, drift propagation, passport compilation, and 3D layout engine (`src/engine`).

## Acceptance Criteria
1. **Manifest Parsing (`parseManifest`)**:
   - Supports npm (`package.json`, optional `package-lock.json`) and PyPI (`requirements.txt`).
   - Exact versions come from lockfile if provided; otherwise ranges resolve to newest match labelled `resolved, not locked`.
   - Caps graph at 800 nodes and sets `capped: true` with original count when exceeded.
2. **Classification (`classify`)**:
   - Assigns primary state (`Haunted > Possessed > Ghost net > Fading > Alive`) and secondary badges, plus `Unknown` separately when evidence is insufficient.
   - **Property Test 1**: Every verdict and state badge includes at least one `EvidenceRecord` id.
3. **Risk Scoring (`riskScore`)**:
   - Produces integer/bounded score 0–100: abandonment (up to 40), vulnerabilities (up to 40, worst severity + diminishing count bonus), takeover signals (up to 20). `Unknown` adds 0 and is flagged.
   - **Property Test 2**: Score stays in `[0, 100]`, is invariant to input order, and is monotonic (never drops when a vulnerability or abandonment signal is added).
4. **Drift & Blast Radius (`drift`, `blastRadius`)**:
   - Risk flows from a node upward through its dependents, attenuated by `0.85` per hop.
   - **Property Test 3**: Drift only travels along existing dependency edges; `blastRadius(node)` equals reverse reachability in the user's graph.
5. **Passport & Fix Snippets (`compilePassport`, `fixSnippet`)**:
   - Generates `Do now`, `Prepare next`, `Avoid`, `Not known` sections with action kinds `verified` (OSV fixed versions), `suggested` (rule-derived), or `unknown`.
   - **Property Test 1**: Every Passport action has >= 1 evidence id.
   - Replacement advice appears ONLY when the registry deprecation message names one; otherwise links to registry search.
   - `fixSnippet` generates npm `overrides` or pip constraint labelled `Suggested`.
6. **Deterministic Layout (`layout`)**:
   - Ring = dependency depth; angle = stable hash + relaxation; y = water depth = log-scaled months since last release (surface = this month, seabed = 5+ years).
   - **Property Test 7**: Same input yields identical layout, and no two nodes overlap.
