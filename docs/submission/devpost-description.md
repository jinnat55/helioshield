# HELIOSHIELD — Devpost project description (draft)

Category: Frankenstein. Live demo: https://jinnat55.github.io/helioshield/ · Code: https://github.com/jinnat55/helioshield (MIT)

Items marked [CONFIRM] must be checked against what actually happened in Kiro before submitting. Delete this line and the markers when done.

## Tagline
The storm is real. The consequences are scenarios.

## Inspiration
In May 2024 the strongest geomagnetic storm in two decades hit Earth. Most space-weather tools stop at the hazard: a G5 storm, an X-class flare. The people who have to act, such as grid operators, farmers using GPS guidance and satellite operators, need to know what each protective choice buys them and what it costs. Public dashboards also tend to blur what was measured with what was guessed. We wanted a tool that never does that.

## What it does
HELIOSHIELD replays the May 2024 Gannon storm from NASA DONKI records and runs it through a transparent dependency graph of infrastructure (satellites, GNSS, HF radio, power grid) and the services that depend on them (aviation, precision agriculture, emergency communications, telecom and timing).

- Three layers, never mixed: **Observed** (DONKI events with their IDs), **Hazard** (NOAA G/R/S levels derived from them), **Scenario** (our own deterministic model, labelled illustrative).
- **Decision Split**: baseline versus protected, side by side. Mitigations never change the hazard, only the consequences, and each one has an availability cost, so there is no free "protect everything" button.
- **Evidence Trace**: click any node to see why it has its number and which assumption produced it.
- **Evidence-bound briefing**: a deterministic template that can only quote numbers the engine produced. There is no language model in the product.
- **Reality check**: a panel that compares what the model says with what was reported to have happened in May 2024, and says plainly where the data is missing or the model may be off.
- A reproducible **scenario ID** for every combination of event, assumptions version and chosen mitigations.

## Why Frankenstein
Four things that were never meant to go together are stitched into one body: a government event database (NASA DONKI), an official hazard scale (NOAA SWPC), a hand-built dependency-graph engine, and a real-time 3D scene, with an MCP server that lets an AI IDE query the same cached records. The seams are visible on purpose: each layer is labelled, and none can overwrite another.

## How we built it
React 18, TypeScript, Vite and Three.js for the interface; a pure TypeScript simulation engine with versioned assumptions; Vitest and fast-check for tests (13 tests, 6 property-based); axe-core for accessibility checks (0 violations in our run); a read-only MCP server (MCP SDK and zod); GitHub Pages for hosting. There is no backend.

### How we used Kiro
See docs/KIRO-WRITEUP.md for the precise account. Summary of what is in the repository under `.kiro/`:
- Spec-driven development: requirements, design and tasks for the project. [CONFIRM: add the second spec for the Dst feature once Kiro has produced it.]
- Steering files: architecture, design-system, scientific-integrity. [CONFIRM: one concrete example of steering changing Kiro's output.]
- Agent hooks (v1 format): one that checks briefing code against the scientific-integrity rules on save, one that runs the simulation tests on save. [CONFIRM: that each fired at least once.]
- MCP: the `helioshield-donki` server registered in Kiro, connected with 4 tools. [CONFIRM: one real tool call made from Kiro chat.]
- Property-based tests for the engine. [CONFIRM: whether Kiro helped write them and whether any found a bug.]
We did not use Kiro CLI, Crew, custom agents or powers, and we say so in the write-up.

## Challenges
- Keeping the three layers honest. We found at least one overstated claim in our own early drafts and removed it. The NOAA S level, for example, is shown as "S1+" because NOAA's confirmed record gives S1 and higher peaks were only reported by sources we could not verify.
- Making a 3D scene that is beautiful without implying data we do not have. The Sun texture, the magnetosphere shell and the aurora shapes are schematic; only the aurora's latitude and brightness follow the observed G level.

## Accomplishments we are proud of
- Every number in the briefing is traceable to the engine, and a test enforces it.
- The Reality check panel: it lists where the model agrees with reports, where it may be wrong (for example, satellite exposure may be too low) and what it cannot check.

## What we learned
Showing the limits of a model builds more trust than hiding them, and a tool for decisions should make the cost of each decision as visible as its benefit.

## What is next
Add more historical storms, validate the assumptions with domain experts, and compare the CME arrival predictions from the NASA CCMC Scoreboard with the observed arrival.

## Built with
React, TypeScript, Vite, Three.js, Vitest, fast-check, axe-core, Model Context Protocol (SDK), zod, NASA CCMC DONKI, NOAA SWPC scales, GitHub Pages, Kiro.

## Disclaimer
Independent experimental simulation. Not a forecast and not an operational tool. Not affiliated with or endorsed by NASA or NOAA.
