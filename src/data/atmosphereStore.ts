import { create } from 'zustand';
import { fetchNasaOceanMedia, type NasaOceanAsset } from './nasaMedia';

interface AtmosphereStore {
  assets: NasaOceanAsset[];
  activeIndex: number;
  nasaEnabled: boolean;
  loading: boolean;
  loadNasaAssets: (query?: string) => Promise<void>;
  setActiveIndex: (index: number) => void;
  setNasaEnabled: (enabled: boolean) => void;
}

export const useAtmosphereStore = create<AtmosphereStore>((set, get) => ({
  assets: [
    {
      nasaId: 'LOCAL-OCEAN-01',
      title: 'Abyssal Water Column (Offline Texture)',
      mediaType: 'image',
      imageUrl: '/textures/ocean-depth-backdrop.jpg',
      sourceUrl: 'https://images.nasa.gov'
    }
  ],
  activeIndex: 0,
  nasaEnabled: true,
  loading: false,

  loadNasaAssets: async (query = 'ocean currents earth') => {
    if (get().loading) return;
    set({ loading: true });
    const fetched = await fetchNasaOceanMedia(query);
    set({ assets: fetched, activeIndex: 0, loading: false });
  },

  setActiveIndex: (activeIndex) => set({ activeIndex }),
  setNasaEnabled: (nasaEnabled) => set({ nasaEnabled })
}));
