# HELIOSHIELD

**The storm is real. The consequences are scenarios.**

Live demo: https://jinnat55.github.io/helioshield/ · Kiroween 2026, category Frankenstein · License: MIT

![Overview](docs/img/overview.png)

HELIOSHIELD is an interactive decision consequence lab. It replays one real historical solar storm (the May 2024 Gannon storm, from NASA DONKI records), pushes it through a transparent infrastructure dependency graph, and shows how each mitigation choice changes residual exposure and service availability. Every mitigation has a cost, so there is no free "protect everything" button.

> Independent experimental simulation. Not a forecast and not an operational tool. Not affiliated with or endorsed by NASA or NOAA. Simulated consequences are illustrative, not observed failures.

## Why it is built this way
Space-weather tools show the hazard. Decision makers have to choose what to protect, and every choice costs something. HELIOSHIELD keeps three layers strictly apart so nobody mistakes a model for a measurement:

1. **Observed**: NASA CCMC DONKI event records, with event IDs (CME, flare, shock, storm, particle event).
2. **Hazard**: NOAA SWPC G, R and S scale levels derived from those records (G5, R3, S1 or higher).
3. **Scenario**: HELIOSHIELD's own deterministic dependency-graph model, labelled "illustrative, not NASA or NOAA validated". Mitigations never change the hazard, only the consequences.

![Decision Split](docs/img/decision-split.png)

## Features
- 3D scene (Three.js): textured Sun, CME shock front, Earth with magnetosphere shell and aurora curtains, CME transit and impact replay, plus a real event timeline you can jump through (each entry carries its DONKI ID).
- Dependency graph of four infrastructure nodes (satellites, GNSS, HF radio, power grid) and four dependent services, with per-node exposure and availability.
- Decision Split: baseline versus protected, side by side, with a reproducible scenario ID (`HS-` plus a hash of event, assumptions version and chosen mitigations).
- Evidence Trace: why a node has its number, with the assumption and its rationale.
- Evidence-bound briefing: a deterministic template that may only quote numbers the engine produced. There is no language model inside the product.
- Read-only MCP server (`mcp-server/`) exposing the DONKI extract as tools.
- Responsive layout, keyboard operable, reduced-motion respected, zero axe-core violations in our run.

![Event timeline](docs/img/timeline.png)

## Architecture
```
data/gannon-2024-05.json   verified DONKI extract (IDs + fetch notes)
        |
simulation/                pure TypeScript engine + assumptions.json (versioned)
        |  exposure = clamp(hazard*vuln*(1-mitigated) + sum(w*upstream))
        |  availability = clamp(1 - mitigation costs - 0.5*sum(w*(1-upstream availability)))
src/briefing/              evidence-bound briefing (numbers come only from the engine)
src/scene, src/panels      Three.js scene and React panels
mcp-server/                read-only MCP server (helioshield-donki)
.kiro/                     specs, steering, hooks, MCP config
```
Tests: Vitest with fast-check property tests (13 tests, 6 property-based).

## Run
```
npm install
npm run dev
npm test
npm run build
```
`node scripts/fetch-donki.mjs` (optional) downloads the full raw DONKI records.

## Honest limits
- Impact values are illustrative indices from `simulation/assumptions.json` (see `rationale` fields), not NASA or NOAA values. We changed no number without evidence.
- NOAA reported an S1 radiation event from 13:35 UTC on 10 May 2024. A higher peak level is reported by other sources but was not confirmed from NOAA data, so S1 is shown as a lower bound.
- The replay maps launch to shock arrival linearly; events after the shock are listed but not placed on the scrubber.
- The Sun texture, magnetosphere shell and aurora shapes are schematic graphics, not imagery or measurements. Only the aurora's latitude and brightness follow the observed G level.
- It replays one storm. It does not forecast.

## Built with Kiro
The `.kiro/` directory holds the specs (requirements, design, tasks), three steering files, two agent hooks and the MCP configuration. A precise account of what Kiro did and did not do is in [`docs/KIRO-WRITEUP.md`](docs/KIRO-WRITEUP.md).

## Data and attribution
Event data: NASA CCMC DONKI. Scale descriptions: NOAA Space Weather Prediction Center. Fonts: Inter and JetBrains Mono (SIL OFL), bundled.
