# Requirements: Landing Page — The Descent (`landing-descent`)

## Overview
600vh scroll-driven 3D underwater story using Lenis + GSAP ScrollTrigger scrubbing a `CatmullRomCurve3` camera path, backed by a bundled real snapshot with its capture date.

## Acceptance Criteria
1. **Core Beats (Build First: 0–4 and 7; Cuttable: 5–6)**:
   - **0 Surface**: black -> light shafts -> `DEADTIDE` wordmark surfaces letter-by-letter (Unbounded 900, 6–9s vertical drift, SVG turbulence off on Low tier / reduced motion); headline, subline, `"Scan my dependencies"`, `"Try a sample project"`, bundled snapshot cluster with capture date.
   - **1 The Dive**: sink through marine snow past pulsing lanterns.
   - **2 The Ghost Net**: hero net drifting between lanterns; hover/tap shows real figure + source label from snapshot.
   - **3 The Drift**: camera follows current from ghost net upward along real edges to lighthouse.
   - **4 The Siren**: seabed necropolis, pulse ring expands, Passport booklet unfolds with 3 stamped lines.
   - **5 Your Language (cuttable)**: live EN/HI/ES switch on sample Passport.
   - **6 Your Water (cuttable)**: theme dock re-lighting Abyss / Daybreak / Custom.
   - **7 Surface Again**: rise to CTA + footer (MIT license, GitHub, data sources, `"Built with Kiro"`, `"Signals, not proof."`).
2. **Performance & Accessibility**:
   - Shell and landing copy render first; 3D chunk lazy-loads with real progress.
   - Initial route JS < 250 KB gzipped; LCP < 2.5 s.
   - Reduced motion / Lite mode: no camera flythroughs or ambient particles; static/crossfade story beats.
   - Mobile: simpler camera path, Medium tier max, tap instead of hover.
   - **Property Test 1 & 4** apply to all displayed snapshot figures.
