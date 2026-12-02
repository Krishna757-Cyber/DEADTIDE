import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PackageState } from '../engine';
import { useScanStore, type ExplorerLens } from '../data/scanStore';
import { useThemeStore } from '../theme/useSceneTheme';
import { useQualityStore } from '../world/QualityManager';
import { AutopsyDrawer } from '../ui/AutopsyDrawer';
import { ListLens } from '../ui/ListLens';
import { LiteExplorer } from '../ui/LiteExplorer';
import { StateBadge } from '../ui/StateGlyph';

const ALL_STATES: PackageState[] = ['Alive', 'Fading', 'Ghost net', 'Haunted', 'Possessed', 'Unknown'];

export function Explorer({ navigate }: { navigate: (r: string) => void }) {
  const { t, i18n } = useTranslation();
  const {
    analysis,
    activeLens,
    setActiveLens,
    searchQuery,
    setSearchQuery,
    stateFilter,
    setStateFilter,
    selectedNodeId,
    selectNode
  } = useScanStore();
  const liteMode = useThemeStore((s) => s.liteMode);
  const { tier, fps } = useQualityStore();
  const searchRef = useRef<HTMLInputElement>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const pkgIds = analysis.findings.map((f) => f.node.id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === '?') {
        setShowHelp((v) => !v);
      } else if (e.key === 'Escape') {
        setShowHelp(false);
        selectNode(null);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (document.activeElement?.tagName === 'INPUT') return;
        e.preventDefault();
        const idx = selectedNodeId ? pkgIds.indexOf(selectedNodeId) : -1;
        selectNode(pkgIds[(idx + 1) % pkgIds.length]);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        if (document.activeElement?.tagName === 'INPUT') return;
        e.preventDefault();
        const idx = selectedNodeId ? pkgIds.indexOf(selectedNodeId) : 0;
        selectNode(pkgIds[(idx - 1 + pkgIds.length) % pkgIds.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [analysis.findings, selectedNodeId, selectNode]);

  const counts = new Map<PackageState, number>();
  for (const f of analysis.findings) {
    if (f.node.isRoot) continue;
    const s = f.classification.primaryState;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }

  return (
    <main style={{ position: 'fixed', inset: 0, zIndex: 10, pointerEvents: 'none' }}>
      {/* Top Status & Telemetry Strip */}
      <div
        style={{
          position: 'fixed',
          top: '4.3rem',
          left: '5.7rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          pointerEvents: 'auto',
          zIndex: 30
        }}
      >
        {analysis.isStale && (
          <div
            className="hud-glass"
            style={{ padding: '0.3rem 0.75rem', borderRadius: 10, fontSize: '0.8rem', color: 'var(--state-fading-text)' }}
          >
            {t('explorer.staleNotice', {
              date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
                new Date(analysis.graph.capturedAt)
              )
            })}
          </div>
        )}
        {analysis.graph.capped && (
          <div className="hud-glass" style={{ padding: '0.3rem 0.75rem', borderRadius: 10, fontSize: '0.8rem' }}>
            {t('explorer.cappedNotice', { count: analysis.graph.originalNodeCount })}
          </div>
        )}
        {!liteMode && (
          <div className="hud-glass mono" style={{ padding: '0.3rem 0.7rem', borderRadius: 10, fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
            {fps} fps · {tier}
          </div>
        )}
      </div>

      {/* Left Release Timeline Ruler */}
      <aside
        aria-label={t('explorer.depthGauge.title')}
        className="hud-glass dock-bar"
        style={{
          position: 'fixed',
          left: '1rem',
          top: '5.4rem',
          bottom: '5.8rem',
          width: '4.1rem',
          padding: '1rem 0.3rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.68rem',
          fontWeight: 500,
          textAlign: 'center',
          pointerEvents: 'auto',
          zIndex: 25
        }}
      >
        <span style={{ color: 'var(--state-alive-text)', fontWeight: 600 }}>
          {t('explorer.depthGauge.thisMonth')}
        </span>
        <span style={{ width: 12, height: 1, background: 'var(--panel-border)' }} />
        <span style={{ color: 'var(--state-fading-text)' }}>{t('explorer.depthGauge.oneYear')}</span>
        <span style={{ width: 12, height: 1, background: 'var(--panel-border)' }} />
        <span style={{ color: 'var(--state-ghost-text)' }}>{t('explorer.depthGauge.threeYears')}</span>
        <span style={{ width: 12, height: 1, background: 'var(--panel-border)' }} />
        <span style={{ color: 'var(--state-haunted-text)' }}>{t('explorer.depthGauge.fivePlusYears')}</span>
      </aside>

      {/* Main Content Lens */}
      {activeLens === 'List' ? (
        <div style={{ pointerEvents: 'auto' }}>
          <ListLens />
        </div>
      ) : liteMode ? (
        <LiteExplorer />
      ) : null}

      {/* Autopsy / Package Brief Right Dock */}
      <div style={{ pointerEvents: 'auto' }}>
        <AutopsyDrawer />
      </div>

      {/* Keyboard shortcuts modal (?) */}
      {showHelp && (
        <div
          role="dialog"
          aria-label="Keyboard shortcuts"
          className="hud-glass"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            padding: '1.4rem',
            borderRadius: 16,
            zIndex: 70,
            pointerEvents: 'auto',
            minWidth: 290
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
            <strong>Keyboard shortcuts</strong>
            <button type="button" className="btn-secondary" style={{ padding: '0.2rem 0.6rem' }} onClick={() => setShowHelp(false)}>
              Esc
            </button>
          </div>
          <ul className="mono" style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.82rem', display: 'grid', gap: '0.35rem' }}>
            <li>/ : Filter packages</li>
            <li>Arrow keys : Step through packages</li>
            <li>Esc : Close drawer</li>
            <li>? : Toggle this guide</li>
          </ul>
        </div>
      )}

      {/* Sleek Bottom Instrument Dock */}
      <div
        style={{
          position: 'fixed',
          bottom: '0.85rem',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.4rem',
          maxWidth: '94vw',
          pointerEvents: 'auto',
          zIndex: 35
        }}
      >
        {/* Slim State Filter Strip */}
        <div
          className="hud-glass dock-bar"
          style={{
            padding: '0.22rem 0.55rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}
        >
          {ALL_STATES.filter((s) => (counts.get(s) ?? 0) > 0).map((s) => {
            const active = stateFilter === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setStateFilter(active ? null : s)}
                style={{
                  background: active ? 'rgba(128,160,175,0.2)' : 'transparent',
                  border: 'none',
                  borderRadius: 10,
                  padding: '0.15rem 0.35rem',
                  minHeight: 30,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.76rem',
                  cursor: 'pointer'
                }}
              >
                <StateBadge state={s} />
                <span className="mono">{counts.get(s)}</span>
              </button>
            );
          })}
        </div>

        {/* Main Compact Control Bar */}
        <div
          className="hud-glass dock-bar"
          style={{
            padding: '0.35rem 0.55rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}
        >
          {(['Health', 'Drift', 'Seabed', 'List'] as ExplorerLens[]).map((lens) => {
            const active = activeLens === lens;
            return (
              <button
                key={lens}
                type="button"
                aria-pressed={active}
                className={active ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '0.35rem 0.85rem', fontSize: '0.84rem' }}
                onClick={() => setActiveLens(lens)}
              >
                {t(`explorer.lenses.${lens}`)}
              </button>
            );
          })}

          <input
            ref={searchRef}
            type="search"
            aria-label={t('explorer.searchPlaceholder')}
            placeholder={t('explorer.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '0.42rem 0.8rem',
              borderRadius: 10,
              border: '1px solid var(--panel-border)',
              background: 'color-mix(in srgb, var(--panel-solid) 82%, transparent)',
              color: 'var(--ink)',
              fontSize: '0.84rem',
              width: 175
            }}
          />

          {(searchQuery || stateFilter) && (
            <button
              type="button"
              className="btn-secondary mono"
              style={{ padding: '0.32rem 0.7rem', fontSize: '0.76rem' }}
              onClick={() => {
                setSearchQuery('');
                setStateFilter(null);
              }}
            >
              Reset filters
            </button>
          )}

          <button
            type="button"
            className="btn-secondary mono"
            style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
            onClick={() => {
              const blob = new Blob([JSON.stringify(analysis.passport, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `deadtide-analysis-${analysis.graph.capturedAt.slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export JSON
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{ padding: '0.35rem 0.9rem', fontSize: '0.84rem' }}
            onClick={() => navigate('/passport')}
          >
            {t('nav.passport')}
          </button>

          <button
            type="button"
            aria-label="Keyboard shortcuts"
            className="btn-secondary mono"
            style={{ padding: '0.3rem 0.65rem', fontSize: '0.82rem' }}
            onClick={() => setShowHelp((v) => !v)}
          >
            ?
          </button>
        </div>
      </div>
    </main>
  );
}
