import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  blastRadius,
  classify,
  compilePassport,
  drift,
  layout,
  riskScore,
  type AdvisoryInfo,
  type DependencyEdge,
  type DependencyGraph,
  type DependencyNode,
  type NodeFinding
} from '../src/engine';

const NOW = '2026-12-01T00:00:00Z';

function makeNode(
  id: string,
  depth: number,
  opts?: Partial<DependencyNode>
): DependencyNode {
  return {
    id,
    name: id.replace(/^npm:/, ''),
    version: '1.0.0',
    ecosystem: 'npm',
    locked: true,
    depth,
    lastReleaseAt: '2026-01-01T00:00:00Z',
    lastReleaseEvidenceId: `ev-rel-${id}`,
    advisories: [],
    takeover: { evidenceIds: [] },
    evidenceIds: [`ev-rel-${id}`],
    ...opts
  };
}

describe('Engine Property Tests (Section 4)', () => {
  it('Property 1: Every verdict and Passport action has at least one evidence record', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 84 }), // months since release
        fc.boolean(), // has advisory
        fc.boolean(), // deprecated
        fc.boolean(), // single maintainer
        (monthsAgo, hasAdvisory, deprecated, singleMaintainer) => {
          const relDate = new Date(
            new Date(NOW).getTime() - monthsAgo * 30.4375 * 86400 * 1000
          ).toISOString();

          const advisories: AdvisoryInfo[] = hasAdvisory
            ? [
                {
                  id: 'GHSA-test-1',
                  summary: 'Test vuln',
                  severity: 'HIGH',
                  fixedVersions: ['2.0.0'],
                  evidenceId: 'ev-adv-1'
                }
              ]
            : [];

          const node = makeNode('npm:pkg', 1, {
            lastReleaseAt: relDate,
            lastReleaseEvidenceId: 'ev-rel-1',
            deprecated,
            deprecationMessage: deprecated ? 'Deprecated package' : null,
            deprecationEvidenceId: deprecated ? 'ev-dep-1' : undefined,
            advisories,
            takeover: {
              singleMaintainer,
              evidenceIds: singleMaintainer ? ['ev-maint-1'] : []
            },
            evidenceIds: ['ev-rel-1']
          });

          const cls = classify(node, NOW);
          expect(cls.evidenceIds.length).toBeGreaterThanOrEqual(1);

          const risk = riskScore(node, cls, NOW);
          const finding: NodeFinding = {
            node,
            classification: cls,
            risk,
            driftScore: risk.total,
            blastRadiusIds: ['root:app']
          };

          const passport = compilePassport([finding], NOW, false);
          const allActions = [
            ...passport.sections.doNow,
            ...passport.sections.prepareNext,
            ...passport.sections.avoid,
            ...passport.sections.notKnown
          ];
          for (const act of allActions) {
            expect(act.evidenceIds.length).toBeGreaterThanOrEqual(1);
          }
        }
      )
    );
  });

  it('Property 2: Score stays in 0..100, ignores input order, and is monotonic when adding risk', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 80 }),
        fc.array(
          fc.constantFrom<'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW'>(
            'CRITICAL',
            'HIGH',
            'MODERATE',
            'LOW'
          ),
          { minLength: 0, maxLength: 4 }
        ),
        (monthsAgo, severities) => {
          const relDate = new Date(
            new Date(NOW).getTime() - monthsAgo * 30.4375 * 86400 * 1000
          ).toISOString();

          const advsA: AdvisoryInfo[] = severities.map((sev, idx) => ({
            id: `GHSA-${idx}`,
            summary: 'vuln',
            severity: sev,
            fixedVersions: [],
            evidenceId: `ev-${idx}`
          }));
          const advsB = [...advsA].reverse();

          const nodeA = makeNode('npm:a', 1, { lastReleaseAt: relDate, advisories: advsA });
          const nodeB = makeNode('npm:a', 1, { lastReleaseAt: relDate, advisories: advsB });

          const scoreA = riskScore(nodeA, classify(nodeA, NOW), NOW).total;
          const scoreB = riskScore(nodeB, classify(nodeB, NOW), NOW).total;

          expect(scoreA).toBeGreaterThanOrEqual(0);
          expect(scoreA).toBeLessThanOrEqual(100);
          expect(scoreA).toBe(scoreB);

          // Adding a vulnerability never lowers the score
          const nodeMoreRisk = makeNode('npm:a', 1, {
            lastReleaseAt: relDate,
            advisories: [
              ...advsA,
              {
                id: 'GHSA-extra',
                summary: 'extra',
                severity: 'CRITICAL',
                fixedVersions: [],
                evidenceId: 'ev-extra'
              }
            ]
          });
          const scoreMore = riskScore(nodeMoreRisk, classify(nodeMoreRisk, NOW), NOW).total;
          expect(scoreMore).toBeGreaterThanOrEqual(scoreA);
        }
      )
    );
  });

  it('Property 3: Drift only travels along existing edges and blastRadius equals reverse reachability', () => {
    const graph: DependencyGraph = {
      rootId: 'root:app',
      ecosystem: 'npm',
      capped: false,
      originalNodeCount: 5,
      capturedAt: NOW,
      isSnapshot: false,
      nodes: [
        makeNode('root:app', 0, { isRoot: true, ecosystem: 'root' }),
        makeNode('npm:a', 1),
        makeNode('npm:b', 2),
        makeNode('npm:c', 1),
        makeNode('npm:isolated', 1)
      ],
      edges: [
        { from: 'root:app', to: 'npm:a' },
        { from: 'npm:a', to: 'npm:b' },
        { from: 'root:app', to: 'npm:c' }
      ],
      evidence: {}
    };

    const brB = blastRadius(graph, 'npm:b');
    expect(new Set(brB)).toEqual(new Set(['npm:a', 'root:app']));
    expect(brB).not.toContain('npm:c');
    expect(brB).not.toContain('npm:isolated');

    const drifted = drift(graph, {
      'root:app': 0,
      'npm:a': 0,
      'npm:b': 100,
      'npm:c': 0,
      'npm:isolated': 0
    });

    expect(drifted['npm:a']).toBe(85);
    expect(drifted['root:app']).toBe(72); // round(100 * 0.85^2)
    expect(drifted['npm:c']).toBe(0);
    expect(drifted['npm:isolated']).toBe(0);
  });

  it('Property 7: Same input yields identical layout and nodes never overlap', () => {
    const nodes: DependencyNode[] = [
      makeNode('root:app', 0, { isRoot: true, ecosystem: 'root' }),
      makeNode('npm:alpha', 1),
      makeNode('npm:beta', 1),
      makeNode('npm:gamma', 1),
      makeNode('npm:delta', 2),
      makeNode('npm:epsilon', 2)
    ];
    const edges: DependencyEdge[] = [
      { from: 'root:app', to: 'npm:alpha' },
      { from: 'root:app', to: 'npm:beta' },
      { from: 'root:app', to: 'npm:gamma' },
      { from: 'npm:alpha', to: 'npm:delta' },
      { from: 'npm:beta', to: 'npm:epsilon' }
    ];
    const graph: DependencyGraph = {
      rootId: 'root:app',
      ecosystem: 'npm',
      nodes,
      edges,
      evidence: {},
      capped: false,
      originalNodeCount: nodes.length,
      capturedAt: NOW,
      isSnapshot: false
    };

    const l1 = layout(graph, NOW);
    const l2 = layout(graph, NOW);
    expect(l1).toEqual(l2);

    for (let i = 0; i < l1.length; i++) {
      for (let j = i + 1; j < l1.length; j++) {
        const dx = l1[j].x - l1[i].x;
        const dy = l1[j].y - l1[i].y;
        const dz = l1[j].z - l1[i].z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        expect(dist).toBeGreaterThanOrEqual(l1[i].radius + l1[j].radius - 0.01);
      }
    }
  });
});
