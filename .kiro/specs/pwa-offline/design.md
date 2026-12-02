# Design: PWA & Offline Snapshot (`pwa-offline`)

## Modules
- `vite.config.ts`: `vite-plugin-pwa` configuration caching static assets and fonts.
- `src/data/offlineStore.ts`: IndexedDB wrapper (`savePassportOffline`, `loadOfflinePassport`, `isStale`).
- `src/ui/StatusBanner.tsx`: stale-data (>24h), offline, and rate-limit banners.
