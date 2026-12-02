# Design: Engine (`engine`)

## Modules (`src/engine/`)
- `types.ts`: `Ecosystem`, `PackageState`, `EvidenceRecord`, `DependencyNode`, `DependencyEdge`, `DependencyGraph`, `NodeFinding`, `DriftResult`, `PassportAction`, `Passport`, `LayoutNode`.
- `parse.ts`: `parseManifest(input)` auto-detecting `package.json` / `package-lock.json` / `requirements.txt`.
- `classify.ts`: `classify(node, now)` implementing 18m / 36m / 24m+release / OSV / registry deprecation thresholds.
- `score.ts`: `riskScore(node, classification)` with deterministic weighted breakdown.
- `drift.ts`: `drift(graph, scores)` BFS/DAG propagation with `0.85^hop` attenuation; `blastRadius(graph, nodeId)` reverse-edge traversal.
- `passport.ts`: `compilePassport(findings, locale)` and `fixSnippet(finding)` using typed i18n keys and evidence links.
- `layout.ts`: `layout(graph, now)` seeded PRNG + deterministic ring/angle relaxation + log-scaled depth mapping + minimum-distance separation pass.
- `index.ts`: public barrel export.
