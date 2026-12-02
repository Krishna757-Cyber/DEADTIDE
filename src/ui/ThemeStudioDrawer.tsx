import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  FONT_THEME_LIST,
  FONT_THEMES,
  THEME_PRESET_LIST,
  contrastRatio,
  type MotionLevel,
  type ScenePreset
} from '../theme/tokens';
import { useAtmosphereStore } from '../data/atmosphereStore';
import { useThemeStore } from '../theme/useSceneTheme';
import { useQualityStore, type QualityTier } from '../world/QualityManager';
import { StudioPreviewCanvas } from '../world/StudioPreviewCanvas';

export function ThemeStudioDrawer() {
  const { t } = useTranslation();
  const { tokens, customInput, fontTheme, studioOpen, liteMode, setStudioOpen, setCustomInput, setFontTheme, applyPreset } =
    useThemeStore();
  const { tier, fps, setTier } = useQualityStore();
  const {
    assets,
    activeIndex,
    nasaEnabled,
    loading: nasaLoading,
    loadNasaAssets,
    setActiveIndex,
    setNasaEnabled
  } = useAtmosphereStore();
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();

  if (!studioOpen) return null;

  const canvasRatio = contrastRatio(tokens.canvasInk, tokens.waterMid).toFixed(1);
  const panelRatio = contrastRatio(tokens.ink, tokens.panelSolid).toFixed(1);
  const activeAsset = assets[activeIndex];

  const copyThemeLink = () => {
    const encoded = btoa(JSON.stringify(customInput));
    const url = `${window.location.origin}${window.location.pathname}?theme=${encodeURIComponent(encoded)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.aside
      initial={reduced ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
      aria-label={t('themeStudio.title')}
      className="hud-glass autopsy-dock no-print"
      style={{
        position: 'fixed',
        top: '4.5rem',
        right: 0,
        bottom: '1rem',
        width: 'min(390px, 92vw)',
        padding: '1.35rem',
        overflowY: 'auto',
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem' }}>{t('themeStudio.title')}</h2>
          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--state-alive-text)', marginTop: '0.2rem' }}>
            AA Contrast: {canvasRatio}:1 water · {panelRatio}:1 panel
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '0.4rem 0.9rem' }}
          onClick={() => setStudioOpen(false)}
          aria-label="Close"
        >
          Esc
        </button>
      </div>

      {/* Live 3D Studio Preview */}
      {!liteMode && <StudioPreviewCanvas />}

      {/* Live NASA Ocean & Earth Media Layer */}
      <div
        style={{
          border: '1px solid var(--panel-border)',
          borderRadius: 12,
          padding: '0.75rem',
          display: 'grid',
          gap: '0.55rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>NASA Ocean Atmosphere</span>
          <button
            type="button"
            className={nasaEnabled ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '0.2rem 0.65rem', fontSize: '0.74rem', minHeight: 30 }}
            onClick={() => setNasaEnabled(!nasaEnabled)}
          >
            {nasaEnabled ? 'Active' : 'Off'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {['ocean currents earth', 'coral reef ocean', 'deep ocean earth'].map((q) => (
            <button
              key={q}
              type="button"
              className="btn-secondary"
              disabled={nasaLoading}
              style={{ padding: '0.22rem 0.55rem', fontSize: '0.72rem', minHeight: 28 }}
              onClick={() => loadNasaAssets(q)}
            >
              {q.split(' ')[0]}
            </button>
          ))}
        </div>

        {assets.length > 0 && (
          <select
            aria-label="Select NASA Ocean Backdrop"
            value={activeIndex}
            onChange={(e) => setActiveIndex(Number(e.target.value))}
            style={{
              padding: '0.42rem 0.55rem',
              background: 'var(--panel-solid)',
              color: 'var(--ink)',
              border: '1px solid var(--panel-border)',
              borderRadius: 8,
              fontSize: '0.78rem'
            }}
          >
            {assets.map((a, idx) => (
              <option key={a.nasaId} value={idx}>
                [{a.mediaType.toUpperCase()}] {a.title.slice(0, 42)}
              </option>
            ))}
          </select>
        )}

        {activeAsset && (
          <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
            Source:{' '}
            <a href={activeAsset.sourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--state-alive-text)' }}>
              {activeAsset.nasaId}
            </a>
          </div>
        )}
      </div>

      {/* Typography & Font Theme Switcher */}
      <div
        className="inset-well"
        style={{
          padding: '0.75rem',
          display: 'grid',
          gap: '0.55rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Typography Theme</span>
          <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--state-alive-text)' }}>
            {FONT_THEMES[fontTheme].label}
          </span>
        </div>
        <div style={{ display: 'grid', gap: '0.35rem' }}>
          {FONT_THEME_LIST.map((ft) => {
            const active = fontTheme === ft.id;
            return (
              <button
                key={ft.id}
                type="button"
                aria-pressed={active}
                className={active ? 'btn-primary' : 'btn-secondary'}
                style={{
                  padding: '0.42rem 0.7rem',
                  textAlign: 'left',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                onClick={() => setFontTheme(ft.id)}
              >
                <span style={{ fontFamily: ft.wordmark, fontWeight: 700, fontSize: '0.8rem' }}>
                  {ft.label}
                </span>
                <span style={{ fontFamily: ft.mono, fontSize: '0.68rem', opacity: active ? 0.9 : 0.72 }}>
                  Abc · 1.0
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: '0.45rem', fontWeight: 600 }}>
          {t('themeStudio.presets')}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {Object.entries(THEME_PRESET_LIST).map(([key, def]) => (
            <button
              key={key}
              type="button"
              className="btn-secondary"
              style={{
                padding: '0.35rem 0.75rem',
                fontSize: '0.84rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem'
              }}
              onClick={() => applyPreset(key)}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${def.input.waterHex} 50%, ${def.input.glowHex} 50%)`,
                  border: '1px solid var(--panel-border)'
                }}
              />
              <span>{def.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{t('themeStudio.baseMode')}:</span>
        <button
          type="button"
          className={tokens.isDark ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '0.35rem 0.9rem' }}
          onClick={() => setCustomInput({ baseMode: 'dark' })}
        >
          {t('themeStudio.dark')}
        </button>
        <button
          type="button"
          className={!tokens.isDark ? 'btn-primary' : 'btn-secondary'}
          style={{ padding: '0.35rem 0.9rem' }}
          onClick={() => setCustomInput({ baseMode: 'light' })}
        >
          {t('themeStudio.light')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.6rem' }}>
        <label style={{ fontSize: '0.8rem', display: 'grid', gap: '0.3rem', fontWeight: 600 }}>
          {t('themeStudio.waterColor')}
          <input
            type="color"
            value={customInput.waterHex}
            onChange={(e) => setCustomInput({ waterHex: e.target.value })}
            style={{
              width: '100%',
              height: 44,
              border: '1px solid var(--panel-border)',
              borderRadius: 8,
              background: 'transparent',
              cursor: 'pointer'
            }}
          />
        </label>
        <label style={{ fontSize: '0.8rem', display: 'grid', gap: '0.3rem', fontWeight: 600 }}>
          {t('themeStudio.glowColor')}
          <input
            type="color"
            value={customInput.glowHex}
            onChange={(e) => setCustomInput({ glowHex: e.target.value })}
            style={{
              width: '100%',
              height: 44,
              border: '1px solid var(--panel-border)',
              borderRadius: 8,
              background: 'transparent',
              cursor: 'pointer'
            }}
          />
        </label>
        <label style={{ fontSize: '0.8rem', display: 'grid', gap: '0.3rem', fontWeight: 600 }}>
          {t('themeStudio.alertColor')}
          <input
            type="color"
            value={customInput.alertHex}
            onChange={(e) => setCustomInput({ alertHex: e.target.value })}
            style={{
              width: '100%',
              height: 44,
              border: '1px solid var(--panel-border)',
              borderRadius: 8,
              background: 'transparent',
              cursor: 'pointer'
            }}
          />
        </label>
      </div>

      <label style={{ fontSize: '0.85rem', display: 'grid', gap: '0.25rem' }}>
        <span>
          {t('themeStudio.depthFog')}{' '}
          <span className="mono" style={{ color: 'var(--ink-muted)' }}>
            ({Math.round(tokens.scene.depthFog * 100)}%)
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={customInput.depthFog}
          style={{ accentColor: 'var(--btn-primary-bg)' }}
          onChange={(e) => setCustomInput({ depthFog: Number(e.target.value) })}
        />
      </label>

      <label style={{ fontSize: '0.85rem', display: 'grid', gap: '0.25rem' }}>
        <span>
          {t('themeStudio.lightRays')}{' '}
          <span className="mono" style={{ color: 'var(--ink-muted)' }}>
            ({Math.round(tokens.scene.lightRays * 100)}%)
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={customInput.lightRays}
          style={{ accentColor: 'var(--btn-primary-bg)' }}
          onChange={(e) => setCustomInput({ lightRays: Number(e.target.value) })}
        />
      </label>

      <label style={{ fontSize: '0.85rem', display: 'grid', gap: '0.25rem' }}>
        <span>
          {t('themeStudio.particles')}{' '}
          <span className="mono" style={{ color: 'var(--ink-muted)' }}>
            ({Math.round(tokens.scene.particleDensity * 100)}%)
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={customInput.particleDensity}
          style={{ accentColor: 'var(--btn-primary-bg)' }}
          onChange={(e) => setCustomInput({ particleDensity: Number(e.target.value) })}
        />
      </label>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
        <label style={{ fontSize: '0.84rem', display: 'grid', gap: '0.25rem' }}>
          {t('themeStudio.motion')}
          <select
            value={customInput.motion}
            onChange={(e) => setCustomInput({ motion: e.target.value as MotionLevel })}
            style={{
              padding: '0.5rem 0.6rem',
              background: 'var(--panel-solid)',
              color: 'var(--ink)',
              border: '1px solid var(--panel-border)',
              borderRadius: 10
            }}
          >
            <option value="off">Off</option>
            <option value="calm">Calm</option>
            <option value="full">Full</option>
          </select>
        </label>

        <label style={{ fontSize: '0.84rem', display: 'grid', gap: '0.25rem' }}>
          Scene preset
          <select
            value={customInput.preset}
            onChange={(e) => setCustomInput({ preset: e.target.value as ScenePreset })}
            style={{
              padding: '0.5rem 0.6rem',
              background: 'var(--panel-solid)',
              color: 'var(--ink)',
              border: '1px solid var(--panel-border)',
              borderRadius: 10
            }}
          >
            <option value="open-ocean">Open Ocean</option>
            <option value="sunken-necropolis">Sunken Necropolis</option>
            <option value="trench-lights">Trench Lights</option>
          </select>
        </label>
      </div>

      <label style={{ fontSize: '0.84rem', display: 'grid', gap: '0.25rem' }}>
        <span>
          3D Quality Tier <span className="mono" style={{ color: 'var(--ink-muted)' }}>({fps} fps)</span>
        </span>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as QualityTier)}
          style={{
            padding: '0.5rem 0.6rem',
            background: 'var(--panel-solid)',
            color: 'var(--ink)',
            border: '1px solid var(--panel-border)',
            borderRadius: 10
          }}
        >
          <option value="Low">Low (600 particles)</option>
          <option value="Medium">Medium (2,000 particles)</option>
          <option value="High">High (5,000 particles)</option>
        </select>
      </label>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
        <button
          type="button"
          className="btn-secondary"
          style={{ flex: 1 }}
          onClick={() => applyPreset('abyss')}
        >
          {t('themeStudio.reset')}
        </button>
        <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={copyThemeLink}>
          {copied ? t('autopsy.copied') : t('themeStudio.copyLink')}
        </button>
      </div>
    </motion.aside>
  );
}
