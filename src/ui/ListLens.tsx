import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useScanStore } from '../data/scanStore';
import { StateBadge } from './StateGlyph';

type SortKey = 'name' | 'risk' | 'drift' | 'depth';

export function ListLens() {
  const { t, i18n } = useTranslation();
  const { analysis, searchQuery, stateFilter, selectNode, selectedNodeId } = useScanStore();
  const [sortKey, setSortKey] = useState<SortKey>('risk');
  const [asc, setAsc] = useState(false);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = analysis.findings.filter(
      (f) =>
        !f.node.isRoot &&
        (!q || f.node.name.toLowerCase().includes(q)) &&
        (!stateFilter || f.classification.primaryState === stateFilter)
    );
    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.node.name.localeCompare(b.node.name);
      else if (sortKey === 'risk') cmp = a.risk.total - b.risk.total;
      else if (sortKey === 'drift') cmp = a.driftScore - b.driftScore;
      else cmp = a.node.depth - b.node.depth;
      return asc ? cmp : -cmp;
    });
  }, [analysis.findings, searchQuery, stateFilter, sortKey, asc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setAsc(!asc);
    else {
      setSortKey(key);
      setAsc(false);
    }
  };

  return (
    <div
      className="hud-glass"
      style={{
        position: 'absolute',
        inset: '6.2rem 1.25rem 6rem 5.8rem',
        borderRadius: 16,
        overflow: 'auto',
        padding: '1rem',
        zIndex: 20
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--panel-border)' }}>
            <th style={{ padding: '0.6rem' }}>
              <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }} onClick={() => toggleSort('name')}>
                Package
              </button>
            </th>
            <th style={{ padding: '0.6rem' }}>State</th>
            <th style={{ padding: '0.6rem' }}>
              <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }} onClick={() => toggleSort('risk')}>
                Risk
              </button>
            </th>
            <th style={{ padding: '0.6rem' }}>
              <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }} onClick={() => toggleSort('drift')}>
                Drift
              </button>
            </th>
            <th style={{ padding: '0.6rem' }}>Last release</th>
            <th style={{ padding: '0.6rem' }}>
              <button type="button" className="btn-secondary" style={{ padding: '0.25rem 0.6rem' }} onClick={() => toggleSort('depth')}>
                Depth
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr
              key={f.node.id}
              onClick={() => selectNode(f.node.id)}
              style={{
                borderBottom: '1px solid var(--panel-border)',
                cursor: 'pointer',
                background: selectedNodeId === f.node.id ? 'rgba(79,255,201,0.12)' : 'transparent'
              }}
            >
              <td className="mono" style={{ padding: '0.6rem' }}>
                <button
                  type="button"
                  onClick={() => selectNode(f.node.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  {f.node.name}@{f.node.version}
                </button>
              </td>
              <td style={{ padding: '0.6rem' }}>
                <StateBadge state={f.classification.primaryState} />
              </td>
              <td style={{ padding: '0.6rem' }}>{f.risk.total}</td>
              <td style={{ padding: '0.6rem' }}>{f.driftScore}</td>
              <td style={{ padding: '0.6rem' }}>
                {f.node.lastReleaseAt
                  ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
                      new Date(f.node.lastReleaseAt)
                    )
                  : t('states.Unknown')}
              </td>
              <td style={{ padding: '0.6rem' }}>{f.node.depth}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
