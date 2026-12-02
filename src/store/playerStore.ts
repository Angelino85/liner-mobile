import { create } from 'zustand';

export interface UserProfile {
  name: string;
  email: string;
}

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
  shareUrl: string;
  tracks: Track[];
}

interface PlayerState {
  user: UserProfile | null;
  currentTrack: Track | null;
  queue: Track[];
  isPlaying: boolean;
  shuffle: boolean;
  repeat: boolean;
  playlists: Playlist[];
  spotifyClientId: string;
  spotifyClientSecret: string;
  youtubeApiKey: string;
  login: (name: string, email: string) => void;
  logout: () => void;
  setApiKeys: (ytKey: string, spId: string, spSecret: string) => void;
  addOrUpdatePlaylist: (playlist: Playlist) => void;
  removePlaylist: (id: string) => void;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
}

const loadSavedPlaylists = (): Playlist[] => {
  try {
    return JSON.parse(localStorage.getItem('angelplay_playlists') || '[]');
  } catch {
    return [];
  }
};

const loadSavedUser = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem('angelplay_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const usePlayerStore = create<PlayerState>((set, get) => ({
  user: loadSavedUser(),
  currentTrack: null,
  queue: [],
  isPlaying: false,
  shuffle: false,
  repeat: false,
  playlists: loadSavedPlaylists(),
  spotifyClientId: localStorage.getItem('angelplay_sp_id') || '',
  spotifyClientSecret: localStorage.getItem('angelplay_sp_secret') || '',
  youtubeApiKey: localStorage.getItem('angelplay_yt_key') || '',

  login: (name, email) => {
    const profile = { name: name.trim() || email.split('@')[0], email: email.trim() };
    localStorage.setItem('angelplay_user', JSON.stringify(profile));
    set({ user: profile });
  },

  logout: () => {
    localStorage.removeItem('angelplay_user');
    set({ user: null, isPlaying: false });
  },

  setApiKeys: (ytKey, spId, spSecret) => {
    localStorage.setItem('angelplay_yt_key', ytKey.trim());
    localStorage.setItem('angelplay_sp_id', spId.trim());
    localStorage.setItem('angelplay_sp_secret', spSecret.trim());
    set({
      youtubeApiKey: ytKey.trim(),
      spotifyClientId: spId.trim(),
      spotifyClientSecret: spSecret.trim(),
    });
  },

  addOrUpdatePlaylist: (playlist) =>
    set((state) => {
      const updated = [playlist, ...state.playlists.filter((p) => p.id !== playlist.id)];
      localStorage.setItem('angelplay_playlists', JSON.stringify(updated));
      return { playlists: updated };
    }),

  removePlaylist: (id) =>
    set((state) => {
      const updated = state.playlists.filter((p) => p.id !== id);
      localStorage.setItem('angelplay_playlists', JSON.stringify(updated));
      return { playlists: updated };
    }),

  playTrack: (track, newQueue) =>
    set((s) => ({
      currentTrack: track,
      queue: newQueue ?? s.queue,
      isPlaying: true,
    })),

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
  toggleRepeat: () => set((s) => ({ repeat: !s.repeat })),

  nextTrack: () => {
    const { queue, currentTrack, shuffle, repeat } = get();
    if (!currentTrack || queue.length === 0) return;
    if (shuffle && queue.length > 1) {
      const randomIdx = Math.floor(Math.random() * queue.length);
      set({ currentTrack: queue[randomIdx], isPlaying: true });
      return;
    }
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    if (idx >= 0 && idx < queue.length - 1) {
      set({ currentTrack: queue[idx + 1], isPlaying: true });
    } else if (repeat) {
      set({ currentTrack: queue[0], isPlaying: true });
    }
  },

  prevTrack: () => {
    const { queue, currentTrack } = get();
    if (!currentTrack || queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    if (idx > 0) {
      set({ currentTrack: queue[idx - 1], isPlaying: true });
    }
  },
}));
