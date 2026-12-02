import type { DependencyGraph } from '../src/engine';

export const API_PROXY_SOURCES = ['deps.dev', 'osv', 'npm', 'pypi'] as const;

export interface ProxyHealth {
  ok: boolean;
  sources: readonly string[];
  timestamp: string;
}

export function formatProxyStatus(): ProxyHealth {
  return {
    ok: true,
    sources: API_PROXY_SOURCES,
    timestamp: new Date().toISOString()
  };
}

export type CachedGraph = DependencyGraph;
