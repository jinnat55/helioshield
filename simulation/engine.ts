import { hash53 } from './hash';
import { topoOrder } from './graph';
import type { Assumptions, HazardLevels, NodeResult, ScenarioResult, Scale } from './types';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const SCALES: Scale[] = ['G', 'R', 'S'];

export function scenarioIdFor(eventId: string, version: string, mitigations: string[]): string {
  const sorted = [...new Set(mitigations)].sort();
  return 'HS-' + hash53([eventId, version, ...sorted].join('|'));
}

/** Pure, deterministic. Same inputs always give the same output. No clock, no randomness, no I/O. */
export function runScenario(
  a: Assumptions, levels: HazardLevels, eventId: string, activeMitigations: string[],
): ScenarioResult {
  const active = a.mitigations.filter((m) => activeMitigations.includes(m.id));
  const order = topoOrder(a);
  const nodes: Record<string, NodeResult> = {};

  for (const id of order) {
    const def = a.nodes.find((n) => n.id === id)!;
    const why: string[] = [];

    let hazard = 0;
    const parts: string[] = [];
    for (const s of SCALES) {
      const w = def.hazardWeights[s];
      if (w) { hazard += w * (levels[s] / a.levelDivisor); parts.push(`${s}${levels[s]}×${w}`); }
    }
    hazard = clamp01(hazard);
    if (parts.length) why.push(`Hazard ${hazard.toFixed(2)} from NOAA levels ${parts.join(' + ')} (levels from observed records).`);

    const mine = active.filter((m) => m.targets.includes(id));
    const mitigated = 1 - mine.reduce((acc, m) => acc * (1 - m.effect), 1);
    const direct = hazard * def.vulnerability * (1 - mitigated);
    if (def.vulnerability > 0) why.push(`Vulnerability ${def.vulnerability.toFixed(2)} (assumed).`);
    for (const m of mine) why.push(`${m.label}: −${Math.round(m.effect * 100)}% exposure, −${Math.round(m.availabilityCost * 100)}% availability.`);

    let upstream = 0;
    let availLoss = mine.reduce((acc, m) => acc + m.availabilityCost, 0);
    for (const e of a.edges.filter((x) => x.to === id)) {
      const up = nodes[e.from];
      upstream += e.weight * up.exposure;
      availLoss += a.availabilityPropagation * e.weight * (1 - up.availability);
      if (up.exposure > 0.005) why.push(`Depends on ${e.from} (exposure ${up.exposure.toFixed(2)} × weight ${e.weight}): ${e.reason}`);
    }
    nodes[id] = {
      id, hazard, direct, upstream,
      exposure: clamp01(direct + upstream),
      availability: clamp01(1 - availLoss),
      why,
    };
  }
  return {
    scenarioId: scenarioIdFor(eventId, a.version, active.map((m) => m.id)),
    assumptionsVersion: a.version, eventId, mitigations: active.map((m) => m.id).sort(),
    hazardLevels: { ...levels }, order, nodes,
  };
}

export interface Summary { meanExposure: number; meanAvailability: number }
export function summarize(r: ScenarioResult): Summary {
  const v = Object.values(r.nodes);
  return {
    meanExposure: v.reduce((s, n) => s + n.exposure, 0) / v.length,
    meanAvailability: v.reduce((s, n) => s + n.availability, 0) / v.length,
  };
}
