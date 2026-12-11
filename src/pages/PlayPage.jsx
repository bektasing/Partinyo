import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  Smartphone,
  ArrowLeft,
  ArrowRight,
  Drama,
  Ban,
  Moon,
  Settings,
  Gamepad2,
  Volume2,
  VolumeX,
  Vibrate,
  ShieldCheck,
  Sun,
  Maximize2,
  Minimize2,
  Plus,
  X,
  Trash2,
  RotateCcw,
  Check,
  Info,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import ImposterGame from '../components/ImposterGame';
import VampireGame from '../components/VampireGame';
import TabooGame from '../components/TabooGame';
import ConfirmButton from '../components/ConfirmButton';
import {
  enableKeepAwakeEffect,
  isFullscreenSupported,
  isHapticsSupported,
  isNativePlatform,
} from '../utils/platform';
import { setCachedAppSettings } from '../utils/settingsCache';

const SETTINGS_KEY = 'partinyo_settings';
const MAX_SAVED_PLAYERS = 20;

const DEFAULT_SETTINGS = {
  soundEnabled: true,
  vibrationEnabled: true,
  doubleConfirm: true,
  keepAwake: true,
  autoFullscreen: false,
};

const GAMES = [
  {
    id: 'imposter',
    title: 'İmposter Kim?',
    description:
      'Herkes gizli kelimeyi bilir, biri bilmez! Telefonu dolaştır, kelimeni söyle, casusu yakala.',
    players: '3-10 Kişi',
    device: 'Tek Telefon',
    available: true,
    color: 'bg-pop-pink',
    icon: Drama,
    tilt: '-rotate-1',
  },
  {
    id: 'vampir-koylu',
    title: 'Vampir Köylü',
    description:
      'Vampirler, doktor, şerif, gözcü ve köylüler! Telefon elden ele dolaşır, gecenin sonunda sabah raporu sesli okunur.',
    players: '4-20 Kişi',
    device: 'Tek Telefon',
    available: true,
    color: 'bg-pop-purple',
    icon: Moon,
    tilt: 'rotate-1',
  },
  {
    id: 'yasakli-kelime',
    title: 'Tabu',
    description:
      '5 yasaklı kelimeyi kullanmadan hedef kelimeyi takımına anlat! Rakip gözcü tetikte, süre işliyor.',
    players: '4+ Kişi',
    device: 'Tek Telefon',
    available: true,
    color: 'bg-pop-blue',
    icon: Ban,
    tilt: '-rotate-1',
  },
];

const VALID_GAME_IDS = new Set(GAMES.map((g) => g.id));

