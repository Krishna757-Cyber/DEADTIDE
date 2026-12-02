import { useTranslation } from 'react-i18next';
import type { PackageState } from '../engine';

export function stateCssColor(state: PackageState): string {
  switch (state) {
    case 'Alive':
      return 'var(--state-alive-text)';
    case 'Fading':
      return 'var(--state-fading-text)';
    case 'Ghost net':
      return 'var(--state-ghost-text)';
    case 'Haunted':
      return 'var(--state-haunted-text)';
    case 'Possessed':
      return 'var(--state-possessed-text)';
    default:
      return 'var(--state-unknown-text)';
  }
}

export function StateGlyph({ state, size = 16 }: { state: PackageState; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {state === 'Alive' && (
        <circle cx="10" cy="10" r="6.5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="2" />
      )}
      {state === 'Fading' && (
        <>
          <circle cx="10" cy="10" r="4" fill="currentColor" fillOpacity="0.4" />
          <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
        </>
      )}
      {state === 'Ghost net' && (
        <>
          <path d="M3 7L10 3L17 7L17 13L10 17L3 13Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 7L17 13M17 7L3 13M10 3V17" stroke="currentColor" strokeWidth="1" opacity="0.7" />
        </>
      )}
      {state === 'Haunted' && (
        <>
          <circle cx="10" cy="10" r="4.5" fill="currentColor" />
          <path d="M2 10L5 7L8 12L12 6L15 12L18 9" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
      {state === 'Possessed' && (
        <>
          <rect x="4" y="4" width="12" height="12" transform="rotate(45 10 10)" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10" cy="10" r="3" fill="currentColor" />
        </>
      )}
      {state === 'Unknown' && (
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.5 2.5" />
      )}
    </svg>
  );
}

export function StateBadge({ state }: { state: PackageState }) {
  const { t } = useTranslation();
  const color = stateCssColor(state);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        color,
        border: `1px solid ${color}`,
        borderRadius: '999px',
        padding: '0.15rem 0.6rem',
        fontSize: '0.82rem',
        fontWeight: 600,
        lineHeight: 1.3
      }}
    >
      <StateGlyph state={state} size={14} />
      <span>{t(`states.${state}`)}</span>
    </span>
  );
}
