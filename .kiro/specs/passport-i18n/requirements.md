# Requirements: Passport & Multilingual i18n (`passport-i18n`)

## Overview
Evidence-linked action plan booklet (`Passport`) and full EN/HI/ES internationalization (`src/i18n`).

## Acceptance Criteria
1. **Passport Booklet**:
   - Four sections: `Do now`, `Prepare next`, `Avoid`, `Not known`.
   - Paper booklet styling with ink stamps (`Verified`, `Suggested`, `Unknown`); every line links to >= 1 `EvidenceRecord` and opens its evidence drawer.
   - Controls: language switch, large-text mode, print stylesheet, JSON export, `"Save Passport offline"` (IndexedDB snapshot with timestamp).
   - **Property Test 1**: Every Passport line links to >= 1 evidence record.
2. **Internationalization (`en`, `hi`, `es`)**:
   - `i18next` with typed catalog keys; zero hard-coded UI strings.
   - `<html lang>` updates on switch; dates/numbers use `Intl`; `lang="hi"` swaps display/text to `Noto Sans Devanagari` (weight 800, line-height +0.2).
   - Advisory free text stays in English, labelled `"Original advisory (English)"`.
   - **Property Test 5**: `en`, `hi`, and `es` catalogs have identical keys and interpolation placeholders.
   - All strings documented in `src/i18n/REVIEW.md`.
