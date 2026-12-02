# Design: Landing Page — The Descent (`landing-descent`)

## Architecture
- `src/routes/Landing.tsx`: pinned DOM copy layers with depth-dissolve (opacity + up to 3px blur), Lenis + GSAP ScrollTrigger timeline, wordmark SVG turbulence filter (disabled on Low/reduced-motion).
- `src/world/LandingScene.tsx`: `CatmullRomCurve3` camera rig driven by scroll progress, hero ghost net, lighthouse buoy, sample snapshot lantern cluster, seabed necropolis, siren pulse ring.
