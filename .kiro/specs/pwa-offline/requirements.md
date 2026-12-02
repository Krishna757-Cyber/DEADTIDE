# Requirements: PWA & Offline Snapshot (`pwa-offline`)

## Overview
Offline-capable PWA shell and IndexedDB Passport snapshot storage with 24-hour staleness detection.

## Acceptance Criteria
1. **PWA Shell**:
   - `vite-plugin-pwa` caches app shell, self-hosted fonts, and bundled sample snapshots.
   - Procedural 3D assets require zero external network textures.
2. **Offline Passport Snapshot**:
   - `"Save Passport offline"` stores the current scan + Passport + `fetchedAt` timestamp in IndexedDB.
   - When offline, app serves the saved Passport with its capture timestamp.
3. **Staleness Banner**:
   - **Property Test 4**: Any snapshot or scan older than 24 hours displays a clear stale-data banner and is never labelled current.
4. **Error & Empty States**:
   - Dedicated accessible screens for empty, loading, error, offline, and stale states explaining what happened and what to do.
