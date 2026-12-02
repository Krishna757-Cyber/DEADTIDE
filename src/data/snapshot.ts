import sampleNpmWeb from '../../fixtures/sample-npm-web.json';
import samplePypiMl from '../../fixtures/sample-pypi-ml.json';
import sampleNpmLegacy from '../../fixtures/sample-npm-legacy.json';
import {
  blastRadius,
  classify,
  compilePassport,
  drift,
  layout,
  riskScore,
  type DependencyGraph,
  type LayoutNode,
  type NodeFinding,
  type Passport
} from '../engine';

export interface SampleProject {
  id: string;
  label: string;
  description: string;
  capturedAt: string;
  ecosystem: 'npm' | 'pypi';
  manifestText: string;
  graph: DependencyGraph;
}

export const SAMPLE_PROJECTS: SampleProject[] = [
  sampleNpmWeb as SampleProject,
  samplePypiMl as SampleProject,
  sampleNpmLegacy as SampleProject
];

const STALE_MS = 24 * 60 * 60 * 1000;

export function isStaleData(
  capturedAtIso: string,
  isSnapshot: boolean,
  nowIso: string = new Date().toISOString()
): boolean {
  if (isSnapshot) return true;
  const cap = new Date(capturedAtIso).getTime();
  const now = new Date(nowIso).getTime();
  if (Number.isNaN(cap) || Number.isNaN(now)) return true;
  return now - cap > STALE_MS;
}

export interface AnalysisBundle {
  graph: DependencyGraph;
  findings: NodeFinding[];
  findingsById: Record<string, NodeFinding>;
  passport: Passport;
  layoutNodes: LayoutNode[];
  isStale: boolean;
}

export function analyzeGraph(
  graph: DependencyGraph,
  nowIso: string = new Date().toISOString()
): AnalysisBundle {
  const classifications = new Map<string, ReturnType<typeof classify>>();
  const risks = new Map<string, ReturnType<typeof riskScore>>();
  const baseScores: Record<string, number> = {};

  for (const node of graph.nodes) {
    const c = classify(node, nowIso);
    const r = riskScore(node, c, nowIso);
    classifications.set(node.id, c);
    risks.set(node.id, r);
    baseScores[node.id] = r.total;
  }

  const driftScores = drift(graph, baseScores);
  const findings: NodeFinding[] = [];
  const findingsById: Record<string, NodeFinding> = {};

  for (const node of graph.nodes) {
    const finding: NodeFinding = {
      node,
      classification: classifications.get(node.id)!,
      risk: risks.get(node.id)!,
      driftScore: driftScores[node.id] ?? 0,
      blastRadiusIds: blastRadius(graph, node.id)
    };
    findings.push(finding);
    findingsById[node.id] = finding;
  }

  const passport = compilePassport(findings, graph.capturedAt, graph.isSnapshot);
  const layoutNodes = layout(graph, nowIso);
  const isStale = isStaleData(graph.capturedAt, graph.isSnapshot, nowIso);

  return {
    graph,
    findings,
    findingsById,
    passport,
    layoutNodes,
    isStale
  };
}
