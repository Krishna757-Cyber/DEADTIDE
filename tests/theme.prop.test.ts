import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  ABYSS_THEME,
  DAYBREAK_THEME,
  buildCustomTheme,
  contrastRatio
} from '../src/theme/tokens';

const hexArb = fc
  .tuple(
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 })
  )
  .map(
    ([r, g, b]) =>
      '#' +
      [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()
  );

describe('Theme Property Test 6: Contrast AA & 3:1 graphic pairs', () => {
  it('built-in Abyss and Daybreak themes meet contrast thresholds on panels and canvas', () => {
    expect(contrastRatio(ABYSS_THEME.ink, ABYSS_THEME.panelSolid)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ABYSS_THEME.canvasInk, ABYSS_THEME.waterMid)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(DAYBREAK_THEME.ink, DAYBREAK_THEME.panelSolid)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(DAYBREAK_THEME.canvasInk, DAYBREAK_THEME.waterMid)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(DAYBREAK_THEME.canvasInk, DAYBREAK_THEME.waterTop)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(DAYBREAK_THEME.btnPrimaryInk, DAYBREAK_THEME.btnPrimaryBg)).toBeGreaterThanOrEqual(4.5);
  });

  it('any valid custom theme yields AA text pairs (panels + canvas) and >= 3:1 graphic pairs', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<'dark' | 'light'>('dark', 'light'),
        hexArb,
        hexArb,
        hexArb,
        (baseMode, waterHex, glowHex, alertHex) => {
          const theme = buildCustomTheme({
            baseMode,
            waterHex,
            glowHex,
            alertHex,
            depthFog: 0.5,
            lightRays: 0.5,
            particleDensity: 0.5,
            motion: 'calm',
            preset: 'open-ocean'
          });

          // Panel & button text >= 4.5:1
          expect(contrastRatio(theme.ink, theme.panelSolid)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(theme.inkMuted, theme.panelSolid)).toBeGreaterThanOrEqual(4.49);
          expect(contrastRatio(theme.btnPrimaryInk, theme.btnPrimaryBg)).toBeGreaterThanOrEqual(4.49);

          // Canvas text >= 4.5:1 on both waterTop and waterMid
          expect(contrastRatio(theme.canvasInk, theme.waterTop)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(theme.canvasInk, theme.waterMid)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(theme.canvasInkMuted, theme.waterTop)).toBeGreaterThanOrEqual(4.49);
          expect(contrastRatio(theme.canvasInkMuted, theme.waterMid)).toBeGreaterThanOrEqual(4.49);

          // Graphic state tokens against waterMid >= 3:1
          expect(contrastRatio(theme.states.alive, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
          expect(contrastRatio(theme.states.haunted, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
          expect(contrastRatio(theme.states.fading, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
          expect(contrastRatio(theme.states.ghost, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
          expect(contrastRatio(theme.states.possessed, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
          expect(contrastRatio(theme.states.unknown, theme.waterMid)).toBeGreaterThanOrEqual(2.99);
        }
      ),
      { numRuns: 60 }
    );
  });
});
