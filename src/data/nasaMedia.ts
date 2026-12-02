export interface NasaOceanAsset {
  nasaId: string;
  title: string;
  mediaType: 'video' | 'image';
  imageUrl: string;
  videoUrl?: string;
  sourceUrl: string;
}

const FALLBACK_ASSETS: NasaOceanAsset[] = [
  {
    nasaId: 'LOCAL-OCEAN-01',
    title: 'Abyssal Water Column (Bundled Offline Backdrop)',
    mediaType: 'image',
    imageUrl: '/textures/ocean-depth-backdrop.jpg',
    sourceUrl: 'https://images.nasa.gov'
  }
];

export async function fetchNasaOceanMedia(
  query = 'ocean currents earth'
): Promise<NasaOceanAsset[]> {
  try {
    const searchUrl = `https://images-api.nasa.gov/search?q=${encodeURIComponent(
      query
    )}&media_type=video,image&page=1`;
    const res = await fetch(searchUrl);
    if (!res.ok) return FALLBACK_ASSETS;

    const json = (await res.json()) as {
      collection?: {
        items?: Array<{
          data?: Array<{
            nasa_id?: string;
            title?: string;
            media_type?: string;
          }>;
          links?: Array<{ href?: string; rel?: string }>;
        }>;
      };
    };

    const items = (json.collection?.items ?? []).slice(0, 8);
    const assets: NasaOceanAsset[] = [];

    for (const item of items) {
      const meta = item.data?.[0];
      if (!meta?.nasa_id || !meta.title) continue;
      const previewImg = item.links?.find((l) => l.rel === 'preview')?.href;
      if (!previewImg) continue;

      let videoUrl: string | undefined;
      if (meta.media_type === 'video') {
        try {
          const assetRes = await fetch(
            `https://images-api.nasa.gov/asset/${encodeURIComponent(meta.nasa_id)}`
          );
          if (assetRes.ok) {
            const assetJson = (await assetRes.json()) as {
              collection?: { items?: Array<{ href?: string }> };
            };
            const mp4 = assetJson.collection?.items?.find(
              (a) => a.href && a.href.endsWith('.mp4') && !a.href.includes('orig')
            )?.href;
            videoUrl = mp4 ?? assetJson.collection?.items?.find((a) => a.href?.endsWith('.mp4'))?.href;
          }
        } catch {
          // Ignore per-item video lookup error and keep preview image
        }
      }

      assets.push({
        nasaId: meta.nasa_id,
        title: meta.title,
        mediaType: videoUrl ? 'video' : 'image',
        imageUrl: previewImg,
        videoUrl,
        sourceUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id)}`
      });

      if (assets.length >= 4) break;
    }

    return assets.length > 0 ? [...assets, ...FALLBACK_ASSETS] : FALLBACK_ASSETS;
  } catch {
    return FALLBACK_ASSETS;
  }
}
