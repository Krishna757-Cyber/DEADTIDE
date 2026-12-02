# i18n Translation Review (`en` / `hi` / `es`)

All user-facing strings are stored in `src/i18n/en.json`, `src/i18n/hi.json`, and `src/i18n/es.json`.
Property test `tests/i18n.prop.test.ts` enforces identical keys and `{{placeholder}}` parity across all three locales.

Developer review notes:
- `hi.json` requires native-speaker verification of technical terms (`डिपेंडेंसी`, `रजिस्ट्री`, `स्नैपशॉट`, `संकेत हैं, प्रमाण नहीं`).
- OSV/GHSA advisory free text is intentionally kept in English and preceded by `autopsy.originalAdvisory`.
