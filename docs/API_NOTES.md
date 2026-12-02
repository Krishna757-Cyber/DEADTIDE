# DEADTIDE Upstream API Notes

Every verdict and score in DEADTIDE maps to a documented upstream API field. If a field is missing or unavailable, the signal is recorded as `Unknown`.

## 1. deps.dev (`https://api.deps.dev/v3alpha`)
- **Dependencies**: `GET /systems/{system}/packages/{name}/versions/{version}:dependencies`
  - Fields: `nodes[].versionKey`, `nodes[].relation`, `edges[]`
- **Version metadata**: `GET /systems/{system}/packages/{name}/versions/{version}`
  - Fields: `publishedAt` (ISO timestamp), `advisoryKeys[].id`
- **OpenSSF Scorecard**: `GET /systems/{system}/packages/{name}` -> `links` / `scorecard`
  - Fields: `scorecard.overallScore`, `scorecard.date`
- **Proxy**: `/api/deps`

## 2. OSV (`https://api.osv.dev/v1/query` & `/v1/vulns/{id}`)
- **Advisories**: `POST /v1/query` with `{ package: { name, ecosystem }, version }`
  - Fields: `vulns[].id`, `vulns[].summary`, `vulns[].database_specific.severity`, `vulns[].affected[].ranges[].events[].fixed`
- **Proxy**: `/api/osv`

## 3. npm Registry (`https://registry.npmjs.org/{package}`)
- **Release & Deprecation**:
  - `time[version]` -> release timestamp
  - `time.modified` -> latest modification
  - `versions[version].deprecated` -> verbatim deprecation message
  - `maintainers[]`, `_npmUser` -> maintainer count / publisher change signals
- **Proxy**: `/api/npm`

## 4. PyPI JSON API (`https://pypi.org/pypi/{package}/json`)
- **Release & Status**:
  - `releases[version][0].upload_time_iso_8601` -> release timestamp
  - `info.author`, `info.maintainer` -> partial maintainer signal (PyPI JSON does not expose full maintainer history)
  - `info.yanked` -> yanked status
- **Proxy**: `/api/pypi`
