---
inclusion: always
---
# Design system: Space Weather Operations Theatre

- Background deep midnight navy (#050B18 to #0A1428). Text #E8EEF8. Normal/safe accent cyan #3DD6F5. Impact scale amber #FFB020, orange #FF7A1A, red #FF3B3B. Provenance: observed = cyan, NOAA-derived = violet #A78BFA, assumed = grey-amber #C9A66B.
- Type: Inter (UI) and JetBrains Mono (numbers, IDs). Large numbers, generous spacing, 8 px grid.
- One accent colour. Glow restrained. No purple gradients, no emoji icons, no lorem ipsum.
- Scene: emissive Sun with corona, particle CME with curved path, textured Earth with atmosphere rim, thin dependency lines, procedural geometry only.
- Motion: max three purposeful motions (CME travel, node state change, Decision Split reveal), under 300 ms where possible; every motion has an ARIA live equivalent; honour prefers-reduced-motion.
- Accessibility: WCAG AA, visible focus, keyboard operable, targets >= 44 px.
- Every panel shows "Simulated impact, not a forecast".
