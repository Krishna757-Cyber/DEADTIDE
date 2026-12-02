import { create } from 'zustand';

export type QualityTier = 'Low' | 'Medium' | 'High';

interface QualityState {
  tier: QualityTier;
  fps: number;
  particleCap: number;
  dpr: number;
  setFps: (fps: number) => void;
  setTier: (tier: QualityTier) => void;
}

const TIER_CONFIG: Record<QualityTier, { particleCap: number; dpr: number }> = {
  Low: { particleCap: 600, dpr: 1 },
  Medium: { particleCap: 2000, dpr: 1.4 },
  High: { particleCap: 5000, dpr: 1.75 }
};

export const useQualityStore = create<QualityState>((set) => ({
  tier: 'Medium',
  fps: 60,
  particleCap: TIER_CONFIG.Medium.particleCap,
  dpr: TIER_CONFIG.Medium.dpr,
  setFps: (fps) => set({ fps }),
  setTier: (tier) => set({ tier, ...TIER_CONFIG[tier] })
}));
