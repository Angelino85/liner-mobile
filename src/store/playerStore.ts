import { create } from 'zustand';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  source: 'spotify' | 'youtube';
  youtubeVideoId?: string;
}

export interface Playlist {
  id: string;
  name: string;
  coverUrl: string;
  source: 'spotify' | 'youtube';
  trackCount: number;
}

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  playlists: Playlist[];
  activePlaylistTracks: Track[];
  spotifyToken: string | null;
  youtubeApiKey: string;
  setSpotifyToken: (token: string | null) => void;
  setYoutubeApiKey: (key: string) => void;
  setPlaylists: (playlists: Playlist[]) => void;
  setActivePlaylistTracks: (tracks: Track[]) => void;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  isPlaying: false,
  playlists: [],
  activePlaylistTracks: [],
  spotifyToken: localStorage.getItem('angelplay_spotify_token'),
  youtubeApiKey: localStorage.getItem('angelplay_yt_api_key') || '',

  setSpotifyToken: (token) => {
    if (token) localStorage.setItem('angelplay_spotify_token', token);
    else localStorage.removeItem('angelplay_spotify_token');
    set({ spotifyToken: token });
  },

  setYoutubeApiKey: (key) => {
    localStorage.setItem('angelplay_yt_api_key', key);
    set({ youtubeApiKey: key });
  },

  setPlaylists: (playlists) => set({ playlists }),
  setActivePlaylistTracks: (tracks) => set({ activePlaylistTracks: tracks }),

  playTrack: (track, newQueue) =>
    set((s) => ({
      currentTrack: track,
      queue: newQueue ?? s.queue,
      isPlaying: true,
    })),

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),

  nextTrack: () => {
    const { queue, currentTrack } = get();
    const idx = queue.findIndex((t) => t.id === currentTrack?.id);
    if (idx >= 0 && idx < queue.length - 1) {
      set({ currentTrack: queue[idx + 1], isPlaying: true });
    }
  },

  prevTrack: () => {
    const { queue, currentTrack } = get();
    const idx = queue.findIndex((t) => t.id === currentTrack?.id);
    if (idx > 0) {
      set({ currentTrack: queue[idx - 1], isPlaying: true });
    }
  },
}));
