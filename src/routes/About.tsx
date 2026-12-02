import { useTranslation } from 'react-i18next';

export function About() {
  const { t } = useTranslation();

  return (
    <main style={{ position: 'relative', zIndex: 10, padding: '6rem 1.5rem 4rem', maxWidth: 840, margin: '0 auto' }}>
      <h1 className="canvas-heading" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.8rem)', marginBottom: '0.6rem' }}>
        {t('about.title')}
      </h1>
      <p className="canvas-subtext" style={{ maxWidth: '58ch', marginBottom: '1.75rem' }}>
        Every finding in DEADTIDE is deterministic, reproducible, and directly backed by upstream registry and advisory records.
      </p>

      <section className="hud-glass surface-card" style={{ padding: '1.5rem', borderRadius: 16, marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.65rem' }}>{t('about.scoringTitle')}</h2>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.45rem' }}>
          <li><strong>Alive</strong>: published within 18 months with no risk flags.</li>
          <li><strong>Fading</strong>: last published 18 to 36 months ago.</li>
          <li><strong>Ghost net</strong>: no release for 36+ months, or deprecated/archived by the registry.</li>
          <li><strong>Haunted</strong>: resolved version matches known OSV or GHSA advisories.</li>
          <li><strong>Possessed</strong>: takeover warning signals (dormant 24+ months then release, publisher change, single maintainer). Signals, not proof.</li>
          <li><strong>Score (0–100)</strong>: abandonment (up to 40) + vulnerabilities (up to 40) + takeover signals (up to 20). Unknown adds 0 and is surfaced separately.</li>
        </ul>
      </section>

      <section className="hud-glass surface-card" style={{ padding: '1.5rem', borderRadius: 16, marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.65rem' }}>{t('about.sourcesTitle')}</h2>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Data is retrieved from deps.dev, OSV, OpenSSF Scorecard, the npm registry, and PyPI JSON. Manifests are parsed locally in your browser; only package names and versions leave your device. Graphs cap at 800 nodes.
        </p>
      </section>

      <section className="hud-glass surface-card" style={{ padding: '1.5rem', borderRadius: 16 }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '0.65rem' }}>{t('about.kiroTitle')}</h2>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Built spec-first with steering rules in <code className="mono">.kiro/steering/</code>, feature specs in <code className="mono">.kiro/specs/</code>, automated property-test hooks in <code className="mono">.kiro/hooks/</code>, and the <code className="mono">evidence-auditor</code> agent.
        </p>
      </section>
    </main>
  );
}
