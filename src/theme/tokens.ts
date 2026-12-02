export type ThemeMode = 'abyss' | 'daybreak' | 'custom';
export type MotionLevel = 'off' | 'calm' | 'full';
export type ScenePreset = 'open-ocean' | 'sunken-necropolis' | 'trench-lights';
export type FontThemeId = 'editorial' | 'kinetic' | 'telemetry';

export interface FontThemeDefinition {
  id: FontThemeId;
  label: string;
  tagline: string;
  wordmark: string;
  display: string;
  body: string;
  mono: string;
}

export const FONT_THEMES: Record<FontThemeId, FontThemeDefinition> = {
  editorial: {
    id: 'editorial',
    label: 'Oceanic Editorial',
    tagline: 'Unbounded · Instrument Sans · JetBrains Mono',
    wordmark: "'Unbounded', 'Space Grotesk', system-ui, sans-serif",
    display: "'Instrument Sans', 'Space Grotesk', system-ui, sans-serif",
    body: "'Instrument Sans', 'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace"
  },
  kinetic: {
    id: 'kinetic',
    label: 'Cyber Kinetic',
    tagline: 'Unbounded Display · Inter · JetBrains Mono',
    wordmark: "'Unbounded', 'Space Grotesk', system-ui, sans-serif",
    display: "'Unbounded', 'Space Grotesk', system-ui, sans-serif",
    body: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace"
  },
  telemetry: {
    id: 'telemetry',
    label: 'Swiss Telemetry',
    tagline: 'Space Grotesk · Inter · IBM Plex Mono',
    wordmark: "'Space Grotesk', system-ui, sans-serif",
    display: "'Space Grotesk', system-ui, sans-serif",
    body: "'Inter', system-ui, sans-serif",
    mono: "'IBM Plex Mono', ui-monospace, monospace"
  }
};

export const FONT_THEME_LIST: FontThemeDefinition[] = Object.values(FONT_THEMES);

export interface ThemeTokens {
  mode: ThemeMode;
  isDark: boolean;
  waterTop: string;
  waterMid: string;
  waterFloor: string;
  ink: string;
  inkMuted: string;
  canvasInk: string;
  canvasInkMuted: string;
  panel: string;
  panelSolid: string;
  panelBorder: string;
  panelTopHighlight: string;
  focusRing: string;
  btnPrimaryBg: string;
  btnPrimaryInk: string;
  states: {
    alive: string;
    aliveText: string;
    fading: string;
    fadingText: string;
    ghost: string;
    ghostText: string;
    haunted: string;
    hauntedText: string;
    possessed: string;
    possessedText: string;
    unknown: string;
    unknownText: string;
  };
  scene: {
    depthFog: number; // 0..1
    lightRays: number; // 0..1
    particleDensity: number; // 0..1
    preset: ScenePreset;
    motion: MotionLevel;
  };
}

export interface CustomThemeInput {
  baseMode: 'dark' | 'light';
  waterHex: string;
  glowHex: string;
  alertHex: string;
  depthFog: number;
  lightRays: number;
  particleDensity: number;
  motion: MotionLevel;
  preset: ScenePreset;
}

