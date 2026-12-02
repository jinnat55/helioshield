export type Scale = 'G' | 'R' | 'S';
export type Domain = 'satellites' | 'gnss' | 'hf' | 'grid' | 'service';

/** NOAA-style levels 0..5 for each scale. Hazard is never changed by a mitigation. */
export interface HazardLevels { G: number; R: number; S: number }

export interface NodeDef {
  id: string; label: string; domain: Domain;
  hazardWeights: Partial<Record<Scale, number>>;
  vulnerability: number;
}
export interface EdgeDef { from: string; to: string; weight: number; reason: string }
export interface MitigationDef {
  id: string; label: string; targets: string[];
  effect: number; availabilityCost: number; note: string;
}
export interface Assumptions {
  version: string; note: string; levelDivisor: number; availabilityPropagation: number;
  nodes: NodeDef[]; edges: EdgeDef[]; mitigations: MitigationDef[];
}
export interface NodeResult {
  id: string; hazard: number; direct: number; upstream: number;
  exposure: number; availability: number; why: string[];
}
export interface ScenarioResult {
  scenarioId: string; assumptionsVersion: string; eventId: string;
  mitigations: string[]; hazardLevels: HazardLevels;
  order: string[]; nodes: Record<string, NodeResult>;
}
