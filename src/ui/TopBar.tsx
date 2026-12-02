import { useTranslation } from 'react-i18next';
import type { SupportedLocale } from '../i18n';
import { FONT_THEMES, type FontThemeId } from '../theme/tokens';
import { useThemeStore } from '../theme/useSceneTheme';

function NavIcon({ path }: { path: string }) {
  if (path === '/') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  if (path === '/scan') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
  }
  if (path === '/explore') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 2 3 7v10l9 5 9-5V7z" />
        <path d="M3 7l9 5 9-5M12 12v10" />
      </svg>
    );
  }
  if (path === '/passport') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

export function TopBar({
  route,
  navigate
}: {
  route: string;
  navigate: (r: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { tokens, fontTheme, setFontTheme, setMode, setStudioOpen, studioOpen, liteMode, setLiteMode } =
    useThemeStore();

  const toggleTheme = () => {
    const next = tokens.isDark ? 'daybreak' : 'abyss';
    setMode(next);
  };

  const FONT_ORDER: FontThemeId[] = ['editorial', 'kinetic', 'telemetry'];
  const cycleFontTheme = () => {
    const idx = FONT_ORDER.indexOf(fontTheme);
    setFontTheme(FONT_ORDER[(idx + 1) % FONT_ORDER.length]);
  };

  const navItems = [
    { path: '/', label: t('nav.landing') },
    { path: '/scan', label: t('nav.scan') },
    { path: '/explore', label: t('nav.explorer') },
    { path: '/passport', label: t('nav.passport') },
    { path: '/about', label: t('nav.about') }
  ];

  const themeLabel =
    tokens.mode === 'abyss'
      ? 'Abyss'
      : tokens.mode === 'daybreak'
        ? 'Daybreak'
        : tokens.isDark
          ? 'Custom Dark'
          : 'Custom Light';

  return (
    <header
      className="no-print"
      style={{
        position: 'fixed',
        top: '0.75rem',
        left: '1rem',
        right: '1rem',
        zIndex: 40,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '0.75rem',
        pointerEvents: 'none',
        flexWrap: 'wrap'
      }}
    >
      <nav
        aria-label="Primary"
        className="hud-glass dock-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.15rem',
          padding: '0.25rem 0.45rem',
          pointerEvents: 'auto'
        }}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className="brand-wordmark"
          style={{
            background: 'none',
            border: 'none',
            fontWeight: 700,
            fontSize: '0.92rem',
            letterSpacing: '-0.02em',
            padding: '0.35rem 0.7rem',
            cursor: 'pointer',
            color: 'var(--ink)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--state-alive)" strokeWidth="2.2" aria-hidden="true">
            <path d="M2 15c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 4.5-2.5 5-1" />
            <path d="M5 10a7 7 0 0 1 13-2" />
          </svg>
          DEADTIDE
        </button>

        <span aria-hidden="true" style={{ width: 1, height: 18, background: 'var(--panel-border)', margin: '0 0.2rem' }} />

        {navItems.map((item) => {
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              aria-current={active ? 'page' : undefined}
              style={{
                background: active
                  ? 'color-mix(in srgb, var(--btn-primary-bg) 18%, transparent)'
                  : 'transparent',
                color: active ? 'var(--ink)' : 'var(--ink-muted)',
                border: active
                  ? '1px solid color-mix(in srgb, var(--btn-primary-bg) 42%, transparent)'
                  : '1px solid transparent',
                borderRadius: 10,
                padding: '0.35rem 0.75rem',
                cursor: 'pointer',
                fontSize: '0.84rem',
                fontWeight: active ? 600 : 500,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'background 200ms ease, color 200ms ease'
              }}
            >
              <NavIcon path={item.path} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div
        className="hud-glass dock-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.2rem',
          padding: '0.25rem 0.5rem',
          pointerEvents: 'auto'
        }}
      >
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', paddingLeft: '0.3rem' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-muted)" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
          <select
            aria-label="Language"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value as SupportedLocale)}
            className="mono"
            style={{
              background: 'transparent',
              color: 'var(--ink)',
              border: 'none',
              padding: '0.35rem 0.35rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <option value="en" style={{ color: '#07222D', background: '#FFFFFF' }}>EN</option>
            <option value="hi" style={{ color: '#07222D', background: '#FFFFFF' }}>HI</option>
            <option value="es" style={{ color: '#07222D', background: '#FFFFFF' }}>ES</option>
          </select>
        </label>

        <span aria-hidden="true" style={{ width: 1, height: 16, background: 'var(--panel-border)' }} />

        <button
          type="button"
          onClick={cycleFontTheme}
          title={`Font Theme: ${FONT_THEMES[fontTheme].label} (${FONT_THEMES[fontTheme].tagline})`}
          aria-label={`Switch font theme (current: ${FONT_THEMES[fontTheme].label})`}
          style={{
            background: 'transparent',
            color: 'var(--ink)',
            border: 'none',
            borderRadius: 10,
            padding: '0.35rem 0.55rem',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem'
          }}
        >
          <span className="brand-wordmark" style={{ fontSize: '0.84rem' }}>Aa</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          style={{
            background: 'transparent',
            color: 'var(--ink)',
            border: 'none',
            borderRadius: 10,
            padding: '0.35rem 0.65rem',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          {tokens.isDark ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
          <span>{themeLabel}</span>
        </button>

        <button
          type="button"
          aria-expanded={studioOpen}
          onClick={() => setStudioOpen(!studioOpen)}
          style={{
            background: studioOpen
              ? 'color-mix(in srgb, var(--btn-primary-bg) 18%, transparent)'
              : 'transparent',
            color: 'var(--ink)',
            border: 'none',
            borderRadius: 10,
            padding: '0.35rem 0.65rem',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 500
          }}
        >
          {t('nav.themeStudio')}
        </button>

        <button
          type="button"
          aria-pressed={liteMode}
          onClick={() => setLiteMode(!liteMode)}
          style={{
            background: liteMode
              ? 'color-mix(in srgb, var(--btn-primary-bg) 20%, transparent)'
              : 'transparent',
            color: 'var(--ink)',
            border: 'none',
            borderRadius: 10,
            padding: '0.35rem 0.65rem',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 500
          }}
        >
          {t('nav.liteMode')}
        </button>
      </div>
    </header>
  );
}
