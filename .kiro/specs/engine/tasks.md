# Tasks: Engine (`engine`)

- [ ] Define pure engine types and `EvidenceRecord` contract in `src/engine/types.ts`
- [ ] Implement `parseManifest` for npm (`package.json` + optional lockfile) and PyPI (`requirements.txt`)
- [ ] Implement `classify` with evidence-id attachment and `Unknown` handling
- [ ] Implement `riskScore` (0–100, monotonic, order-independent)
- [ ] Implement `drift` (0.85 attenuation) and `blastRadius` (reverse reachability)
- [ ] Implement `compilePassport` and `fixSnippet` (no unevidenced replacements)
- [ ] Implement deterministic `layout` with non-overlap guarantee
- [ ] Write `fast-check` property tests 1, 2, 3, and 7 in `tests/engine.prop.test.ts`
