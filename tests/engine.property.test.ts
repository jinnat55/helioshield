import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { assumptions, runScenario, scenarioIdFor } from '../simulation';

const ids = assumptions.mitigations.map((m) => m.id);
const levels = fc.record({ G: fc.integer({ min: 0, max: 5 }), R: fc.integer({ min: 0, max: 5 }), S: fc.integer({ min: 0, max: 5 }) });
const subset = fc.subarray(ids);
const EVENT = 'E';

describe('property: invariants', () => {
  it('is deterministic', () => {
    fc.assert(fc.property(levels, subset, (l, s) => {
      expect(runScenario(assumptions, l, EVENT, s)).toEqual(runScenario(assumptions, l, EVENT, s));
    }));
  });
  it('keeps every value in [0,1]', () => {
    fc.assert(fc.property(levels, subset, (l, s) => {
      for (const n of Object.values(runScenario(assumptions, l, EVENT, s).nodes)) {
        expect(n.exposure).toBeGreaterThanOrEqual(0); expect(n.exposure).toBeLessThanOrEqual(1);
        expect(n.availability).toBeGreaterThanOrEqual(0); expect(n.availability).toBeLessThanOrEqual(1);
      }
    }));
  });
  it('mitigation never changes hazard levels or per-node hazard', () => {
    fc.assert(fc.property(levels, subset, (l, s) => {
      const a = runScenario(assumptions, l, EVENT, []), b = runScenario(assumptions, l, EVENT, s);
      expect(b.hazardLevels).toEqual(a.hazardLevels);
      for (const id of a.order) expect(b.nodes[id].hazard).toBe(a.nodes[id].hazard);
    }));
  });
  it('adding a mitigation never raises any exposure and never raises any availability', () => {
    fc.assert(fc.property(levels, subset, fc.constantFrom(...ids), (l, s, extra) => {
      const a = runScenario(assumptions, l, EVENT, s), b = runScenario(assumptions, l, EVENT, [...s, extra]);
      for (const id of a.order) {
        expect(b.nodes[id].exposure).toBeLessThanOrEqual(a.nodes[id].exposure + 1e-12);
        expect(b.nodes[id].availability).toBeLessThanOrEqual(a.nodes[id].availability + 1e-12);
      }
    }));
  });
  it('exposure is monotone in hazard', () => {
    fc.assert(fc.property(levels, levels, subset, (x, y, s) => {
      const hi = { G: Math.max(x.G, y.G), R: Math.max(x.R, y.R), S: Math.max(x.S, y.S) };
      const a = runScenario(assumptions, x, EVENT, s), b = runScenario(assumptions, hi, EVENT, s);
      for (const id of a.order) expect(b.nodes[id].exposure).toBeGreaterThanOrEqual(a.nodes[id].exposure - 1e-12);
    }));
  });
  it('scenario id ignores order and duplicates', () => {
    fc.assert(fc.property(subset, (s) => {
      expect(scenarioIdFor(EVENT, 'v', s)).toBe(scenarioIdFor(EVENT, 'v', [...s].reverse().concat(s)));
    }));
  });
});
