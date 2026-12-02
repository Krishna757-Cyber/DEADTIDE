import {
  MAX_GRAPH_NODES,
  parseManifest,
  type AdvisoryInfo,
  type DependencyEdge,
  type DependencyGraph,
  type DependencyNode,
  type EvidenceRecord
} from '../engine';

export interface ScanCallbacks {
  onProgress?: (done: number, total: number) => void;
  onRateLimit?: (seconds: number | null) => void;
}

async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  onRateLimit?: (seconds: number | null) => void,
  retries = 2
): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, init);
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('Retry-After') || 2);
      onRateLimit?.(retryAfter);
      await new Promise((r) => setTimeout(r, retryAfter * 1000));
      onRateLimit?.(null);
      continue;
    }
    return res;
  }
  throw new Error('Upstream registry rate limit exceeded. Try again shortly.');
}

async function fetchNpmMeta(
  name: string,
  version: string,
  nowIso: string,
  onRateLimit?: (seconds: number | null) => void
): Promise<{
  lastReleaseAt: string | null;
  deprecated: boolean;
  deprecationMessage: string | null;
  singleMaintainer: boolean;
  dormant24ThenRelease: boolean;
  evidence: EvidenceRecord[];
}> {
  const evidence: EvidenceRecord[] = [];
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}`;
  try {
    const res = await fetchWithRetry(url, undefined, onRateLimit);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      time?: Record<string, string>;
      maintainers?: unknown[];
      versions?: Record<string, { deprecated?: string }>;
    };

    const resolvedVer =
      version === 'latest' || !data.time?.[version]
        ? Object.keys(data.time ?? {}).filter((k) => k !== 'created' && k !== 'modified').pop() ?? version
        : version;

    const lastReleaseAt = data.time?.[resolvedVer] ?? data.time?.modified ?? null;
    if (lastReleaseAt) {
      evidence.push({
        id: `ev-npm-rel-${name}`,
        source: 'npm',
        url,
        field: `time[${resolvedVer}]`,
        value: lastReleaseAt,
        fetchedAt: nowIso,
        snapshot: false
      });
    }

    const depMsg = data.versions?.[resolvedVer]?.deprecated ?? null;
    if (depMsg) {
      evidence.push({
        id: `ev-npm-dep-${name}`,
        source: 'npm',
        url,
        field: `versions[${resolvedVer}].deprecated`,
        value: depMsg,
        fetchedAt: nowIso,
        snapshot: false
      });
    }

    const singleMaintainer = Array.isArray(data.maintainers) && data.maintainers.length === 1;
    if (Array.isArray(data.maintainers)) {
      evidence.push({
        id: `ev-npm-maint-${name}`,
        source: 'npm',
        url,
        field: 'maintainers.length',
        value: data.maintainers.length,
        fetchedAt: nowIso,
        snapshot: false
      });
    }

    return {
      lastReleaseAt,
      deprecated: Boolean(depMsg),
      deprecationMessage: depMsg,
      singleMaintainer,
      dormant24ThenRelease: false,
      evidence
    };
  } catch {
    return {
      lastReleaseAt: null,
      deprecated: false,
      deprecationMessage: null,
      singleMaintainer: false,
      dormant24ThenRelease: false,
      evidence
    };
  }
}

async function fetchPypiMeta(
  name: string,
  version: string,
  nowIso: string,
  onRateLimit?: (seconds: number | null) => void
): Promise<{
  lastReleaseAt: string | null;
  deprecated: boolean;
  deprecationMessage: string | null;
  singleMaintainer: boolean;
  evidence: EvidenceRecord[];
}> {
  const evidence: EvidenceRecord[] = [];
  const url = `https://pypi.org/pypi/${encodeURIComponent(name)}/json`;
  try {
    const res = await fetchWithRetry(url, undefined, onRateLimit);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      info?: { version?: string; yanked?: boolean; yanked_reason?: string; maintainer?: string; author?: string };
      releases?: Record<string, Array<{ upload_time_iso_8601?: string }>>;
    };

    const resolvedVer = version === 'latest' ? data.info?.version ?? version : version;
    const relList = data.releases?.[resolvedVer];
    const lastReleaseAt = relList?.[0]?.upload_time_iso_8601 ?? null;
    if (lastReleaseAt) {
      evidence.push({
        id: `ev-pypi-rel-${name}`,
        source: 'pypi',
        url,
        field: `releases[${resolvedVer}][0].upload_time_iso_8601`,
        value: lastReleaseAt,
        fetchedAt: nowIso,
        snapshot: false
      });
    }

    const yanked = Boolean(data.info?.yanked);
    const depMsg = data.info?.yanked_reason ?? null;
    if (yanked) {
      evidence.push({
        id: `ev-pypi-yank-${name}`,
        source: 'pypi',
        url,
        field: 'info.yanked',
        value: depMsg ?? true,
        fetchedAt: nowIso,
        snapshot: false
      });
    }

    return {
      lastReleaseAt,
      deprecated: yanked,
      deprecationMessage: depMsg,
      singleMaintainer: Boolean(data.info?.author && !data.info?.maintainer),
      evidence
    };
  } catch {
    return {
      lastReleaseAt: null,
      deprecated: false,
      deprecationMessage: null,
      singleMaintainer: false,
      evidence
    };
  }
}

