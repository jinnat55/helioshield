import { summarize, type ScenarioResult } from '../../simulation';

export interface Fact { key: string; value: number; source: string }
export interface Briefing { text: string; facts: Fact[] }

const pct = (x: number) => Math.round(x * 100);

/** Deterministic briefing. Every number in the text comes from a Fact built from engine output. */
export function buildBriefing(base: ScenarioResult, prot: ScenarioResult, labels: Record<string, string>): Briefing {
  const facts: Fact[] = [];
  const f = (key: string, value: number, source: string) => { facts.push({ key, value, source }); return String(value); };
  const sb = summarize(base), sp = summarize(prot);
  const L = base.hazardLevels;
  const lines: string[] = [];
  lines.push(`Hazard (observed, unchanged by any decision): G${f('hazard.G', L.G, 'DONKI GST max Kp → NOAA G')}, R${f('hazard.R', L.R, 'DONKI FLR largest class → NOAA R')}, S${f('hazard.S', L.S, 'NOAA S1 lower bound')}.`);
  lines.push(`Without intervention, mean simulated exposure is ${f('base.exposure', pct(sb.meanExposure), base.scenarioId)} of 100.`);
  if (prot.mitigations.length === 0) {
    lines.push('No mitigation is active. Choose a response to see its benefit and its cost.');
  } else {
    const names = prot.mitigations.map((m) => labels[m] ?? m).join(', ');
    lines.push(`With ${names}, mean exposure falls to ${f('prot.exposure', pct(sp.meanExposure), prot.scenarioId)} of 100, while mean service availability falls from ${f('base.avail', pct(sb.meanAvailability), base.scenarioId)} to ${f('prot.avail', pct(sp.meanAvailability), prot.scenarioId)} of 100.`);
    const worst = Object.values(base.nodes).sort((a, b) => b.exposure - a.exposure)[0];
    const after = prot.nodes[worst.id];
    lines.push(`The most exposed node is ${labels[worst.id] ?? worst.id}: ${f('worst.base', pct(worst.exposure), base.scenarioId)} before, ${f('worst.prot', pct(after.exposure), prot.scenarioId)} after.`);
  }
  lines.push('These are illustrative scenario values from HELIOSHIELD\'s own model, not a forecast and not observed failures.');
  return { text: lines.join(' '), facts };
}

/** Returns numbers in the text that are not backed by a fact (should be empty). */
export function unbackedNumbers(b: Briefing): string[] {
  const allowed = new Set(b.facts.map((x) => String(x.value)));
  allowed.add('100'); // scale maximum
  const found = b.text.match(/\d+/g) ?? [];
  return found.filter((n) => !allowed.has(n));
}
