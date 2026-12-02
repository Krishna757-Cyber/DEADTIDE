import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { isStaleData } from '../src/data/snapshot';

describe('Data Property Test 4: Snapshot or stale data (>24h) is never labelled current', () => {
  it('flags any snapshot or timestamp older than 24 hours as stale', () => {
    const now = '2026-12-01T12:00:00Z';
    const nowMs = new Date(now).getTime();

    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 5000 }), // hours ago > 24
        fc.boolean(),
        (hoursAgo, isSnapshot) => {
          const capturedAt = new Date(nowMs - hoursAgo * 3600 * 1000).toISOString();
          expect(isStaleData(capturedAt, isSnapshot, now)).toBe(true);
        }
      )
    );

    // Any bundled snapshot is never current even if captured 1 minute ago
    expect(isStaleData('2026-12-01T11:59:00Z', true, now)).toBe(true);
    // Live scan within 24 hours is current
    expect(isStaleData('2026-12-01T10:00:00Z', false, now)).toBe(false);
  });
});
