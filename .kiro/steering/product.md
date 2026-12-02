# DEADTIDE Product Steering

## Mission
Build DEADTIDE, a public website that turns a project's dependency tree into a 3D underwater world, finds abandoned and risky packages ("ghost nets"), shows how their risk flows to the app, and writes an evidence-linked, multilingual, accessible action plan (the Passport).

## Non-Negotiable Rules
1. **Real data only.** Every number, state, and instruction comes from a live API response or a bundled snapshot that shows its capture date. Missing evidence is shown as "Unknown", never guessed.
2. **No verdict without evidence.** Every state badge, score, and Passport line links to at least one evidence record: `{ id, source, url, field, value, fetchedAt, snapshot }`.
3. **No runtime LLM.** All user-facing text comes from i18n catalogs and deterministic templates.
4. **Signals, not accusations.** "Possessed" means takeover warning signs. Copy says these are signals, not proof, and never calls a maintainer suspicious.
5. **Accessible first.** WCAG 2.2 AA. Every 3D view has an equivalent list view. Reduced motion is respected.
6. **Finish beats spectacle.** If 3D slips, ship the 2D Lite mode of the same flow.

## Product Flow & Vocabulary
Use these exact words in code and UI:
**Scan -> Dive -> Autopsy -> Drift -> Siren -> Resurrect**

### Package States
- **Alive**: released within 18 months, no flags.
- **Fading**: last release 18 to 36 months ago.
- **Ghost net**: no release for 36+ months, or deprecated or archived by the registry.
- **Haunted**: the resolved version has known vulnerabilities (OSV/GHSA).
- **Possessed**: takeover warning signs: dormant 24+ months then a sudden release, publisher changed, single maintainer (full on npm, partial on PyPI).
- **Unknown**: not enough evidence.

### Primary State Hierarchy
A package's primary state is its highest-severity state:
`Haunted` > `Possessed` > `Ghost net` > `Fading` > `Alive`
Other active states show as secondary badges. `Unknown` is always shown separately.

### Core Concepts
- **Drift**: a package's risk flowing along real dependency edges to your app.
- **Siren**: the moment the Passport is generated.
- **Passport**: the action plan with four sections: `Do now`, `Prepare next`, `Avoid`, `Not known`.

## Scope
- **Ship**: npm (`package.json`, optional lockfile) and PyPI (`requirements.txt`); paste or upload; three bundled sample projects; 3D Explorer with a List lens; Autopsy; Drift; Passport in EN/HI/ES; Abyss, Daybreak, and Custom themes; 3D landing page (The Descent); offline snapshot; Vercel deploy.
- **Cut**: runtime LLM, ocean or AIS data, sign language, GitHub URL scanning, other ecosystems, accounts, server database, sound.
