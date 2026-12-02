# How Kiro was used in HELIOSHIELD

This is an accurate account. Items marked **[CONFIRM]** are to be completed with what was actually done and seen in Kiro before submission; delete any item that was not done.

## Where the code came from
The first version of the engine, scene and UI was written in a separate Claude chat session and committed to this repo. Kiro was then connected to the repo and used for review, hooks, steering, specs and documentation. We say this plainly so judges can weigh the Kiro usage correctly.

## Kiro IDE, CLI, Web, Crew
- IDE: used (Free plan, Sonnet 4.5 model, Autopilot off while reviewing).
- CLI, Web, Crew: **[CONFIRM: not used / used for ...]**

## Spec-driven development
`.kiro/specs/helioshield/` contains requirements, design and tasks. Tasks 1 to 15 are ticked. The spec fixes the three-layer rule (observed, hazard, scenario) and the engine formulas before any UI work. **[CONFIRM: describe the real feature implemented from a spec in Kiro and how it compared with vibe coding.]**

## Steering
`.kiro/steering/` has `architecture.md`, `design-system.md` and `scientific-integrity.md`. The scientific-integrity file is the one that mattered: it forbids invented numbers and requires every figure in the product to trace to DONKI, NOAA scale rules or a labelled assumption. **[CONFIRM: an example where steering visibly changed a Kiro response.]**

## Agent hooks
- `test-on-save`: runs the simulation tests when simulation files are saved. Verified firing in Kiro ("Execute hook: Run simulation tests on save"), 13 of 13 tests passed.
- `no-llm-numbers`: on edits under `src/briefing/**`, asks the agent to confirm that no number in the briefing comes from anywhere except the engine. **[CONFIRM: verified firing yes/no.]**

## MCP
`.kiro/settings/mcp.json` registers `helioshield-donki`, a read-only MCP server (`mcp-server/index.mjs`) that serves the cached DONKI extract. **[CONFIRM: shown connected in the Kiro MCP panel and one tool call used during review.]**

## Property-based testing
fast-check property tests cover the engine: results are deterministic, every value stays within 0 and 1, mitigations never change the hazard, adding a mitigation never raises any exposure or any availability, exposure is monotone in hazard, and the scenario ID ignores order and duplicates of mitigations. 6 of the 13 tests are property-based. **[CONFIRM: any bug a property found.]**

## Custom agents and powers
**[CONFIRM: not used / describe]**

## Kiro review, and a disagreement we kept
Kiro reviewed the repo and made eight recommendations. We accepted the documentation and changelog work and committed it. Kiro also proposed raising two vulnerability values (grid 0.7, aviation 0.75). We declined: there is no evidence for those numbers, and the project's own rule is not to change assumptions without evidence. Its changelog also claimed rationales that were missing and an invented earlier version; we corrected both (version 0.2.1).
