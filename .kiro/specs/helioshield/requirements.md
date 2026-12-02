# Requirements (EARS)

Glossary: Observed = recorded by NASA DONKI. Hazard = NOAA G/R/S scale level. Scenario = HELIOSHIELD illustrative model output.

1. WHEN the app loads, THE SYSTEM SHALL display the cached May 2024 event with event IDs, CME speed, start time and linked event IDs, and label it "historical replay, not a forecast".
2. THE SYSTEM SHALL keep Observed, Hazard and Scenario data in separate types and separate UI regions.
3. WHEN the CME reaches Earth in the replay, THE SYSTEM SHALL compute the exposure of every node in the dependency graph from hazard, vulnerability, mitigation and upstream exposure.
4. THE SYSTEM SHALL compute exposure by pure functions with no randomness and no network calls; WHEN given identical inputs, THE SYSTEM SHALL return identical outputs and an identical scenario ID.
5. WHEN the user activates a mitigation, THE SYSTEM SHALL leave all hazard values unchanged and SHALL change only residual exposure and service availability.
6. THE SYSTEM SHALL assign every mitigation a non-zero availability cost and display it next to the benefit.
7. THE SYSTEM SHALL offer at least three mitigations: satellite safe-mode, GNSS backup, grid GIC protection (plus HF fallback).
8. WHEN the user clicks any displayed number, THE SYSTEM SHALL open an Evidence Trace showing source event ID, source field, NOAA reference, model assumption and scenario result.
9. THE SYSTEM SHALL colour-code each value as observed, NOAA-derived or assumed.
10. THE SYSTEM SHALL show "Simulated impact, not a forecast" on every domain panel and in the briefing.
11. THE SYSTEM SHALL generate the briefing only from the engine's structured output; IF the AI service is unavailable, THEN THE SYSTEM SHALL show a deterministic template briefing.
12. THE SYSTEM SHALL NOT allow the LLM to introduce any number that is not present in the structured output.
13. WHEN two scenarios are compared, THE SYSTEM SHALL show baseline and protected side by side with the unchanged hazard indicator below.
14. THE SYSTEM SHALL encode the active mitigation set in the URL hash and restore it on load.
15. THE SYSTEM SHALL provide a Limits panel stating what the model cannot tell the user.
16. THE SYSTEM SHALL display attribution to NASA CCMC DONKI and NOAA SWPC and SHALL state it is not affiliated with or endorsed by NASA or NOAA.
17. THE SYSTEM SHALL be keyboard operable, meet WCAG AA contrast and respect prefers-reduced-motion.
18. THE SYSTEM SHALL run with no login and be deployed at a public URL.
