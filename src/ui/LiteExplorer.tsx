import { useScanStore } from '../data/scanStore';
import { stateCssColor } from './StateGlyph';

export function LiteExplorer() {
  const { analysis, selectedNodeId, selectNode, searchQuery } = useScanStore();
  const q = searchQuery.trim().toLowerCase();

  const posMap = new Map(analysis.layoutNodes.map((n) => [n.id, n]));
  const project = (x: number, y: number, z: number) => ({
    cx: 450 + x * 22 + z * 5,
    cy: 55 - y * 21
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        padding: '4.5rem 1rem 5.5rem 4.5rem',
        pointerEvents: 'auto'
      }}
    >
      <svg
        viewBox="0 0 900 520"
        role="img"
        aria-label={`2D dependency graph with ${analysis.graph.nodes.length} packages`}
        style={{ width: '100%', height: '100%', maxHeight: '78vh' }}
      >
        {analysis.graph.edges.map((e) => {
          const a = posMap.get(e.from);
          const b = posMap.get(e.to);
          if (!a || !b) return null;
          const p1 = project(a.x, a.y, a.z);
          const p2 = project(b.x, b.y, b.z);
          return (
            <line
              key={`${e.from}->${e.to}`}
              x1={p1.cx}
              y1={p1.cy}
              x2={p2.cx}
              y2={p2.cy}
              stroke="var(--ink-muted)"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
          );
        })}

        {analysis.findings.map((f) => {
          const pos = posMap.get(f.node.id);
          if (!pos) return null;
          const { cx, cy } = project(pos.x, pos.y, pos.z);
          const match = !q || f.node.name.toLowerCase().includes(q);
          const isSelected = selectedNodeId === f.node.id;
          const color = stateCssColor(f.classification.primaryState);
          return (
            <g
              key={f.node.id}
              transform={`translate(${cx}, ${cy})`}
              style={{ cursor: 'pointer', opacity: match ? 1 : 0.25 }}
              tabIndex={0}
              role="button"
              aria-label={`${f.node.name} ${f.classification.primaryState}`}
              onClick={() => selectNode(f.node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') selectNode(f.node.id);
              }}
            >
              <circle
                r={f.node.isRoot ? 15 : isSelected ? 13 : 9}
                fill={color}
                fillOpacity={f.node.isRoot ? 0.9 : 0.35}
                stroke={color}
                strokeWidth={isSelected ? 3 : 2}
              />
              <text
                y={22}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="11"
                fontFamily="var(--font-mono)"
              >
                {f.node.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
