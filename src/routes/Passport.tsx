import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SupportedLocale } from '../i18n';
import type { PassportAction, PassportSection } from '../engine';
import { loadOfflinePassport, savePassportOffline } from '../data/offlineStore';
import { useScanStore } from '../data/scanStore';
import { AutopsyDrawer } from '../ui/AutopsyDrawer';

const SECTIONS: PassportSection[] = ['doNow', 'prepareNext', 'avoid', 'notKnown'];

export function Passport() {
  const { t, i18n } = useTranslation();
  const { analysis, setAnalysis, selectNode } = useScanStore();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    if (!navigator.onLine) {
      loadOfflinePassport().then((rec) => {
        if (rec?.bundle) {
          setAnalysis(rec.bundle);
          setSavedAt(rec.savedAt);
        }
      });
    }
  }, [setAnalysis]);

  const { passport } = analysis;

  const handleSaveOffline = async () => {
    const ts = await savePassportOffline(analysis);
    setSavedAt(ts);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(passport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deadtide-passport-${passport.capturedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stampColor = (kind: PassportAction['kind']) => {
    if (kind === 'verified') return 'var(--state-alive-text)';
    if (kind === 'suggested') return 'var(--state-fading-text)';
    return 'var(--state-unknown-text)';
  };

  return (
    <main
      style={{
        position: 'relative',
        zIndex: 10,
        padding: '5.5rem 1.25rem 4rem',
        fontSize: largeText ? '1.15rem' : '1rem'
      }}
    >
      <div className="passport-booklet">
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem'
          }}
        >
          <div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)' }}>{t('passport.title')}</h1>
            <p style={{ margin: '0.4rem 0 0', color: 'var(--ink-muted)', maxWidth: '52ch' }}>
              {t('passport.subtitle')}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <div style={{ display: 'inline-flex', gap: '0.25rem', marginRight: '0.25rem' }}>
              {(['en', 'hi', 'es'] as SupportedLocale[]).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  className={i18n.language === lng ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '0.32rem 0.68rem', fontSize: '0.78rem' }}
                  onClick={() => i18n.changeLanguage(lng)}
                >
                  {lng.toUpperCase()}
                </button>
              ))}
            </div>
            <button type="button" className="btn-primary" onClick={handleSaveOffline}>
              {savedAt
                ? t('passport.savedOffline', {
                    date: new Intl.DateTimeFormat(i18n.language, { timeStyle: 'short' }).format(
                      new Date(savedAt)
                    )
                  })
                : t('passport.saveOffline')}
            </button>
            <button type="button" className="btn-secondary" onClick={handleExportJson}>
              {t('passport.exportJson')}
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              {t('passport.print')}
            </button>
            <button
              type="button"
              aria-pressed={largeText}
              className="btn-secondary"
              onClick={() => setLargeText(!largeText)}
            >
              {t('passport.largeText')}
            </button>
          </div>
        </div>

        {analysis.isStale && (
          <div
            role="status"
            style={{
              padding: '0.65rem 0.9rem',
              borderRadius: 10,
              border: '1px solid var(--state-fading-text)',
              color: 'var(--state-fading-text)',
              marginBottom: '1.35rem',
              fontSize: '0.88rem'
            }}
          >
            {t('explorer.staleNotice', {
              date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
                new Date(passport.capturedAt)
              )
            })}
          </div>
        )}

        <div style={{ display: 'grid', gap: '1.85rem' }}>
          {SECTIONS.map((sec) => {
            const items = passport.sections[sec];
            return (
              <section key={sec} aria-labelledby={`sec-${sec}`}>
                <h2
                  id={`sec-${sec}`}
                  style={{
                    fontSize: '1.15rem',
                    borderBottom: '1px solid var(--panel-border)',
                    paddingBottom: '0.45rem',
                    marginBottom: '0.85rem',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{t(`passport.sections.${sec}`)}</span>
                  <span className="mono" style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                    {items.length}
                  </span>
                </h2>

                {items.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)', margin: 0 }}>No actions in this section.</p>
                ) : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
                    {items.map((act) => (
                      <li
                        key={act.id}
                        className="surface-card"
                        style={{
                          border: '1px solid var(--panel-border)',
                          borderRadius: 12,
                          padding: '1rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '0.85rem',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ display: 'grid', gap: '0.4rem', maxWidth: '60ch' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span className="stamp" style={{ color: stampColor(act.kind) }}>
                              {t(`passport.stamps.${act.kind}`)}
                            </span>
                            <span className="mono" style={{ fontWeight: 600 }}>
                              {act.packageName}@{act.version}
                            </span>
                          </div>
                          <p style={{ margin: 0 }}>{t(act.summaryKey, act.summaryParams)}</p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }} className="no-print">
                          <a
                            href={act.registrySearchUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', textDecoration: 'none' }}
                          >
                            Registry
                          </a>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                            onClick={() => selectNode(act.nodeId)}
                          >
                            {t('autopsy.tabs.evidence')} ({act.evidenceIds.length})
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
      <AutopsyDrawer />
    </main>
  );
}
