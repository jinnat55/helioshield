# How Kiro was used in HELIOSHIELD

This is an accurate account. Screenshots of what is described here are in `docs/img/kiro/`.

## Where the code came from
The first version of the engine, scene and UI was written in a separate Claude chat session and committed to this repo. Kiro was then connected to the repo and used for review, hooks, steering, specs and documentation. We say this plainly so judges can weigh the Kiro usage correctly.

## Kiro IDE, CLI, Web, Crew
- IDE: used (Free plan, Sonnet 4.5 model, Autopilot off while reviewing).
- CLI, Web, Crew: not used.

## Spec-driven development
`.kiro/specs/helioshield/` contains requirements, design and tasks. Tasks 1 to 15 are ticked. The spec fixes the three-layer rule (observed, hazard, scenario) and the engine formulas before any UI work. **[CONFIRM: describe the real feature implemented from a spec in Kiro and how it compared with vibe coding.]**

## Steering
`.kiro/steering/` has `architecture.md`, `design-system.md` and `scientific-integrity.md`. The scientific-integrity file is the one that mattered: it forbids invented numbers and requires every figure in the product to trace to DONKI, NOAA scale rules or a labelled assumption. **[CONFIRM: an example where steering visibly changed a Kiro response.]**

## Agent hooks
- `test-on-save`: runs the simulation tests when simulation files are saved. Verified firing in Kiro: the chat shows "Execute hook: Run simulation tests on save", Kiro made 9 tool calls and reported all 13 tests passing (7 unit, 6 property). Its earlier failures were only a missing `node_modules`, fixed by `npm install` (screenshot: `docs/img/kiro/hook-fired-and-panels.png`).
- `no-llm-numbers`: on saving files under `src/briefing/` or `src/panels/Briefing*`, asks the agent to confirm that every number in the briefing comes from the structured engine output. We have not yet seen this one fire in Kiro, so we do not claim it did.
- Format migration: Kiro flagged our two hooks as legacy format and offered a Migrate action. We used it; Kiro wrote the new v1 `.json` files (trigger `PostFileSave`, regex matcher) and left the old `.kiro.hook` files, which we removed so each hook exists once (commit `dc28e19`, committed by the developer in the terminal).

## MCP
`.kiro/settings/mcp.json` registers `helioshield-donki`, a read-only MCP server (`mcp-server/index.mjs`) that serves the cached DONKI extract. The Kiro MCP panel shows it as Connected with 4 tools. From Kiro chat we asked it to run `get_event_ids`; Kiro called the tool and returned the main CME `2024-05-08T05:36:00-CME-001` plus the linked flare, storm, shock, SEP, magnetopause and radio-blackout IDs, which match the cached DONKI extract in the repo (screenshots: `docs/img/kiro/mcp-call-get-event-ids.png`, `mcp-tools-hooks-steering.png`).

## Property-based testing
fast-check property tests cover the engine: results are deterministic, every value stays within 0 and 1, mitigations never change the hazard, adding a mitigation never raises any exposure or any availability, exposure is monotone in hazard, and the scenario ID ignores order and duplicates of mitigations. 6 of the 13 tests are property-based. We have no record of a property test finding a bug, so we do not claim one.

## Custom agents and powers
Not used. We did not create custom agents or Kiro powers.

## Kiro review, and a disagreement we kept
Kiro reviewed the repo and made eight recommendations. We accepted the documentation and changelog work and committed it. Kiro also proposed raising two vulnerability values (grid 0.7, aviation 0.75). We declined: there is no evidence for those numbers, and the project's own rule is not to change assumptions without evidence. Its changelog also claimed rationales that were missing and an invented earlier version; we corrected both (version 0.2.1).
