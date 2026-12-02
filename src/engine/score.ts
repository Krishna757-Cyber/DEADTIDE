import { monthsBetween } from './classify';
import type { ClassificationResult, DependencyNode, RiskBreakdown } from './types';

const SEVERITY_BASE: Record<string, number> = {
  CRITICAL: 30,
  HIGH: 24,
  MODERATE: 16,
  LOW: 8,
  UNKNOWN: 10
};

export function riskScore(
  node: DependencyNode,
  classification: ClassificationResult,
  nowIso: string
): RiskBreakdown {
  if (node.isRoot) {
    return {
      total: 0,
      abandonment: 0,
      vulnerabilities: 0,
      takeover: 0,
      hasUnknown: false,
      evidenceIds: node.evidenceIds
    };
  }

  // 1. Abandonment (0..40)
  let abandonment = 0;
  if (node.deprecated || node.archived) {
    abandonment = 40;
  } else if (node.lastReleaseAt) {
    const months = monthsBetween(node.lastReleaseAt, nowIso);
    if (months >= 60) abandonment = 40;
    else if (months >= 36) abandonment = 28 + Math.round(((months - 36) / 24) * 12);
    else if (months >= 18) abandonment = 10 + Math.round(((months - 18) / 18) * 18);
    else abandonment = Math.round((months / 18) * 6);
  }
  abandonment = Math.min(40, Math.max(0, abandonment));

  // 2. Vulnerabilities (0..40): worst severity + diminishing count bonus
  let vulnerabilities = 0;
  if (node.advisories.length > 0) {
    let worst = 0;
    for (const adv of node.advisories) {
      const s = SEVERITY_BASE[adv.severity] ?? 10;
      if (s > worst) worst = s;
    }
    const extraCount = node.advisories.length - 1;
    const countBonus = extraCount > 0 ? Math.min(10, Math.round(Math.log2(extraCount + 1) * 4)) : 0;
    vulnerabilities = Math.min(40, worst + countBonus);
  }

  // 3. Takeover signals (0..20)
  let takeover = 0;
  if (node.takeover.dormant24ThenRelease) takeover += 8;
  if (node.takeover.publisherChanged) takeover += 7;
  if (node.takeover.singleMaintainer) takeover += 5;
  takeover = Math.min(20, takeover);

  const total = Math.min(100, Math.max(0, abandonment + vulnerabilities + takeover));

  return {
    total,
    abandonment,
    vulnerabilities,
    takeover,
    hasUnknown: classification.isUnknown,
    evidenceIds: classification.evidenceIds
  };
}
