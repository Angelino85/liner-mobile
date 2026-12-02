import { Playlist, Track } from '../store/playerStore';

export async function fetchSpotifyPlaylists(token: string): Promise<Playlist[]> {
  const res = await fetch('https://api.spotify.com/v1/me/playlists?limit=30', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Token do Spotify inválido ou expirado');
  const data = await res.json();

  return data.items.map((item: any) => ({
    id: item.id,
    name: item.name,
    coverUrl: item.images?.[0]?.url || 'https://placehold.co/300x300/1e293b/f97316?text=Spotify',
    source: 'spotify',
    trackCount: item.tracks?.total || 0,
  }));
}

export async function fetchSpotifyPlaylistTracks(token: string, playlistId: string): Promise<Track[]> {
  const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=50`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Erro ao carregar faixas do Spotify');
  const data = await res.json();

  return data.items
    .filter((i: any) => i.track)
    .map((i: any) => ({
      id: i.track.id,
      title: i.track.name,
      artist: i.track.artists.map((a: any) => a.name).join(', '),
      album: i.track.album?.name || '',
      coverUrl: i.track.album?.images?.[0]?.url || '',
      source: 'spotify',
    }));
}
