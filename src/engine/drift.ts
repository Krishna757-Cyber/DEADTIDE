import type { DependencyGraph } from './types';

const ATTENUATION = 0.85;

/**
 * Computes reverse reachability (all ancestors in the user's dependency graph)
 * for a given nodeId.
 */
export function blastRadius(graph: DependencyGraph, targetId: string): string[] {
  const parents = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const list = parents.get(edge.to) ?? [];
    list.push(edge.from);
    parents.set(edge.to, list);
  }

  const visited = new Set<string>();
  const queue: string[] = [...(parents.get(targetId) ?? [])];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const p of parents.get(curr) ?? []) {
      if (!visited.has(p)) queue.push(p);
    }
  }

  return Array.from(visited);
}

/**
 * Propagates risk upward along existing dependency edges (child -> parent),
 * attenuated by 0.85 per hop.
 */
export function drift(
  graph: DependencyGraph,
  baseScores: Record<string, number>
): Record<string, number> {
  const parents = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const list = parents.get(edge.to) ?? [];
    list.push(edge.from);
    parents.set(edge.to, list);
  }

  const result: Record<string, number> = {};
  for (const node of graph.nodes) {
    result[node.id] = baseScores[node.id] ?? 0;
  }

  // For each risky node, propagate its attenuated risk to ancestors via shortest hop
  for (const sourceNode of graph.nodes) {
    const sourceScore = baseScores[sourceNode.id] ?? 0;
    if (sourceScore <= 0) continue;

    const minHops = new Map<string, number>();
    const queue: Array<{ id: string; hop: number }> = [];

    for (const p of parents.get(sourceNode.id) ?? []) {
      queue.push({ id: p, hop: 1 });
    }

    while (queue.length > 0) {
      const { id, hop } = queue.shift()!;
      const prev = minHops.get(id);
      if (prev !== undefined && prev <= hop) continue;
      minHops.set(id, hop);
      for (const p of parents.get(id) ?? []) {
        queue.push({ id: p, hop: hop + 1 });
      }
    }

    for (const [ancestorId, hop] of minHops.entries()) {
      const propagated = Math.round(sourceScore * Math.pow(ATTENUATION, hop));
      if (propagated > (result[ancestorId] ?? 0)) {
        result[ancestorId] = Math.min(100, propagated);
      }
    }
  }

  return result;
}
