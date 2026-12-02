import { useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { SupportedLocale } from '../i18n';
import type { RiskBreakdown } from '../engine';
import { SAMPLE_PROJECTS } from '../data/snapshot';
import { useScanStore } from '../data/scanStore';
import {
  ALL_LANDING_PORTALS,
  CORE_PORTAL_SPEC,
  ORBITING_PORTAL_SPECS,
  landingScrollRef,
  pickLandingBindings,
  useLandingPortalStore,
  type LandingPortalKey,
  type LandingPortalSpec
} from '../data/landingPortalStore';
import {
  FONT_THEME_LIST,
  THEME_PRESET_LIST
} from '../theme/tokens';
import { useSceneTheme, useThemeStore } from '../theme/useSceneTheme';
import { StateBadge } from '../ui/StateGlyph';

const LETTERS = 'DEADTIDE'.split('');
const PORTAL_CYCLE_ORDER: LandingPortalKey[] = [
  'scan',
  'longevity',
  'drift',
  'passport',
  'autopsy',
  'atmosphere',
  'core'
];

function PortalIcon({ portalKey }: { portalKey: LandingPortalKey }) {
  const stroke = 'currentColor';
  switch (portalKey) {
    case 'scan':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" stroke={stroke} strokeWidth="1.4" />
          <circle cx="8" cy="8" r="2" stroke={stroke} strokeWidth="1.4" />
          <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'longevity':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2.5 5.5l11 5M5.5 2.5l5 11M13.5 5.5l-11 5" stroke={stroke} strokeWidth="1.35" strokeLinecap="round" />
          <circle cx="8" cy="8" r="5.5" stroke={stroke} strokeWidth="1.35" />
        </svg>
      );
    case 'drift':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 11c2.2-4 3.8-4 6 0s3.8 4 6 0" stroke={stroke} strokeWidth="1.45" strokeLinecap="round" />
          <path d="M2 6c2.2-3.5 3.8-3.5 6 0s3.8 3.5 6 0" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'passport':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 1.8l5 2v4.1c0 3.2-2.1 5.4-5 6.3-2.9-.9-5-3.1-5-6.3V3.8l5-2z" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M5.8 8l1.6 1.6 3.1-3.2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'autopsy':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 2l5.2 3v6L8 14l-5.2-3V5L8 2z" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="8" cy="8" r="1.8" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'atmosphere':
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="4" stroke={stroke} strokeWidth="1.4" />
          <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1" stroke={stroke} strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
    case 'core':
    default:
      return (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <polygon points="8,1.5 14,5.5 14,10.5 8,14.5 2,10.5 2,5.5" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="8,4.6 11,8 8,11.4 5,8" stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
        </svg>
      );
  }
}

function RiskBreakdownBar({ risk }: { risk: RiskBreakdown }) {
  return (
    <div style={{ display: 'grid', gap: '0.4rem' }}>
      <div className="risk-meter-track" role="img" aria-label={`Risk breakdown: Abandonment ${risk.abandonment} of 40, Vulnerabilities ${risk.vulnerabilities} of 40, Takeover ${risk.takeover} of 20`}>
        <div
          style={{
            width: `${(risk.abandonment / 100) * 100}%`,
            background: 'var(--state-ghost)'
          }}
        />
        <div
          style={{
            width: `${(risk.vulnerabilities / 100) * 100}%`,
            background: 'var(--state-haunted)'
          }}
        />
        <div
          style={{
            width: `${(risk.takeover / 100) * 100}%`,
            background: 'var(--state-possessed)'
          }}
        />
      </div>
      <div
        className="mono"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.65rem',
          fontSize: '0.72rem',
          color: 'var(--ink-muted)'
        }}
      >
        <span>Longevity {risk.abandonment}/40</span>
        <span>Advisories {risk.vulnerabilities}/40</span>
        <span>Signals {risk.takeover}/20</span>
      </div>
    </div>
  );
}

function CountUpNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const tokens = useSceneTheme();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (tokens.scene.motion === 'off' || reduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, tokens.scene.motion, reduced]);

  return <>{display}</>;
}

