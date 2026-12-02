# Design: Scan Pipeline & Proxy (`scan-pipeline`)

## Architecture
- `docs/API_NOTES.md`: records CORS behavior, rate limits, and exact JSON field paths for every signal.
- `src/data/schemas.ts`: Zod schemas validating upstream responses from deps.dev, OSV, npm, and PyPI.
- `src/data/clients.ts`: typed client calling `/api/*` with rate-limit countdown callback and progress events (`resolved N of M`).
- `src/data/snapshot.ts`: loads 3 dated bundled fixtures (`fixtures/`) and enforces 24-hour staleness check.
- `api/*.ts`: Vercel serverless functions for `/api/deps`, `/api/osv`, `/api/npm`, `/api/pypi`.
- `mcp/deps-osv/`: MCP server reusing the shared API fetchers and Zod schemas.
