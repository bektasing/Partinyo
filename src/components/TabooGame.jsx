import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  SkipForward,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Trophy,
  RotateCcw,
  Users,
  Settings,
  BookOpen,
  Shuffle,
  Plus,
  X,
  Eye,
  Mic,
  Clock,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { TABOO_CARDS, TABOO_RULE_CATEGORIES } from '../data/tabooCards';
import ConfirmDialog from './ConfirmDialog';
import ConfirmButton from './ConfirmButton';
import { useBrowserGuard, FullscreenButton } from './BrowserGuard';

const STORAGE_KEY = 'oyun_gecesi_taboo_state';

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function TabooGame({ onBack, savedPlayers, setSavedPlayers }) {
  const savedState = useRef(null);
  if (savedState.current === null) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      savedState.current = raw ? JSON.parse(raw) : false;
    } catch {
      savedState.current = false;
    }
  }
  const init = savedState.current || {};

  // Kurulum ve Sekme Durumu
  const [phase, setPhase] = useState(init.phase || 'setup'); // setup | ready | playing | summary | gameover
  const [setupTab, setSetupTab] = useState(init.setupTab || 'teams'); // teams | settings | rules
  const [ruleCatId, setRuleCatId] = useState('setup');

  // Takım İsimleri ve Oyuncu Kadrosu
  const [teamAName, setTeamAName] = useState(init.teamAName || 'A Takımı');
  const [teamBName, setTeamBName] = useState(init.teamBName || 'B Takımı');
  const [teamAPlayers, setTeamAPlayers] = useState(() => {
    if (Array.isArray(init.teamAPlayers)) return init.teamAPlayers;
    if (Array.isArray(savedPlayers) && savedPlayers.length >= 2) {
      return savedPlayers.filter((_, i) => i % 2 === 0);
    }
    return [];
  });
  const [teamBPlayers, setTeamBPlayers] = useState(() => {
    if (Array.isArray(init.teamBPlayers)) return init.teamBPlayers;
    if (Array.isArray(savedPlayers) && savedPlayers.length >= 2) {
      return savedPlayers.filter((_, i) => i % 2 === 1);
    }
    return [];
  });
  const [newPlayerInput, setNewPlayerInput] = useState('');

  // Oyun Ayarları
  const [turnDuration, setTurnDuration] = useState(init.turnDuration ?? 60); // 45 | 60 | 90 | 120
  const [passLimit, setPassLimit] = useState(init.passLimit ?? 3); // 0 | 2 | 3 | 5 | -1 (sınırsız)
  const [targetScore, setTargetScore] = useState(init.targetScore ?? 25); // 15 | 25 | 35 | 50
  const [tabooPenalty, setTabooPenalty] = useState(init.tabooPenalty ?? -1); // -1 | 0
  const [soundEnabled, setSoundEnabled] = useState(init.soundEnabled ?? true);

  // Maç Durumu
  const [scoreA, setScoreA] = useState(init.scoreA ?? 0);
  const [scoreB, setScoreB] = useState(init.scoreB ?? 0);
  const [roundNumber, setRoundNumber] = useState(init.roundNumber ?? 1);
  const [activeTeam, setActiveTeam] = useState(init.activeTeam || 'A'); // 'A' | 'B'
  const [turnIndexA, setTurnIndexA] = useState(init.turnIndexA ?? 0);
  const [turnIndexB, setTurnIndexB] = useState(init.turnIndexB ?? 0);
  const [isTieBreaker, setIsTieBreaker] = useState(init.isTieBreaker ?? false);

  // Deste ve Aktif Tur Durumu
  const [deck, setDeck] = useState(() =>
    Array.isArray(init.deck) && init.deck.length > 0 ? init.deck : shuffleArray(TABOO_CARDS)
  );
  const [cardCursor, setCardCursor] = useState(init.cardCursor ?? 0);
  const [timeLeft, setTimeLeft] = useState(init.timeLeft ?? 60);
  // Sayfa yenilendiğinde playing aşamasındaysa otomatik duraklatılmış başlasın
  const [isPaused, setIsPaused] = useState(init.phase === 'playing' ? true : Boolean(init.isPaused));
  const [passesLeft, setPassesLeft] = useState(init.passesLeft ?? 3);
  const [turnHistory, setTurnHistory] = useState(
    Array.isArray(init.turnHistory) ? init.turnHistory : []
  );

  // Çıkış Onay Modalı ve Buton Debounce
  const [confirmModal, setConfirmModal] = useState(null); // 'lobby' | 'setup' | null
  const lastActionRef = useRef(0);
  const audioCtxRef = useRef(null);

  // Web Audio API ile ses efektleri
  const playSound = useCallback(
    (type) => {
      if (!soundEnabled) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const now = ctx.currentTime;

        if (type === 'dogru') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now); // C5
          osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
          osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.33);
        } else if (type === 'tabu') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(150, now);
          osc.frequency.linearRampToValueAtTime(110, now + 0.35);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.4);
        } else if (type === 'pas') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.15);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.17);
        } else if (type === 'tick') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, now);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (type === 'timeup') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.setValueAtTime(174.61, now + 0.2);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.56);
        }
      } catch {
        // Ses hatasını yok say
      }
    },
    [soundEnabled]
  );

  // Tarayıcı geri tuşu ve tam ekran kilidi
  const handleBackAttempt = useCallback(() => {
    if (phase === 'setup') {
      setConfirmModal('lobby');
    } else {
      if (phase === 'playing') setIsPaused(true);
      setConfirmModal('setup');
    }
  }, [phase]);

  useBrowserGuard(handleBackAttempt);

  // Oyun durumunu localStorage'a kaydet
  useEffect(() => {
    try {
      const stateToSave = {
        phase,
        setupTab,
        teamAName,
        teamBName,
        teamAPlayers,
        teamBPlayers,
        turnDuration,
        passLimit,
        targetScore,
        tabooPenalty,
        soundEnabled,
        scoreA,
        scoreB,
        roundNumber,
        activeTeam,
        turnIndexA,
        turnIndexB,
        isTieBreaker,
        deck,
        cardCursor,
        timeLeft,
        isPaused,
        passesLeft,
        turnHistory,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Depolama hatalarını yok say
    }
  }, [
    phase,
    setupTab,
    teamAName,
    teamBName,
    teamAPlayers,
    teamBPlayers,
    turnDuration,
    passLimit,
    targetScore,
    tabooPenalty,
    soundEnabled,
    scoreA,
    scoreB,
    roundNumber,
    activeTeam,
    turnIndexA,
    turnIndexB,
    isTieBreaker,
    deck,
    cardCursor,
    timeLeft,
    isPaused,
    passesLeft,
    turnHistory,
  ]);

  // Oyuncu listesini ana lobiyle senkronize tut
  const syncSavedPlayers = (listA, listB) => {
    const combined = [...listA, ...listB];
    if (combined.length > 0 && typeof setSavedPlayers === 'function') {
      setSavedPlayers(combined);
    }
  };

  // Aktif kartı getir
  const currentCard = deck[cardCursor % deck.length] || TABOO_CARDS[0];

  // Sonraki karta ilerle (deste biterse yeniden karıştır)
  const advanceCard = useCallback(() => {
    setCardCursor((prev) => {
      const next = prev + 1;
      if (next >= deck.length) {
        setDeck(shuffleArray(TABOO_CARDS));
        return 0;
      }
      return next;
    });
  }, [deck.length]);

  // Geri sayım sayacı
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          playSound('timeup');
          // Süre bittiğinde ekranda kalan son kartı "beklemede" olarak geçmişe ekle ki son saniye bilindiyse düzeltilebilsin
          setTurnHistory((hist) => [
            ...hist,
            {
              id: `${Date.now()}-end`,
              word: currentCard.word,
              forbidden: currentCard.forbidden,
              status: 'beklemede',
            },
          ]);
          advanceCard();
          setPhase('summary');
          return 0;
        }
        if (prev <= 6) {
          playSound('tick');
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, isPaused, playSound, currentCard, advanceCard]);

  // Oyun sonu konfeti
  useEffect(() => {
    if (phase === 'gameover') {
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
        });
      } catch {}
    }
  }, [phase]);

  // Sekme yenileme uyarısı (aktif oyunda)
  useEffect(() => {
    if (phase === 'setup') return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase]);

  // Kadroya oyuncu ekle
  const handleAddPlayer = (e) => {
    e.preventDefault();
    const trimmed = newPlayerInput.trim();
    if (!trimmed) return;
    if (teamAPlayers.includes(trimmed) || teamBPlayers.includes(trimmed)) {
      setNewPlayerInput('');
      return;
    }
    const nextA = teamAPlayers.length <= teamBPlayers.length ? [...teamAPlayers, trimmed] : teamAPlayers;
    const nextB = teamAPlayers.length > teamBPlayers.length ? [...teamBPlayers, trimmed] : teamBPlayers;
    setTeamAPlayers(nextA);
    setTeamBPlayers(nextB);
    syncSavedPlayers(nextA, nextB);
    setNewPlayerInput('');
  };

  const handleRemovePlayer = (team, name) => {
    const nextA = team === 'A' ? teamAPlayers.filter((p) => p !== name) : teamAPlayers;
    const nextB = team === 'B' ? teamBPlayers.filter((p) => p !== name) : teamBPlayers;
    setTeamAPlayers(nextA);
    setTeamBPlayers(nextB);
    syncSavedPlayers(nextA, nextB);
  };

  const handleSwapPlayerTeam = (fromTeam, name) => {
    if (fromTeam === 'A') {
      const nextA = teamAPlayers.filter((p) => p !== name);
      const nextB = [...teamBPlayers, name];
      setTeamAPlayers(nextA);
      setTeamBPlayers(nextB);
      syncSavedPlayers(nextA, nextB);
    } else {
      const nextB = teamBPlayers.filter((p) => p !== name);
      const nextA = [...teamAPlayers, name];
      setTeamAPlayers(nextA);
      setTeamBPlayers(nextB);
      syncSavedPlayers(nextA, nextB);
    }
  };

  const handleShuffleTeams = () => {
    const all = shuffleArray([...teamAPlayers, ...teamBPlayers]);
    const half = Math.ceil(all.length / 2);
    const nextA = all.slice(0, half);
    const nextB = all.slice(half);
    setTeamAPlayers(nextA);
    setTeamBPlayers(nextB);
    syncSavedPlayers(nextA, nextB);
  };

  // Oyunu Başlat
  const startNewGame = () => {
    const freshDeck = shuffleArray(TABOO_CARDS);
    setDeck(freshDeck);
    setCardCursor(0);
    setScoreA(0);
    setScoreB(0);
    setRoundNumber(1);
    setActiveTeam('A');
    setTurnIndexA(0);
    setTurnIndexB(0);
    setIsTieBreaker(false);
    setTurnHistory([]);
    setTimeLeft(turnDuration);
    setPassesLeft(passLimit);
    setIsPaused(false);
    setPhase('ready');
  };

  // Turu Başlat (Hazır ekranından)
  const startTurn = () => {
    setTimeLeft(turnDuration);
    setPassesLeft(passLimit);
    setTurnHistory([]);
    setIsPaused(false);
    setPhase('playing');
  };

  // Kart aksiyonları (Doğru / Tabu / Pas)
  const handleCardAction = (actionType) => {
    const now = Date.now();
    if (now - lastActionRef.current < 180) return; // Çift dokunuş koruması
    lastActionRef.current = now;

    if (actionType === 'pas') {
      if (passLimit !== -1 && passesLeft <= 0) return;
      if (passLimit !== -1) {
        setPassesLeft((p) => Math.max(0, p - 1));
      }
      playSound('pas');
    } else if (actionType === 'dogru') {
      playSound('dogru');
    } else if (actionType === 'tabu') {
      playSound('tabu');
    }

    setTurnHistory((prev) => [
      ...prev,
      {
        id: `${now}-${cardCursor}`,
        word: currentCard.word,
        forbidden: currentCard.forbidden,
        status: actionType, // 'dogru' | 'tabu' | 'pas'
      },
    ]);

    advanceCard();
  };

  // Tur özeti ekranında kart durumunu değiştir
  const toggleHistoryCardStatus = (id, nextStatus) => {
    setTurnHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
  };

  // Bu turdaki puan hesabı
  const calculateTurnStats = () => {
    let dogruCount = 0;
    let tabuCount = 0;
    let pasCount = 0;
    for (const item of turnHistory) {
      if (item.status === 'dogru') dogruCount++;
      else if (item.status === 'tabu') tabuCount++;
      else if (item.status === 'pas') pasCount++;
    }
    const netPoints = dogruCount + tabuCount * tabooPenalty;
    return { dogruCount, tabuCount, pasCount, netPoints };
  };

  const turnStats = calculateTurnStats();

  // Turu Onayla ve Sıradaki Takıma / Oyun Sonuna Geç
  const confirmTurnSummary = () => {
    const nextScoreA = activeTeam === 'A' ? scoreA + turnStats.netPoints : scoreA;
    const nextScoreB = activeTeam === 'B' ? scoreB + turnStats.netPoints : scoreB;

    setScoreA(nextScoreA);
    setScoreB(nextScoreB);

    if (activeTeam === 'A') {
      setTurnIndexA((i) => i + 1);
      setActiveTeam('B');
      setPhase('ready');
    } else {
      // B takımı da oynadı: iki takım eşit sayıda tur tamamladı!
      setTurnIndexB((i) => i + 1);
      const reachedTarget = nextScoreA >= targetScore || nextScoreB >= targetScore;

      if (reachedTarget || isTieBreaker) {
        if (nextScoreA !== nextScoreB) {
          setPhase('gameover');
          return;
        }
        // Beraberlik varsa uzatma turuna geç
        setIsTieBreaker(true);
      }

      setRoundNumber((r) => r + 1);
      setActiveTeam('A');
      setPhase('ready');
    }
  };

  // Aktif anlatıcı ve rakip gözcü isimleri
  const currentDescriber =
    activeTeam === 'A'
      ? teamAPlayers.length > 0
        ? teamAPlayers[turnIndexA % teamAPlayers.length]
        : `${teamAName.trim() || 'A Takımı'} Oyuncusu`
      : teamBPlayers.length > 0
      ? teamBPlayers[turnIndexB % teamBPlayers.length]
      : `${teamBName.trim() || 'B Takımı'} Oyuncusu`;

  const currentChecker =
    activeTeam === 'A'
      ? teamBPlayers.length > 0
        ? teamBPlayers[turnIndexA % teamBPlayers.length]
        : `${teamBName.trim() || 'B Takımı'} Gözcüsü`
      : teamAPlayers.length > 0
      ? teamAPlayers[turnIndexB % teamAPlayers.length]
      : `${teamAName.trim() || 'A Takımı'} Gözcüsü`;

  const displayTeamA = teamAName.trim() || 'A Takımı';
  const displayTeamB = teamBName.trim() || 'B Takımı';
  const activeTeamLabel = activeTeam === 'A' ? displayTeamA : displayTeamB;
  const activeTeamColor = activeTeam === 'A' ? 'bg-pop-blue text-paper' : 'bg-pop-pink text-ink';

  // ==================== 1. KURULUM EKRANI ====================
  if (phase === 'setup') {
    const activeRuleCat =
      TABOO_RULE_CATEGORIES.find((c) => c.id === ruleCatId) || TABOO_RULE_CATEGORIES[0];

    return (
      <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col overflow-hidden select-none">
        {/* Üst Bar */}
        <div className="flex items-center justify-between mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmModal('lobby')}
            className="nb-btn bg-paper px-3 py-1.5 text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={3} /> OYUNLAR
          </button>

          <div className="flex items-center gap-2">
            <FullscreenButton />
            <span className="nb-border nb-shadow-sm bg-pop-blue text-paper px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5">
              <Ban className="w-3.5 h-3.5" strokeWidth={3} /> TABU
            </span>
          </div>
        </div>

        {/* Sekme Seçici */}
        <div className="grid grid-cols-3 gap-2 mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setSetupTab('teams')}
            className={`nb-btn py-2 text-xs flex items-center justify-center gap-1.5 ${
              setupTab === 'teams' ? 'bg-pop-yellow' : 'bg-paper'
            }`}
          >
            <Users className="w-3.5 h-3.5" strokeWidth={2.5} /> TAKIMLAR
          </button>
          <button
            type="button"
            onClick={() => setSetupTab('settings')}
            className={`nb-btn py-2 text-xs flex items-center justify-center gap-1.5 ${
              setupTab === 'settings' ? 'bg-pop-yellow' : 'bg-paper'
            }`}
          >
            <Settings className="w-3.5 h-3.5" strokeWidth={2.5} /> AYARLAR
          </button>
          <button
            type="button"
            onClick={() => setSetupTab('rules')}
            className={`nb-btn py-2 text-xs flex items-center justify-center gap-1.5 ${
              setupTab === 'rules' ? 'bg-pop-yellow' : 'bg-paper'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" strokeWidth={2.5} /> KURALLAR
          </button>
        </div>

        {/* Sekme İçeriği */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3 pb-2">
          {setupTab === 'teams' && (
            <>
              {/* Takım İsimleri */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="nb-box bg-pop-blue text-paper p-3">
                  <div className="text-[10px] font-black uppercase tracking-wider opacity-90 mb-1">
                    1. TAKIM ADI
                  </div>
                  <input
                    type="text"
                    maxLength={18}
                    value={teamAName}
                    onChange={(e) => setTeamAName(e.target.value)}
                    placeholder="A Takımı"
                    className="w-full bg-paper text-ink nb-border rounded-lg px-2.5 py-1.5 text-sm font-bold focus:outline-none"
                  />
                </div>

                <div className="nb-box bg-pop-pink text-ink p-3">
                  <div className="text-[10px] font-black uppercase tracking-wider opacity-80 mb-1">
                    2. TAKIM ADI
                  </div>
                  <input
                    type="text"
                    maxLength={18}
                    value={teamBName}
                    onChange={(e) => setTeamBName(e.target.value)}
                    placeholder="B Takımı"
                    className="w-full bg-paper text-ink nb-border rounded-lg px-2.5 py-1.5 text-sm font-bold focus:outline-none"
                  />
                </div>
              </div>

              {/* İsteğe Bağlı Oyuncu Kadrosu */}
              <div className="nb-box bg-paper p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-display text-sm">OYUNCU KADROSU (İSTEĞE BAĞLI)</h3>
                    <p className="text-[11px] font-semibold text-ink/70">
                      İsim eklerseniz sıradaki Anlatıcı ve Gözcü otomatik belirlenir.
                    </p>
                  </div>
                  {teamAPlayers.length + teamBPlayers.length >= 2 && (
                    <button
                      type="button"
                      onClick={handleShuffleTeams}
                      className="nb-btn bg-pop-yellow px-2.5 py-1.5 text-[11px] flex items-center gap-1 shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5" strokeWidth={2.5} /> KARIŞTIR
                    </button>
                  )}
                </div>

                <form onSubmit={handleAddPlayer} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    maxLength={16}
                    value={newPlayerInput}
                    onChange={(e) => setNewPlayerInput(e.target.value)}
                    placeholder="Oyuncu adı ekle..."
                    className="flex-1 bg-cream nb-border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="nb-btn bg-pop-green px-3 py-2 text-xs flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-4 h-4" strokeWidth={3} /> EKLE
                  </button>
                </form>

                {teamAPlayers.length === 0 && teamBPlayers.length === 0 ? (
                  <div className="bg-cream nb-border rounded-xl p-3 text-center text-xs font-bold text-ink/70">
                    İsim eklemeden doğrudan <span className="text-ink">{displayTeamA}</span> ve{' '}
                    <span className="text-ink">{displayTeamB}</span> olarak da hemen
                    başlayabilirsiniz!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {/* A Takımı Oyuncuları */}
                    <div className="bg-pop-blue/15 nb-border rounded-xl p-2">
                      <div className="text-[11px] font-black text-ink mb-1.5 flex items-center justify-between">
                        <span className="truncate">{displayTeamA}</span>
                        <span className="bg-pop-blue text-paper px-1.5 py-0.2 rounded text-[10px]">
                          {teamAPlayers.length}
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                        {teamAPlayers.map((name) => (
                          <div
                            key={name}
                            className="bg-paper nb-border rounded-lg px-2 py-1 text-xs font-bold flex items-center justify-between gap-1"
                          >
                            <button
                              type="button"
                              onClick={() => handleSwapPlayerTeam('A', name)}
                              title="Diğer takıma geçir"
                              className="truncate text-left flex-1 hover:underline"
                            >
                              {name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePlayer('A', name)}
                              className="text-ink/50 hover:text-pop-red shrink-0"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={3} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* B Takımı Oyuncuları */}
                    <div className="bg-pop-pink/20 nb-border rounded-xl p-2">
                      <div className="text-[11px] font-black text-ink mb-1.5 flex items-center justify-between">
                        <span className="truncate">{displayTeamB}</span>
                        <span className="bg-pop-pink text-ink nb-border px-1.5 py-0.2 rounded text-[10px]">
                          {teamBPlayers.length}
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                        {teamBPlayers.map((name) => (
                          <div
                            key={name}
                            className="bg-paper nb-border rounded-lg px-2 py-1 text-xs font-bold flex items-center justify-between gap-1"
                          >
                            <button
                              type="button"
                              onClick={() => handleSwapPlayerTeam('B', name)}
                              title="Diğer takıma geçir"
                              className="truncate text-left flex-1 hover:underline"
                            >
                              {name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePlayer('B', name)}
                              className="text-ink/50 hover:text-pop-red shrink-0"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={3} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {teamAPlayers.length + teamBPlayers.length > 0 && (
                  <p className="text-[10px] font-bold text-ink/60 mt-2 text-center">
                    İpucu: Oyuncu ismine dokunarak takımını değiştirebilirsiniz.
                  </p>
                )}
              </div>

              {/* Hızlı Özet */}
              <div className="nb-box bg-pop-yellow p-3 flex items-center justify-between text-xs font-bold">
                <span>⏱️ Süre: {turnDuration} sn</span>
                <span>⏭️ Pas: {passLimit === -1 ? 'Sınırsız' : passLimit}</span>
                <span>🏆 Hedef: {targetScore} Puan</span>
              </div>
            </>
          )}

          {setupTab === 'settings' && (
            <div className="nb-box bg-paper p-3.5 space-y-3.5">
              {/* Tur Süresi */}
              <div>
                <label className="block font-display text-xs mb-1.5">
                  ⏱️ TUR SÜRESİ (SANİYE)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[45, 60, 90, 120].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTurnDuration(sec)}
                      className={`nb-btn py-2 text-xs ${
                        turnDuration === sec ? 'bg-pop-blue text-paper' : 'bg-cream'
                      }`}
                    >
                      {sec} sn
                    </button>
                  ))}
                </div>
              </div>

              {/* Pas Hakkı */}
              <div>
                <label className="block font-display text-xs mb-1.5">
                  ⏭️ TUR BAŞINA PAS HAKKI
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { val: 0, label: 'Yok' },
                    { val: 2, label: '2' },
                    { val: 3, label: '3' },
                    { val: 5, label: '5' },
                    { val: -1, label: 'Sınırsız' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setPassLimit(opt.val)}
                      className={`nb-btn py-2 text-xs ${
                        passLimit === opt.val ? 'bg-pop-yellow' : 'bg-cream'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hedef Puan */}
              <div>
                <label className="block font-display text-xs mb-1.5">
                  🏆 KAZANMA HEDEF PUANI
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 25, 35, 50].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setTargetScore(pts)}
                      className={`nb-btn py-2 text-xs ${
                        targetScore === pts ? 'bg-pop-green' : 'bg-cream'
                      }`}
                    >
                      {pts} Puan
                    </button>
                  ))}
                </div>
              </div>

              {/* Tabu Cezası */}
              <div>
                <label className="block font-display text-xs mb-1.5">
                  🚫 TABU CEZASI (YASAKLI KELİME İHLALİ)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTabooPenalty(-1)}
                    className={`nb-btn py-2 px-2 text-xs ${
                      tabooPenalty === -1 ? 'bg-pop-red text-paper' : 'bg-cream'
                    }`}
                  >
                    -1 Puan Ceza (Klasik)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabooPenalty(0)}
                    className={`nb-btn py-2 px-2 text-xs ${
                      tabooPenalty === 0 ? 'bg-pop-orange text-ink' : 'bg-cream'
                    }`}
                  >
                    0 Puan (Sadece Kart Yanar)
                  </button>
                </div>
              </div>

              {/* Ses Efektleri */}
              <div className="flex items-center justify-between pt-1">
                <div>
                  <div className="font-display text-xs">🔊 SES EFEKTLERİ</div>
                  <div className="text-[11px] font-semibold text-ink/70">
                    Doğru, Tabu ve son saniye uyarı sesleri
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className={`nb-btn px-3 py-1.5 text-xs flex items-center gap-1.5 ${
                    soundEnabled ? 'bg-pop-green' : 'bg-cream'
                  }`}
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 className="w-4 h-4" /> AÇIK
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4" /> KAPALI
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {setupTab === 'rules' && (
            <div className="space-y-2.5">
              {/* Kategori Butonları */}
              <div className="grid grid-cols-2 gap-2">
                {TABOO_RULE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setRuleCatId(cat.id)}
                    className={`nb-btn py-2 px-2.5 text-xs flex items-center gap-1.5 justify-start ${
                      ruleCatId === cat.id ? cat.color : 'bg-paper'
                    } ${ruleCatId === cat.id && cat.color === 'bg-pop-red' ? 'text-paper' : 'text-ink'}`}
                  >
                    <span>{cat.emoji}</span>
                    <span className="truncate">{cat.title}</span>
                  </button>
                ))}
              </div>

              {/* Seçili Kategori Kuralları */}
              <div className="nb-box bg-paper p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 border-b-2 border-ink/15 pb-2">
                  <span className="text-lg">{activeRuleCat.emoji}</span>
                  <h3 className="font-display text-sm">{activeRuleCat.title}</h3>
                </div>
                <div className="space-y-2">
                  {activeRuleCat.items.map((item) => (
                    <div key={item.title} className="bg-cream nb-border rounded-xl p-2.5">
                      <div className="font-display text-xs mb-0.5">{item.title}</div>
                      <p className="text-xs font-medium text-ink/80 leading-snug">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Alt Başlat Butonu */}
        <div className="pt-2 shrink-0">
          <button
            type="button"
            onClick={startNewGame}
            className="w-full nb-btn bg-pop-green py-3.5 text-base tracking-wide flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" strokeWidth={2.5} /> OYUNU BAŞLAT ({TABOO_CARDS.length}{' '}
            KART)
          </button>
        </div>

        <ConfirmDialog
          open={confirmModal === 'lobby'}
          title="Lobiye Dönülsün mü?"
          message="Tabu kurulum ekranından çıkıp oyun seçimine dönmek istiyor musunuz?"
          confirmLabel="Evet, Lobiye Dön"
          cancelLabel="Vazgeç"
          onConfirm={() => {
            setConfirmModal(null);
            onBack();
          }}
          onCancel={() => setConfirmModal(null)}
        />
      </div>
    );
  }

  // ==================== 2. TUR HAZIRLIK / TELEFONU VER EKRANI ====================
  if (phase === 'ready') {
    return (
      <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-hidden select-none">
        {/* Üst Bar */}
        <div className="flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setConfirmModal('setup')}
            className="nb-btn bg-paper px-3 py-1.5 text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={3} /> KURULUM
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="nb-btn bg-paper p-1.5"
              title="Sesi Aç/Kapat"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <FullscreenButton />
            <span className="nb-border bg-ink text-paper px-2.5 py-1 rounded-lg text-xs font-bold">
              {isTieBreaker ? '🔥 UZATMA TURU' : `TUR ${roundNumber}`}
            </span>
          </div>
        </div>

        {/* Skor Tablosu */}
        <div className="grid grid-cols-2 gap-2.5 my-2 shrink-0">
          <div
            className={`nb-box p-2.5 flex items-center justify-between ${
              activeTeam === 'A' ? 'bg-pop-blue text-paper ring-2 ring-ink' : 'bg-paper text-ink'
            }`}
          >
            <div className="min-w-0 pr-2">
              <div className="text-[10px] font-black uppercase opacity-80">1. TAKIM</div>
              <div className="font-display text-sm truncate">{displayTeamA}</div>
            </div>
            <div className="font-display text-2xl bg-paper text-ink nb-border rounded-xl px-2.5 py-0.5">
              {scoreA}
            </div>
          </div>

          <div
            className={`nb-box p-2.5 flex items-center justify-between ${
              activeTeam === 'B' ? 'bg-pop-pink text-ink ring-2 ring-ink' : 'bg-paper text-ink'
            }`}
          >
            <div className="min-w-0 pr-2">
              <div className="text-[10px] font-black uppercase opacity-80">2. TAKIM</div>
              <div className="font-display text-sm truncate">{displayTeamB}</div>
            </div>
            <div className="font-display text-2xl bg-paper text-ink nb-border rounded-xl px-2.5 py-0.5">
              {scoreB}
            </div>
          </div>
        </div>

        {/* Orta Hazırlık Kartı */}
        <div className="flex-1 min-h-0 flex flex-col justify-center my-1">
          <div className="nb-box bg-paper p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`nb-border px-3 py-1 rounded-full text-xs font-black uppercase ${activeTeamColor}`}
              >
                SIRADAKİ: {activeTeamLabel}
              </span>
              <span className="text-xs font-bold bg-pop-yellow nb-border px-2.5 py-0.5 rounded-lg">
                Hedef: {targetScore}
              </span>
            </div>

            <div className="space-y-2.5">
              {/* Anlatıcı */}
              <div className="bg-pop-green/25 nb-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-pop-green nb-border rounded-xl flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase text-ink/70">
                    🎙️ ANLATICI ({activeTeamLabel})
                  </div>
                  <div className="font-display text-base truncate">{currentDescriber}</div>
                </div>
              </div>

              {/* Rakip Gözcü */}
              <div className="bg-pop-red/15 nb-border rounded-xl p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-pop-red text-paper nb-border rounded-xl flex items-center justify-center shrink-0">
                  <Eye className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase text-ink/70">
                    👀 RAKİP GÖZCÜ (EKRANI BİRLİKTE İZLER)
                  </div>
                  <div className="font-display text-base truncate">{currentChecker}</div>
                </div>
              </div>
            </div>

            <div className="bg-cream nb-border rounded-xl p-2.5 text-xs font-semibold text-ink/80 leading-snug">
              📱 Telefonu <strong>{currentDescriber}</strong> eline alsın. Rakip takımdan{' '}
              <strong>{currentChecker}</strong> yanına gelip yasaklı kelimeleri kontrol etsin!
            </div>
          </div>
        </div>

        {/* Alt Çift Doğrulamalı Başlat Butonu */}
        <div className="pt-2 shrink-0">
          <ConfirmButton
            onConfirm={startTurn}
            confirmText="HAZIR MISINIZ? SÜREYİ BAŞLATMAK İÇİN TEKRAR BASIN!"
            className="w-full nb-btn bg-pop-green py-3.5 text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" /> SÜREYİ BAŞLAT ({turnDuration} SN)
          </ConfirmButton>
        </div>

        <ConfirmDialog
          open={confirmModal === 'setup'}
          title="Kuruluma Dönülsün mü?"
          message="Mevcut Tabu maçını bitirip kurulum ekranına dönmek istiyor musunuz?"
          confirmLabel="Evet, Maçı Bitir"
          cancelLabel="Oyuna Devam Et"
          onConfirm={() => {
            setConfirmModal(null);
            setPhase('setup');
          }}
          onCancel={() => setConfirmModal(null)}
        />
      </div>
    );
  }

  // ==================== 3. AKTİF OYUN (TABU KARTI) EKRANI ====================
  if (phase === 'playing') {
    const progressPct = Math.max(0, Math.min(100, (timeLeft / turnDuration) * 100));
    const timerColor =
      timeLeft <= 10 ? 'bg-pop-red text-paper animate-pulse' : timeLeft <= 20 ? 'bg-pop-yellow' : 'bg-pop-green';

    return (
      <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-hidden select-none">
        {/* Üst Kontrol ve Sayaç Barı */}
        <div className="space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setIsPaused(true);
                setConfirmModal('setup');
              }}
              className="nb-btn bg-paper px-2.5 py-1.5 text-xs flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={3} /> ÇIKIŞ
            </button>

            <div className="flex items-center gap-1.5">
              <span
                className={`nb-border px-2.5 py-1 rounded-lg text-xs font-black truncate max-w-[130px] ${activeTeamColor}`}
              >
                {activeTeamLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="nb-btn bg-paper p-1.5"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className={`nb-btn px-2.5 py-1.5 text-xs flex items-center gap-1 ${
                  isPaused ? 'bg-pop-yellow' : 'bg-paper'
                }`}
              >
                {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                {isPaused ? 'DEVAM' : 'DURDUR'}
              </button>
              <FullscreenButton />
            </div>
          </div>

          {/* Geri Sayım ve Canlı Tur İstatistiği */}
          <div className="nb-box bg-paper p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`nb-border px-2.5 py-0.5 rounded-lg font-display text-base flex items-center gap-1 ${timerColor}`}
                >
                  <Clock className="w-4 h-4" strokeWidth={2.5} /> {timeLeft}s
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold">
                <span className="bg-pop-green/30 nb-border px-2 py-0.5 rounded-md">
                  ✓ {turnStats.dogruCount}
                </span>
                <span className="bg-pop-red/25 nb-border px-2 py-0.5 rounded-md">
                  ✗ {turnStats.tabuCount}
                </span>
                <span className="bg-pop-yellow/50 nb-border px-2 py-0.5 rounded-md">
                  Pas: {passLimit === -1 ? '∞' : passesLeft}
                </span>
              </div>
            </div>

            {/* Süre Çubuğu */}
            <div className="w-full h-2.5 bg-cream nb-border rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  timeLeft <= 10 ? 'bg-pop-red' : timeLeft <= 20 ? 'bg-pop-yellow' : 'bg-pop-green'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Orta Tabu Kartı (veya Duraklatma Perdesi) */}
        <div className="flex-1 min-h-0 flex flex-col justify-center my-2.5">
          {isPaused ? (
            <div className="nb-box bg-ink text-paper p-6 flex flex-col items-center justify-center text-center h-full max-h-[360px]">
              <div className="w-14 h-14 bg-pop-yellow text-ink nb-border rounded-2xl flex items-center justify-center mb-3">
                <Pause className="w-7 h-7" strokeWidth={3} />
              </div>
              <h3 className="font-display text-2xl mb-1">OYUN DURAKLATILDI</h3>
              <p className="text-xs font-semibold text-paper/80 max-w-xs mb-5">
                Süre durduruldu. Hile olmaması için aktif kelime ve yasaklı kelimeler gizlendi!
              </p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="nb-btn bg-pop-green text-ink px-6 py-3 text-sm flex items-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" /> DEVAM ET
              </button>
            </div>
          ) : (
            <div
              key={`${cardCursor}-${currentCard.word}`}
              className="nb-box bg-paper overflow-hidden flex flex-col h-full max-h-[370px] animate-nb-pop"
            >
              {/* Hedef Kelime Başlığı */}
              <div className="bg-pop-purple text-ink border-b-3 border-ink px-4 py-3.5 text-center shrink-0">
                <div className="text-[10px] font-black uppercase tracking-widest opacity-75 mb-0.5">
                  ANLATILACAK KELİME
                </div>
                <div className="font-display text-2xl sm:text-3xl tracking-tight leading-tight break-words">
                  {currentCard.word}
                </div>
              </div>

              {/* Yasaklı Kelimeler Şeridi */}
              <div className="bg-pop-red text-paper border-b-3 border-ink py-1 px-3 text-center text-[11px] font-black tracking-widest uppercase shrink-0 flex items-center justify-center gap-1.5">
                <Ban className="w-3.5 h-3.5" strokeWidth={3} /> YASAKLI KELİMELER
              </div>

              {/* 5 Yasaklı Kelime Listesi */}
              <div className="flex-1 min-h-0 p-3 flex flex-col justify-evenly gap-1.5 bg-paper">
                {currentCard.forbidden.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-cream nb-border rounded-xl px-3 py-1.5 text-center font-bold text-sm sm:text-base text-ink flex items-center justify-center"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Alt 3 Aksiyon Butonu: TABU | PAS | DOĞRU */}
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isPaused}
            onClick={() => handleCardAction('tabu')}
            className="nb-btn bg-pop-red text-paper py-3.5 flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
          >
            <Ban className="w-6 h-6" strokeWidth={3} />
            <span className="text-sm font-black">TABU</span>
            <span className="text-[10px] font-bold opacity-90">
              {tabooPenalty === -1 ? '-1 Puan' : '0 Puan'}
            </span>
          </button>

          <button
            type="button"
            disabled={isPaused || (passLimit !== -1 && passesLeft <= 0)}
            onClick={() => handleCardAction('pas')}
            className="nb-btn bg-pop-yellow text-ink py-3.5 flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
          >
            <SkipForward className="w-6 h-6" strokeWidth={3} />
            <span className="text-sm font-black">PAS</span>
            <span className="text-[10px] font-bold">
              {passLimit === -1 ? 'Sınırsız' : `${passesLeft} Hak`}
            </span>
          </button>

          <button
            type="button"
            disabled={isPaused}
            onClick={() => handleCardAction('dogru')}
            className="nb-btn bg-pop-green text-ink py-3.5 flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
          >
            <Check className="w-6 h-6" strokeWidth={3.5} />
            <span className="text-sm font-black">DOĞRU</span>
            <span className="text-[10px] font-bold">+1 Puan</span>
          </button>
        </div>

        <ConfirmDialog
          open={confirmModal === 'setup'}
          title="Maçtan Çıkılsın mı?"
          message="Devam eden Tabu maçını sonlandırıp kurulum ekranına dönmek istiyor musunuz?"
          confirmLabel="Evet, Maçı Bitir"
          cancelLabel="Oyuna Dön"
          onConfirm={() => {
            setConfirmModal(null);
            setPhase('setup');
          }}
          onCancel={() => setConfirmModal(null)}
        />
      </div>
    );
  }

  // ==================== 4. TUR ÖZETİ & KART DÜZELTME EKRANI ====================
  if (phase === 'summary') {
    const projectedScoreA = activeTeam === 'A' ? scoreA + turnStats.netPoints : scoreA;
    const projectedScoreB = activeTeam === 'B' ? scoreB + turnStats.netPoints : scoreB;

    return (
      <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-hidden select-none">
        {/* Üst Bar */}
        <div className="flex items-center justify-between mb-2 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmModal('setup')}
            className="nb-btn bg-paper px-3 py-1.5 text-xs flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={3} /> KURULUM
          </button>
          <span className="font-display text-sm bg-pop-yellow nb-border px-3 py-1 rounded-lg">
            ⏰ SÜRE BİTTİ — TUR ÖZETİ
          </span>
          <FullscreenButton />
        </div>

        {/* Tur Puan Özeti */}
        <div className="nb-box bg-paper p-3 mb-2.5 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[10px] font-black uppercase text-ink/60">TURU TAMAMLAYAN</div>
              <div className="font-display text-base">{activeTeamLabel}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-black uppercase text-ink/60">BU TUR PUANI</div>
              <div
                className={`font-display text-2xl ${
                  turnStats.netPoints > 0
                    ? 'text-pop-green'
                    : turnStats.netPoints < 0
                    ? 'text-pop-red'
                    : 'text-ink'
                }`}
              >
                {turnStats.netPoints > 0 ? `+${turnStats.netPoints}` : turnStats.netPoints}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
            <div className="bg-pop-green/30 nb-border rounded-lg py-1">
              Doğru: {turnStats.dogruCount}
            </div>
            <div className="bg-pop-red/25 nb-border rounded-lg py-1">
              Tabu: {turnStats.tabuCount}
            </div>
            <div className="bg-pop-yellow/50 nb-border rounded-lg py-1">
              Pas: {turnStats.pasCount}
            </div>
          </div>

          <div className="mt-2 pt-2 border-t-2 border-ink/10 flex items-center justify-between text-xs font-bold">
            <span>
              {displayTeamA}: <strong>{projectedScoreA}</strong>
            </span>
            <span className="text-ink/50">Hedef: {targetScore}</span>
            <span>
              {displayTeamB}: <strong>{projectedScoreB}</strong>
            </span>
          </div>
        </div>

        {/* Oynanan Kartlar Listesi (Tek dokunuşla düzeltilebilir) */}
        <div className="flex-1 min-h-0 flex flex-col nb-box bg-paper p-3 mb-2.5">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <h3 className="font-display text-xs">BU TURDA ÇIKAN KARTLAR</h3>
            <span className="text-[10px] font-bold text-ink/60">
              Yanlış basıldıysa dokunup düzeltin
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-1.5">
            {turnHistory.map((item) => (
              <div
                key={item.id}
                className="bg-cream nb-border rounded-xl p-2 flex items-center justify-between gap-2"
              >
                <div className="font-display text-xs truncate flex-1">{item.word}</div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleHistoryCardStatus(item.id, 'dogru')}
                    className={`nb-border rounded-lg px-2 py-1 text-[10px] font-black ${
                      item.status === 'dogru' ? 'bg-pop-green text-ink' : 'bg-paper text-ink/50'
                    }`}
                  >
                    DOĞRU
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHistoryCardStatus(item.id, 'tabu')}
                    className={`nb-border rounded-lg px-2 py-1 text-[10px] font-black ${
                      item.status === 'tabu' ? 'bg-pop-red text-paper' : 'bg-paper text-ink/50'
                    }`}
                  >
                    TABU
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHistoryCardStatus(item.id, 'pas')}
                    className={`nb-border rounded-lg px-2 py-1 text-[10px] font-black ${
                      item.status === 'pas' || item.status === 'beklemede'
                        ? 'bg-pop-yellow text-ink'
                        : 'bg-paper text-ink/50'
                    }`}
                  >
                    {item.status === 'beklemede' ? 'SÜRE' : 'PAS'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alt Onay Butonu */}
        <div className="shrink-0">
          <ConfirmButton
            onConfirm={confirmTurnSummary}
            confirmText="PUANLARI ONAYLAMAK İÇİN TEKRAR BASIN"
            className="w-full nb-btn bg-pop-green py-3.5 text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" strokeWidth={3} /> PUANI ONAYLA & SIRADAKİ TUR
          </ConfirmButton>
        </div>

        <ConfirmDialog
          open={confirmModal === 'setup'}
          title="Kuruluma Dönülsün mü?"
          message="Maçı bitirip kurulum ekranına dönmek istiyor musunuz?"
          confirmLabel="Evet, Maçı Bitir"
          cancelLabel="Vazgeç"
          onConfirm={() => {
            setConfirmModal(null);
            setPhase('setup');
          }}
          onCancel={() => setConfirmModal(null)}
        />
      </div>
    );
  }

  // ==================== 5. OYUN SONU (ŞAMPİYON) EKRANI ====================
  const winnerIsA = scoreA > scoreB;
  const winnerName = winnerIsA ? displayTeamA : displayTeamB;
  const winnerColor = winnerIsA ? 'bg-pop-blue text-paper' : 'bg-pop-pink text-ink';
  const winnerRoster = winnerIsA ? teamAPlayers : teamBPlayers;

  return (
    <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-hidden select-none">
      {/* Üst Bar */}
      <div className="flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="nb-btn bg-paper px-3 py-1.5 text-xs flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={3} /> KURULUM
        </button>
        <FullscreenButton />
      </div>

      {/* Şampiyonluk Kartı */}
      <div className="flex-1 min-h-0 flex flex-col justify-center my-2">
        <div className="nb-box bg-paper p-5 text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-pop-yellow nb-border nb-shadow rounded-2xl flex items-center justify-center -rotate-3">
            <Trophy className="w-9 h-9 text-ink" strokeWidth={2.5} />
          </div>

          <div>
            <span className="inline-block nb-border bg-pop-green px-3 py-0.5 rounded-full text-xs font-black uppercase mb-2">
              🎉 KAZANAN TAKIM
            </span>
            <h2 className="font-display text-3xl leading-tight">{winnerName}</h2>
            {winnerRoster.length > 0 && (
              <p className="text-xs font-bold text-ink/70 mt-1">{winnerRoster.join(', ')}</p>
            )}
          </div>

          {/* Final Skor Tablosu */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div
              className={`nb-border rounded-2xl p-3 ${
                winnerIsA ? winnerColor : 'bg-cream text-ink'
              }`}
            >
              <div className="text-xs font-black truncate">{displayTeamA}</div>
              <div className="font-display text-3xl mt-1">{scoreA}</div>
            </div>
            <div
              className={`nb-border rounded-2xl p-3 ${
                !winnerIsA ? winnerColor : 'bg-cream text-ink'
              }`}
            >
              <div className="text-xs font-black truncate">{displayTeamB}</div>
              <div className="font-display text-3xl mt-1">{scoreB}</div>
            </div>
          </div>

          <div className="text-xs font-bold text-ink/60">
            Toplam {roundNumber} tur oynandı • Hedef Puan: {targetScore}
          </div>
        </div>
      </div>

      {/* Alt Butonlar */}
      <div className="space-y-2 shrink-0">
        <ConfirmButton
          onConfirm={startNewGame}
          confirmText="YENİ MAÇ BAŞLATMAK İÇİN TEKRAR BASIN"
          className="w-full nb-btn bg-pop-green py-3.5 text-sm flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={3} /> AYNI AYARLARLA YENİ MAÇ
        </ConfirmButton>
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="w-full nb-btn bg-paper py-3 text-xs"
        >
          TAKIMLARI & AYARLARI DÜZENLE
        </button>
      </div>
    </div>
  );
}
