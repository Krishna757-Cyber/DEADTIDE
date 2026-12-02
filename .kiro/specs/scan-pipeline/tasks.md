# Tasks: Scan Pipeline & Proxy (`scan-pipeline`)

- [ ] Run API spike to test CORS, rate limits, and exact response fields; document in `docs/API_NOTES.md`
- [ ] Capture 3 dated sample project snapshots in `fixtures/`
- [ ] Implement Zod schemas and `EvidenceRecord` builders in `src/data/`
- [ ] Implement Vercel `/api` proxy functions with retry, backoff, caching, and rate-limit headers
- [ ] Implement `mcp/deps-osv` MCP server and register in `.kiro/settings/mcp.json`
- [ ] Implement `pnpm scan` CLI command
- [ ] Build Scan UI with paste, file drop, auto-detect, 3 samples, and sonar progress
- [ ] Write Property Test 4 (stale/snapshot never labelled current) in `tests/data.prop.test.ts`
