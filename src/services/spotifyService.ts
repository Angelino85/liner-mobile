import { Playlist, Track } from '../store/playerStore';

export function extractSpotifyPlaylistId(url: string): string | null {
  const match = url.match(/playlist\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

async function getSpotifyAppToken(clientId: string, clientSecret: string): Promise<string> {
  const credentials = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error('Falha ao autenticar no Spotify. Verifique Client ID e Secret.');
  const data = await res.json();
  return data.access_token;
}

export async function importSpotifyPlaylistByUrl(
  shareUrl: string,
  clientId: string,
  clientSecret: string
): Promise<Playlist> {
  const playlistId = extractSpotifyPlaylistId(shareUrl);
  if (!playlistId) throw new Error('Link de playlist do Spotify inválido.');
  if (!clientId || !clientSecret) {
    throw new Error('Configure seu Spotify Client ID e Client Secret no perfil para importar links do Spotify.');
  }

  const token = await getSpotifyAppToken(clientId, clientSecret);
  const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Playlist do Spotify não encontrada ou privada.');
  const data = await res.json();

  const tracks: Track[] = (data.tracks?.items || [])
    .filter((i: any) => i.track)
    .map((i: any) => ({
      id: i.track.id || `${i.track.name}-${Math.random()}`,
      title: i.track.name,
      artist: i.track.artists.map((a: any) => a.name).join(', '),
      album: i.track.album?.name || '',
      coverUrl: i.track.album?.images?.[0]?.url || 'https://placehold.co/300x300/1e293b/f97316?text=Spotify',
      source: 'spotify',
    }));

  return {
    id: `sp-${data.id}`,
    name: data.name,
    coverUrl: data.images?.[0]?.url || 'https://placehold.co/300x300/1e293b/f97316?text=Spotify',
    source: 'spotify',
    shareUrl,
    tracks,
  };
}
