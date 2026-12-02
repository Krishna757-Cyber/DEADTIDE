export type Ecosystem = 'npm' | 'pypi';

export type PackageState =
  | 'Haunted'
  | 'Possessed'
  | 'Ghost net'
  | 'Fading'
  | 'Alive'
  | 'Unknown';

export type EvidenceSource =
  | 'deps.dev'
  | 'osv'
  | 'scorecard'
  | 'npm'
  | 'pypi'
  | 'snapshot';

export interface EvidenceRecord {
  id: string;
  source: EvidenceSource;
  url: string;
  field: string;
  value: unknown;
  fetchedAt: string;
  snapshot: boolean;
}

export interface AdvisoryInfo {
  id: string;
  summary: string;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN';
  fixedVersions: string[];
  evidenceId: string;
}

export interface TakeoverSignals {
  dormant24ThenRelease?: boolean;
  publisherChanged?: boolean;
  singleMaintainer?: boolean;
  evidenceIds: string[];
}

export interface DependencyNode {
  id: string; // e.g., "npm:lodash@4.17.21" or "root:your-app"
  name: string;
  version: string;
  ecosystem: Ecosystem | 'root';
  isRoot?: boolean;
  locked: boolean; // false => "resolved, not locked"
  depth: number; // 0 = root, 1 = direct, 2+ = transitive
  lastReleaseAt?: string | null; // ISO timestamp
  lastReleaseEvidenceId?: string;
  deprecated?: boolean;
  deprecationMessage?: string | null;
  deprecationEvidenceId?: string;
  archived?: boolean;
  archivedEvidenceId?: string;
  advisories: AdvisoryInfo[];
  takeover: TakeoverSignals;
  scorecardScore?: number | null;
  scorecardEvidenceId?: string;
  evidenceIds: string[];
}

export interface DependencyEdge {
  from: string; // dependent (parent)
  to: string; // dependency (child)
}

export interface DependencyGraph {
  rootId: string;
  ecosystem: Ecosystem;
  nodes: DependencyNode[];
  edges: DependencyEdge[];
  evidence: Record<string, EvidenceRecord>;
  capped: boolean;
  originalNodeCount: number;
  capturedAt: string;
  isSnapshot: boolean;
}

export interface ClassificationResult {
  primaryState: PackageState;
  secondaryStates: PackageState[];
  isUnknown: boolean;
  unknownFields: string[];
  evidenceIds: string[];
}

export interface RiskBreakdown {
  total: number; // 0..100
  abandonment: number; // 0..40
  vulnerabilities: number; // 0..40
  takeover: number; // 0..20
  hasUnknown: boolean;
  evidenceIds: string[];
}

export interface NodeFinding {
  node: DependencyNode;
  classification: ClassificationResult;
  risk: RiskBreakdown;
  driftScore: number;
  blastRadiusIds: string[];
}

export type PassportSection = 'doNow' | 'prepareNext' | 'avoid' | 'notKnown';
export type ActionKind = 'verified' | 'suggested' | 'unknown';

export interface PassportAction {
  id: string;
  section: PassportSection;
  kind: ActionKind;
  nodeId: string;
  packageName: string;
  version: string;
  ecosystem: Ecosystem;
  summaryKey: string;
  summaryParams: Record<string, string | number>;
  fixSnippet?: string;
  replacementName?: string;
  registrySearchUrl: string;
  evidenceIds: string[];
}

export interface Passport {
  generatedAt: string;
  capturedAt: string;
  isSnapshot: boolean;
  sections: Record<PassportSection, PassportAction[]>;
}

export interface LayoutNode {
  id: string;
  x: number;
  y: number; // water depth (0 = surface, negative = deeper)
  z: number;
  radius: number;
}
