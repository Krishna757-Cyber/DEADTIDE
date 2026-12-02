import { describe, expect, it } from 'vitest';
import en from '../src/i18n/en.json';
import hi from '../src/i18n/hi.json';
import es from '../src/i18n/es.json';

function flatten(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'object' && v !== null) {
      Object.assign(out, flatten(v as Record<string, unknown>, key));
    } else {
      out[key] = String(v);
    }
  }
  return out;
}

function extractPlaceholders(str: string): string[] {
  return Array.from(str.matchAll(/\{\{(\w+)\}\}/g))
    .map((m) => m[1])
    .sort();
}

describe('i18n Property Test 5: Locale key and placeholder parity', () => {
  it('en, hi, and es catalogs have identical keys and placeholders', () => {
    const enFlat = flatten(en);
    const hiFlat = flatten(hi);
    const esFlat = flatten(es);

    const enKeys = Object.keys(enFlat).sort();
    const hiKeys = Object.keys(hiFlat).sort();
    const esKeys = Object.keys(esFlat).sort();

    expect(hiKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);

    for (const key of enKeys) {
      const enPh = extractPlaceholders(enFlat[key]);
      expect(extractPlaceholders(hiFlat[key])).toEqual(enPh);
      expect(extractPlaceholders(esFlat[key])).toEqual(enPh);
    }
  });
});
