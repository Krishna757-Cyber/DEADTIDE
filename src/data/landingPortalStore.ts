import { create } from 'zustand';
import type { NodeFinding, PackageState } from '../engine';
import type { AnalysisBundle } from './snapshot';

export type LandingPortalKey =
  | 'core'
  | 'scan'
  | 'longevity'
  | 'drift'
  | 'passport'
  | 'autopsy'
  | 'atmosphere';

export interface LandingPortalSpec {
  key: LandingPortalKey;
  beat: number;
  code: string;
  featureTitle: string;
  subtitle: string;
  ctaLabel: string;
  accentVar: string;
  route?: string;
  presetLens?: 'Health' | 'Drift' | 'Seabed' | 'List';
  presetStateFilter?: PackageState | null;
  opensStudio?: boolean;
}

export const CORE_PORTAL_SPEC: LandingPortalSpec = {
  key: 'core',
  beat: 7,
  code: 'CORE · ENGINE',
  featureTitle: 'Live Dependency Constellation Core',
  subtitle:
    'The central glass hub unifies real-time OSV advisories, OpenSSF Scorecards, and upstream blast-radius flow across your entire project.',
  ctaLabel: 'Scan my dependencies',
  accentVar: 'var(--state-alive-text)',
  route: '/scan'
};

export const ORBITING_PORTAL_SPECS: LandingPortalSpec[] = [
  {
    key: 'scan',
    beat: 1,
    code: '01 · SCANNER',
    featureTitle: 'Manifest Scanner & Telemetry',
    subtitle:
      'Drop or paste package.json or requirements.txt. Manifests never leave your browser — only package names and versions are queried.',
    ctaLabel: 'Open Live Scanner',
    accentVar: 'var(--state-alive-text)',
    route: '/scan'
  },
  {
    key: 'longevity',
    beat: 2,
    code: '02 · LONGEVITY',
    featureTitle: 'Ghost Net & Maintainer Decay',
    subtitle:
      'Detect abandoned and dormant packages that stopped receiving updates years ago before they quietly linger inside your tree.',
    ctaLabel: 'Inspect Ghost Nets in 3D',
    accentVar: 'var(--state-ghost-text)',
    route: '/explore',
    presetLens: 'Health',
    presetStateFilter: 'Ghost net'
  },
  {
    key: 'drift',
    beat: 3,
    code: '03 · DRIFT PATH',
    featureTitle: 'Blast Radius & Drift Flow',
    subtitle:
      'Follow glowing fiber-optic dependency conduits to see how a vulnerable transitive package pulls risk upward to your app.',
    ctaLabel: 'Trace Drift Path in 3D',
    accentVar: 'var(--state-fading-text)',
    route: '/explore',
    presetLens: 'Drift'
  },
  {
    key: 'passport',
    beat: 4,
    code: '04 · PASSPORT',
    featureTitle: 'Multilingual Dependency Passport',
    subtitle:
      'Review prioritized remediation plans grouped by urgency with clear VERIFIED vs. SUGGESTED badges in English, Hindi, or Spanish.',
    ctaLabel: 'Open Full Passport',
    accentVar: 'var(--state-alive-text)',
    route: '/passport'
  },
  {
    key: 'autopsy',
    beat: 5,
    code: '05 · AUTOPSY',
    featureTitle: 'Package Evidence Brief',
    subtitle:
      'Open per-package advisories, takeover warning signals, blast-radius ancestors, and copyable upgrade snippets with verified evidence.',
    ctaLabel: 'Inspect Package Brief',
    accentVar: 'var(--state-haunted-text)',
    route: '/explore'
  },
  {
    key: 'atmosphere',
    beat: 6,
    code: '06 · ATMOSPHERE',
    featureTitle: '3D Ocean Atmosphere Studio',
    subtitle:
      'Customize Abyss, Daybreak, or Tidepool themes, ocean depth, and WCAG AA contrast-verified color palettes in real time.',
    ctaLabel: 'Open Atmosphere Studio',
    accentVar: 'var(--state-alive-text)',
    opensStudio: true
  }
];

export const ALL_LANDING_PORTALS: Record<LandingPortalKey, LandingPortalSpec> = {
  core: CORE_PORTAL_SPEC,
  scan: ORBITING_PORTAL_SPECS[0],
  longevity: ORBITING_PORTAL_SPECS[1],
  drift: ORBITING_PORTAL_SPECS[2],
  passport: ORBITING_PORTAL_SPECS[3],
  autopsy: ORBITING_PORTAL_SPECS[4],
  atmosphere: ORBITING_PORTAL_SPECS[5]
};

