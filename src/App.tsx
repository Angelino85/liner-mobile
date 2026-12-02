import { useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Shuffle,
  Repeat,
  Link2,
  RefreshCw,
  Trash2,
  Disc3,
  Mail,
  User,
  LogOut,
  Settings,
  Music2,
  Code2,
  Library,
} from 'lucide-react';
import { usePlayerStore, Playlist, Track } from './store/playerStore';
import { importSpotifyPlaylistByUrl } from './services/spotifyService';
import { fetchYoutubePlaylistById, searchYoutubeVideoId } from './services/youtubeService';

export default function App() {
  const {
    user,
    currentTrack,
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

  // Estado da tela de login por e-mail
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');

  // Estado principal do app
  const [activeTab, setActiveTab] = useState<'library' | 'settings'>('library');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(playlists[0]?.id || null);
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);

  // Campos de configuração das APIs
  const [ytKeyInput, setYtKeyInput] = useState(youtubeApiKey);
  const [spIdInput, setSpIdInput] = useState(spotifyClientId);
  const [spSecretInput, setSpSecretInput] = useState(spotifyClientSecret);

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null;

  // Tela de Login estilo Liner
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-5 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md rounded-3xl bg-slate-900/75 backdrop-blur-2xl border border-white/10 p-7 shadow-2xl space-y-6 relative z-10">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-lg shadow-orange-500/25">
              <Disc3 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">AngelPlay</h1>
            <p className="text-xs text-slate-400">
              Suas playlists do YouTube Music e Spotify unificadas em um só lugar.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!emailInput.includes('@')) return;
              login(nameInput, emailInput);
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Seu Nome</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex: Angelino Moreira"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-sm focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/10 text-sm focus:border-orange-500 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold text-sm shadow-lg shadow-orange-500/20 transition"
            >
              Entrar no AngelPlay
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-500">
            Desenvolvido por <strong className="text-slate-300">Angelino Moreira</strong> • v1.1
          </p>
        </div>
      </div>
    );
  }

  // Importação unificada via Link de Compartilhamento
  const handleSyncByShareUrl = async (urlToImport = shareUrl) => {
    const cleanUrl = urlToImport.trim();
    if (!cleanUrl) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      if (cleanUrl.includes('spotify.com')) {
        const pl = await importSpotifyPlaylistByUrl(cleanUrl, spotifyClientId, spotifyClientSecret);
        addOrUpdatePlaylist(pl);
        setSelectedPlaylistId(pl.id);
        setShareUrl('');
        setStatusMsg({ type: 'ok', text: `Playlist "${pl.name}" sincronizada do Spotify!` });
      } else if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be') || cleanUrl.startsWith('PL')) {
        if (!youtubeApiKey) {
          throw new Error('Configure sua YouTube Data API v3 Key na aba Ajustes primeiro.');
        }
        const match = cleanUrl.match(/[?&]list=([^&]+)/);
        const listId = match ? match[1] : cleanUrl;
        const { playlist, tracks } = await fetchYoutubePlaylistById(youtubeApiKey, listId);
        const fullPl: Playlist = {
          id: `yt-${playlist.id}`,
          name: playlist.name,
          coverUrl: playlist.coverUrl || 'https://placehold.co/300x300/1e293b/f97316?text=YT+Music',
          source: 'youtube',
          shareUrl: cleanUrl,
          tracks,
        };
        addOrUpdatePlaylist(fullPl);
        setSelectedPlaylistId(fullPl.id);
        setShareUrl('');
        setStatusMsg({ type: 'ok', text: `Playlist "${fullPl.name}" sincronizada do YouTube Music!` });
      } else {
        throw new Error('Cole um link válido de compartilhamento do Spotify ou YouTube Music.');
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePlayTrack = async (track: Track) => {
    const queueList = selectedPlaylist?.tracks || [track];
    if (track.youtubeVideoId) {
      playTrack(track, queueList);
      return;
    }
    if (!youtubeApiKey) {
      setStatusMsg({ type: 'error', text: 'Adicione sua YouTube API Key nos Ajustes para tocar o áudio.' });
      return;
    }
    setLoading(true);
    try {
      const videoId = await searchYoutubeVideoId(youtubeApiKey, `${track.title} ${track.artist}`);
      if (videoId) {
        const playable = { ...track, youtubeVideoId: videoId };
        playTrack(playable, queueList);
      } else {
        setStatusMsg({ type: 'error', text: 'Não foi possível localizar o stream desta faixa.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-32 flex flex-col">
      {/* Top Bar estilo Liner */}
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-slate-950/80 border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            <Disc3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-none">AngelPlay</h1>
            <span className="text-[11px] text-slate-400">{user.email}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setActiveTab('library')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              activeTab === 'library' ? 'bg-orange-500 text-slate-950 font-semibold' : 'text-slate-300'
            }`}
          >
            <Library className="w-3.5 h-3.5" /> Biblioteca
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              activeTab === 'settings' ? 'bg-orange-500 text-slate-950 font-semibold' : 'text-slate-300'
            }`}
          >
            <Settings className="w-3.5 h-3.5" /> Ajustes
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 max-w-2xl w-full mx-auto space-y-5">
        {statusMsg && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              statusMsg.type === 'error'
                ? 'bg-red-500/15 border-red-500/30 text-red-300'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {activeTab === 'settings' ? (
          <section className="space-y-4">
            {/* Cartão de Perfil */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
              </div>
              <button
                onClick={logout}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs flex items-center gap-1.5 border border-white/10"
              >
                <LogOut className="w-3.5 h-3.5" /> Sair
              </button>
            </div>

            {/* Chaves para sincronização por URL */}
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
              <h2 className="text-sm font-semibold text-orange-400">Chaves de Sincronização</h2>
              <p className="text-xs text-slate-400">
                Preencha uma única vez para importar qualquer playlist via link de compartilhamento.
              </p>

              <div className="space-y-1">
                <label className="text-xs text-slate-300">YouTube Data API v3 Key</label>
                <input
                  type="password"
                  value={ytKeyInput}
                  onChange={(e) => setYtKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300">Spotify Client ID</label>
                <input
                  type="text"
                  value={spIdInput}
                  onChange={(e) => setSpIdInput(e.target.value)}
                  placeholder="Cole o Client ID do Spotify Developer"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-300">Spotify Client Secret</label>
                <input
                  type="password"
                  value={spSecretInput}
                  onChange={(e) => setSpSecretInput(e.target.value)}
                  placeholder="Cole o Client Secret"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 text-sm outline-none focus:border-orange-500"
                />
              </div>

              <button
                onClick={() => {
                  setApiKeys(ytKeyInput, spIdInput, spSecretInput);
                  setStatusMsg({ type: 'ok', text: 'Configurações salvas com sucesso!' });
                  setActiveTab('library');
                }}
                className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-semibold text-xs"
              >
                Salvar Configurações
              </button>
            </div>

            {/* Assinatura do Desenvolvedor */}
            <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/10 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-orange-400" />
                <span>
                  Desenvolvido por <strong className="text-slate-200">Angelino Moreira</strong> • v1.1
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
        ) : (
          <>
            {/* Barra de Importação via Link de Compartilhamento */}
            <section className="p-3.5 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/10 space-y-2.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-orange-400" />
                Sincronizar Playlist por Link de Compartilhamento
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={shareUrl}
                  onChange={(e) => setShareUrl(e.target.value)}
                  placeholder="https://open.spotify.com/playlist/... ou music.youtube.com/..."
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950/90 border border-white/10 text-xs focus:border-orange-500 outline-none"
                />
                <button
                  onClick={() => handleSyncByShareUrl()}
                  disabled={loading}
                  className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold text-xs shrink-0"
                >
                  {loading ? 'Buscando...' : 'Sincronizar'}
                </button>
              </div>
            </section>

            {/* Carrossel Horizontal de Playlists Salvas */}
            {playlists.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Suas Playlists ({playlists.length})
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => setSelectedPlaylistId(pl.id)}
                      className={`w-36 shrink-0 p-2.5 rounded-2xl border text-left transition ${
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
                      <p className="text-xs font-semibold truncate">{pl.name}</p>
                      <span className="text-[10px] text-orange-400 uppercase font-bold">
                        {pl.source} • {pl.tracks.length}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Detalhes e Faixas da Playlist Selecionada */}
            {selectedPlaylist ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold">{selectedPlaylist.name}</h2>
                    <p className="text-xs text-slate-400">
                      {selectedPlaylist.tracks.length} músicas • Origem: {selectedPlaylist.source.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSyncByShareUrl(selectedPlaylist.shareUrl)}
                      title="Atualizar playlist pelo link"
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-orange-400"
                    >
                      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      onClick={() => removePlaylist(selectedPlaylist.id)}
                      title="Remover playlist"
                      className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-slate-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-white/5 rounded-2xl bg-slate-900/60 border border-white/10 overflow-hidden">
                  {selectedPlaylist.tracks.map((track) => {
                    const active = currentTrack?.id === track.id;
                    return (
                      <button
                        key={track.id}
                        onClick={() => handlePlayTrack(track)}
                        className={`w-full p-3 flex items-center gap-3 text-left transition ${
                          active ? 'bg-orange-500/15' : 'hover:bg-white/5'
                        }`}
                      >
                        <img
                          src={track.coverUrl}
                          alt={track.title}
                          className="w-11 h-11 rounded-lg object-cover bg-slate-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium truncate ${active ? 'text-orange-400' : 'text-slate-100'}`}>
                            {track.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate">{track.artist}</p>
                        </div>
                        <Music2 className={`w-4 h-4 shrink-0 ${active ? 'text-orange-400' : 'text-slate-500'}`} />
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : (
              <div className="text-center py-12 px-4 rounded-2xl bg-slate-900/40 border border-white/5 space-y-2">
                <Disc3 className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">Sua biblioteca está vazia</p>
                <p className="text-xs text-slate-500">
                  Copie o link de compartilhamento de qualquer playlist no Spotify ou YouTube Music e cole acima.
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Reprodutor Oculto de Áudio */}
      {currentTrack?.youtubeVideoId && isPlaying && (
        <iframe
          className="hidden"
          src={`https://www.youtube.com/embed/${currentTrack.youtubeVideoId}?autoplay=1&enablejsapi=1`}
          allow="autoplay"
          title="AngelPlay Audio Stream"
        />
      )}

      {/* Player Flutuante Estilo Liner */}
      {currentTrack && (
        <footer className="fixed bottom-3 inset-x-3 z-30 max-w-2xl mx-auto rounded-2xl bg-slate-900/90 backdrop-blur-2xl border border-orange-500/30 p-3 shadow-2xl flex items-center justify-between gap-2">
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

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleShuffle}
              className={`p-1.5 rounded-lg ${shuffle ? 'text-orange-400' : 'text-slate-400'}`}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button onClick={prevTrack} className="p-1.5 text-slate-200 hover:text-white">
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-orange-500 text-slate-950 flex items-center justify-center shadow-lg shadow-orange-500/30"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button onClick={nextTrack} className="p-1.5 text-slate-200 hover:text-white">
              <SkipForward className="w-5 h-5" />
            </button>
            <button
              onClick={toggleRepeat}
              className={`p-1.5 rounded-lg ${repeat ? 'text-orange-400' : 'text-slate-400'}`}
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
