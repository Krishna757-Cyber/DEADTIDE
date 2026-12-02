import type { Ecosystem } from './types';

export interface ParsedRequirement {
  name: string;
  spec: string;
  locked: boolean;
  ecosystem: Ecosystem;
}

export interface ParsedManifest {
  ecosystem: Ecosystem;
  appName: string;
  dependencies: ParsedRequirement[];
  capped: boolean;
  originalCount: number;
}

export const MAX_GRAPH_NODES = 800;

function stripNpmRangePrefix(spec: string): string {
  const trimmed = spec.trim();
  if (/^\d+\.\d+\.\d+/.test(trimmed)) return trimmed;
  const match = trimmed.match(/[\^~>=<*\s]*([0-9]+\.[0-9]+\.[0-9]+(?:-[a-zA-Z0-9.-]+)?)/);
  return match ? match[1] : trimmed || 'latest';
}

export function detectEcosystem(raw: string): Ecosystem {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) return 'npm';
  return 'pypi';
}

export function parseManifest(
  raw: string,
  lockfileRaw?: string
): ParsedManifest {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Manifest input is empty. Paste a package.json or requirements.txt.');
  }

  const ecosystem = detectEcosystem(trimmed);

  if (ecosystem === 'npm') {
    let pkg: Record<string, unknown>;
    try {
      pkg = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      throw new Error('Invalid JSON in package.json. Check syntax and try again.');
    }

    const lockVersions = new Map<string, string>();
    if (lockfileRaw && lockfileRaw.trim()) {
      try {
        const lock = JSON.parse(lockfileRaw) as {
          packages?: Record<string, { version?: string }>;
          dependencies?: Record<string, { version?: string }>;
        };
        if (lock.packages) {
          for (const [k, v] of Object.entries(lock.packages)) {
            if (!k || !v?.version) continue;
            const name = k.replace(/^.*node_modules\//, '');
            if (name && !lockVersions.has(name)) {
              lockVersions.set(name, v.version);
            }
          }
        }
        if (lock.dependencies) {
          for (const [name, v] of Object.entries(lock.dependencies)) {
            if (v?.version && !lockVersions.has(name)) {
              lockVersions.set(name, v.version);
            }
          }
        }
      } catch {
        // Ignore malformed optional lockfile and fall back to resolved ranges
      }
    }

    const deps = {
      ...(typeof pkg.dependencies === 'object' && pkg.dependencies ? (pkg.dependencies as Record<string, string>) : {}),
      ...(typeof pkg.devDependencies === 'object' && pkg.devDependencies ? (pkg.devDependencies as Record<string, string>) : {})
    };

    const all: ParsedRequirement[] = Object.entries(deps).map(([name, spec]) => {
      const lockedVer = lockVersions.get(name);
      if (lockedVer) {
        return { name, spec: lockedVer, locked: true, ecosystem: 'npm' };
      }
      const exact = /^\d+\.\d+\.\d+$/.test(String(spec).trim());
      return {
        name,
        spec: stripNpmRangePrefix(String(spec)),
        locked: exact,
        ecosystem: 'npm'
      };
    });

    const capped = all.length > MAX_GRAPH_NODES - 1;
    return {
      ecosystem: 'npm',
      appName: typeof pkg.name === 'string' && pkg.name ? pkg.name : 'your-app',
      dependencies: capped ? all.slice(0, MAX_GRAPH_NODES - 1) : all,
      capped,
      originalCount: all.length
    };
  }

  // PyPI requirements.txt
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter((l) => l.length > 0 && !l.startsWith('-'));

  const all: ParsedRequirement[] = [];
  for (const line of lines) {
    const eqMatch = line.match(/^([A-Za-z0-9_.-]+)\s*==\s*([^\s;,]+)/);
    if (eqMatch) {
      all.push({ name: eqMatch[1], spec: eqMatch[2], locked: true, ecosystem: 'pypi' });
      continue;
    }
    const rangeMatch = line.match(/^([A-Za-z0-9_.-]+)\s*(?:>=|<=|~=|>|<)?\s*([^\s;,]*)/);
    if (rangeMatch) {
      all.push({
        name: rangeMatch[1],
        spec: rangeMatch[2] || 'latest',
        locked: false,
        ecosystem: 'pypi'
      });
    }
  }

  const capped = all.length > MAX_GRAPH_NODES - 1;
  return {
    ecosystem: 'pypi',
    appName: 'your-python-app',
    dependencies: capped ? all.slice(0, MAX_GRAPH_NODES - 1) : all,
    capped,
    originalCount: all.length
  };
}
