import type { ClassificationResult, DependencyNode, PackageState } from './types';

const SEVERITY_ORDER: PackageState[] = [
  'Haunted',
  'Possessed',
  'Ghost net',
  'Fading',
  'Alive'
];

export function monthsBetween(earlierIso: string, laterIso: string): number {
  const a = new Date(earlierIso).getTime();
  const b = new Date(laterIso).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, (b - a) / (1000 * 60 * 60 * 24 * 30.4375));
}

export function classify(node: DependencyNode, nowIso: string): ClassificationResult {
  if (node.isRoot) {
    return {
      primaryState: 'Alive',
      secondaryStates: [],
      isUnknown: false,
      unknownFields: [],
      evidenceIds: node.evidenceIds
    };
  }

  const active = new Set<PackageState>();
  const evidenceIds = new Set<string>(node.evidenceIds);
  const unknownFields: string[] = [];

  // 1. Haunted: known vulnerabilities in OSV/GHSA
  if (node.advisories.length > 0) {
    active.add('Haunted');
    for (const adv of node.advisories) {
      if (adv.evidenceId) evidenceIds.add(adv.evidenceId);
    }
  }

  // 2. Possessed: takeover warning signals
  if (
    node.takeover.dormant24ThenRelease ||
    node.takeover.publisherChanged ||
    node.takeover.singleMaintainer
  ) {
    active.add('Possessed');
    for (const id of node.takeover.evidenceIds) {
      evidenceIds.add(id);
    }
  }

  // 3. Ghost net / Fading / Alive from release age, deprecation, or archive
  if (node.deprecated && node.deprecationEvidenceId) {
    active.add('Ghost net');
    evidenceIds.add(node.deprecationEvidenceId);
  }
  if (node.archived && node.archivedEvidenceId) {
    active.add('Ghost net');
    evidenceIds.add(node.archivedEvidenceId);
  }

  if (node.lastReleaseAt && node.lastReleaseEvidenceId) {
    const months = monthsBetween(node.lastReleaseAt, nowIso);
    evidenceIds.add(node.lastReleaseEvidenceId);
    if (months >= 36) {
      active.add('Ghost net');
    } else if (months >= 18) {
      active.add('Fading');
    } else {
      active.add('Alive');
    }
  } else {
    unknownFields.push('lastReleaseAt');
  }

  if (node.advisories.length === 0 && node.evidenceIds.length === 0) {
    unknownFields.push('advisories');
  }

  const ordered = SEVERITY_ORDER.filter((s) => active.has(s));
  const primaryState: PackageState = ordered[0] ?? 'Unknown';
  const secondaryStates = ordered.slice(1);
  const isUnknown = unknownFields.length > 0 || primaryState === 'Unknown';

  return {
    primaryState,
    secondaryStates,
    isUnknown,
    unknownFields,
    evidenceIds: Array.from(evidenceIds)
  };
}
