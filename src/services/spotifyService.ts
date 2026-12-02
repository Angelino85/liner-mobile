import { Playlist, Track } from '../store/playerStore';

export function parseSpotifyUrl(url: string): { type: 'playlist' | 'track' | 'album'; id: string } | null {
  const match = url.match(/spotify\.com\/(?:intl-[a-zA-Z-]+\/)?(playlist|track|album)\/([a-zA-Z0-9]+)/);
  if (!match) return null;
  return {
    type: match[1] as 'playlist' | 'track' | 'album',
    id: match[2],
  };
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
  if (!res.ok) throw new Error('Falha ao autenticar no Spotify. Verifique Client ID e Secret em Ajustes.');
  const data = await res.json();
  return data.access_token;
}

export async function importSpotifyPlaylistByUrl(
  shareUrl: string,
  clientId: string,
  clientSecret: string
): Promise<Playlist> {
  const parsed = parseSpotifyUrl(shareUrl);
  if (!parsed) {
    throw new Error('Link do Spotify inválido. Use um link de música, álbum ou playlist.');
  }
  if (!clientId || !clientSecret) {
    throw new Error('Configure seu Spotify Client ID e Client Secret na aba Ajustes primeiro.');
  }

  const token = await getSpotifyAppToken(clientId, clientSecret);

  // Caso 1: Link de Música Individual (/track/)
  if (parsed.type === 'track') {
    const res = await fetch(`https://api.spotify.com/v1/tracks/${parsed.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Música do Spotify não encontrada.');
    const t = await res.json();

    const track: Track = {
      id: t.id,
      title: t.name,
      artist: t.artists.map((a: any) => a.name).join(', '),
      album: t.album?.name || '',
      coverUrl: t.album?.images?.[0]?.url || 'https://placehold.co/300x300/18181b/f97316?text=Spotify',
      source: 'spotify',
    };

    return {
      id: `sp-track-${t.id}`,
      name: `${t.name} • Single`,
      coverUrl: track.coverUrl,
      source: 'spotify',
      shareUrl,
      tracks: [track],
    };
  }

  // Caso 2: Link de Álbum (/album/)
  if (parsed.type === 'album') {
    const res = await fetch(`https://api.spotify.com/v1/albums/${parsed.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Álbum do Spotify não encontrado.');
    const album = await res.json();
    const cover = album.images?.[0]?.url || 'https://placehold.co/300x300/18181b/f97316?text=Spotify';

    const tracks: Track[] = (album.tracks?.items || []).map((t: any) => ({
      id: t.id,
      title: t.name,
      artist: t.artists.map((a: any) => a.name).join(', '),
      album: album.name,
      coverUrl: cover,
      source: 'spotify',
    }));

    return {
      id: `sp-album-${album.id}`,
      name: album.name,
      coverUrl: cover,
      source: 'spotify',
      shareUrl,
      tracks,
    };
  }

  // Caso 3: Link de Playlist (/playlist/)
  const res = await fetch(`https://api.spotify.com/v1/playlists/${parsed.id}`, {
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
      coverUrl: i.track.album?.images?.[0]?.url || 'https://placehold.co/300x300/18181b/f97316?text=Spotify',
      source: 'spotify',
    }));

  return {
    id: `sp-${data.id}`,
    name: data.name,
    coverUrl: data.images?.[0]?.url || 'https://placehold.co/300x300/18181b/f97316?text=Spotify',
    source: 'spotify',
    shareUrl,
    tracks,
  };
}
