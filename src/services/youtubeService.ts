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
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=1&q=${encodeURIComponent(query)}&key=${apiKey}`
  );
  const data = await res.json();
  return data.items?.[0]?.id?.videoId || null;
}
