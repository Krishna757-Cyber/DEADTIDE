import { useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { detectEcosystem } from '../engine';
import { scanManifestLive } from '../data/clients';
import { SAMPLE_PROJECTS, analyzeGraph } from '../data/snapshot';
import { useScanStore } from '../data/scanStore';

function SonarRadar({ active }: { active: boolean }) {
  return (
    <svg width="78" height="78" viewBox="0 0 84 84" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="42" cy="42" r="38" fill="none" stroke="var(--panel-border)" strokeWidth="1.5" />
      <circle cx="42" cy="42" r="24" fill="none" stroke="var(--panel-border)" strokeWidth="1" />
      <circle cx="42" cy="42" r="11" fill="none" stroke="var(--panel-border)" strokeWidth="1" />
      <g className="sonar-sweep" style={{ animationDuration: active ? '1.2s' : '4.5s' }}>
        <path
          d="M42 42 L42 4 A38 38 0 0 1 74 24 Z"
          fill="var(--state-alive)"
          fillOpacity={active ? 0.28 : 0.14}
        />
        <line x1="42" y1="42" x2="42" y2="4" stroke="var(--state-alive)" strokeWidth="1.8" />
      </g>
      <circle cx="42" cy="42" r="3" fill="var(--state-alive)" />
    </svg>
  );
}

export function Scan({ navigate }: { navigate: (r: string) => void }) {
  const { t, i18n } = useTranslation();
  const { loadSample, setAnalysis } = useScanStore();
  const [manifest, setManifest] = useState(SAMPLE_PROJECTS[0].manifestText);
  const [lockfile, setLockfile] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [rateLimitSec, setRateLimitSec] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const detected = manifest.trim() ? detectEcosystem(manifest) : 'npm';

  const handleScan = async () => {
    setError(null);
    if (!manifest.trim()) {
      setError(t('scan.errorEmpty'));
      return;
    }
    setLoading(true);
    try {
      const graph = await scanManifestLive(manifest, lockfile || undefined, {
        onProgress: (done, total) => setProgress({ done, total }),
        onRateLimit: (sec) => setRateLimitSec(sec)
      });
      setAnalysis(analyzeGraph(graph));
      navigate('/explore');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed.');
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.includes('lock')) setLockfile(text);
    else setManifest(text);
  };

  return (
    <main style={{ position: 'relative', zIndex: 10, padding: '6rem 1.5rem 4rem', maxWidth: 960, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        <SonarRadar active={loading} />
        <div>
          <h1 className="canvas-heading" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.8rem)' }}>
            {t('scan.title')}
          </h1>
          <p className="canvas-subtext" style={{ maxWidth: '58ch', marginTop: '0.45rem', marginBottom: '0.6rem' }}>
            {t('scan.subtitle')}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {['Browser-local parsing', 'Zero source upload', 'deps.dev + OSV + OpenSSF'].map((pill) => (
              <span
                key={pill}
                className="mono hud-glass"
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 8,
                  fontSize: '0.72rem',
                  color: 'var(--state-alive-text)'
                }}
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="hud-glass surface-card"
        style={{ padding: '1.5rem', borderRadius: 16, marginTop: '1.5rem', display: 'grid', gap: '1rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <label htmlFor="manifest-input" style={{ fontWeight: 600 }}>
            {t('scan.pasteLabel')}
          </label>
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {SAMPLE_PROJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="btn-secondary"
                style={{ padding: '0.28rem 0.65rem', fontSize: '0.78rem' }}
                onClick={() => setManifest(s.manifestText)}
              >
                {s.ecosystem === 'npm' ? 'npm' : 'PyPI'} · {s.id.replace('sample-', '')}
              </button>
            ))}
            <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--state-alive-text)', fontWeight: 600 }}>
              {t('scan.ecosystemDetected', { ecosystem: detected })}
            </span>
          </div>
        </div>

        <textarea
          id="manifest-input"
          rows={10}
          value={manifest}
          onChange={(e) => setManifest(e.target.value)}
          placeholder={t('scan.dropHint')}
          className="mono"
          style={{
            width: '100%',
            padding: '0.95rem',
            borderRadius: 12,
            background: 'color-mix(in srgb, var(--panel-solid) 82%, transparent)',
            color: 'var(--ink)',
            border: '1px solid var(--panel-border)',
            fontSize: '0.86rem'
          }}
        />

        <details>
          <summary style={{ cursor: 'pointer', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
            {t('scan.lockfileLabel')}
          </summary>
          <textarea
            rows={5}
            value={lockfile}
            onChange={(e) => setLockfile(e.target.value)}
            className="mono"
            style={{
              width: '100%',
              marginTop: '0.5rem',
              padding: '0.75rem',
              borderRadius: 10,
              background: 'color-mix(in srgb, var(--panel-solid) 82%, transparent)',
              color: 'var(--ink)',
              border: '1px solid var(--panel-border)',
              fontSize: '0.82rem'
            }}
          />
        </details>

        {rateLimitSec !== null && (
          <div role="status" style={{ color: 'var(--state-fading-text)', fontWeight: 600 }}>
            {t('scan.rateLimited', { seconds: rateLimitSec })}
          </div>
        )}

        {progress && (
          <div role="status" className="mono" style={{ color: 'var(--state-alive-text)', fontWeight: 600 }}>
            {t('scan.progress', { done: progress.done, total: progress.total })}
          </div>
        )}

        {error && (
          <div role="alert" style={{ color: 'var(--state-haunted-text)', fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary" disabled={loading} onClick={handleScan}>
            {loading ? '...' : t('landing.ctaScan')}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const fileInput = document.createElement('input');
              fileInput.type = 'file';
              fileInput.accept = '.json,.txt';
              fileInput.onchange = async () => {
                const file = fileInput.files?.[0];
                if (file) setManifest(await file.text());
              };
              fileInput.click();
            }}
          >
            Upload manifest file
          </button>
        </div>
      </div>

      <section style={{ marginTop: '2.5rem' }}>
        <h2 className="canvas-heading" style={{ fontSize: '1.35rem', marginBottom: '1rem' }}>
          {t('scan.samplesTitle')}
        </h2>
        <div style={{ display: 'grid', gap: '0.85rem', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {SAMPLE_PROJECTS.map((s) => (
            <div key={s.id} className="hud-glass surface-card" style={{ padding: '1.25rem', borderRadius: 16, display: 'grid', gap: '0.6rem' }}>
              <strong>{s.label}</strong>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-muted)' }}>{s.description}</p>
              <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                {new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(s.capturedAt))}
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  loadSample(s.id);
                  navigate('/explore');
                }}
              >
                {t('landing.ctaSample')}
              </button>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
