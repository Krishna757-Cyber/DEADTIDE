import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useAtmosphereStore } from '../data/atmosphereStore';
import {
  CORE_PORTAL_SPEC,
  ORBITING_PORTAL_SPECS,
  pickLandingBindings,
  useLandingPortalStore,
  type LandingPortalSpec
} from '../data/landingPortalStore';
import { useScanStore } from '../data/scanStore';
import { useSceneTheme } from '../theme/useSceneTheme';
import { StateBadge, stateCssColor } from '../ui/StateGlyph';

interface OrbitCoord {
  xPct: number;
  yPct: number;
}

const ORBIT_COORDS: OrbitCoord[] = [
  { xPct: 26, yPct: 23 },
  { xPct: 68, yPct: 16 },
  { xPct: 86, yPct: 45 },
  { xPct: 70, yPct: 79 },
  { xPct: 28, yPct: 81 },
  { xPct: 14, yPct: 50 }
];

/**
 * Rich 2D atmospheric underwater ruins backdrop & interactive constellation overlay
 * rendered when 2D Lite mode is active (zero WebGL cost).
 */
export function LiteBackdrop({ route }: { route: string }) {
  const tokens = useSceneTheme();
  const analysis = useScanStore((s) => s.analysis);
  const { assets, activeIndex, nasaEnabled, loadNasaAssets } = useAtmosphereStore();
  const { activePortalKey, scrollBeat, openPortal } = useLandingPortalStore();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const allowMotion = !reduced && tokens.scene.motion !== 'off';

  useEffect(() => {
    loadNasaAssets('ocean currents earth');
  }, [loadNasaAssets]);

  const activeAsset = assets[activeIndex];
  const nasaImage =
    nasaEnabled && activeAsset && activeAsset.nasaId !== 'LOCAL-OCEAN-01' ? activeAsset.imageUrl : null;

  const backdropSrc = tokens.isDark
    ? '/textures/abyss-ruins-backdrop.jpg'
    : '/textures/daybreak-ruins-backdrop.jpg';

  const bindings = useMemo(() => pickLandingBindings(analysis), [analysis]);
  const rootFinding = analysis.findingsById[analysis.graph.rootId];
  const isLanding = route === '/';
  const rayStrength = Math.max(0.18, tokens.scene.lightRays);

  const renderOrbitItem = (spec: LandingPortalSpec, idx: number) => {
    const coord = ORBIT_COORDS[idx] ?? ORBIT_COORDS[0];
    const nodeId = bindings.portalToNodeId[spec.key];
    const finding = nodeId ? analysis.findingsById[nodeId] : undefined;
    const nodeState = finding?.classification.primaryState ?? 'Unknown';
    const accent = stateCssColor(nodeState);
    const isActive =
      activePortalKey === spec.key || scrollBeat === spec.beat || hoveredKey === spec.key;

    return (
      <button
        key={spec.key}
        type="button"
        onClick={() => openPortal(spec.key)}
        onMouseEnter={() => setHoveredKey(spec.key)}
        onMouseLeave={() => setHoveredKey(null)}
        onFocus={() => setHoveredKey(spec.key)}
        onBlur={() => setHoveredKey(null)}
        aria-label={`${spec.code}: ${spec.featureTitle}${finding ? ` (${finding.node.name})` : ''}`}
        className="hud-glass lite-node-btn"
        style={{
          position: 'absolute',
          left: `${coord.xPct}%`,
          top: `${coord.yPct}%`,
          transform: `translate(-50%, -50%) scale(${isActive ? 1.07 : 1})`,
          borderRadius: 16,
          padding: '0.5rem 0.72rem',
          minWidth: 126,
          display: 'grid',
          gap: '0.2rem',
          textAlign: 'left',
          cursor: 'pointer',
          pointerEvents: 'auto',
          zIndex: isActive ? 6 : 3,
          borderColor: isActive
            ? accent
            : 'color-mix(in srgb, var(--panel-border) 90%, transparent)',
          boxShadow: isActive
            ? `0 12px 32px rgba(2, 16, 22, 0.32), 0 0 22px color-mix(in srgb, ${accent} 34%, transparent)`
            : undefined
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
          <span className="mono" style={{ fontSize: '0.66rem', fontWeight: 700, color: accent }}>
            {spec.code}
          </span>
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: accent,
              boxShadow: `0 0 8px ${accent}`
            }}
          />
        </div>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.2 }}>
          {spec.featureTitle.split(' & ')[0]}
        </span>
        {finding && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
              {finding.node.name}
            </span>
            <StateBadge state={finding.classification.primaryState} />
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      aria-hidden={!isLanding}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        background: `linear-gradient(180deg, var(--water-top) 0%, var(--water-mid) 48%, var(--water-floor) 100%)`
      }}
    >
      {/* Curated Underwater Sunken Ruins Atmospheric Photograph */}
      <img
        src={backdropSrc}
        alt=""
        style={{
          position: 'absolute',
          inset: '-3%',
          width: '106%',
          height: '106%',
          objectFit: 'cover',
          objectPosition: 'center center',
          opacity: tokens.isDark ? 0.56 : 0.44,
          filter: tokens.isDark ? 'saturate(1.1) contrast(1.06)' : 'saturate(0.95) brightness(1.08)',
          transform: allowMotion
            ? `translate3d(0, ${-scrollBeat * 6}px, 0) scale(1.03)`
            : 'scale(1.02)',
          transition: allowMotion ? 'transform 500ms var(--ease-water), opacity 280ms ease' : 'opacity 220ms ease'
        }}
      />

      {/* Optional NASA Ocean Satellite Imagery Layer */}
      {nasaImage && (
        <img
          src={nasaImage}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.14,
            mixBlendMode: tokens.isDark ? 'screen' : 'soft-light'
          }}
        />
      )}

      {/* Atmospheric Depth & Readability Gradient Scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: tokens.isDark
            ? `radial-gradient(circle at 72% 46%, color-mix(in srgb, var(--state-alive) 16%, transparent) 0%, transparent 45%), linear-gradient(95deg, color-mix(in srgb, var(--water-floor) 78%, transparent) 0%, color-mix(in srgb, var(--water-mid) 44%, transparent) 52%, color-mix(in srgb, var(--water-floor) 64%, transparent) 100%)`
            : `radial-gradient(circle at 72% 46%, color-mix(in srgb, var(--state-alive) 18%, transparent) 0%, transparent 48%), linear-gradient(95deg, color-mix(in srgb, var(--water-top) 78%, transparent) 0%, color-mix(in srgb, var(--water-mid) 40%, transparent) 54%, color-mix(in srgb, var(--water-mid) 58%, transparent) 100%)`
        }}
      />

      {/* Diagonal Sunbeam Light Shafts */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: rayStrength * (tokens.isDark ? 0.34 : 0.48),
          background:
            'repeating-linear-gradient(112deg, transparent 0%, transparent 11%, rgba(235, 255, 250, 0.24) 15%, transparent 21%, transparent 32%)',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 68%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 68%, transparent 100%)'
        }}
      />

      {/* Interactive 2D Dependency Constellation on Right Side of Landing */}
      {isLanding && (
        <div
          className="lite-constellation-stage"
          aria-label="Interactive 2D dependency constellation"
          style={{
            position: 'fixed',
            top: '5.5rem',
            bottom: '2.5rem',
            right: '4.5rem',
            width: 'min(42vw, 620px)',
            pointerEvents: 'none',
            zIndex: 4
          }}
        >
          {/* SVG Conduits & Orbital Sonar Rings */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible',
              pointerEvents: 'none'
            }}
          >
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="var(--panel-border)"
              strokeDasharray="1.4 1.8"
              strokeWidth="0.32"
            />
            <circle
              cx="50"
              cy="50"
              r="22"
              fill="none"
              stroke="color-mix(in srgb, var(--state-alive) 34%, transparent)"
              strokeWidth="0.28"
            />
            {ORBITING_PORTAL_SPECS.map((spec, idx) => {
              const coord = ORBIT_COORDS[idx] ?? ORBIT_COORDS[0];
              const nodeId = bindings.portalToNodeId[spec.key];
              const finding = nodeId ? analysis.findingsById[nodeId] : undefined;
              const nodeState = finding?.classification.primaryState ?? 'Unknown';
              const isHighlighted =
                activePortalKey === spec.key || scrollBeat === spec.beat || hoveredKey === spec.key;
              const midX = (50 + coord.xPct) * 0.5;
              const midY = (50 + coord.yPct) * 0.5 - 5;
              return (
                <path
                  key={spec.key}
                  d={`M 50 50 Q ${midX} ${midY} ${coord.xPct} ${coord.yPct}`}
                  fill="none"
                  stroke={isHighlighted ? stateCssColor(nodeState) : 'var(--panel-top-highlight)'}
                  strokeWidth={isHighlighted ? '0.68' : '0.34'}
                  strokeOpacity={isHighlighted ? 0.92 : 0.45}
                />
              );
            })}
          </svg>

          {/* Central Core Orb Button */}
          <button
            type="button"
            onClick={() => openPortal('core')}
            onMouseEnter={() => setHoveredKey('core')}
            onMouseLeave={() => setHoveredKey(null)}
            onFocus={() => setHoveredKey('core')}
            onBlur={() => setHoveredKey(null)}
            aria-label={`${CORE_PORTAL_SPEC.code}: ${CORE_PORTAL_SPEC.featureTitle}`}
            className="hud-glass lite-node-btn"
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: `translate(-50%, -50%) scale(${
                activePortalKey === 'core' || scrollBeat === 7 || hoveredKey === 'core' ? 1.07 : 1
              })`,
              width: 158,
              height: 158,
              borderRadius: '50%',
              padding: '0.85rem',
              display: 'grid',
              placeContent: 'center',
              textAlign: 'center',
              gap: '0.28rem',
              cursor: 'pointer',
              pointerEvents: 'auto',
              zIndex: 5,
              borderColor:
                activePortalKey === 'core' || scrollBeat === 7 || hoveredKey === 'core'
                  ? 'var(--focus-ring)'
                  : 'color-mix(in srgb, var(--state-alive) 45%, var(--panel-border))',
              boxShadow:
                '0 0 42px color-mix(in srgb, var(--state-alive) 24%, transparent), inset 0 1px 0 var(--panel-top-highlight)'
            }}
          >
            <span className="mono" style={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--state-alive-text)' }}>
              {CORE_PORTAL_SPEC.code}
            </span>
            <span className="display-font" style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--ink)' }}>
              {rootFinding?.node.name ?? 'DEADTIDE Core'}
            </span>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
              Click to zoom in
            </span>
          </button>

          {/* 6 Orbiting Interactive Feature Nodes */}
          {ORBITING_PORTAL_SPECS.map((spec, idx) => renderOrbitItem(spec, idx))}
        </div>
      )}
    </div>
  );
}
