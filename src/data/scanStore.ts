import { create } from 'zustand';
import type { PackageState } from '../engine';
import { SAMPLE_PROJECTS, analyzeGraph, type AnalysisBundle } from './snapshot';

export type ExplorerLens = 'Health' | 'Drift' | 'Seabed' | 'List';

interface ScanStore {
  analysis: AnalysisBundle;
  selectedNodeId: string | null;
  activeLens: ExplorerLens;
  searchQuery: string;
  stateFilter: PackageState | null;
  driftHighlightNodeId: string | null;
  loadSample: (sampleId: string) => void;
  setAnalysis: (bundle: AnalysisBundle) => void;
  selectNode: (nodeId: string | null) => void;
  setActiveLens: (lens: ExplorerLens) => void;
  setSearchQuery: (q: string) => void;
  setStateFilter: (state: PackageState | null) => void;
  setDriftHighlight: (nodeId: string | null) => void;
}

const initialAnalysis = analyzeGraph(SAMPLE_PROJECTS[0].graph);

export const useScanStore = create<ScanStore>((set) => ({
  analysis: initialAnalysis,
  selectedNodeId: null,
  activeLens: 'Health',
  searchQuery: '',
  stateFilter: null,
  driftHighlightNodeId: null,

  loadSample: (sampleId) => {
    const sample = SAMPLE_PROJECTS.find((s) => s.id === sampleId) ?? SAMPLE_PROJECTS[0];
    set({
      analysis: analyzeGraph(sample.graph),
      selectedNodeId: null,
      stateFilter: null,
      driftHighlightNodeId: null
    });
  },

  setAnalysis: (analysis) =>
    set({
      analysis,
      selectedNodeId: null,
      stateFilter: null,
      driftHighlightNodeId: null
    }),

  selectNode: (selectedNodeId) => set({ selectedNodeId }),
  setActiveLens: (activeLens) => set({ activeLens }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setStateFilter: (stateFilter) => set({ stateFilter }),
  setDriftHighlight: (driftHighlightNodeId) =>
    set({ driftHighlightNodeId, activeLens: 'Drift' })
}));