export const LANDING_CENTER: [number, number, number] = [11.6, -2.9, 0.5];

/** High-frequency scroll progress [0..1] shared between Landing and R3F useFrame without re-renders. */
export const landingScrollRef = { current: 0 };

export interface LandingConstellationBindings {
  nodeToPortal: Record<string, LandingPortalSpec>;
  portalToNodeId: Partial<Record<LandingPortalKey, string>>;
  orbitNodeIds: string[];
  positions: Map<string, [number, number, number]>;
}

function pickCandidate(
  pool: NodeFinding[],
  used: Set<string>,
  preferredStates: PackageState[]
): NodeFinding | undefined {
  for (const st of preferredStates) {
    const match = pool.find((f) => !used.has(f.node.id) && f.classification.primaryState === st);
    if (match) {
      used.add(match.node.id);
      return match;
    }
  }
  const fallback = pool.find((f) => !used.has(f.node.id));
  if (fallback) used.add(fallback.node.id);
  return fallback;
}

/**
 * Deterministically maps DEADTIDE's Core Engine to the central constellation sphere
 * and 6 flagship orbiting dependencies to the 6 core platform features.
 */
export function pickLandingBindings(analysis: AnalysisBundle): LandingConstellationBindings {
  const nodeToPortal: Record<string, LandingPortalSpec> = {};
  const portalToNodeId: Partial<Record<LandingPortalKey, string>> = {};
  const orbitNodeIds: string[] = [];
  const positions = new Map<string, [number, number, number]>();

  const rootId = analysis.graph.rootId;
  nodeToPortal[rootId] = CORE_PORTAL_SPEC;
  portalToNodeId.core = rootId;
  positions.set(rootId, LANDING_CENTER);

  const children = analysis.findings.filter((f) => !f.node.isRoot);
  const used = new Set<string>();

  const preferenceByKey: Record<Exclude<LandingPortalKey, 'core'>, PackageState[]> = {
    longevity: ['Ghost net', 'Fading'],
    drift: ['Possessed', 'Haunted'],
    autopsy: ['Haunted', 'Possessed', 'Fading'],
    scan: ['Alive', 'Fading'],
    passport: ['Fading', 'Haunted', 'Alive'],
    atmosphere: ['Unknown', 'Alive']
  };

  // Pick in domain-priority order first so longevity/drift/autopsy get exact semantic states,
  // then arrange in orbital slot order 0..5 around the core sphere.
  const assignedBySlot = new Map<LandingPortalKey, NodeFinding>();
  const selectionOrder: Exclude<LandingPortalKey, 'core'>[] = [
    'longevity',
    'drift',
    'autopsy',
    'scan',
    'passport',
    'atmosphere'
  ];

  for (const key of selectionOrder) {
    const picked = pickCandidate(children, used, preferenceByKey[key]);
    if (picked) assignedBySlot.set(key, picked);
  }

  ORBITING_PORTAL_SPECS.forEach((spec, idx) => {
    const picked = assignedBySlot.get(spec.key);
    if (!picked) return;
    nodeToPortal[picked.node.id] = spec;
    portalToNodeId[spec.key] = picked.node.id;
    orbitNodeIds.push(picked.node.id);

    const angle = -Math.PI * 0.62 + (idx / 6) * Math.PI * 2;
    const rx = 3.95 + (idx % 2 === 0 ? 0.35 : -0.1);
    const ry = 3.25 + (idx % 2 === 1 ? 0.4 : -0.1);
    const rz = Math.sin(angle * 2) * 1.4;

    positions.set(picked.node.id, [
      LANDING_CENTER[0] + Math.cos(angle) * rx,
      LANDING_CENTER[1] + Math.sin(angle) * ry,
      LANDING_CENTER[2] + rz
    ]);
  });

  return { nodeToPortal, portalToNodeId, orbitNodeIds, positions };
}

interface LandingPortalState {
  activePortalKey: LandingPortalKey | null;
  scrollBeat: number;
  openPortal: (key: LandingPortalKey) => void;
  closePortal: () => void;
  setScrollBeat: (beat: number) => void;
}

export const useLandingPortalStore = create<LandingPortalState>((set) => ({
  activePortalKey: null,
  scrollBeat: 0,
  openPortal: (activePortalKey) => set({ activePortalKey }),
  closePortal: () => set({ activePortalKey: null }),
  setScrollBeat: (scrollBeat) => set({ scrollBeat })
}));
