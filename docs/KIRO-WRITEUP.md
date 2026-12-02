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
- `no-llm-numbers`: on saving files under `src/briefing/` or `src/panels/Briefing*`, asks the agent to confirm that every number in the briefing comes from the structured engine output. **[CONFIRM: verified firing yes/no.]**
- Format migration: Kiro flagged our two hooks as legacy format and offered a Migrate action. We used it; Kiro wrote the new v1 `.json` files (trigger `PostFileSave`, regex matcher) and left the old `.kiro.hook` files, which we removed so each hook exists once (commit `dc28e19`, committed by the developer in the terminal).

## MCP
`.kiro/settings/mcp.json` registers `helioshield-donki`, a read-only MCP server (`mcp-server/index.mjs`) that serves the cached DONKI extract. The Kiro MCP panel shows it as Connected with 4 tools. **[CONFIRM: one tool call actually made from Kiro chat, e.g. get_event_ids.]**

## Property-based testing
fast-check property tests cover the engine: results are deterministic, every value stays within 0 and 1, mitigations never change the hazard, adding a mitigation never raises any exposure or any availability, exposure is monotone in hazard, and the scenario ID ignores order and duplicates of mitigations. 6 of the 13 tests are property-based. **[CONFIRM: any bug a property found.]**

## Custom agents and powers
**[CONFIRM: not used / describe]**

## Kiro review, and a disagreement we kept
Kiro reviewed the repo and made eight recommendations. We accepted the documentation and changelog work and committed it. Kiro also proposed raising two vulnerability values (grid 0.7, aviation 0.75). We declined: there is no evidence for those numbers, and the project's own rule is not to change assumptions without evidence. Its changelog also claimed rationales that were missing and an invented earlier version; we corrected both (version 0.2.1).
