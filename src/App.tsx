import { useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, Plus, Settings, Disc3, Code2 } from 'lucide-react';
import { usePlayerStore, Playlist, Track } from './store/playerStore';
import { fetchSpotifyPlaylists, fetchSpotifyPlaylistTracks } from './services/spotifyService';
import { fetchYoutubePlaylistById, searchYoutubeVideoId } from './services/youtubeService';

export default function App() {
  const {
    currentTrack,
    isPlaying,
    playlists,
    activePlaylistTracks,
    spotifyToken,
    youtubeApiKey,
    setSpotifyToken,
    setYoutubeApiKey,
    setPlaylists,
    setActivePlaylistTracks,
    playTrack,
    togglePlay,
    nextTrack,
    prevTrack,
  } = usePlayerStore();

  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [ytPlaylistUrl, setYtPlaylistUrl] = useState('');
  const [showConfig, setShowConfig] = useState(!spotifyToken && !youtubeApiKey);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoadSpotify = async () => {
    if (!spotifyToken) return;
    setLoading(true);
    setError('');
    try {
      const spLists = await fetchSpotifyPlaylists(spotifyToken);
      const ytLists = playlists.filter((p) => p.source === 'youtube');
      setPlaylists([...spLists, ...ytLists]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddYoutubePlaylist = async () => {
    if (!youtubeApiKey || !ytPlaylistUrl) return;
    setLoading(true);
    setError('');
    try {
      const match = ytPlaylistUrl.match(/[?&]list=([^&]+)/);
      const listId = match ? match[1] : ytPlaylistUrl.trim();
      const { playlist, tracks } = await fetchYoutubePlaylistById(youtubeApiKey, listId);
      setPlaylists([playlist, ...playlists.filter((p) => p.id !== playlist.id)]);
      setSelectedPlaylist(playlist);
      setActivePlaylistTracks(tracks);
      setYtPlaylistUrl('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPlaylist = async (pl: Playlist) => {
    setSelectedPlaylist(pl);
    setLoading(true);
    setError('');
    try {
      if (pl.source === 'spotify' && spotifyToken) {
        const tracks = await fetchSpotifyPlaylistTracks(spotifyToken, pl.id);
        setActivePlaylistTracks(tracks);
      } else if (pl.source === 'youtube' && youtubeApiKey) {
        const { tracks } = await fetchYoutubePlaylistById(youtubeApiKey, pl.id);
        setActivePlaylistTracks(tracks);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayTrack = async (track: Track) => {
    if (track.youtubeVideoId) {
      playTrack(track, activePlaylistTracks);
      return;
    }
    if (!youtubeApiKey) {
      setError('Configure sua YouTube API Key para reproduzir faixas do Spotify.');
      return;
    }
    setLoading(true);
    try {
      const videoId = await searchYoutubeVideoId(youtubeApiKey, `${track.title} ${track.artist}`);
      if (videoId) {
        const playable = { ...track, youtubeVideoId: videoId };
        playTrack(playable, activePlaylistTracks);
      } else {
        setError('Áudio não encontrado para esta faixa.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28 flex flex-col">
      {/* Header Liquid Glass */}
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-slate-900/75 border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            <Disc3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight">AngelPlay</h1>
            <p className="text-[11px] text-slate-400">YouTube Music + Spotify</p>
          </div>
        </div>
        <button
          onClick={() => setShowConfig(!showConfig)}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
          aria-label="Configurações"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 p-4 max-w-2xl w-full mx-auto space-y-5">
        {error && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
            {error}
          </div>
        )}

        {/* Painel de Conexão APIs + Assinatura do Desenvolvedor */}
        {showConfig && (
          <section className="p-4 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 space-y-4">
            <h2 className="text-sm font-semibold text-orange-400">Conectar Bibliotecas</h2>

            <div className="space-y-1">
              <label className="text-xs text-slate-400">YouTube Data API v3 Key</label>
              <input
                type="password"
                value={youtubeApiKey}
                onChange={(e) => setYoutubeApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-sm focus:border-orange-500 outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400">Spotify Access Token (OAuth)</label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={spotifyToken || ''}
                  onChange={(e) => setSpotifyToken(e.target.value)}
                  placeholder="BQC..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950/80 border border-white/10 text-sm focus:border-orange-500 outline-none"
                />
                <button
                  onClick={handleLoadSpotify}
                  className="px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-semibold text-xs"
                >
                  Sincronizar
                </button>
              </div>
            </div>

            {/* Créditos do Desenvolvedor */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-orange-400" />
                <span>
                  Desenvolvido por <strong className="text-slate-200">Angelino Moreira</strong> • v1.0
                </span>
              </div>
              <a
                href="https://github.com/Angelino85"
                target="_blank"
                rel="noreferrer"
                className="text-orange-400 hover:underline font-medium"
              >
                GitHub
              </a>
            </div>
          </section>
        )}

        {/* Importar Playlist do YouTube Music */}
        <section className="flex gap-2">
          <input
            type="text"
            value={ytPlaylistUrl}
            onChange={(e) => setYtPlaylistUrl(e.target.value)}
            placeholder="Cole o link ou ID da playlist do YouTube Music..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm focus:border-orange-500 outline-none"
          />
          <button
            onClick={handleAddYoutubePlaylist}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-semibold text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </section>

        {/* Lista de Playlists */}
        {playlists.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Suas Playlists</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {playlists.map((pl) => (
                <button
                  key={`${pl.source}-${pl.id}`}
                  onClick={() => handleOpenPlaylist(pl)}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    selectedPlaylist?.id === pl.id
                      ? 'bg-orange-500/15 border-orange-500/50'
                      : 'bg-slate-900/60 border-white/10 hover:bg-slate-900'
                  }`}
                >
                  <img
                    src={pl.coverUrl}
                    alt={pl.name}
                    className="w-full aspect-square object-cover rounded-xl mb-2 bg-slate-800"
                  />
                  <p className="text-sm font-medium truncate">{pl.name}</p>
                  <span className="text-[11px] text-orange-400 uppercase font-semibold">
                    {pl.source} • {pl.trackCount} faixas
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Faixas da Playlist Selecionada */}
        {selectedPlaylist && (
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-slate-200">{selectedPlaylist.name}</h2>
            <div className="divide-y divide-white/5 rounded-2xl bg-slate-900/50 border border-white/10 overflow-hidden">
              {activePlaylistTracks.map((track) => (
                <button
                  key={track.id}
                  onClick={() => handlePlayTrack(track)}
                  className="w-full p-3 flex items-center gap-3 hover:bg-white/5 text-left transition"
                >
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-11 h-11 rounded-lg object-cover bg-slate-800 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate text-slate-100">{track.title}</p>
                    <p className="text-xs text-slate-400 truncate">{track.artist}</p>
                  </div>
                  <Music className="w-4 h-4 text-orange-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Player Oculto YouTube para Áudio */}
      {currentTrack?.youtubeVideoId && isPlaying && (
        <iframe
          className="hidden"
          src={`https://www.youtube.com/embed/${currentTrack.youtubeVideoId}?autoplay=1&enablejsapi=1`}
          allow="autoplay"
          title="Audio Stream"
        />
      )}

      {/* Mini Player Inferior Flutuante */}
      {currentTrack && (
        <footer className="fixed bottom-3 inset-x-3 z-30 max-w-2xl mx-auto rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-orange-500/30 p-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-11 h-11 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{currentTrack.title}</p>
              <p className="text-xs text-slate-400 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button onClick={prevTrack} className="p-2 text-slate-300 hover:text-white">
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-orange-500 text-slate-950 flex items-center justify-center shadow-lg shadow-orange-500/30"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button onClick={nextTrack} className="p-2 text-slate-300 hover:text-white">
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