export interface PresetDefinition {
  label: string;
  input: CustomThemeInput;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/**
 * Adjusts a foreground color toward white or deep ink
 * until it meets the target WCAG contrast ratio against bgHex.
 */
export function enforceContrast(fgHex: string, bgHex: string, minRatio = 4.5): string {
  if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const whiteContrast = contrastRatio('#FFFFFF', bgHex);
  const blackContrast = contrastRatio('#041118', bgHex);
  const target = whiteContrast >= blackContrast ? '#FFFFFF' : '#041118';
  let lo = 0;
  let hi = 1;
  let best = target;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const candidate = mixHex(fgHex, target, mid);
    if (contrastRatio(candidate, bgHex) >= minRatio) {
      best = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

/**
 * Ensures foreground color satisfies minRatio against BOTH background colors.
 */
function enforceContrastBoth(
  fgHex: string,
  bg1: string,
  bg2: string,
  minRatio = 4.5
): string {
  if (contrastRatio(fgHex, bg1) >= minRatio && contrastRatio(fgHex, bg2) >= minRatio) {
    return fgHex;
  }
  const c1 = enforceContrast(fgHex, bg1, minRatio);
  if (contrastRatio(c1, bg2) >= minRatio) return c1;
  const c2 = enforceContrast(fgHex, bg2, minRatio);
  if (contrastRatio(c2, bg1) >= minRatio) return c2;
  // Pick pure white or deep ink depending on whichever achieves higher worst-case contrast
  const wMin = Math.min(contrastRatio('#FFFFFF', bg1), contrastRatio('#FFFFFF', bg2));
  const bMin = Math.min(contrastRatio('#041118', bg1), contrastRatio('#041118', bg2));
  return wMin >= bMin ? '#FFFFFF' : '#041118';
}

export const ABYSS_THEME: ThemeTokens = {
  mode: 'abyss',
  isDark: true,
  waterTop: '#16968D',
  waterMid: '#0A4B52',
  waterFloor: '#042026',
  ink: '#F2FCF9',
  inkMuted: '#BCE0DB',
  canvasInk: '#F6FFFD',
  canvasInkMuted: '#C5E9E3',
  panel: 'rgba(8, 48, 54, 0.38)',
  panelSolid: '#083036',
  panelBorder: 'rgba(115, 255, 226, 0.36)',
  panelTopHighlight: 'rgba(195, 255, 240, 0.56)',
  focusRing: '#4FFFC9',
  btnPrimaryBg: '#4FFFC9',
  btnPrimaryInk: '#031917',
  states: {
    alive: '#4FFFC9',
    aliveText: '#5AFFCE',
    fading: '#F5C451',
    fadingText: '#F7CD68',
    ghost: '#AFC6D4',
    ghostText: '#D2E3ED',
    haunted: '#FF5A3C',
    hauntedText: '#FF8A73',
    possessed: '#9B6BFF',
    possessedText: '#C5A8FF',
    unknown: '#7A8E9E',
    unknownText: '#B7C6D4'
  },
  scene: {
    depthFog: 0.58,
    lightRays: 0.85,
    particleDensity: 0.8,
    preset: 'sunken-necropolis',
    motion: 'calm'
  }
};

export const DAYBREAK_THEME: ThemeTokens = {
  mode: 'daybreak',
  isDark: false,
  waterTop: '#DCF8F4',
  waterMid: '#8EDAD2',
  waterFloor: '#3E9496',
  ink: '#07242A',
  inkMuted: '#1E4C54',
  canvasInk: '#052026',
  canvasInkMuted: '#15444C',
  panel: 'rgba(235, 252, 249, 0.68)',
  panelSolid: '#EBFCF9',
  panelBorder: 'rgba(0, 128, 108, 0.28)',
  panelTopHighlight: 'rgba(255, 255, 255, 0.96)',
  focusRing: '#007A65',
  btnPrimaryBg: '#007360',
  btnPrimaryInk: '#FFFFFF',
  states: {
    alive: '#00A98F',
    aliveText: '#005E4E',
    fading: '#B87900',
    fadingText: '#754C00',
    ghost: '#476575',
    ghostText: '#2E4552',
    haunted: '#D1381B',
    hauntedText: '#9E230C',
    possessed: '#6A3FD8',
    possessedText: '#4F28B0',
    unknown: '#5B6D80',
    unknownText: '#3A4A5A'
  },
  scene: {
    depthFog: 0.32,
    lightRays: 0.88,
    particleDensity: 0.6,
    preset: 'open-ocean',
    motion: 'calm'
  }
};

export const THEME_PRESET_LIST: Record<string, PresetDefinition> = {
  abyss: {
    label: 'Abyss',
    input: {
      baseMode: 'dark',
      waterHex: '#06293A',
      glowHex: '#4FFFC9',
      alertHex: '#FF5A3C',
      depthFog: 0.65,
      lightRays: 0.75,
      particleDensity: 0.8,
      motion: 'calm',
      preset: 'sunken-necropolis'
    }
  },
  daybreak: {
    label: 'Daybreak',
    input: {
      baseMode: 'light',
      waterHex: '#BCEAE5',
      glowHex: '#007360',
      alertHex: '#D1381B',
      depthFog: 0.35,
      lightRays: 0.85,
      particleDensity: 0.55,
      motion: 'calm',
      preset: 'open-ocean'
    }
  },
  bioluminescent: {
    label: 'Bioluminescent',
    input: {
      baseMode: 'dark',
      waterHex: '#041E2B',
      glowHex: '#2EF2FF',
      alertHex: '#FF4F8B',
      depthFog: 0.72,
      lightRays: 0.6,
      particleDensity: 0.95,
      motion: 'full',
      preset: 'trench-lights'
    }
  },
  bloodMoon: {
    label: 'Blood Moon',
    input: {
      baseMode: 'dark',
      waterHex: '#1D0812',
      glowHex: '#FFB347',
      alertHex: '#FF3B30',
      depthFog: 0.75,
      lightRays: 0.5,
      particleDensity: 0.7,
      motion: 'calm',
      preset: 'sunken-necropolis'
    }
  },
  inkAndBone: {
    label: 'Ink and Bone',
    input: {
      baseMode: 'light',
      waterHex: '#E8E4DC',
      glowHex: '#154C42',
      alertHex: '#9B1C1C',
      depthFog: 0.25,
      lightRays: 0.35,
      particleDensity: 0.35,
      motion: 'calm',
      preset: 'open-ocean'
    }
  }
};

export const THEME_PRESETS: Record<string, CustomThemeInput> = Object.fromEntries(
  Object.entries(THEME_PRESET_LIST).map(([k, v]) => [k, v.input])
);

export function buildCustomTheme(input: CustomThemeInput): ThemeTokens {
  const isDark = input.baseMode === 'dark';

  // Ensure water luminance actually matches baseMode so Light mode always has bright water
  // and Dark mode always has deep water.
  let waterMid = input.waterHex;
  const rawLum = relativeLuminance(waterMid);
  if (!isDark && rawLum < 0.42) {
    waterMid = mixHex(waterMid, '#DDF6F3', 0.78);
  } else if (isDark && rawLum > 0.18) {
    waterMid = mixHex(waterMid, '#051A24', 0.78);
  }

  const waterTop = isDark ? mixHex(waterMid, '#1A7B8C', 0.35) : mixHex(waterMid, '#FFFFFF', 0.65);
  const waterFloor = isDark ? mixHex(waterMid, '#02060A', 0.78) : mixHex(waterMid, '#4A8E96', 0.42);
  const panelBgHex = isDark ? mixHex(waterMid, '#04121B', 0.6) : mixHex(waterMid, '#FFFFFF', 0.85);

  const ink = enforceContrast(isDark ? '#E6F6F4' : '#07222D', panelBgHex, 7);
  const inkMuted = enforceContrast(isDark ? '#A7C5CE' : '#224957', panelBgHex, 4.5);

  const canvasInk = enforceContrastBoth(
    isDark ? '#F0FAF8' : '#061F29',
    waterTop,
    waterMid,
    7
  );
  const canvasInkMuted = enforceContrastBoth(
    isDark ? '#B8D4DC' : '#1B4352',
    waterTop,
    waterMid,
    4.5
  );

  const aliveGraphic = enforceContrast(input.glowHex, waterMid, 3.0);
  const hauntedGraphic = enforceContrast(input.alertHex, waterMid, 3.0);
  const fadingGraphic = enforceContrast(mixHex(input.glowHex, input.alertHex, 0.48), waterMid, 3.0);
  const ghostGraphic = enforceContrast(isDark ? '#AFC6D4' : '#476575', waterMid, 3.0);
  const possessedGraphic = enforceContrast(mixHex(input.alertHex, '#8A4FFF', 0.6), waterMid, 3.0);
  const unknownGraphic = enforceContrast(isDark ? '#8FA2B5' : '#4C5E70', waterMid, 3.0);

  let btnPrimaryBg = isDark
    ? enforceContrast(input.glowHex, waterMid, 4.6)
    : enforceContrast(input.glowHex, '#FFFFFF', 4.6);
  if (
    Math.max(contrastRatio('#FFFFFF', btnPrimaryBg), contrastRatio('#031518', btnPrimaryBg)) < 4.6
  ) {
    btnPrimaryBg = isDark
      ? enforceContrast(btnPrimaryBg, '#031518', 4.8)
      : enforceContrast(btnPrimaryBg, '#FFFFFF', 4.8);
  }
  const btnPrimaryInk =
    contrastRatio('#FFFFFF', btnPrimaryBg) >= contrastRatio('#031518', btnPrimaryBg)
      ? '#FFFFFF'
      : '#031518';

  const [pr, pg, pb] = hexToRgb(panelBgHex);

  return {
    mode: 'custom',
    isDark,
    waterTop,
    waterMid,
    waterFloor,
    ink,
    inkMuted,
    canvasInk,
    canvasInkMuted,
    panel: `rgba(${pr}, ${pg}, ${pb}, ${isDark ? 0.74 : 0.84})`,
    panelSolid: panelBgHex,
    panelBorder: isDark ? 'rgba(230,246,244,0.2)' : 'rgba(7,34,45,0.16)',
    panelTopHighlight: isDark ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.95)',
    focusRing: enforceContrastBoth(input.glowHex, panelBgHex, waterMid, 3.0),
    btnPrimaryBg,
    btnPrimaryInk,
    states: {
      alive: aliveGraphic,
      aliveText: enforceContrast(aliveGraphic, panelBgHex, 4.5),
      fading: fadingGraphic,
      fadingText: enforceContrast(fadingGraphic, panelBgHex, 4.5),
      ghost: ghostGraphic,
      ghostText: enforceContrast(ghostGraphic, panelBgHex, 4.5),
      haunted: hauntedGraphic,
      hauntedText: enforceContrast(hauntedGraphic, panelBgHex, 4.5),
      possessed: possessedGraphic,
      possessedText: enforceContrast(possessedGraphic, panelBgHex, 4.5),
      unknown: unknownGraphic,
      unknownText: enforceContrast(unknownGraphic, panelBgHex, 4.5)
    },
    scene: {
      depthFog: input.depthFog,
      lightRays: input.lightRays,
      particleDensity: input.particleDensity,
      preset: input.preset,
      motion: input.motion
    }
  };
}

export function applyThemeToDocument(tokens: ThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', tokens.mode);
  root.style.setProperty('--water-top', tokens.waterTop);
  root.style.setProperty('--water-mid', tokens.waterMid);
  root.style.setProperty('--water-floor', tokens.waterFloor);
  root.style.setProperty('--ink', tokens.ink);
  root.style.setProperty('--ink-muted', tokens.inkMuted);
  root.style.setProperty('--canvas-ink', tokens.canvasInk);
  root.style.setProperty('--canvas-ink-muted', tokens.canvasInkMuted);
  root.style.setProperty('--panel', tokens.panel);
  root.style.setProperty('--panel-solid', tokens.panelSolid);
  root.style.setProperty('--panel-border', tokens.panelBorder);
  root.style.setProperty('--panel-top-highlight', tokens.panelTopHighlight);
  root.style.setProperty('--focus-ring', tokens.focusRing);
  root.style.setProperty('--btn-primary-bg', tokens.btnPrimaryBg);
  root.style.setProperty('--btn-primary-ink', tokens.btnPrimaryInk);
  root.style.setProperty('--state-alive', tokens.states.alive);
  root.style.setProperty('--state-alive-text', tokens.states.aliveText);
  root.style.setProperty('--state-fading', tokens.states.fading);
  root.style.setProperty('--state-fading-text', tokens.states.fadingText);
  root.style.setProperty('--state-ghost', tokens.states.ghost);
  root.style.setProperty('--state-ghost-text', tokens.states.ghostText);
  root.style.setProperty('--state-haunted', tokens.states.haunted);
  root.style.setProperty('--state-haunted-text', tokens.states.hauntedText);
  root.style.setProperty('--state-possessed', tokens.states.possessed);
  root.style.setProperty('--state-possessed-text', tokens.states.possessedText);
  root.style.setProperty('--state-unknown', tokens.states.unknown);
  root.style.setProperty('--state-unknown-text', tokens.states.unknownText);
}

export function applyFontThemeToDocument(fontThemeId: FontThemeId): void {
  if (typeof document === 'undefined') return;
  const def = FONT_THEMES[fontThemeId] ?? FONT_THEMES.editorial;
  const root = document.documentElement;
  root.setAttribute('data-font-theme', def.id);
  root.style.setProperty('--font-wordmark', def.wordmark);
  root.style.setProperty('--font-display', def.display);
  root.style.setProperty('--font-body', def.body);
  root.style.setProperty('--font-mono', def.mono);
}
