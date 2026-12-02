# Evidence Rule Steering

## Core Mandate: No Verdict Without Evidence
Every state badge, risk score component, drift value, and Passport action line MUST link to at least one `EvidenceRecord`:

```ts
export interface EvidenceRecord {
  id: string;
  source: 'deps.dev' | 'osv' | 'scorecard' | 'npm' | 'pypi' | 'snapshot';
  url: string;
  field: string;
  value: unknown;
  fetchedAt: string; // ISO 8601 timestamp
  snapshot: boolean;
}
```

## Rules
1. **Never fabricate or guess data.** If an API field is missing, rate-limited, or unavailable, emit `Unknown` with an evidence/status note explaining what could not be retrieved.
2. **Stale & Snapshot Transparency.** Snapshot data or cached data older than 24 hours must never be labelled "current". Always surface `fetchedAt` and `snapshot` status.
3. **No Runtime LLM.** All verdicts, explanations, and Passport lines are generated deterministically from `src/engine` templates and `src/i18n` catalogs.
4. **Signals, Not Proof.** Takeover-related indicators (`Possessed`) must always be phrased as objective signals (e.g., "dormant 24+ months followed by a release", "publisher changed", "single maintainer"), never accusations against maintainers.
5. **Replacement Advice.** Only suggest a specific replacement package if the registry's deprecation message explicitly names one (and quote/link that field). Otherwise, provide a registry search link. Never write an unevidenced "use X instead".
6. **Exact API Mapping.** Document every signal's exact upstream API field in `docs/API_NOTES.md`.
