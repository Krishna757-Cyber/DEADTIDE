import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { fixSnippet, registrySearchUrl, type Ecosystem } from '../engine';
import { useScanStore } from '../data/scanStore';
import { StateBadge } from './StateGlyph';

type Tab = 'evidence' | 'vulnerabilities' | 'signals' | 'blastRadius' | 'resurrect';

export function AutopsyDrawer() {
  const { t, i18n } = useTranslation();
  const { analysis, selectedNodeId, selectNode, setDriftHighlight } = useScanStore();
  const [tab, setTab] = useState<Tab>('evidence');
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();

  if (!selectedNodeId) return null;
  const finding = analysis.findingsById[selectedNodeId];
  if (!finding) return null;

  const { node, classification, risk, blastRadiusIds } = finding;
  const evidenceRecords = classification.evidenceIds
    .map((id) => analysis.graph.evidence[id])
    .filter(Boolean);

  const snippet = fixSnippet(finding);
  const searchUrl =
    node.ecosystem === 'root'
      ? 'https://www.npmjs.com'
      : registrySearchUrl(node.ecosystem as Ecosystem, node.name);

  const handleCopy = () => {
    if (!snippet) return;
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.aside
      initial={reduced ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
      aria-label={`${t('autopsy.title')}: ${node.name}`}
      className="hud-glass autopsy-dock no-print"
      style={{
        position: 'fixed',
        top: '4.4rem',
        right: 0,
        bottom: '6rem',
        width: 'min(420px, 94vw)',
        padding: '1.35rem',
        overflowY: 'auto',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.95rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
        <div>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: '0.2rem' }}>
            {risk.total >= 25 ? t('autopsy.worthInvestigating') : t('autopsy.closerLook')}
          </div>
          <h2 className="mono" style={{ fontSize: '1.12rem', fontWeight: 600, wordBreak: 'break-word' }}>
            {node.name}@{node.version}
          </h2>
          {!node.locked && (
            <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.15rem' }}>
              {t('autopsy.resolvedNotLocked')}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '0.3rem 0.75rem' }}
          onClick={() => selectNode(null)}
          aria-label="Close"
        >
          Esc
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
        <StateBadge state={classification.primaryState} />
        {classification.secondaryStates.map((s) => (
          <StateBadge key={s} state={s} />
        ))}
        {classification.isUnknown && classification.primaryState !== 'Unknown' && (
          <StateBadge state="Unknown" />
        )}
      </div>

      <div
        style={{
          padding: '0.75rem 0.9rem',
          borderRadius: 12,
          border: '1px solid var(--panel-border)',
          display: 'grid',
          gap: '0.2rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <strong className="display-font" style={{ fontSize: '1.25rem' }}>
            {t('autopsy.riskScore', { score: risk.total })}
          </strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{t('autopsy.mattersNote')}</span>
        </div>
        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
          Abandonment {risk.abandonment}/40 · Advisories {risk.vulnerabilities}/40 · Signals {risk.takeover}/20
        </div>
      </div>

      <div role="tablist" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
        {(['evidence', 'vulnerabilities', 'signals', 'blastRadius', 'resurrect'] as Tab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '0.35rem 0.72rem', fontSize: '0.8rem' }}
            onClick={() => setTab(key)}
          >
            {t(`autopsy.tabs.${key}`)}
          </button>
        ))}
      </div>

      {tab === 'evidence' && (
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          {node.lastReleaseAt && (
            <div style={{ fontSize: '0.88rem' }}>
              Last published:{' '}
              <strong>
                {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
                  new Date(node.lastReleaseAt)
                )}
              </strong>
            </div>
          )}
          {evidenceRecords.length === 0 && (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', margin: 0 }}>
              No upstream evidence records captured for this package.
            </p>
          )}
          {evidenceRecords.map((ev) => (
            <div
              key={ev.id}
              style={{
                border: '1px solid var(--panel-border)',
                borderRadius: 10,
                padding: '0.65rem',
                fontSize: '0.8rem'
              }}
            >
              <div className="mono" style={{ fontWeight: 600 }}>
                [{ev.source}] {ev.field}
              </div>
              <div className="mono" style={{ color: 'var(--ink-muted)', wordBreak: 'break-all', marginTop: '0.15rem' }}>
                {String(ev.value)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem', fontSize: '0.75rem' }}>
                <span>{new Intl.DateTimeFormat(i18n.language).format(new Date(ev.fetchedAt))}</span>
                <a href={ev.url} target="_blank" rel="noreferrer" style={{ color: 'var(--state-alive-text)' }}>
                  View source
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'vulnerabilities' && (
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          {node.advisories.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', margin: 0 }}>
              No known OSV or GHSA advisories found for this resolved version.
            </p>
          ) : (
            node.advisories.map((adv) => (
              <div
                key={adv.id}
                style={{
                  border: '1px solid var(--state-haunted-text)',
                  borderRadius: 10,
                  padding: '0.75rem'
                }}
              >
                <div className="mono" style={{ fontWeight: 600, color: 'var(--state-haunted-text)' }}>
                  {adv.id} · {adv.severity}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                  {t('autopsy.originalAdvisory')}
                </div>
                <p style={{ margin: '0.35rem 0', fontSize: '0.88rem' }}>{adv.summary}</p>
                {adv.fixedVersions.length > 0 && (
                  <div className="mono" style={{ fontSize: '0.8rem' }}>
                    Fixed in: {adv.fixedVersions.join(', ')}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'signals' && (
        <div style={{ display: 'grid', gap: '0.6rem', fontSize: '0.9rem' }}>
          <p style={{ color: 'var(--ink-muted)', margin: 0 }}>{t('autopsy.signalsDisclaimer')}</p>
          <ul style={{ paddingLeft: '1.2rem', margin: 0, display: 'grid', gap: '0.3rem' }}>
            <li>Dormant 24+ months then release: {node.takeover.dormant24ThenRelease ? 'Observed' : 'Not observed / Unknown'}</li>
            <li>Publisher changed: {node.takeover.publisherChanged ? 'Observed' : 'Not observed / Unknown'}</li>
            <li>Single maintainer: {node.takeover.singleMaintainer ? 'Observed' : 'Not observed / Unknown'}</li>
          </ul>
        </div>
      )}

      {tab === 'blastRadius' && (
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setDriftHighlight(node.id)}
          >
            {t('autopsy.showRiskFlow')}
          </button>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            Upstream dependents affected ({blastRadiusIds.length}):
          </div>
          <ul className="mono" style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.82rem' }}>
            {blastRadiusIds.map((id) => (
              <li key={id}>{id}</li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'resurrect' && (
        <div style={{ display: 'grid', gap: '0.7rem' }}>
          {node.deprecationMessage && (
            <div style={{ border: '1px solid var(--panel-border)', padding: '0.7rem', borderRadius: 10 }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Registry deprecation note</div>
              <p className="mono" style={{ margin: '0.25rem 0 0', fontSize: '0.82rem' }}>
                {node.deprecationMessage}
              </p>
            </div>
          )}
          {snippet && (
            <div>
              <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>
                {t('autopsy.suggestedLabel')}
              </div>
              <pre
                className="mono"
                style={{
                  background: 'rgba(0,0,0,0.28)',
                  padding: '0.7rem',
                  borderRadius: 10,
                  overflowX: 'auto',
                  fontSize: '0.8rem',
                  margin: 0
                }}
              >
                {snippet}
              </pre>
              <button type="button" className="btn-primary" style={{ marginTop: '0.5rem' }} onClick={handleCopy}>
                {copied ? t('autopsy.copied') : t('autopsy.copyFix')}
              </button>
            </div>
          )}
          <a
            href={searchUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
            style={{ textAlign: 'center', textDecoration: 'none' }}
          >
            {t('autopsy.searchRegistry')}
          </a>
        </div>
      )}
    </motion.aside>
  );
}
