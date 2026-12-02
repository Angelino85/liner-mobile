import { useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shuffle,
  Repeat,
  Plus,
  RefreshCw,
  Trash2,
  Disc3,
  Home,
  Library,
  Settings,
  ChevronDown,
  ChevronLeft,
  Link2,
  LogOut,
  Check,
  Music2,
  Code2,
} from 'lucide-react';
import { usePlayerStore, Playlist, Track } from './store/playerStore';
import { importSpotifyPlaylistByUrl } from './services/spotifyService';
import { fetchYoutubePlaylistById, searchYoutubeVideoId } from './services/youtubeService';

export default function App() {
  const {
    user,
    currentTrack,
    queue,
    isPlaying,
    shuffle,
    repeat,
    playlists,
    spotifyClientId,
    spotifyClientSecret,
    youtubeApiKey,
    login,
    logout,
    setApiKeys,
    addOrUpdatePlaylist,
    removePlaylist,
    playTrack,
    togglePlay,
    toggleShuffle,
    toggleRepeat,
    nextTrack,
    prevTrack,
  } = usePlayerStore();

  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');

  const [tab, setTab] = useState<'home' | 'library' | 'settings'>('home');
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);

  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [ytKeyInput, setYtKeyInput] = useState(youtubeApiKey);
  const [spIdInput, setSpIdInput] = useState(spotifyClientId);
  const [spSecretInput, setSpSecretInput] = useState(spotifyClientSecret);

  const activePlaylist = playlists.find((p) => p.id === openPlaylistId) || null;

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between p-6">
        <div />
        <div className="w-full max-w-sm mx-auto space-y-8">
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 flex items-center justify-center text-zinc-950 mb-4">
              <Disc3 className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">AngelPlay</h1>
            <p className="text-sm text-zinc-400">
              Entre com seu e-mail para sincronizar suas músicas e playlists do Spotify e YouTube Music.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!emailInput.includes('@')) return;
              login(nameInput, emailInput);
            }}
            className="space-y-3.5"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Seu nome"
              className="w-full px-4 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 outline-none"
            />
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="voce@email.com"
              className="w-full px-4 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-orange-500 outline-none"
            />
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-sm transition"
            >
              Continuar
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-zinc-600">AngelPlay • v1.3</p>
      </div>
    );
  }

  const handleImportUrl = async (urlToSync = shareUrl) => {
    const cleanUrl = urlToSync.trim();
    if (!cleanUrl) {
      setModalError('Cole um link antes de clicar em sincronizar.');
      return;
    }
    setLoading(true);
    setFeedback(null);
    setModalError(null);

    try {
      if (cleanUrl.includes('spotify.com')) {
        const pl = await importSpotifyPlaylistByUrl(cleanUrl, spotifyClientId, spotifyClientSecret);
        addOrUpdatePlaylist(pl);
        setOpenPlaylistId(pl.id);
        setTab('library');
        setShareUrl('');
        setShowImportModal(false);
        setFeedback({ type: 'ok', text: `"${pl.name}" sincronizada com sucesso!` });
      } else if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be') || cleanUrl.startsWith('PL')) {
        if (!youtubeApiKey) {
          throw new Error('Adicione sua YouTube API Key na aba Ajustes antes de importar links do YouTube.');
        }
        const match = cleanUrl.match(/[?&]list=([^&]+)/);
        const listId = match ? match[1] : cleanUrl;
        const { playlist, tracks } = await fetchYoutubePlaylistById(youtubeApiKey, listId);
        const fullPl: Playlist = {
          id: `yt-${playlist.id}`,
          name: playlist.name,
          coverUrl: playlist.coverUrl || 'https://placehold.co/400x400/18181b/f97316?text=YT+Music',
          source: 'youtube',
          shareUrl: cleanUrl,
          tracks,
        };
        addOrUpdatePlaylist(fullPl);
        setOpenPlaylistId(fullPl.id);
        setTab('library');
        setShareUrl('');
        setShowImportModal(false);
        setFeedback({ type: 'ok', text: `"${fullPl.name}" sincronizada do YouTube Music!` });
      } else {
        throw new Error('Link não reconhecido. Use um link de compartilhamento do Spotify ou YouTube Music.');
      }
    } catch (err: any) {
      setModalError(err.message);
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async (track: Track, listContext: Track[]) => {
    if (track.youtubeVideoId) {
      playTrack(track, listContext);
      return;
    }
    if (!youtubeApiKey) {
      setFeedback({ type: 'error', text: 'Configure a YouTube API Key em Ajustes para reproduzir o áudio.' });
      return;
    }
    setLoading(true);
    try {
      const videoId = await searchYoutubeVideoId(youtubeApiKey, `${track.title} ${track.artist}`);
      if (videoId) {
        playTrack({ ...track, youtubeVideoId: videoId }, listContext);
      } else {
        setFeedback({ type: 'error', text: 'Stream não encontrado para esta música.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col pb-36 select-none">
      {currentTrack?.youtubeVideoId && isPlaying && (
        <iframe
          className="hidden"
          src={`https://www.youtube.com/embed/${currentTrack.youtubeVideoId}?autoplay=1&enablejsapi=1`}
          allow="autoplay"
          title="Audio Engine"
        />
      )}

      {feedback && !showImportModal && (
        <div
          onClick={() => setFeedback(null)}
          className={`mx-4 mt-3 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer ${
            feedback.type === 'error'
              ? 'bg-red-500/15 text-red-300 border border-red-500/30'
              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'home' && !activePlaylist && (
        <main className="flex-1 px-5 pt-6 max-w-xl w-full mx-auto space-y-7">
          <header className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500">Olá, {user.name}</p>
              <h1 className="text-2xl font-bold tracking-tight">Ouvir agora</h1>
            </div>
            <button
              onClick={() => {
                setModalError(null);
                setShowImportModal(true);
              }}
              className="px-3.5 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold flex items-center gap-1.5 text-orange-400"
            >
              <Plus className="w-4 h-4" /> Importar URL
            </button>
          </header>

          {playlists.length > 0 ? (
            <>
              <section className="grid grid-cols-2 gap-2.5">
                {playlists.slice(0, 6).map((pl) => (
                  <button
                    key={pl.id}
                    onClick={() => {
                      setOpenPlaylistId(pl.id);
                      setTab('library');
                    }}
                    className="flex items-center gap-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800/90 overflow-hidden text-left transition pr-2"
                  >
                    <img src={pl.coverUrl} alt={pl.name} className="w-13 h-13 object-cover shrink-0 bg-zinc-800" />
                    <span className="text-xs font-semibold line-clamp-2 leading-tight">{pl.name}</span>
                  </button>
                ))}
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold">Sincronizadas recentemente</h2>
                <div className="flex gap-3.5 overflow-x-auto pb-2">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => {
                        setOpenPlaylistId(pl.id);
                        setTab('library');
                      }}
                      className="w-36 shrink-0 text-left space-y-2 group"
                    >
                      <img
                        src={pl.coverUrl}
                        alt={pl.name}
                        className="w-36 h-36 rounded-2xl object-cover bg-zinc-900 group-hover:scale-[1.02] transition"
                      />
                      <div>
                        <p className="text-xs font-semibold truncate">{pl.name}</p>
                        <p className="text-[11px] text-zinc-500 capitalize">
                          {pl.source} • {pl.tracks.length} faixas
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-zinc-900 mx-auto flex items-center justify-center text-zinc-500">
                <Link2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">Nenhuma música ou playlist importada</p>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                  Toque em "Importar URL" e cole o link de compartilhamento do Spotify ou YouTube Music.
                </p>
              </div>
              <button
                onClick={() => {
                  setModalError(null);
                  setShowImportModal(true);
                }}
                className="px-5 py-2.5 rounded-full bg-orange-500 text-zinc-950 font-bold text-xs"
              >
                Colar link agora
              </button>
            </div>
          )}
        </main>
      )}

      {tab === 'library' && (
        <main className="flex-1 px-5 pt-6 max-w-xl w-full mx-auto">
          {!activePlaylist ? (
            <div className="space-y-5">
              <header className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">Sua Biblioteca</h1>
                <button
                  onClick={() => {
                    setModalError(null);
                    setShowImportModal(true);
                  }}
                  className="w-9 h-9 rounded-full bg-orange-500 text-zinc-950 flex items-center justify-center"
                  aria-label="Adicionar"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </header>

              <div className="space-y-2">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    onClick={() => setOpenPlaylistId(pl.id)}
                    className="w-full p-2 rounded-2xl hover:bg-zinc-900/80 flex items-center gap-3.5 text-left transition"
                  >
                    <img
                      src={pl.coverUrl}
                      alt={pl.name}
                      className="w-14 h-14 rounded-xl object-cover bg-zinc-900 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{pl.name}</p>
                      <p className="text-xs text-zinc-500 capitalize">
                        {pl.source} • {pl.tracks.length} {pl.tracks.length === 1 ? 'música' : 'músicas'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setOpenPlaylistId(null)}
                  className="p-2 -ml-2 rounded-full hover:bg-zinc-900 text-zinc-300"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleImportUrl(activePlaylist.shareUrl)}
                    title="Re-sincronizar link"
                    className="p-2 rounded-full bg-zinc-900 text-zinc-300 hover:text-orange-400"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={() => {
                      removePlaylist(activePlaylist.id);
                      setOpenPlaylistId(null);
                    }}
                    title="Remover"
                    className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center text-center space-y-3">
                <img
                  src={activePlaylist.coverUrl}
                  alt={activePlaylist.name}
                  className="w-44 h-44 rounded-2xl object-cover shadow-2xl bg-zinc-900"
                />
                <div className="space-y-1">
                  <h2 className="text-xl font-bold">{activePlaylist.name}</h2>
                  <p className="text-xs text-zinc-400 uppercase tracking-wider">
                    {activePlaylist.source} • {activePlaylist.tracks.length}{' '}
                    {activePlaylist.tracks.length === 1 ? 'música' : 'músicas'}
                  </p>
                </div>

                {activePlaylist.tracks.length > 0 && (
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={() => handlePlay(activePlaylist.tracks[0], activePlaylist.tracks)}
                      className="px-7 py-3 rounded-full bg-orange-500 hover:bg-orange-400 text-zinc-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-orange-500/20"
                    >
                      <Play className="w-4 h-4 fill-current" /> Tocar
                    </button>
                    <button
                      onClick={() => {
                        toggleShuffle();
                        const rand =
                          activePlaylist.tracks[Math.floor(Math.random() * activePlaylist.tracks.length)];
                        handlePlay(rand, activePlaylist.tracks);
                      }}
                      className="p-3 rounded-full bg-zinc-900 text-zinc-200 hover:text-orange-400"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1 pt-2">
                {activePlaylist.tracks.map((track, index) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <button
                      key={`${track.id}-${index}`}
                      onClick={() => handlePlay(track, activePlaylist.tracks)}
                      className="w-full py-2.5 px-2 rounded-xl hover:bg-zinc-900/80 flex items-center gap-3 text-left transition"
                    >
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-11 h-11 rounded-lg object-cover bg-zinc-900 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium truncate ${isCurrent ? 'text-orange-400' : 'text-zinc-100'}`}>
                          {track.title}
                        </p>
                        <p className="text-xs text-zinc-500 truncate">{track.artist}</p>
                      </div>
                      {isCurrent && <Music2 className="w-4 h-4 text-orange-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      )}

      {tab === 'settings' && (
        <main className="flex-1 px-5 pt-6 max-w-xl w-full mx-auto space-y-6">
          <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>

          <div className="p-4 rounded-2xl bg-zinc-900 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-zinc-400">{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-xs font-medium text-zinc-300 hover:text-red-300 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900 space-y-3.5">
            <h2 className="text-sm font-semibold text-orange-400">Chaves das APIs</h2>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">YouTube Data API v3 Key (para áudio e playlists YT)</label>
              <input
                type="password"
                value={ytKeyInput}
                onChange={(e) => setYtKeyInput(e.target.value)}
                placeholder="Cole sua chave do YouTube"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm outline-none focus:border-orange-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Spotify Client ID (opcional — para playlists completas)</label>
              <input
                type="text"
                value={spIdInput}
                onChange={(e) => setSpIdInput(e.target.value)}
                placeholder="Cole o Client ID"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm outline-none focus:border-orange-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Spotify Client Secret (opcional)</label>
              <input
                type="password"
                value={spSecretInput}
                onChange={(e) => setSpSecretInput(e.target.value)}
                placeholder="Cole o Client Secret"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm outline-none focus:border-orange-500"
              />
            </div>

            <button
              onClick={() => {
                setApiKeys(ytKeyInput, spIdInput, spSecretInput);
                setFeedback({ type: 'ok', text: 'Chaves salvas com sucesso.' });
              }}
              className="w-full py-3 rounded-xl bg-orange-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Salvar Chaves
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/60 flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-orange-400" />
              <span>
                Desenvolvido por <strong className="text-zinc-200">Angelino Moreira</strong> • v1.3
              </span>
            </div>
            <a href="https://github.com/Angelino85" target="_blank" rel="noreferrer" className="text-orange-400">
              GitHub
            </a>
          </div>
        </main>
      )}

      {/* MODAL DE IMPORTAR URL */}
      {showImportModal && (
        <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Importar por URL</h3>
              <button onClick={() => setShowImportModal(false)} className="text-xs text-zinc-400">
                Fechar
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              No Spotify ou YouTube Music, toque em <strong>Compartilhar &gt; Copiar link</strong> e cole abaixo:
            </p>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300 space-y-2">
                <p>{modalError}</p>
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setTab('settings');
                  }}
                  className="underline font-semibold text-orange-400"
                >
                  Ir para Ajustes agora
                </button>
              </div>
            )}

            <input
              type="text"
              autoFocus
              value={shareUrl}
              onChange={(e) => setShareUrl(e.target.value)}
              placeholder="Cole o link do Spotify ou YouTube Music..."
              className="w-full px-3.5 py-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm outline-none focus:border-orange-500"
            />
            <button
              onClick={() => handleImportUrl()}
              disabled={loading}
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-zinc-950 font-bold text-sm"
            >
              {loading ? 'Sincronizando...' : 'Sincronizar'}
            </button>
          </div>
        </div>
      )}

      {fullPlayerOpen && currentTrack && (
        <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col justify-between p-6">
          <div className="flex items-center justify-between">
            <button onClick={() => setFullPlayerOpen(false)} className="p-2 -ml-2 text-zinc-300">
              <ChevronDown className="w-7 h-7" />
            </button>
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Tocando agora • {currentTrack.source}
            </span>
            <div className="w-7" />
          </div>

          <div className="max-w-sm w-full mx-auto space-y-6">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-full aspect-square rounded-3xl object-cover shadow-2xl bg-zinc-900"
            />
            <div>
              <h2 className="text-xl font-bold truncate">{currentTrack.title}</h2>
              <p className="text-sm text-zinc-400 truncate">{currentTrack.artist}</p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button onClick={toggleShuffle} className={shuffle ? 'text-orange-400' : 'text-zinc-500'}>
                <Shuffle className="w-5 h-5" />
              </button>
              <button onClick={prevTrack} className="text-zinc-100">
                <SkipBack className="w-8 h-8 fill-current" />
              </button>
              <button
                onClick={togglePlay}
                className="w-16 h-16 rounded-full bg-orange-500 text-zinc-950 flex items-center justify-center shadow-xl"
              >
                {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
              </button>
              <button onClick={nextTrack} className="text-zinc-100">
                <SkipForward className="w-8 h-8 fill-current" />
              </button>
              <button onClick={toggleRepeat} className={repeat ? 'text-orange-400' : 'text-zinc-500'}>
                <Repeat className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-zinc-600">Fila: {queue.length} músicas</div>
        </div>
      )}

      {currentTrack && !fullPlayerOpen && (
        <div
          onClick={() => setFullPlayerOpen(true)}
          className="fixed bottom-16 inset-x-2.5 z-30 max-w-xl mx-auto rounded-2xl bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 px-3 py-2 flex items-center justify-between gap-3 shadow-2xl cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{currentTrack.title}</p>
              <p className="text-[11px] text-zinc-400 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={togglePlay} className="p-2 text-zinc-100">
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
            <button onClick={nextTrack} className="p-2 text-zinc-300">
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-900 h-15 flex items-center justify-around max-w-xl mx-auto">
        <button
          onClick={() => {
            setTab('home');
            setOpenPlaylistId(null);
          }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            tab === 'home' ? 'text-orange-400' : 'text-zinc-500'
          }`}
        >
          <Home className="w-5 h-5" />
          Início
        </button>

        <button
          onClick={() => setTab('library')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            tab === 'library' ? 'text-orange-400' : 'text-zinc-500'
          }`}
        >
          <Library className="w-5 h-5" />
          Biblioteca
        </button>

        <button
          onClick={() => setTab('settings')}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            tab === 'settings' ? 'text-orange-400' : 'text-zinc-500'
          }`}
        >
          <Settings className="w-5 h-5" />
          Ajustes
        </button>
      </nav>
    </div>
  );
}
