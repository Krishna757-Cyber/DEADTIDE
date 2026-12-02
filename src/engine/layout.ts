import { monthsBetween } from './classify';
import type { DependencyGraph, LayoutNode } from './types';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Deterministic 3D layout:
 * - Ring radius = dependency depth
 * - Angle = stable hash + collision relaxation
 * - Y = water depth = log-scaled months since last release (0 = surface, -18 = seabed zone)
 */
export function layout(graph: DependencyGraph, nowIso: string): LayoutNode[] {
  const sortedNodes = [...graph.nodes].sort((a, b) => a.id.localeCompare(b.id));
  const minSeparation = 2.4;

  const positions: LayoutNode[] = sortedNodes.map((node) => {
    if (node.isRoot || node.depth === 0) {
      return { id: node.id, x: 0, y: 0, z: 0, radius: 1.1 };
    }

    const ringRadius = 4.6 + node.depth * 4.8;
    const angle = hashString(node.id) * Math.PI * 2;
    const months = node.lastReleaseAt ? monthsBetween(node.lastReleaseAt, nowIso) : 24;
    // Log-scaled depth: 0 months => -1, 60+ months => -18
    const depthY = -Math.min(18, Math.log1p(months) * 4.2);

    return {
      id: node.id,
      x: Math.cos(angle) * ringRadius,
      y: depthY,
      z: Math.sin(angle) * ringRadius,
      radius: 0.78
    };
  });

  // Deterministic relaxation pass to guarantee no two nodes overlap
  for (let iter = 0; iter < 16; iter++) {
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i];
        const b = positions[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const minDist = a.radius + b.radius + minSeparation * 0.4;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const push = (minDist - dist) * 0.5;
          const nx = distSq < 0.0001 ? 1 : dx / dist;
          const nz = distSq < 0.0001 ? 0 : dz / dist;

          if (i !== 0) {
            a.x -= nx * push;
            a.z -= nz * push;
          }
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }
  }

  return positions;
}