export function Landing({ navigate }: { navigate: (r: string) => void }) {
  const { t, i18n } = useTranslation();
  const {
    loadSample,
    analysis,
    selectNode,
    setActiveLens,
    setStateFilter,
    setDriftHighlight
  } = useScanStore();
  const { applyPreset, setStudioOpen, fontTheme, setFontTheme } = useThemeStore();
  const tokens = useSceneTheme();
  const reduced = useReducedMotion();
  const noMotion = Boolean(reduced || tokens.scene.motion === 'off');

  const [scrollRatio, setScrollRatio] = useState(0);
  const activePortalKey = useLandingPortalStore((s) => s.activePortalKey);
  const activeBeat = useLandingPortalStore((s) => s.scrollBeat);
  const openPortal = useLandingPortalStore((s) => s.openPortal);
  const closePortal = useLandingPortalStore((s) => s.closePortal);
  const setScrollBeat = useLandingPortalStore((s) => s.setScrollBeat);

  const sample =
    SAMPLE_PROJECTS.find((s) => s.graph.rootId === analysis.graph.rootId) ?? SAMPLE_PROJECTS[0];
  const landingBindings = useMemo(() => pickLandingBindings(analysis), [analysis]);

  useEffect(() => {
    const syncScrollTelemetry = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      landingScrollRef.current = ratio;
      setScrollRatio(ratio);

      // Sync active beat with whichever section sits closest to viewport center
      const sections = document.querySelectorAll<HTMLElement>('[data-beat]');
      const viewportMid = window.innerHeight * 0.48;
      let closestBeat = 0;
      let closestDist = Infinity;
      sections.forEach((sec) => {
        const beatAttr = Number(sec.getAttribute('data-beat'));
        if (Number.isNaN(beatAttr)) return;
        const rect = sec.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - viewportMid);
        if (dist < closestDist) {
          closestDist = dist;
          closestBeat = beatAttr;
        }
      });
      setScrollBeat(closestBeat);
    };

    window.addEventListener('scroll', syncScrollTelemetry, { passive: true });
    syncScrollTelemetry();

    if (noMotion) {
      return () => window.removeEventListener('scroll', syncScrollTelemetry);
    }

    const lenis = new Lenis({ duration: 1.05 });
    lenis.on('scroll', syncScrollTelemetry);
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      window.removeEventListener('scroll', syncScrollTelemetry);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [noMotion, setScrollBeat]);

  useEffect(() => {
    if (!activePortalKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePortal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePortalKey, closePortal]);

  const formattedDate = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
    new Date(analysis.graph.capturedAt || sample.capturedAt)
  );

  const previewFindings = analysis.findings.filter((f) => !f.node.isRoot).slice(0, 5);
  const ghostFindings = analysis.findings.filter(
    (f) => !f.node.isRoot && (f.classification.primaryState === 'Ghost net' || f.classification.primaryState === 'Fading')
  );
  const sampleActions = [
    ...analysis.passport.sections.doNow,
    ...analysis.passport.sections.prepareNext,
    ...analysis.passport.sections.avoid
  ].slice(0, 3);

  const totalPackages = analysis.findings.filter((f) => !f.node.isRoot).length;
  const alivePackages = analysis.findings.filter(
    (f) => !f.node.isRoot && f.classification.primaryState === 'Alive'
  ).length;
  const riskyPackages = analysis.findings.filter((f) => !f.node.isRoot && f.risk.total >= 25).length;

  const driftNodeId = landingBindings.portalToNodeId.drift ?? previewFindings[0]?.node.id ?? null;
  const driftFinding = driftNodeId ? analysis.findingsById[driftNodeId] : undefined;

  const autopsyNodeId = landingBindings.portalToNodeId.autopsy ?? previewFindings[0]?.node.id ?? null;
  const autopsyFinding = autopsyNodeId ? analysis.findingsById[autopsyNodeId] : undefined;

  const diveDepthMeters = Math.round(Math.sin(scrollRatio * Math.PI) * 180);

  const revealProps = noMotion
    ? {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.22 }
      }
    : {
        initial: { opacity: 0, scale: 0.72, x: 56, y: 12 },
        whileInView: { opacity: 1, scale: 1, x: 0, y: 0 },
        viewport: { once: false, amount: 0.3 },
        transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] }
      };

  const activatePortalAction = (spec: LandingPortalSpec) => {
    closePortal();
    if (spec.opensStudio) {
      setStudioOpen(true);
      return;
    }
    if (spec.key === 'drift') {
      const targetId = landingBindings.portalToNodeId.drift ?? previewFindings[0]?.node.id ?? null;
      setStateFilter(null);
      if (targetId) {
        setDriftHighlight(targetId);
        selectNode(targetId);
      } else {
        setActiveLens('Drift');
      }
      navigate('/explore');
      return;
    }
    if (spec.key === 'longevity') {
      setActiveLens('Health');
      setStateFilter(spec.presetStateFilter ?? 'Ghost net');
      selectNode(landingBindings.portalToNodeId.longevity ?? null);
      navigate('/explore');
      return;
    }
    if (spec.key === 'autopsy') {
      setActiveLens('Health');
      setStateFilter(null);
      selectNode(autopsyNodeId);
      navigate('/explore');
      return;
    }
    if (spec.route) {
      navigate(spec.route);
    }
  };

  const jumpToBeat = (beat: number) => {
    closePortal();
    const el = document.querySelector<HTMLElement>(`[data-beat="${beat}"]`);
    el?.scrollIntoView({ behavior: noMotion ? 'auto' : 'smooth', block: 'center' });
  };

  const activePortalSpec = activePortalKey ? ALL_LANDING_PORTALS[activePortalKey] : null;
  const activePortalNodeId = activePortalKey ? landingBindings.portalToNodeId[activePortalKey] : undefined;
  const activePortalFinding = activePortalNodeId ? analysis.findingsById[activePortalNodeId] : undefined;
  const activeCycleIdx = activePortalKey ? PORTAL_CYCLE_ORDER.indexOf(activePortalKey) : -1;

  const stepPortalCycle = (dir: -1 | 1) => {
    if (activeCycleIdx === -1) return;
    const nextIdx = (activeCycleIdx + dir + PORTAL_CYCLE_ORDER.length) % PORTAL_CYCLE_ORDER.length;
    openPortal(PORTAL_CYCLE_ORDER[nextIdx]);
  };

  return (
    <main style={{ position: 'relative', zIndex: 10, paddingTop: '5rem', pointerEvents: 'none' }}>
      {/* Subtle Floating Dive Telemetry & 3D Beat Selector Capsule */}
      <aside
        aria-label="Dive telemetry"
        className="hud-glass hud-capsule"
        style={{
          position: 'fixed',
          right: '1rem',
          top: '50%',
          transform: 'translateY(-50%)',
          padding: '0.75rem 0.45rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.45rem',
          zIndex: 28,
          fontSize: '0.7rem',
          pointerEvents: 'auto'
        }}
      >
        <span className="mono" style={{ fontWeight: 600, color: 'var(--state-alive-text)' }}>
          {diveDepthMeters}m
        </span>
        <div
          style={{
            width: 3,
            height: 70,
            borderRadius: 99,
            background: 'rgba(128, 160, 175, 0.25)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: `${Math.round(scrollRatio * 100)}%`,
              background: 'var(--state-alive)',
              borderRadius: 99
            }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'center' }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((beat) => {
            const isCurrent = activeBeat === beat;
            const label = beat === 7 ? 'CORE' : `0${beat}`;
            return (
              <button
                key={beat}
                type="button"
                onClick={() => jumpToBeat(beat)}
                title={beat === 0 ? 'Overview Hero' : beat === 7 ? 'Core Engine' : ORBITING_PORTAL_SPECS[beat - 1]?.featureTitle}
                className="mono"
                style={{
                  minHeight: 24,
                  minWidth: 34,
                  padding: '0.15rem 0.3rem',
                  borderRadius: 99,
                  border: isCurrent ? '1px solid var(--focus-ring)' : '1px solid transparent',
                  background: isCurrent ? 'color-mix(in srgb, var(--state-alive) 20%, transparent)' : 'transparent',
                  color: isCurrent ? 'var(--state-alive-text)' : 'var(--ink-muted)',
                  fontSize: '0.64rem',
                  fontWeight: isCurrent ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Beat 0: Editorial Hero shifted cleanly left so the 3D ecosystem shines unobstructed */}
      <section
        data-beat="0"
        style={{
          minHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '1.25rem clamp(1rem, 2.2vw, 2.25rem)',
          maxWidth: 860,
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.55rem 2.1rem',
            borderRadius: 20,
            width: 'min(100%, clamp(320px, 52vw, 780px))',
            display: 'grid',
            gap: '0.68rem',
            pointerEvents: 'auto'
          }}
        >
          <div className="wordmark-wrap">
            <div className="wordmark" style={{ color: 'var(--ink)' }} aria-label="DEADTIDE">
              {LETTERS.map((ch, idx) => (
                <span
                  key={idx}
                  className="wordmark-letter"
                  style={{
                    animationDelay: `${idx * 40}ms, ${idx * 220}ms`,
                    animationDuration: `700ms, ${7 + (idx % 3)}s`
                  }}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.68rem, 2.75vw, 2.4rem)',
              maxWidth: '34ch',
              fontWeight: 600,
              color: 'var(--ink)'
            }}
          >
            {t('landing.beat0Title')}
          </h1>

          <p
            style={{
              maxWidth: '68ch',
              fontSize: '0.98rem',
              fontWeight: 400,
              margin: 0,
              color: 'var(--ink-muted)'
            }}
          >
            {t('landing.beat0Sub')}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.35rem' }}>
            <button type="button" className="btn-primary" onClick={() => navigate('/scan')}>
              {t('landing.ctaScan')}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                loadSample(sample.id);
                navigate('/explore');
              }}
            >
              {t('landing.ctaSample')}
            </button>
          </div>

          {/* Interactive 3D Portal Hint & Quick Core Trigger */}
          <div
            style={{
              marginTop: '0.25rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--panel-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
              fontSize: '0.78rem',
              color: 'var(--ink-muted)'
            }}
          >
            <span>Click any of the 6 3D cubes or central core to zoom inside</span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}
              onClick={() => openPortal('core')}
            >
              Zoom Core
            </button>
          </div>
        </div>

        {/* Real Snapshot Cluster Card */}
        <div
          className="hud-glass surface-card"
          style={{
            marginTop: '1rem',
            padding: '1.05rem 1.75rem',
            borderRadius: 16,
            width: 'min(100%, clamp(320px, 52vw, 780px))',
            display: 'grid',
            gap: '0.75rem',
            pointerEvents: 'auto'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              fontSize: '0.8rem',
              color: 'var(--ink-muted)'
            }}
          >
            <span>{t('landing.snapshotBadge', { date: formattedDate })}</span>
            <span className="mono" style={{ color: 'var(--state-alive-text)', fontWeight: 600 }}>
              {alivePackages} Alive · {riskyPackages} Flagged
            </span>
          </div>

          {/* Interactive Sample Ecosystem Switcher */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
            {SAMPLE_PROJECTS.map((s) => {
              const isCurrent = s.id === sample.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={isCurrent}
                  className={isCurrent ? 'btn-primary mono' : 'btn-secondary mono'}
                  style={{ minHeight: 30, padding: '0.24rem 0.65rem', fontSize: '0.72rem' }}
                  onClick={() => loadSample(s.id)}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {previewFindings.map((f) => (
              <button
                key={f.node.id}
                type="button"
                onClick={() => {
                  loadSample(sample.id);
                  selectNode(f.node.id);
                  navigate('/explore');
                }}
                style={{
                  background: 'color-mix(in srgb, var(--panel-solid) 70%, transparent)',
                  border: '1px solid var(--panel-border)',
                  borderRadius: 10,
                  padding: '0.4rem 0.65rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer'
                }}
              >
                <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                  {f.node.name}@{f.node.version}
                </span>
                <StateBadge state={f.classification.primaryState} />
                <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                  {f.risk.total}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Beat 1: Overview & Manifest Scanner (Linked to Orbiting Model 01) */}
      <motion.section
        data-beat="1"
        {...revealProps}
        style={{
          minHeight: '76vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '0.9rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-alive-text)', fontWeight: 600 }}>
              01 · OVERVIEW & SCANNER
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('scan')}
            >
              Zoom 3D Model
            </button>
          </div>
          <p className="display-font" style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.85rem)', lineHeight: 1.28, margin: 0, fontWeight: 500 }}>
            {t('landing.beat1')}
          </p>
          <div style={{ display: 'flex', gap: '2.25rem', flexWrap: 'wrap', paddingTop: '0.35rem' }}>
            <div>
              <div className="display-font" style={{ fontSize: '2.2rem', color: 'var(--state-alive-text)' }}>
                <CountUpNumber value={totalPackages} />
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>Packages inspected</div>
            </div>
            <div>
              <div className="display-font" style={{ fontSize: '2.2rem', color: 'var(--state-haunted-text)' }}>
                <CountUpNumber value={riskyPackages} />
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>Worth investigating</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => activatePortalAction(ORBITING_PORTAL_SPECS[0])}
            >
              {ORBITING_PORTAL_SPECS[0].ctaLabel}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Beat 2: Longevity & Ghost Nets (Linked to Orbiting Model 02) */}
      <motion.section
        data-beat="2"
        {...revealProps}
        style={{
          minHeight: '76vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '0.9rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-ghost-text)', fontWeight: 600 }}>
              02 · LONGEVITY & GHOST NETS
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('longevity')}
            >
              Zoom 3D Model
            </button>
          </div>
          <p className="display-font" style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.85rem)', lineHeight: 1.28, margin: 0, fontWeight: 500 }}>
            {t('landing.beat2')}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(ghostFindings.length > 0 ? ghostFindings : previewFindings.filter((f) => f.risk.total > 0))
              .slice(0, 3)
              .map((f) => (
                <button
                  key={f.node.id}
                  type="button"
                  onClick={() => {
                    selectNode(f.node.id);
                    navigate('/explore');
                  }}
                  style={{
                    padding: '0.45rem 0.7rem',
                    borderRadius: 10,
                    border: '1px solid var(--panel-border)',
                    background: 'color-mix(in srgb, var(--panel-solid) 65%, transparent)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer'
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.8rem' }}>{f.node.name}</span>
                  <StateBadge state={f.classification.primaryState} />
                </button>
              ))}
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => activatePortalAction(ORBITING_PORTAL_SPECS[1])}
            >
              {ORBITING_PORTAL_SPECS[1].ctaLabel}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Beat 3: Blast Radius & Drift (Linked to Orbiting Model 03) */}
      <motion.section
        data-beat="3"
        {...revealProps}
        style={{
          minHeight: '76vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '0.85rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-fading-text)', fontWeight: 600 }}>
              03 · DRIFT PATH
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('drift')}
            >
              Zoom 3D Model
            </button>
          </div>
          <p className="display-font" style={{ fontSize: 'clamp(1.3rem, 2.5vw, 1.85rem)', lineHeight: 1.28, margin: 0, fontWeight: 500 }}>
            {t('landing.beat3')}
          </p>
          {driftFinding && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              <span className="mono" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {driftFinding.node.name}@{driftFinding.node.version}
              </span>
              <StateBadge state={driftFinding.classification.primaryState} />
              <span>· {driftFinding.blastRadiusIds.length} dependent path(s)</span>
            </div>
          )}
          <div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => activatePortalAction(ORBITING_PORTAL_SPECS[2])}
            >
              {ORBITING_PORTAL_SPECS[2].ctaLabel}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Beat 4: Passport + Multilingual Switch (Linked to Orbiting Model 04) */}
      <motion.section
        data-beat="4"
        {...revealProps}
        style={{
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '1rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-alive-text)', fontWeight: 600 }}>
              04 · {t('passport.title')}
            </span>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary mono"
                style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
                onClick={() => openPortal('passport')}
              >
                Zoom 3D Model
              </button>
              {(['en', 'hi', 'es'] as SupportedLocale[]).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  className={i18n.language === lng ? 'btn-primary' : 'btn-secondary'}
                  style={{ minHeight: 32, padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                  onClick={() => i18n.changeLanguage(lng)}
                >
                  {lng.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <p className="display-font" style={{ fontSize: 'clamp(1.25rem, 2.4vw, 1.75rem)', lineHeight: 1.28, margin: 0, fontWeight: 500 }}>
            {t('landing.beat4')}
          </p>

          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {sampleActions.map((act) => (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  fontSize: '0.9rem',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 10,
                  border: '1px solid var(--panel-border)'
                }}
              >
                <span className="stamp" style={{ color: 'var(--state-alive-text)' }}>
                  {t(`passport.stamps.${act.kind}`)}
                </span>
                <span>{t(act.summaryKey, act.summaryParams)}</span>
              </div>
            ))}
          </div>

          <div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => activatePortalAction(ORBITING_PORTAL_SPECS[3])}
            >
              {ORBITING_PORTAL_SPECS[3].ctaLabel}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Beat 5: Package Autopsy & Verified Brief (Linked to Orbiting Model 05) */}
      <motion.section
        data-beat="5"
        {...revealProps}
        style={{
          minHeight: '76vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '0.9rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-haunted-text)', fontWeight: 600 }}>
              05 · PACKAGE AUTOPSY
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('autopsy')}
            >
              Zoom 3D Model
            </button>
          </div>

          <p className="display-font" style={{ fontSize: 'clamp(1.25rem, 2.4vw, 1.72rem)', lineHeight: 1.28, margin: 0, fontWeight: 500 }}>
            {t('autopsy.worthInvestigating')} {t('autopsy.mattersNote')}
          </p>

          {autopsyFinding && (
            <div
              className="inset-well"
              style={{
                padding: '0.85rem 0.95rem',
                display: 'grid',
                gap: '0.55rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className="mono" style={{ fontWeight: 600 }}>
                  {autopsyFinding.node.name}@{autopsyFinding.node.version}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <StateBadge state={autopsyFinding.classification.primaryState} />
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {t('autopsy.riskScore', { score: autopsyFinding.risk.total })}
                  </span>
                </div>
              </div>
              <RiskBreakdownBar risk={autopsyFinding.risk} />
              {autopsyFinding.node.advisories.length > 0 && (
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  <span className="mono" style={{ color: 'var(--ink)' }}>
                    {autopsyFinding.node.advisories[0].id}
                  </span>
                  {' — '}
                  {autopsyFinding.node.advisories[0].summary}
                </div>
              )}
            </div>
          )}

          <div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => activatePortalAction(ORBITING_PORTAL_SPECS[4])}
            >
              {ORBITING_PORTAL_SPECS[4].ctaLabel}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Beat 6: Atmosphere Switch (Linked to Orbiting Model 06) */}
      <motion.section
        data-beat="6"
        {...revealProps}
        style={{
          minHeight: '66vh',
          display: 'flex',
          alignItems: 'center',
          padding: '2rem clamp(1rem, 3.2vw, 3.25rem)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.75rem',
            borderRadius: 18,
            width: 'min(100%, clamp(320px, 51vw, 760px))',
            display: 'grid',
            gap: '0.9rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-alive-text)', fontWeight: 600 }}>
              06 · {t('themeStudio.title')}
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('atmosphere')}
            >
              Zoom 3D Model
            </button>
          </div>
          <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--ink-muted)' }}>
            {ORBITING_PORTAL_SPECS[5].subtitle}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {Object.entries(THEME_PRESET_LIST).map(([key, def]) => (
              <button
                key={key}
                type="button"
                className="btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.42rem 0.85rem' }}
                onClick={() => applyPreset(key)}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${def.input.waterHex} 50%, ${def.input.glowHex} 50%)`
                  }}
                />
                <span>{def.label}</span>
              </button>
            ))}
            <button type="button" className="btn-primary" onClick={() => setStudioOpen(true)}>
              {t('nav.themeStudio')}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', paddingTop: '0.2rem' }}>
            <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
              Font theme:
            </span>
            {FONT_THEME_LIST.map((ft) => (
              <button
                key={ft.id}
                type="button"
                aria-pressed={fontTheme === ft.id}
                className={fontTheme === ft.id ? 'btn-primary' : 'btn-secondary'}
                style={{ minHeight: 32, padding: '0.26rem 0.7rem', fontSize: '0.76rem', fontFamily: ft.wordmark }}
                onClick={() => setFontTheme(ft.id)}
              >
                {ft.label}
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Beat 7: Bring dependencies back into focus (Connected to Central Constellation Core Sphere) */}
      <motion.section
        data-beat="7"
        {...revealProps}
        style={{
          minHeight: '72vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
          padding: '3rem clamp(1rem, 3.2vw, 3.25rem)',
          gap: '1.25rem',
          pointerEvents: 'none'
        }}
      >
        <div
          className="hud-glass surface-card"
          style={{
            padding: '1.85rem',
            borderRadius: 20,
            width: 'min(100%, clamp(320px, 52vw, 780px))',
            display: 'grid',
            gap: '1rem',
            pointerEvents: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--state-alive-text)', fontWeight: 700 }}>
              {CORE_PORTAL_SPEC.code}
            </span>
            <button
              type="button"
              className="btn-secondary mono"
              style={{ minHeight: 32, padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
              onClick={() => openPortal('core')}
            >
              Zoom Core Sphere
            </button>
          </div>
          <h2 className="canvas-heading" style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.9rem)', maxWidth: '18ch', margin: 0 }}>
            {t('landing.beat7Title')}
          </h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.96rem' }}>
            {CORE_PORTAL_SPEC.subtitle}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button type="button" className="btn-primary" onClick={() => navigate('/scan')}>
              {t('landing.ctaScan')}
            </button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/explore')}>
              {t('landing.ctaSample')}
            </button>
          </div>
        </div>

        <footer
          className="hud-glass"
          style={{
            marginTop: '1.25rem',
            padding: '1rem 1.4rem',
            borderRadius: 14,
            width: 'min(100%, 720px)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1.25rem',
            fontSize: '0.84rem',
            color: 'var(--ink-muted)',
            pointerEvents: 'auto'
          }}
        >
          <span>{t('landing.footer.license')}</span>
          <span>{t('landing.footer.sources')}</span>
          <span>{t('landing.footer.kiro')}</span>
          <span>{t('landing.footer.disclaimer')}</span>
        </footer>
      </motion.section>

      {/* Zoomed-From-3D-Model Feature Modal Overlay */}
      <AnimatePresence>
        {activePortalSpec && (
          <motion.div
            key="portal-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={activePortalSpec.featureTitle}
            initial={noMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={noMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closePortal();
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 35,
              pointerEvents: 'auto',
              background: 'radial-gradient(circle at 65% 48%, transparent 18%, rgba(2, 12, 18, 0.42) 85%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              padding: '5.25rem clamp(1rem, 4.5vw, 4rem) 2rem'
            }}
          >
            <motion.div
              key={activePortalSpec.key}
              className="hud-glass"
              initial={
                noMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.44, x: 96, filter: 'blur(10px)' }
              }
              animate={{ opacity: 1, scale: 1, x: 0, filter: 'blur(0px)' }}
              exit={
                noMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.54, x: 64, filter: 'blur(6px)' }
              }
              transition={noMotion ? { duration: 0.2 } : { duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: 'min(calc(100vw - 2rem), 680px)',
                maxHeight: 'calc(100vh - 6.75rem)',
                overflowY: 'auto',
                padding: '1.65rem',
                borderRadius: 22,
                display: 'grid',
                gap: '0.95rem',
                boxShadow:
                  '0 24px 64px rgba(1, 12, 18, 0.5), 0 0 36px color-mix(in srgb, var(--state-alive) 20%, transparent)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  className="mono"
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: activePortalSpec.accentVar,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <PortalIcon portalKey={activePortalSpec.key} />
                  <span>{activePortalSpec.code}</span>
                </span>
                <button
                  type="button"
                  aria-label="Close 3D modal"
                  className="btn-secondary mono"
                  style={{ minHeight: 34, padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}
                  onClick={closePortal}
                >
                  Close · Esc
                </button>
              </div>

              <h2 className="display-font" style={{ margin: 0, fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)', fontWeight: 600 }}>
                {activePortalSpec.featureTitle}
              </h2>

              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.94rem', lineHeight: 1.5 }}>
                {activePortalSpec.subtitle}
              </p>

              {/* Bound 3D Package Node Context */}
              {activePortalFinding && (
                <div
                  className="inset-well"
                  style={{
                    padding: '0.75rem 0.9rem',
                    display: 'grid',
                    gap: '0.55rem'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem'
                    }}
                  >
                    <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                      {activePortalFinding.node.name}@{activePortalFinding.node.version}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <StateBadge state={activePortalFinding.classification.primaryState} />
                      <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        Risk {activePortalFinding.risk.total}/100
                      </span>
                    </div>
                  </div>
                  {(activePortalSpec.key === 'autopsy' ||
                    activePortalSpec.key === 'drift' ||
                    activePortalSpec.key === 'longevity') && (
                    <RiskBreakdownBar risk={activePortalFinding.risk} />
                  )}
                </div>
              )}

              {/* Feature-specific real data preview inside the zoomed modal */}
              {activePortalSpec.key === 'core' && (
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <div>
                      <div className="display-font" style={{ fontSize: '1.65rem', color: 'var(--state-alive-text)' }}>
                        {totalPackages}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Packages analyzed</div>
                    </div>
                    <div>
                      <div className="display-font" style={{ fontSize: '1.65rem', color: 'var(--state-haunted-text)' }}>
                        {riskyPackages}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Elevated risk nodes</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {ORBITING_PORTAL_SPECS.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        className="btn-secondary mono"
                        style={{ minHeight: 32, padding: '0.25rem 0.6rem', fontSize: '0.72rem' }}
                        onClick={() => openPortal(s.key)}
                      >
                        {s.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activePortalSpec.key === 'scan' && (
                <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', display: 'grid', gap: '0.35rem' }}>
                  <span>
                    Ecosystem: <strong className="mono" style={{ color: 'var(--ink)' }}>{analysis.graph.ecosystem}</strong>
                  </span>
                  <span>
                    {t('landing.snapshotBadge', { date: formattedDate })} · {totalPackages} packages resolved
                  </span>
                </div>
              )}

              {activePortalSpec.key === 'longevity' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {(ghostFindings.length > 0 ? ghostFindings : previewFindings).slice(0, 4).map((f) => (
                    <span
                      key={f.node.id}
                      style={{
                        padding: '0.35rem 0.6rem',
                        borderRadius: 9,
                        border: '1px solid var(--panel-border)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontSize: '0.78rem'
                      }}
                    >
                      <span className="mono">{f.node.name}</span>
                      <StateBadge state={f.classification.primaryState} />
                    </span>
                  ))}
                </div>
              )}

              {activePortalSpec.key === 'drift' && activePortalFinding && (
                <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  Blast radius covers{' '}
                  <strong className="mono" style={{ color: 'var(--ink)' }}>
                    {activePortalFinding.blastRadiusIds.length}
                  </strong>{' '}
                  connected package path(s) flowing upward toward{' '}
                  <span className="mono">{sample.label}</span>.
                </div>
              )}

              {activePortalSpec.key === 'passport' && (
                <div style={{ display: 'grid', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {(['en', 'hi', 'es'] as SupportedLocale[]).map((lng) => (
                      <button
                        key={lng}
                        type="button"
                        className={i18n.language === lng ? 'btn-primary' : 'btn-secondary'}
                        style={{ minHeight: 30, padding: '0.2rem 0.6rem', fontSize: '0.72rem' }}
                        onClick={() => i18n.changeLanguage(lng)}
                      >
                        {lng.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  {sampleActions.map((act) => (
                    <div
                      key={act.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        fontSize: '0.84rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: 10,
                        border: '1px solid var(--panel-border)'
                      }}
                    >
                      <span className="stamp" style={{ color: 'var(--state-alive-text)' }}>
                        {t(`passport.stamps.${act.kind}`)}
                      </span>
                      <span>{t(act.summaryKey, act.summaryParams)}</span>
                    </div>
                  ))}
                </div>
              )}

              {activePortalSpec.key === 'autopsy' && activePortalFinding && (
                <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', display: 'grid', gap: '0.35rem' }}>
                  <span>
                    Advisories recorded: <strong style={{ color: 'var(--ink)' }}>{activePortalFinding.node.advisories.length}</strong>
                  </span>
                  {activePortalFinding.node.advisories[0] && (
                    <span>
                      <strong className="mono" style={{ color: 'var(--ink)' }}>
                        {activePortalFinding.node.advisories[0].id}
                      </strong>
                      {': '}
                      {activePortalFinding.node.advisories[0].summary}
                    </span>
                  )}
                </div>
              )}

              {activePortalSpec.key === 'atmosphere' && (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {Object.entries(THEME_PRESET_LIST).map(([key, def]) => (
                      <button
                        key={key}
                        type="button"
                        className="btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                        onClick={() => applyPreset(key)}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: `linear-gradient(135deg, ${def.input.waterHex} 50%, ${def.input.glowHex} 50%)`
                          }}
                        />
                        <span>{def.label}</span>
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                      Font theme:
                    </span>
                    {FONT_THEME_LIST.map((ft) => (
                      <button
                        key={ft.id}
                        type="button"
                        aria-pressed={fontTheme === ft.id}
                        className={fontTheme === ft.id ? 'btn-primary' : 'btn-secondary'}
                        style={{ minHeight: 30, padding: '0.25rem 0.65rem', fontSize: '0.74rem', fontFamily: ft.wordmark }}
                        onClick={() => setFontTheme(ft.id)}
                      >
                        {ft.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Primary Action + Section Jump + Cycle Controls */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => activatePortalAction(activePortalSpec)}
                >
                  {activePortalSpec.ctaLabel}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => jumpToBeat(activePortalSpec.beat)}
                >
                  Scroll to Beat {activePortalSpec.beat === 7 ? 'Core' : `0${activePortalSpec.beat}`}
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderTop: '1px solid var(--panel-border)',
                  paddingTop: '0.65rem'
                }}
              >
                <button
                  type="button"
                  className="btn-secondary mono"
                  style={{ minHeight: 32, padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}
                  onClick={() => stepPortalCycle(-1)}
                >
                  Prev 3D Model
                </button>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  {activeCycleIdx + 1} / {PORTAL_CYCLE_ORDER.length}
                </span>
                <button
                  type="button"
                  className="btn-secondary mono"
                  style={{ minHeight: 32, padding: '0.25rem 0.7rem', fontSize: '0.74rem' }}
                  onClick={() => stepPortalCycle(1)}
                >
                  Next 3D Model
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
