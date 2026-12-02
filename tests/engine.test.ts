import { describe, expect, it } from 'vitest';
import { assumptions, runScenario, validateAssumptions, topoOrder, kpToG, flareToR, pfuToS, scenarioIdFor } from '../simulation';
import { hazardLevels, transitHours } from '../src/data/observed';
import { buildBriefing, unbackedNumbers } from '../src/briefing/briefing';

const EVENT = '2024-05-08T05:36:00-CME-001';
const labels = Object.fromEntries([...assumptions.nodes, ...assumptions.mitigations].map((x) => [x.id, x.label]));

describe('assumptions', () => {
  it('are valid and acyclic', () => {
    expect(validateAssumptions(assumptions)).toEqual([]);
    expect(topoOrder(assumptions)).toHaveLength(assumptions.nodes.length);
  });
});

describe('hazard mapping from observed records', () => {
  it('maps the May 2024 event to G5 / R3 / S1', () => {
    expect(hazardLevels).toEqual({ G: 5, R: 3, S: 1 });
  });
  it('maps NOAA thresholds', () => {
    expect(kpToG(9)).toBe(5); expect(kpToG(8.67)).toBe(4); expect(kpToG(4)).toBe(0);
    expect(flareToR('X5.8')).toBe(3); expect(flareToR('X10')).toBe(4); expect(flareToR('M1.0')).toBe(1);
    expect(pfuToS(10)).toBe(1); expect(pfuToS(1000)).toBe(3);
  });
  it('computes CME transit from event IDs', () => { expect(transitHours()).toBe(59); });
});

describe('scenario engine', () => {
  it('baseline is deterministic and has a stable scenario id', () => {
    const a = runScenario(assumptions, hazardLevels, EVENT, []);
    const b = runScenario(assumptions, hazardLevels, EVENT, []);
    expect(a).toEqual(b);
    expect(a.scenarioId).toBe(scenarioIdFor(EVENT, assumptions.version, []));
  });
  it('mitigation leaves hazard unchanged, lowers target exposure, and costs availability', () => {
    const base = runScenario(assumptions, hazardLevels, EVENT, []);
    for (const m of assumptions.mitigations) {
      const p = runScenario(assumptions, hazardLevels, EVENT, [m.id]);
      expect(p.hazardLevels).toEqual(base.hazardLevels);
      for (const t of m.targets) {
        expect(p.nodes[t].hazard).toBe(base.nodes[t].hazard);
        expect(p.nodes[t].exposure).toBeLessThan(base.nodes[t].exposure);
        expect(p.nodes[t].availability).toBeLessThan(base.nodes[t].availability);
      }
    }
  });
  it('briefing numbers all come from engine facts', () => {
    const base = runScenario(assumptions, hazardLevels, EVENT, []);
    const prot = runScenario(assumptions, hazardLevels, EVENT, ['safe_mode', 'grid_gic', 'gnss_backup']);
    const b = buildBriefing(base, prot, labels);
    expect(unbackedNumbers(b)).toEqual([]);
  });
});
