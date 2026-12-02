import type {
  Ecosystem,
  NodeFinding,
  Passport,
  PassportAction,
  PassportSection
} from './types';

export function registrySearchUrl(ecosystem: Ecosystem, name: string): string {
  const q = encodeURIComponent(name);
  return ecosystem === 'npm'
    ? `https://www.npmjs.com/search?q=${q}`
    : `https://pypi.org/search/?q=${q}`;
}

export function extractNamedReplacement(deprecationMessage?: string | null): string | undefined {
  if (!deprecationMessage) return undefined;
  const match = deprecationMessage.match(/(?:use|replaced by|migrate to)\s+([a-zA-Z0-9@/_-]+)/i);
  return match ? match[1] : undefined;
}

export function fixSnippet(finding: NodeFinding): string | undefined {
  const { node } = finding;
  if (node.isRoot || node.ecosystem === 'root') return undefined;

  const fixedVersions = node.advisories.flatMap((a) => a.fixedVersions);
  const targetVersion = fixedVersions[0];

  if (!targetVersion) return undefined;

  if (node.ecosystem === 'npm') {
    return JSON.stringify({ overrides: { [node.name]: `^${targetVersion}` } }, null, 2);
  }
  return `${node.name}>=${targetVersion}`;
}

export function compilePassport(
  findings: NodeFinding[],
  capturedAt: string,
  isSnapshot: boolean
): Passport {
  const sections: Record<PassportSection, PassportAction[]> = {
    doNow: [],
    prepareNext: [],
    avoid: [],
    notKnown: []
  };

  const sorted = [...findings]
    .filter((f) => !f.node.isRoot && f.node.ecosystem !== 'root')
    .sort((a, b) => b.risk.total - a.risk.total || a.node.id.localeCompare(b.node.id));

  for (const finding of sorted) {
    const { node, classification } = finding;
    const eco = node.ecosystem as Ecosystem;
    const searchUrl = registrySearchUrl(eco, node.name);

    // Ensure at least one evidence id is always present for any finding action
    const evidenceIds =
      classification.evidenceIds.length > 0
        ? classification.evidenceIds
        : node.evidenceIds;

    if (classification.primaryState === 'Haunted' && evidenceIds.length > 0) {
      const fixed = node.advisories.flatMap((a) => a.fixedVersions);
      const snippet = fixSnippet(finding);
      sections.doNow.push({
        id: `act-${node.id}-haunted`,
        section: 'doNow',
        kind: fixed.length > 0 ? 'verified' : 'suggested',
        nodeId: node.id,
        packageName: node.name,
        version: node.version,
        ecosystem: eco,
        summaryKey: fixed.length > 0 ? 'passport.action.upgradeFixed' : 'passport.action.reviewAdvisory',
        summaryParams: {
          pkg: node.name,
          version: fixed[0] ?? node.version,
          count: node.advisories.length
        },
        fixSnippet: snippet,
        registrySearchUrl: searchUrl,
        evidenceIds
      });
    } else if (classification.primaryState === 'Possessed' && evidenceIds.length > 0) {
      sections.avoid.push({
        id: `act-${node.id}-possessed`,
        section: 'avoid',
        kind: 'suggested',
        nodeId: node.id,
        packageName: node.name,
        version: node.version,
        ecosystem: eco,
        summaryKey: 'passport.action.pinAndAudit',
        summaryParams: { pkg: node.name, version: node.version },
        registrySearchUrl: searchUrl,
        evidenceIds
      });
    } else if (classification.primaryState === 'Ghost net' && evidenceIds.length > 0) {
      const replacement = extractNamedReplacement(node.deprecationMessage);
      sections.prepareNext.push({
        id: `act-${node.id}-ghost`,
        section: 'prepareNext',
        kind: replacement ? 'verified' : 'suggested',
        nodeId: node.id,
        packageName: node.name,
        version: node.version,
        ecosystem: eco,
        summaryKey: replacement ? 'passport.action.replaceNamed' : 'passport.action.planMigration',
        summaryParams: {
          pkg: node.name,
          replacement: replacement ?? ''
        },
        replacementName: replacement,
        registrySearchUrl: searchUrl,
        evidenceIds
      });
    } else if (classification.primaryState === 'Fading' && evidenceIds.length > 0) {
      sections.prepareNext.push({
        id: `act-${node.id}-fading`,
        section: 'prepareNext',
        kind: 'suggested',
        nodeId: node.id,
        packageName: node.name,
        version: node.version,
        ecosystem: eco,
        summaryKey: 'passport.action.monitorRelease',
        summaryParams: { pkg: node.name },
        registrySearchUrl: searchUrl,
        evidenceIds
      });
    }

    if (classification.isUnknown) {
      sections.notKnown.push({
        id: `act-${node.id}-unknown`,
        section: 'notKnown',
        kind: 'unknown',
        nodeId: node.id,
        packageName: node.name,
        version: node.version,
        ecosystem: eco,
        summaryKey: 'passport.action.missingEvidence',
        summaryParams: {
          pkg: node.name,
          fields: classification.unknownFields.join(', ') || 'metadata'
        },
        registrySearchUrl: searchUrl,
        evidenceIds: evidenceIds.length > 0 ? evidenceIds : [`missing:${node.id}`]
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    capturedAt,
    isSnapshot,
    sections
  };
}
