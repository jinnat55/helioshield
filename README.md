# HELIOSHIELD

**The storm is real. The consequences are scenarios.**

An interactive decision consequence lab built for Kiroween 2026 (Frankenstein). It replays one real historical solar storm (May 2024 Gannon, NASA DONKI), propagates it through a transparent infrastructure dependency graph, and shows how mitigation choices change residual exposure and service availability, each with a trade-off.

> Independent experimental simulation. Not a forecast. Not affiliated with or endorsed by NASA or NOAA. Simulated consequences are illustrative, not observed failures.

## Three layers, never mixed
1. Observed: NASA CCMC DONKI event records (cached, with event IDs and fetch time).
2. Hazard: NOAA SWPC G, R and S scale levels.
3. Scenario: HELIOSHIELD's own deterministic model (`simulation/assumptions.json`).

## Stitched parts
DONKI data + MCP tools | pure-TypeScript graph engine | Three.js scene | evidence-bound briefing.

## Run
```
npm install
npm run dev
npm test
npm run build
```
`data/gannon-2024-05.json` is a verified extract of the DONKI records. `node scripts/fetch-donki.mjs` (optional) downloads the full raw records.

## Limits
The impact values are illustrative indices from the assumptions in `simulation/assumptions.json`, not NASA or NOAA values. See the in-app "What this model cannot tell you" panel.

## Built with Kiro
See `.kiro/`: specs (requirements, design, tasks), steering, hooks and the MCP config for `mcp-server/`.

## Data and attribution
Event data: NASA CCMC DONKI. Scale descriptions: NOAA Space Weather Prediction Center. AI briefing is HELIOSHIELD's own generated text.

License: MIT
