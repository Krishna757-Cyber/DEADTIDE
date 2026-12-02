import { create } from 'zustand';
import {
  ABYSS_THEME,
  DAYBREAK_THEME,
  FONT_THEMES,
  THEME_PRESETS,
  applyFontThemeToDocument,
  applyThemeToDocument,
  buildCustomTheme,
  relativeLuminance,
  type CustomThemeInput,
  type FontThemeId,
  type ThemeMode,
  type ThemeTokens
} from './tokens';

const STORAGE_KEY = 'deadtide.theme.v1';
const FONT_STORAGE_KEY = 'deadtide.fontTheme.v1';

interface ThemeStore {
  tokens: ThemeTokens;
  customInput: CustomThemeInput;
  fontTheme: FontThemeId;
  studioOpen: boolean;
  liteMode: boolean;
  setMode: (mode: ThemeMode) => void;
  setCustomInput: (patch: Partial<CustomThemeInput>) => void;
  setFontTheme: (fontTheme: FontThemeId) => void;
  applyPreset: (presetKey: string) => void;
  setStudioOpen: (open: boolean) => void;
  setLiteMode: (lite: boolean) => void;
}

function getInitialTheme(): { tokens: ThemeTokens; customInput: CustomThemeInput } {
  let savedMode: ThemeMode | null = null;
  let savedCustom: CustomThemeInput | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { mode?: ThemeMode; customInput?: CustomThemeInput };
      savedMode = parsed.mode ?? null;
      savedCustom = parsed.customInput ?? null;
    }
  } catch {
    // Ignore storage errors
  }

  const mode: ThemeMode = savedMode ?? 'abyss';
  let customInput = savedCustom ?? (mode === 'daybreak' ? THEME_PRESETS.daybreak : THEME_PRESETS.abyss);
  if (customInput.baseMode === 'light' && relativeLuminance(customInput.waterHex) < 0.35) {
    customInput = { ...customInput, waterHex: '#BCEAE5', glowHex: '#007360', alertHex: '#D1381B' };
  } else if (customInput.baseMode === 'dark' && relativeLuminance(customInput.waterHex) > 0.25) {
    customInput = { ...customInput, waterHex: '#06293A', glowHex: '#4FFFC9', alertHex: '#FF5A3C' };
  }

  const tokens =
    mode === 'daybreak'
      ? DAYBREAK_THEME
      : mode === 'custom'
        ? buildCustomTheme(customInput)
        : ABYSS_THEME;

  return { tokens, customInput };
}

function persist(mode: ThemeMode, customInput: CustomThemeInput) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, customInput }));
  } catch {
    // Ignore storage errors
  }
}

function getInitialFontTheme(): FontThemeId {
  try {
    const raw = localStorage.getItem(FONT_STORAGE_KEY) as FontThemeId | null;
    if (raw && raw in FONT_THEMES) return raw;
  } catch {
    // Ignore storage errors
  }
  return 'editorial';
}

const initial = getInitialTheme();
const initialFontTheme = getInitialFontTheme();
const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const useThemeStore = create<ThemeStore>((set, get) => ({
  tokens: initial.tokens,
  customInput: initial.customInput,
  fontTheme: initialFontTheme,
  studioOpen: false,
  liteMode: Boolean(prefersReducedMotion),

  setMode: (mode) => {
    const prevCustom = get().customInput;
    const customInput =
      mode === 'daybreak'
        ? THEME_PRESETS.daybreak
        : mode === 'abyss'
          ? THEME_PRESETS.abyss
          : prevCustom;
    const tokens =
      mode === 'daybreak'
        ? DAYBREAK_THEME
        : mode === 'custom'
          ? buildCustomTheme(customInput)
          : ABYSS_THEME;
    applyThemeToDocument(tokens);
    persist(mode, customInput);
    set({ tokens, customInput });
  },

  setCustomInput: (patch) => {
    const prev = get().customInput;
    const nextInput = { ...prev, ...patch };

    // When switching baseMode without explicitly changing waterHex, shift water/glow polarity
    if (patch.baseMode && !patch.waterHex) {
      const lum = relativeLuminance(nextInput.waterHex);
      if (patch.baseMode === 'light' && lum < 0.35) {
        nextInput.waterHex = '#BCEAE5';
        nextInput.glowHex = '#007360';
        nextInput.alertHex = '#D1381B';
      } else if (patch.baseMode === 'dark' && lum > 0.25) {
        nextInput.waterHex = '#06293A';
        nextInput.glowHex = '#4FFFC9';
        nextInput.alertHex = '#FF5A3C';
      }
    }

    const tokens = buildCustomTheme(nextInput);
    applyThemeToDocument(tokens);
    persist('custom', nextInput);
    set({ customInput: nextInput, tokens });
  },

  applyPreset: (presetKey) => {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    if (presetKey === 'abyss') {
      applyThemeToDocument(ABYSS_THEME);
      persist('abyss', preset);
      set({ tokens: ABYSS_THEME, customInput: preset });
      return;
    }
    if (presetKey === 'daybreak') {
      applyThemeToDocument(DAYBREAK_THEME);
      persist('daybreak', preset);
      set({ tokens: DAYBREAK_THEME, customInput: preset });
      return;
    }
    const tokens = buildCustomTheme(preset);
    applyThemeToDocument(tokens);
    persist('custom', preset);
    set({ tokens, customInput: preset });
  },

  setFontTheme: (fontTheme) => {
    applyFontThemeToDocument(fontTheme);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, fontTheme);
    } catch {
      // Ignore storage errors
    }
    set({ fontTheme });
  },

  setStudioOpen: (studioOpen) => set({ studioOpen }),
  setLiteMode: (liteMode) => set({ liteMode })
}));

export function useSceneTheme(): ThemeTokens {
  return useThemeStore((s) => s.tokens);
}
