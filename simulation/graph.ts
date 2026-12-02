import type { Assumptions } from './types';

/** Returns node ids in topological order. Throws on a cycle or an unknown node. */
export function topoOrder(a: Assumptions): string[] {
  const ids = new Set(a.nodes.map((n) => n.id));
  const indeg = new Map<string, number>(a.nodes.map((n) => [n.id, 0]));
  for (const e of a.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) throw new Error(`edge references unknown node: ${e.from}->${e.to}`);
    indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1);
  }
  const queue = a.nodes.map((n) => n.id).filter((id) => indeg.get(id) === 0);
  const out: string[] = [];
  while (queue.length) {
    const id = queue.shift() as string;
    out.push(id);
    for (const e of a.edges) {
      if (e.from !== id) continue;
      const d = (indeg.get(e.to) ?? 0) - 1;
      indeg.set(e.to, d);
      if (d === 0) queue.push(e.to);
    }
  }
  if (out.length !== a.nodes.length) throw new Error('dependency graph has a cycle');
  return out;
}

export function validateAssumptions(a: Assumptions): string[] {
  const problems: string[] = [];
  const ids = new Set(a.nodes.map((n) => n.id));
  const in01 = (x: number) => x >= 0 && x <= 1;
  for (const n of a.nodes) if (!in01(n.vulnerability)) problems.push(`vulnerability out of range: ${n.id}`);
  for (const e of a.edges) if (!in01(e.weight)) problems.push(`edge weight out of range: ${e.from}->${e.to}`);
  for (const m of a.mitigations) {
    if (!in01(m.effect)) problems.push(`effect out of range: ${m.id}`);
    if (!(m.availabilityCost > 0 && m.availabilityCost <= 1)) problems.push(`availability cost must be > 0: ${m.id}`);
    for (const t of m.targets) if (!ids.has(t)) problems.push(`mitigation ${m.id} targets unknown node ${t}`);
  }
  try { topoOrder(a); } catch (e) { problems.push((e as Error).message); }
  return problems;
}