async function fetchOsvAdvisories(
  ecosystem: 'npm' | 'pypi',
  name: string,
  version: string,
  nowIso: string,
  onRateLimit?: (seconds: number | null) => void
): Promise<{ advisories: AdvisoryInfo[]; evidence: EvidenceRecord[] }> {
  const osvEco = ecosystem === 'npm' ? 'npm' : 'PyPI';
  const url = 'https://api.osv.dev/v1/query';
  try {
    const res = await fetchWithRetry(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          package: { name, ecosystem: osvEco },
          version: version === 'latest' ? undefined : version
        })
      },
      onRateLimit
    );
    if (!res.ok) return { advisories: [], evidence: [] };
    const data = (await res.json()) as {
      vulns?: Array<{
        id: string;
        summary?: string;
        database_specific?: { severity?: string };
        affected?: Array<{ ranges?: Array<{ events?: Array<{ fixed?: string }> }> }>;
      }>;
    };

    const advisories: AdvisoryInfo[] = [];
    const evidence: EvidenceRecord[] = [];
    for (const v of data.vulns ?? []) {
      const evId = `ev-osv-${name}-${v.id}`;
      const fixedVersions: string[] = [];
      for (const aff of v.affected ?? []) {
        for (const r of aff.ranges ?? []) {
          for (const e of r.events ?? []) {
            if (e.fixed) fixedVersions.push(e.fixed);
          }
        }
      }
      const rawSev = (v.database_specific?.severity ?? 'UNKNOWN').toUpperCase();
      const severity =
        rawSev === 'CRITICAL' || rawSev === 'HIGH' || rawSev === 'MODERATE' || rawSev === 'LOW'
          ? rawSev
          : 'UNKNOWN';

      advisories.push({
        id: v.id,
        summary: v.summary ?? 'Vulnerability reported in OSV.',
        severity,
        fixedVersions,
        evidenceId: evId
      });

      evidence.push({
        id: evId,
        source: 'osv',
        url: `https://osv.dev/vulnerability/${v.id}`,
        field: 'vulns[].id',
        value: v.id,
        fetchedAt: nowIso,
        snapshot: false
      });
    }
    return { advisories, evidence };
  } catch {
    return { advisories: [], evidence: [] };
  }
}

export async function scanManifestLive(
  rawManifest: string,
  lockfileRaw?: string,
  callbacks?: ScanCallbacks
): Promise<DependencyGraph> {
  const parsed = parseManifest(rawManifest, lockfileRaw);
  const nowIso = new Date().toISOString();
  const rootId = `root:${parsed.appName}`;

  const evidenceMap: Record<string, EvidenceRecord> = {
    'ev-manifest': {
      id: 'ev-manifest',
      source: parsed.ecosystem === 'npm' ? 'npm' : 'pypi',
      url: parsed.ecosystem === 'npm' ? 'https://www.npmjs.com' : 'https://pypi.org',
      field: 'manifest',
      value: `${parsed.appName} (${parsed.dependencies.length} direct)`,
      fetchedAt: nowIso,
      snapshot: false
    }
  };

  const nodes: DependencyNode[] = [
    {
      id: rootId,
      name: parsed.appName,
      version: '1.0.0',
      ecosystem: 'root',
      isRoot: true,
      locked: true,
      depth: 0,
      advisories: [],
      takeover: { evidenceIds: [] },
      evidenceIds: ['ev-manifest']
    }
  ];

  const edges: DependencyEdge[] = [];
  const deps = parsed.dependencies.slice(0, MAX_GRAPH_NODES - 1);
  const total = deps.length;
  let done = 0;
  callbacks?.onProgress?.(0, total);

  for (const req of deps) {
    const nodeId = `${req.ecosystem}:${req.name}@${req.spec}`;
    const [meta, osv] = await Promise.all([
      req.ecosystem === 'npm'
        ? fetchNpmMeta(req.name, req.spec, nowIso, callbacks?.onRateLimit)
        : fetchPypiMeta(req.name, req.spec, nowIso, callbacks?.onRateLimit),
      fetchOsvAdvisories(req.ecosystem, req.name, req.spec, nowIso, callbacks?.onRateLimit)
    ]);

    const allEv = [...meta.evidence, ...osv.evidence];
    for (const ev of allEv) {
      evidenceMap[ev.id] = ev;
    }

    const relEv = allEv.find((e) => e.field.startsWith('time[') || e.field.startsWith('releases['));
    const depEv = allEv.find((e) => e.field.includes('deprecated') || e.field.includes('yanked'));
    const maintEv = allEv.find((e) => e.field.includes('maintainers'));

    nodes.push({
      id: nodeId,
      name: req.name,
      version: req.spec,
      ecosystem: req.ecosystem,
      locked: req.locked,
      depth: 1,
      lastReleaseAt: meta.lastReleaseAt,
      lastReleaseEvidenceId: relEv?.id,
      deprecated: meta.deprecated,
      deprecationMessage: meta.deprecationMessage,
      deprecationEvidenceId: depEv?.id,
      advisories: osv.advisories,
      takeover: {
        singleMaintainer: meta.singleMaintainer,
        evidenceIds: maintEv ? [maintEv.id] : []
      },
      evidenceIds: allEv.map((e) => e.id)
    });

    edges.push({ from: rootId, to: nodeId });
    done += 1;
    callbacks?.onProgress?.(done, total);
  }

  return {
    rootId,
    ecosystem: parsed.ecosystem,
    nodes,
    edges,
    evidence: evidenceMap,
    capped: parsed.capped,
    originalNodeCount: parsed.originalCount,
    capturedAt: nowIso,
    isSnapshot: false
  };
}
