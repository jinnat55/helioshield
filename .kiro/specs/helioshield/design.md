# Design

## Architecture (four stitched parts)
1. Data: `data/donki-gannon-2024-05.json` (cached, `fetchedAt`, `sourceUrl`) + `mcp-server/` read-only tools for Kiro.
2. Engine: `simulation/` pure TypeScript. No DOM, no Three, no fetch.
3. Scene: `src/scene/` Three.js, procedural Sun/Earth/CME particles/nodes, driven only by engine state.
4. Briefing: structured JSON -> cached text with citations -> deterministic template fallback.

## Types (never merged)
```ts
type ObservedEvent = { cmeId: string; startTime: string; speedKmS: number|null; linkedIds: string[]; gstId?: string; fetchedAt: string; sourceUrl: string }
type HazardLevel = { scale: 'G'|'R'|'S'; level: 0|1|2|3|4|5; noaaRef: string }
type Node = { id: string; domain: 'satellites'|'gnss'|'hf'|'grid'|'service'; hazardScale: 'G'|'R'|'S'|null; vulnerability: number }
type Edge = { from: string; to: string; weight: number }       // DAG
type Mitigation = { id: string; targets: string[]; effect: number; availabilityCost: number; note: string }
type ScenarioResult = { scenarioId: string; nodes: Record<string,{ exposure:number; availability:number; why:string[] }> }
```

## Engine
Topological order over the DAG. exposure_i = clamp01(H_i*V_i*(1-m_i) + sum_j(w_ji*exposure_j)*(1-m_dep_i)). availability_i = 1 - sum of costs of active mitigations touching i. Hazard map: level/5. All constants live in `simulation/assumptions.json` with a `version`. scenarioId = hash(eventId + assumptions.version + sorted mitigation ids).

## Properties (fast-check)
determinism; all outputs in [0,1]; hazard unchanged by mitigation; mitigation never raises its target node's exposure and always lowers availability; graph acyclic; exposure monotonic non-decreasing in hazard; no node references a missing node.

## UI
Hero: full-bleed scene, edge panels, Decision Split drawer, Evidence Trace drawer, Limits modal, provenance footer. Dark navy, one cyan accent, amber/red only for impact. Reduced-motion path with static states.

## Fallbacks
No WebGL -> 2.5D canvas. No LLM -> template briefing. No network -> cached data (always the default).