export default function PlayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isNative = isNativePlatform();

  const [activeGame, setActiveGame] = useState(() => {
    const paramGame = searchParams.get('game');
    if (paramGame && VALID_GAME_IDS.has(paramGame)) {
      return paramGame;
    }
    try {
      return localStorage.getItem('partinyo_active_game') || null;
    } catch {
      return null;
    }
  });

  const [menuTab, setMenuTab] = useState('games'); // 'games' | 'settings'

  const [savedPlayers, setSavedPlayers] = useState(() => {
    try {
      const raw = localStorage.getItem('partinyo_players');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [appSettings, setAppSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [newPlayerName, setNewPlayerName] = useState('');
  const [playerError, setPlayerError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(
    Boolean(document.fullscreenElement || document.webkitFullscreenElement)
  );
  const [resetNotice, setResetNotice] = useState(false);

  const fullscreenSupported = isFullscreenSupported();
  const vibrationSupported = isHapticsSupported();

  // /oyna?game=... parametresiyle doğrudan oyun başlat ve URL'yi history'yi kirletmeden temizle
  useEffect(() => {
    const paramGame = searchParams.get('game');
    if (!paramGame) return;

    if (VALID_GAME_IDS.has(paramGame)) {
      setActiveGame(paramGame);
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('game');
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    try {
      if (activeGame) {
        localStorage.setItem('partinyo_active_game', activeGame);
      } else {
        localStorage.removeItem('partinyo_active_game');
      }
    } catch {
      // depolama hatalarını yok say
    }
  }, [activeGame]);

  useEffect(() => {
    try {
      localStorage.setItem('partinyo_players', JSON.stringify(savedPlayers));
    } catch {
      // depolama hatalarını yok say
    }
  }, [savedPlayers]);

  useEffect(() => {
    setCachedAppSettings(appSettings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
    } catch {
      // depolama hatalarını yok say
    }
  }, [appSettings]);

  // Ekranı uyanık tutma (Native KeepAwake + Web Wake Lock API)
  useEffect(() => enableKeepAwakeEffect(appSettings.keepAwake), [appSettings.keepAwake]);

  // Tam ekran durumu takibi
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {}
  };

  const toggleSetting = (key) => {
    setAppSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectGame = (gameId) => {
    if (appSettings.autoFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    setActiveGame(gameId);
  };

  const handleBackToLobby = () => {
    try {
      localStorage.removeItem('partinyo_active_game');
      localStorage.removeItem('partinyo_vampire_state');
      localStorage.removeItem('partinyo_imposter_state');
      localStorage.removeItem('partinyo_taboo_state');
    } catch {}
    setActiveGame(null);
  };

  const handleAddPlayer = (e) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    if (savedPlayers.length >= MAX_SAVED_PLAYERS) {
      setPlayerError(`En fazla ${MAX_SAVED_PLAYERS} oyuncu ekleyebilirsiniz.`);
      return;
    }
    const alreadyExists = savedPlayers.some(
      (p) => p.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr')
    );
    if (alreadyExists) {
      setPlayerError('Bu isimde bir oyuncu zaten kayıtlı.');
      return;
    }
    setSavedPlayers((prev) => [...prev, trimmed]);
    setNewPlayerName('');
    setPlayerError('');
  };

  const handleRemovePlayer = (name) => {
    setSavedPlayers((prev) => prev.filter((p) => p !== name));
    setPlayerError('');
  };

  const handleResetAllData = () => {
    try {
      localStorage.removeItem('partinyo_players');
      localStorage.removeItem('partinyo_vampire_state');
      localStorage.removeItem('partinyo_imposter_state');
      localStorage.removeItem('partinyo_taboo_state');
      localStorage.removeItem(SETTINGS_KEY);
    } catch {}
    setSavedPlayers([]);
    setPlayerError('');
    setAppSettings(DEFAULT_SETTINGS);
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 2500);
  };

  const isResolvingGameParam = searchParams.has('game');

  if (isResolvingGameParam) {
    return null;
  }

  if (activeGame === 'imposter') {
    return (
      <ImposterGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
        appSettings={appSettings}
      />
    );
  }

  if (activeGame === 'vampir-koylu') {
    return (
      <VampireGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
        appSettings={appSettings}
      />
    );
  }

  if (activeGame === 'yasakli-kelime') {
    return (
      <TabooGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
        appSettings={appSettings}
        setAppSettings={setAppSettings}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full max-w-lg mx-auto px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col">
      {/* Web ortamında ana sayfaya dönüş linki */}
      {!isNative && (
        <div className="mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 nb-border nb-shadow-sm bg-paper hover:bg-pop-yellow transition-colors rounded-xl px-3 py-1.5 text-xs font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={3} /> Ana Sayfa
          </Link>
        </div>
      )}

      {/* Logo / Başlık */}
      <header className="mb-7 mt-1">
        <div className="mb-4">
          <div className="inline-block nb-border nb-shadow-sm bg-pop-yellow rounded-full px-3 py-1 text-xs font-bold -rotate-2">
            ★ ARKADAŞLARLA PARTİ OYUNLARI
          </div>
        </div>

        <h1 className="font-display text-[2.5rem] sm:text-[3rem] leading-none tracking-tight">
          <span className="inline-block bg-pop-purple nb-border nb-shadow px-4 py-2 -rotate-1 rounded-xl">
            PARTİNYO
          </span>
        </h1>

        <p className="mt-5 text-base font-semibold text-ink/80 max-w-xs">
          Bir oyun seç, arkadaşlarını topla, telefonu ortaya koy.
        </p>
      </header>

      {/* Ana Menü Sekme Seçici: OYUNLAR | AYARLAR */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          type="button"
          onClick={() => setMenuTab('games')}
          className={`nb-btn py-2.5 text-sm flex items-center justify-center gap-2 ${
            menuTab === 'games' ? 'bg-pop-yellow' : 'bg-paper'
          }`}
        >
          <Gamepad2 className="w-4 h-4" strokeWidth={2.5} /> OYUNLAR
        </button>
        <button
          type="button"
          onClick={() => setMenuTab('settings')}
          className={`nb-btn py-2.5 text-sm flex items-center justify-center gap-2 ${
            menuTab === 'settings' ? 'bg-pop-yellow' : 'bg-paper'
          }`}
        >
          <Settings className="w-4 h-4" strokeWidth={2.5} /> AYARLAR
        </button>
      </div>

      {/* Sekme İçeriği */}
      <main className="flex-1">
        {menuTab === 'games' ? (
          <>
            <div className="flex items-end justify-between mb-4">
              <h2 className="font-display text-xl">OYUNLAR</h2>
              {savedPlayers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMenuTab('settings')}
                  className="text-xs font-bold bg-paper nb-border rounded-full px-2.5 py-0.5 hover:bg-pop-yellow transition-colors"
                >
                  {savedPlayers.length} oyuncu kayıtlı
                </button>
              )}
            </div>

            <div className="space-y-5">
              {GAMES.map((game) => {
                const Icon = game.icon;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => handleSelectGame(game.id)}
                    className={`group relative w-full text-left nb-box ${game.color} p-5 transition-transform duration-100 ${game.tilt} cursor-pointer hover:rotate-0 hover:-translate-y-1 active:translate-x-1 active:translate-y-1 active:shadow-none`}
                  >
                    <span className="absolute -top-3 right-4 bg-pop-yellow nb-border text-[11px] font-bold px-2.5 py-0.5 rounded-md rotate-3">
                      OYNA!
                    </span>

                    <div className="flex items-start gap-4">
                      <div className="shrink-0 w-14 h-14 bg-paper nb-border rounded-xl flex items-center justify-center">
                        <Icon className="w-7 h-7" strokeWidth={2.5} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-xl leading-tight">{game.title}</h3>
                        <p className="text-sm font-medium mt-1 leading-snug">{game.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="flex gap-2 text-xs font-bold">
                        <span className="bg-paper nb-border rounded-md px-2 py-0.5 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" strokeWidth={2.5} /> {game.players}
                        </span>
                        <span className="bg-paper nb-border rounded-md px-2 py-0.5 flex items-center gap-1">
                          <Smartphone className="w-3.5 h-3.5" strokeWidth={2.5} /> {game.device}
                        </span>
                      </div>
                      <span className="w-10 h-10 bg-ink text-paper rounded-full flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight className="w-5 h-5" strokeWidth={3} />
                      </span>
                    </div>
                  </button>
                );
              })}

              <div className="nb-border border-dashed bg-paper/70 rounded-2xl px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-ink/70">
                <Sparkles className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Yeni parti oyunları güncellemelerle eklenecek.</span>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-5">
            {/* 1. Genel Uygulama Ayarları */}
            <div className="nb-box bg-paper p-4 space-y-3.5">
              <h2 className="font-display text-base border-b-2 border-ink/10 pb-2">
                GENEL AYARLAR
              </h2>

              {/* Ses Efektleri */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-pop-blue text-paper nb-border rounded-xl flex items-center justify-center shrink-0">
                    {appSettings.soundEnabled ? (
                      <Volume2 className="w-5 h-5" strokeWidth={2.5} />
                    ) : (
                      <VolumeX className="w-5 h-5" strokeWidth={2.5} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs">SES EFEKTLERİ</div>
                    <p className="text-xs font-medium text-ink/70 leading-tight">
                      Oyun içi sayaç ve uyarı sesleri
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('soundEnabled')}
                  className={`nb-btn px-3 py-1.5 text-xs shrink-0 ${
                    appSettings.soundEnabled ? 'bg-pop-green' : 'bg-cream'
                  }`}
                >
                  {appSettings.soundEnabled ? 'AÇIK' : 'KAPALI'}
                </button>
              </div>

              {/* Titreşim */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-pop-pink nb-border rounded-xl flex items-center justify-center shrink-0">
                    <Vibrate className="w-5 h-5" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs">TİTREŞİM</div>
                    <p className="text-xs font-medium text-ink/70 leading-tight">
                      {vibrationSupported
                        ? 'Buton onaylarında dokunsal geri bildirim'
                        : 'Bu tarayıcıda desteklenmiyor'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!vibrationSupported}
                  onClick={() => toggleSetting('vibrationEnabled')}
                  className={`nb-btn px-3 py-1.5 text-xs shrink-0 ${
                    !vibrationSupported
                      ? 'bg-cream opacity-60'
                      : appSettings.vibrationEnabled
                      ? 'bg-pop-green'
                      : 'bg-cream'
                  }`}
                >
                  {!vibrationSupported
                    ? 'YOK'
                    : appSettings.vibrationEnabled
                    ? 'AÇIK'
                    : 'KAPALI'}
                </button>
              </div>

              {/* Çift Doğrulama Koruması */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-pop-yellow nb-border rounded-xl flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs">ÇİFT DOĞRULAMA KORUMASI</div>
                    <p className="text-xs font-medium text-ink/70 leading-tight">
                      Kritik tuşlara yanlışlıkla basılmasını önler
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('doubleConfirm')}
                  className={`nb-btn px-3 py-1.5 text-xs shrink-0 ${
                    appSettings.doubleConfirm ? 'bg-pop-green' : 'bg-cream'
                  }`}
                >
                  {appSettings.doubleConfirm ? 'AÇIK' : 'KAPALI'}
                </button>
              </div>

              {/* Ekranı Uyanık Tut */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-pop-orange nb-border rounded-xl flex items-center justify-center shrink-0">
                    <Sun className="w-5 h-5" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs">EKRANI UYANIK TUT</div>
                    <p className="text-xs font-medium text-ink/70 leading-tight">
                      Oyun sırasında ekranın kapanmasını engeller
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSetting('keepAwake')}
                  className={`nb-btn px-3 py-1.5 text-xs shrink-0 ${
                    appSettings.keepAwake ? 'bg-pop-green' : 'bg-cream'
                  }`}
                >
                  {appSettings.keepAwake ? 'AÇIK' : 'KAPALI'}
                </button>
              </div>

              {/* Otomatik Tam Ekran (yalnızca destekleyen cihazlarda gösterilir) */}
              {fullscreenSupported && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-pop-purple nb-border rounded-xl flex items-center justify-center shrink-0">
                        {isFullscreen ? (
                          <Minimize2 className="w-5 h-5" strokeWidth={2.5} />
                        ) : (
                          <Maximize2 className="w-5 h-5" strokeWidth={2.5} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-xs">OTOMATİK TAM EKRAN</div>
                        <p className="text-xs font-medium text-ink/70 leading-tight">
                          Oyuna girerken tam ekran modunu açar
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSetting('autoFullscreen')}
                      className={`nb-btn px-3 py-1.5 text-xs shrink-0 ${
                        appSettings.autoFullscreen ? 'bg-pop-green' : 'bg-cream'
                      }`}
                    >
                      {appSettings.autoFullscreen ? 'AÇIK' : 'KAPALI'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="w-full nb-btn bg-cream py-2.5 text-xs flex items-center justify-center gap-2 mt-1"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-4 h-4" strokeWidth={2.5} /> TAM EKRANDAN ÇIK
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-4 h-4" strokeWidth={2.5} /> ŞİMDİ TAM EKRAN YAP
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            {/* 2. Ortak Oyuncu Kadrosu Yönetimi */}
            <div className="nb-box bg-paper p-4 space-y-3">
              <div className="flex items-center justify-between border-b-2 border-ink/10 pb-2">
                <div>
                  <h2 className="font-display text-base">KAYITLI OYUNCULAR</h2>
                  <p className="text-xs font-medium text-ink/70">
                    Oyunlarda hazır gelecek ortak oyuncu listesi
                  </p>
                </div>
                <span className="nb-border bg-pop-yellow px-2.5 py-0.5 rounded-full text-xs font-black">
                  {savedPlayers.length}/{MAX_SAVED_PLAYERS}
                </span>
              </div>

              <form onSubmit={handleAddPlayer} className="flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={newPlayerName}
                  onChange={(e) => {
                    setNewPlayerName(e.target.value);
                    if (playerError) setPlayerError('');
                  }}
                  placeholder="Yeni oyuncu adı..."
                  className="flex-1 bg-cream nb-border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savedPlayers.length >= MAX_SAVED_PLAYERS || !newPlayerName.trim()}
                  className="nb-btn bg-pop-green px-3.5 py-2 text-xs flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" strokeWidth={3} /> EKLE
                </button>
              </form>

              {playerError && (
                <div className="bg-pop-red text-paper nb-border rounded-lg px-3 py-1.5 text-xs font-bold animate-nb-pop">
                  ⚠ {playerError}
                </div>
              )}

              {savedPlayers.length === 0 ? (
                <div className="bg-cream nb-border rounded-xl p-3 text-center text-xs font-semibold text-ink/60">
                  Henüz kayıtlı oyuncu yok. İsterseniz buradan veya oyun içinden ekleyebilirsiniz.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto no-scrollbar pt-1">
                    {savedPlayers.map((player) => (
                      <span
                        key={player}
                        className="bg-cream nb-border rounded-xl px-2.5 py-1 text-xs font-bold flex items-center gap-1.5"
                      >
                        {player}
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(player)}
                          className="text-ink/50 hover:text-pop-red"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={3} />
                        </button>
                      </span>
                    ))}
                  </div>

                  <ConfirmButton
                    onConfirm={() => setSavedPlayers([])}
                    confirmText="TÜM OYUNCULARI SİLMEK İÇİN TEKRAR BASIN"
                    className="w-full nb-btn bg-cream py-2 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} /> OYUNCU LİSTESİNİ TEMİZLE
                  </ConfirmButton>
                </>
              )}
            </div>

            {/* 3. Uygulama Verilerini Sıfırlama */}
            <div className="nb-box bg-paper p-4 space-y-2.5">
              <h2 className="font-display text-base">VERİ YÖNETİMİ</h2>
              <p className="text-xs font-medium text-ink/70 leading-snug">
                Yarım kalan oyun oturumlarını, kayıtlı oyuncuları ve ayarları varsayılan haline
                döndürür.
              </p>

              {resetNotice ? (
                <div className="w-full nb-border bg-pop-green rounded-xl py-2.5 text-xs font-black flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" strokeWidth={3} /> TÜM VERİLER SIFIRLANDI!
                </div>
              ) : (
                <ConfirmButton
                  onConfirm={handleResetAllData}
                  confirmText="EMİN MİSİNİZ? SIFIRLAMAK İÇİN TEKRAR BASIN"
                  className="w-full nb-btn bg-pop-red text-paper py-2.5 text-xs flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" strokeWidth={2.5} /> TÜM VERİLERİ SIFIRLA
                </ConfirmButton>
              )}
            </div>

            {/* 4. Hakkında & Gizlilik */}
            <div className="nb-box bg-paper p-4 space-y-2">
              <div className="flex items-center justify-between border-b-2 border-ink/10 pb-2">
                <h2 className="font-display text-base flex items-center gap-2">
                  <Info className="w-4 h-4" strokeWidth={2.5} /> HAKKINDA & GİZLİLİK
                </h2>
                <span className="nb-border bg-cream px-2 py-0.5 rounded-md text-[11px] font-black">
                  v1.0.0
                </span>
              </div>
              <p className="text-xs font-medium text-ink/80 leading-relaxed">
                Partinyo tamamen <strong>çevrimdışı (internetsiz)</strong> çalışır. Hesap
                gerektirmez, reklam içermez ve hiçbir kişisel veri toplamaz veya dış sunuculara
                göndermez.
              </p>
              <p className="text-xs font-medium text-ink/70 leading-relaxed">
                Kayıtlı oyuncu isimleri, oyun ayarları ve devam eden tur bilgileri yalnızca kendi
                cihazınızda saklanır ve yukarıdaki &ldquo;Tüm Verileri Sıfırla&rdquo; tuşuyla
                istediğiniz an silinebilir.
              </p>

              <div className="border-t-2 border-ink/10 pt-2.5 mt-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs uppercase text-ink/70">Geliştirici</span>
                  <a
                    href="https://hamzabektas.xyz"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 nb-border bg-pop-yellow hover:bg-pop-purple transition-colors rounded-lg px-2.5 py-1 text-xs font-bold"
                  >
                    hamzabektas.xyz
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                  </a>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-xs uppercase text-ink/70">Web Sürümü</div>
                    <p className="text-[11px] font-medium text-ink/60 leading-tight">
                      Tarayıcıdan da oyna
                    </p>
                  </div>
                  <a
                    href="https://partinyo.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 nb-border bg-pop-blue text-paper hover:bg-pop-purple hover:text-ink transition-colors rounded-lg px-2.5 py-1 text-xs font-bold shrink-0"
                  >
                    partinyo.vercel.app
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-10 text-center text-xs font-bold text-ink/50">
        PARTİNYO © {new Date().getFullYear()} — İNTERNETSİZ PARTİ OYUNLARI
      </footer>
    </div>
  );
}
