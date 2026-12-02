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
  if (!res.ok) throw new Error('Client ID ou Client Secret do Spotify inválidos.');
  const data = await res.json();
  return data.access_token;
}

async function importViaPublicOEmbed(shareUrl: string, parsed: { type: string; id: string }): Promise<Playlist> {
  const cleanUrl = `https://open.spotify.com/${parsed.type}/${parsed.id}`;
  const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(cleanUrl)}`);
  if (!res.ok) {
    throw new Error('Não foi possível ler este link do Spotify. Verifique se ele é público.');
  }
  const data = await res.json();
  const cover = data.thumbnail_url || 'https://placehold.co/300x300/18181b/f97316?text=Spotify';
  const rawTitle: string = data.title || 'Faixa do Spotify';

  if (parsed.type === 'track') {
    const parts = rawTitle.split(' - ');
    const title = parts[0]?.trim() || rawTitle;
    const artist = parts.slice(1).join(' - ').trim() || 'Spotify';

    const track: Track = {
      id: parsed.id,
      title,
      artist,
      album: 'Spotify',
      coverUrl: cover,
      source: 'spotify',
    };

    return {
      id: `sp-track-${parsed.id}`,
      name: `${title} • Single`,
      coverUrl: cover,
      source: 'spotify',
      shareUrl,
      tracks: [track],
    };
  }

  throw new Error(
    'Para importar todas as faixas de uma playlist/álbum do Spotify, adicione seu Client ID e Secret na aba Ajustes.'
  );
}

export async function importSpotifyPlaylistByUrl(
  shareUrl: string,
  clientId: string,
  clientSecret: string
): Promise<Playlist> {
  const parsed = parseSpotifyUrl(shareUrl);
  if (!parsed) {
    throw new Error('Link do Spotify inválido. Cole um link de música, álbum ou playlist.');
  }

  // Se não houver chaves configuradas, usa o modo direto sem chave para faixas
  if (!clientId || !clientSecret) {
    return importViaPublicOEmbed(shareUrl, parsed);
  }

  const token = await getSpotifyAppToken(clientId, clientSecret);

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
