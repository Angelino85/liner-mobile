import { Playlist, Track } from '../store/playerStore';

export async function fetchYoutubePlaylistById(
  apiKey: string,
  playlistId: string
): Promise<{ playlist: Playlist; tracks: Track[] }> {
  const plRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&id=${playlistId}&key=${apiKey}`
  );
  const plData = await plRes.json();
  const item = plData.items?.[0];
  if (!item) throw new Error('Playlist do YouTube não encontrada ou privada');

  const itemsRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${playlistId}&key=${apiKey}`
  );
  const itemsData = await itemsRes.json();

  const tracks: Track[] = (itemsData.items || []).map((t: any) => ({
    id: t.snippet.resourceId.videoId,
    youtubeVideoId: t.snippet.resourceId.videoId,
    title: t.snippet.title,
    artist: t.snippet.videoOwnerChannelTitle?.replace(' - Topic', '') || 'YouTube Music',
    album: item.snippet.title,
    coverUrl: t.snippet.thumbnails?.high?.url || t.snippet.thumbnails?.default?.url || '',
    source: 'youtube',
  }));

  return {
    playlist: {
      id: item.id,
      name: item.snippet.title,
      coverUrl: item.snippet.thumbnails?.high?.url || '',
      source: 'youtube',
      shareUrl: `https://music.youtube.com/playlist?list=${item.id}`,
      tracks,
    },
    tracks,
  };
}

export async function searchYoutubeVideoId(apiKey: string, query: string): Promise<string | null> {
  // 1. Se tiver chave oficial do Google configurada, usa a API oficial
  if (apiKey && apiKey.trim().length > 10) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=1&q=${encodeURIComponent(query)}&key=${apiKey.trim()}`
      );
      const data = await res.json();
      if (data.items?.[0]?.id?.videoId) {
        return data.items[0].id.videoId;
      }
    } catch {
      // Continua para o fallback público abaixo
    }
  }

  // 2. Fallback automático sem precisar de chave API (via Piped/Invidious)
  const mirrors = [
    'https://pipedapi.kavin.rocks',
    'https://pipedapi.tokhmi.xyz',
    'https://api.piped.projectsegfau.lt',
  ];

  for (const base of mirrors) {
    try {
      const res = await fetch(`${base}/search?q=${encodeURIComponent(query)}&filter=music_songs`);
      if (!res.ok) continue;
      const data = await res.json();
      const firstUrl: string | undefined = data.items?.[0]?.url;
      if (firstUrl && firstUrl.includes('v=')) {
        return firstUrl.split('v=')[1].split('&')[0];
      }
    } catch {
      continue;
    }
  }

  return null;
}
