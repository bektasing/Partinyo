import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  SkipForward,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Trophy,
  RotateCcw,
  Settings,
  BookOpen,
  Clock,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { firePartyConfetti } from '../utils/confetti';
import { TABOO_CARDS, TABOO_RULE_CATEGORIES } from '../data/tabooCards';
import ConfirmDialog from './ConfirmDialog';
import ConfirmButton from './ConfirmButton';
import { useBrowserGuard, FullscreenButton } from './BrowserGuard';
import { playGameSound } from '../utils/sound';

const STORAGE_KEY = 'partinyo_taboo_state';

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createShuffledDeckOrder() {
  const indices = Array.from({ length: TABOO_CARDS.length }, (_, i) => i);
  return shuffleArray(indices);
}

function isValidDeckOrder(order) {
  return (
    Array.isArray(order) &&
    order.length === TABOO_CARDS.length &&
    order.every((idx) => Number.isInteger(idx) && idx >= 0 && idx < TABOO_CARDS.length)
  );
}

export default function TabooGame({ onBack, appSettings, setAppSettings }) {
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

  // Ekran Durumu: setup | ready | playing | summary | gameover
  const [phase, setPhase] = useState(init.phase || 'setup');
  const [setupTab, setSetupTab] = useState(
    init.setupTab === 'rules' ? 'rules' : 'settings'
  );
  const [ruleCatId, setRuleCatId] = useState('setup');

  // Takım İsimleri
  const [teamAName, setTeamAName] = useState(init.teamAName || 'A Takımı');
  const [teamBName, setTeamBName] = useState(init.teamBName || 'B Takımı');

  // Oyun Ayarları
  const [turnDuration, setTurnDuration] = useState(init.turnDuration ?? 60); // 45 | 60 | 90 | 120
  const [passLimit, setPassLimit] = useState(init.passLimit ?? 3); // 0 | 2 | 3 | 5 | -1 (sınırsız)
  const [targetScore, setTargetScore] = useState(init.targetScore ?? 25); // 15 | 25 | 35 | 50
  const [tabooPenalty, setTabooPenalty] = useState(init.tabooPenalty ?? -1); // -1 | 0
  const [soundEnabled, setSoundEnabled] = useState(
    appSettings?.soundEnabled ?? init.soundEnabled ?? true
  );

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (typeof setAppSettings === 'function') {
        setAppSettings((s) => ({ ...s, soundEnabled: next }));
      }
      return next;
    });
  };

  // Maç Puan ve Tur Durumu
  const [scoreA, setScoreA] = useState(init.scoreA ?? 0);
  const [scoreB, setScoreB] = useState(init.scoreB ?? 0);
  const [roundNumber, setRoundNumber] = useState(init.roundNumber ?? 1);
  const [activeTeam, setActiveTeam] = useState(init.activeTeam || 'A'); // 'A' | 'B'
  const [isTieBreaker, setIsTieBreaker] = useState(init.isTieBreaker ?? false);

  // Deste ve Aktif Tur Durumu (localStorage'da yalnızca indeks dizisi tutulur)
  const [deckOrder, setDeckOrder] = useState(() =>
    isValidDeckOrder(init.deckOrder) ? init.deckOrder : createShuffledDeckOrder()
  );
  const [cardCursor, setCardCursor] = useState(init.cardCursor ?? 0);
  const [timeLeft, setTimeLeft] = useState(init.timeLeft ?? 60);
  const [isPaused, setIsPaused] = useState(
    init.phase === 'playing' ? true : Boolean(init.isPaused)
  );
  const [passesLeft, setPassesLeft] = useState(init.passesLeft ?? 3);
  const [turnHistory, setTurnHistory] = useState(() =>
    Array.isArray(init.turnHistory) ? init.turnHistory : []
  );

  // Çıkış Onay Modalı, Buton Debounce ve Sayaç Ref'leri
  const [confirmModal, setConfirmModal] = useState(null); // 'lobby' | 'setup' | null
  const lastActionRef = useRef(0);
  const timeLeftRef = useRef(timeLeft);
  const turnEndedRef = useRef(false);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  // Ortak Web Audio API ses efektleri
  const playSound = useCallback(
    (type) => {
      playGameSound(type, soundEnabled);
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

  // Oyun durumunu localStorage'a kaydet (her saniye timeLeft değişiminde diske yazma)
  const saveStateToStorage = useCallback(() => {
    try {
      const stateToSave = {
        phase,
        setupTab,
        teamAName,
        teamBName,
        turnDuration,
        passLimit,
        targetScore,
        tabooPenalty,
        soundEnabled,
        scoreA,
        scoreB,
        roundNumber,
        activeTeam,
        isTieBreaker,
        deckOrder,
        cardCursor,
        timeLeft: timeLeftRef.current,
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
    turnDuration,
    passLimit,
    targetScore,
    tabooPenalty,
    soundEnabled,
    scoreA,
    scoreB,
    roundNumber,
    activeTeam,
    isTieBreaker,
    deckOrder,
    cardCursor,
    isPaused,
    passesLeft,
    turnHistory,
  ]);

  useEffect(() => {
    const timer = setTimeout(saveStateToStorage, 350);
    return () => clearTimeout(timer);
  }, [saveStateToStorage]);

  // Sekme arka plana alındığında veya kapanırken güncel süreyi kaydet
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        saveStateToStorage();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveStateToStorage);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveStateToStorage);
    };
  }, [saveStateToStorage]);

  // Aktif kartı getir
  const currentCardIndex = deckOrder[cardCursor % deckOrder.length] ?? 0;
  const currentCard = TABOO_CARDS[currentCardIndex] || TABOO_CARDS[0];

  // Sonraki karta ilerle (deste biterse yeniden karıştır; updater içinde yan etki yok)
  const advanceCard = useCallback(() => {
    if (cardCursor + 1 >= deckOrder.length) {
      setDeckOrder(createShuffledDeckOrder());
      setCardCursor(0);
    } else {
      setCardCursor((prev) => prev + 1);
    }
  }, [cardCursor, deckOrder.length]);

  // Süre bittiğinde tur özet ekranına geç
  const finishTurn = useCallback(() => {
    advanceCard();
    setPhase('summary');
  }, [advanceCard]);

  // Tur özetinden sıradaki takıma veya oyun sonuna geç
  const proceedAfterSummary = useCallback(() => {
    setTurnHistory([]);
    if (activeTeam === 'A') {
      setActiveTeam('B');
      setPhase('ready');
    } else {
      const reachedTarget = scoreA >= targetScore || scoreB >= targetScore;
      if (reachedTarget || isTieBreaker) {
        if (scoreA !== scoreB) {
          playSound('win');
          setPhase('gameover');
          return;
        }
        setIsTieBreaker(true);
      }
      setRoundNumber((r) => r + 1);
      setActiveTeam('A');
      setPhase('ready');
    }
  }, [activeTeam, isTieBreaker, playSound, scoreA, scoreB, targetScore]);

  // Geri sayım sayacı (yalnızca süreyi azaltır, yan etki içermez)
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return undefined;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, isPaused]);

  // Süre uyarı sesleri ve süre bitimi (StrictMode güvenli)
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;

    if (timeLeft > 0) {
      turnEndedRef.current = false;
      if (timeLeft <= 5) {
        playSound('tick');
      }
      return;
    }

    if (!turnEndedRef.current) {
      turnEndedRef.current = true;
      playSound('timeup');
      finishTurn();
    }
  }, [timeLeft, phase, isPaused, playSound, finishTurn]);

  // Oyun sonu konfeti
  useEffect(() => {
    if (phase === 'gameover') {
      firePartyConfetti({
        particleCount: 55,
        spread: 70,
        origin: { y: 0.6 },
      });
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

  // Oyunu Başlat
  const startNewGame = () => {
    turnEndedRef.current = false;
    setDeckOrder(createShuffledDeckOrder());
    setCardCursor(0);
    setScoreA(0);
    setScoreB(0);
    setRoundNumber(1);
    setActiveTeam('A');
    setIsTieBreaker(false);
    setTimeLeft(turnDuration);
    setPassesLeft(passLimit);
    setTurnHistory([]);
    setIsPaused(false);
    setPhase('ready');
  };

  // Turu Başlat
  const startTurn = () => {
    turnEndedRef.current = false;
    setTimeLeft(turnDuration);
    setPassesLeft(passLimit);
    setTurnHistory([]);
    setIsPaused(false);
    setPhase('playing');
  };

  // Kart aksiyonları (Doğru / Tabu / Pas) — Puanı doğrudan günceller ve geçmişe yazar
  const handleCardAction = (actionType) => {
    const now = Date.now();
    if (now - lastActionRef.current < 180) return;
    lastActionRef.current = now;

    let delta = 0;

    if (actionType === 'pas') {
      if (passLimit !== -1 && passesLeft <= 0) return;
      if (passLimit !== -1) {
        setPassesLeft((p) => Math.max(0, p - 1));
      }
      playSound('pas');
    } else if (actionType === 'dogru') {
      delta = 1;
      playSound('dogru');
      if (activeTeam === 'A') setScoreA((s) => s + 1);
      else setScoreB((s) => s + 1);
    } else if (actionType === 'tabu') {
      delta = tabooPenalty;
      playSound('tabu');
      if (tabooPenalty !== 0) {
        if (activeTeam === 'A') setScoreA((s) => s + tabooPenalty);
        else setScoreB((s) => s + tabooPenalty);
      }
    }

    setTurnHistory((prev) => [
      ...prev,
      { word: currentCard.word, action: actionType, delta },
    ]);
    advanceCard();
  };

  // Son kart aksiyonunu geri al (Undo)
  const handleUndoLastAction = () => {
    if (isPaused || turnHistory.length === 0) return;
    const last = turnHistory[turnHistory.length - 1];
    setTurnHistory((prev) => prev.slice(0, -1));

    if (last.delta !== 0) {
      if (activeTeam === 'A') setScoreA((s) => s - last.delta);
      else setScoreB((s) => s - last.delta);
    }
    if (last.action === 'pas' && passLimit !== -1) {
      setPassesLeft((p) => Math.min(passLimit, p + 1));
    }
    setCardCursor((prev) => (prev > 0 ? prev - 1 : 0));
    playSound('undo');
  };

  const displayTeamA = teamAName.trim() || 'A Takımı';
  const displayTeamB = teamBName.trim() || 'B Takımı';
  const activeTeamLabel = activeTeam === 'A' ? displayTeamA : displayTeamB;
  const activeTeamScore = activeTeam === 'A' ? scoreA : scoreB;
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
        <div className="grid grid-cols-2 gap-2 mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setSetupTab('settings')}
            className={`nb-btn py-2 text-xs flex items-center justify-center gap-1.5 ${
              setupTab === 'settings' ? 'bg-pop-yellow' : 'bg-paper'
            }`}
          >
            <Settings className="w-3.5 h-3.5" strokeWidth={2.5} /> OYUN AYARLARI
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
          {setupTab === 'settings' ? (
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

              {/* Ayarlar Kutusu */}
              <div className="nb-box bg-paper p-3.5 space-y-3">
                {/* Tur Süresi */}
                <div>
                  <label className="block font-display text-xs mb-1.5">⏱️ TUR SÜRESİ</label>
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
                  <label className="block font-display text-xs mb-1.5">⏭️ PAS HAKKI</label>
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
                  <label className="block font-display text-xs mb-1.5">🏆 HEDEF PUAN</label>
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
                        {pts}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tabu Cezası */}
                <div>
                  <label className="block font-display text-xs mb-1.5">🚫 TABU CEZASI</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTabooPenalty(-1)}
                      className={`nb-btn py-2 px-2 text-xs ${
                        tabooPenalty === -1 ? 'bg-pop-red text-paper' : 'bg-cream'
                      }`}
                    >
                      -1 Puan
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabooPenalty(0)}
                      className={`nb-btn py-2 px-2 text-xs ${
                        tabooPenalty === 0 ? 'bg-pop-orange text-ink' : 'bg-cream'
                      }`}
                    >
                      Ceza Yok (0 Puan)
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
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
                    } ${
                      ruleCatId === cat.id && cat.color === 'bg-pop-red' ? 'text-paper' : 'text-ink'
                    }`}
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
            <Sparkles className="w-5 h-5" strokeWidth={2.5} /> OYUNU BAŞLAT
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

  // ==================== 2. TUR HAZIRLIK EKRANI (SADE) ====================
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
              onClick={toggleSound}
              className="nb-btn bg-paper p-1.5"
              title="Sesi Aç/Kapat"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <FullscreenButton />
            <span className="nb-border bg-ink text-paper px-2.5 py-1 rounded-lg text-xs font-bold">
              {isTieBreaker ? '🔥 UZATMA' : `TUR ${roundNumber}`}
            </span>
          </div>
        </div>

        {/* Orta Puan & Sıradaki Takım Kartı */}
        <div className="flex-1 min-h-0 flex flex-col justify-center gap-4 my-2">
          {/* Puan Tablosu */}
          <div className="grid grid-cols-2 gap-3">
            <div
              className={`nb-box p-4 text-center ${
                activeTeam === 'A' ? 'bg-pop-blue text-paper' : 'bg-paper text-ink'
              }`}
            >
              <div className="font-display text-sm truncate mb-1">{displayTeamA}</div>
              <div className="font-display text-4xl bg-paper text-ink nb-border rounded-2xl py-2">
                {scoreA}
              </div>
            </div>

            <div
              className={`nb-box p-4 text-center ${
                activeTeam === 'B' ? 'bg-pop-pink text-ink' : 'bg-paper text-ink'
              }`}
            >
              <div className="font-display text-sm truncate mb-1">{displayTeamB}</div>
              <div className="font-display text-4xl bg-paper text-ink nb-border rounded-2xl py-2">
                {scoreB}
              </div>
            </div>
          </div>

          {/* Sıradaki Takım Kutusu */}
          <div className="nb-box bg-paper p-6 text-center space-y-3">
            <span className="inline-block nb-border bg-pop-yellow px-3 py-0.5 rounded-full text-xs font-black uppercase">
              HEDEF: {targetScore} PUAN
            </span>

            <div>
              <div className="text-xs font-black uppercase text-ink/60 mb-1">SIRADAKİ TAKIM</div>
              <h2 className="font-display text-3xl leading-tight">{activeTeamLabel}</h2>
            </div>

            <div className="text-xs font-bold text-ink/70">
              ⏱️ {turnDuration} Saniye • ⏭️{' '}
              {passLimit === -1 ? 'Sınırsız Pas' : `${passLimit} Pas Hakkı`}
            </div>
          </div>
        </div>

        {/* Alt Başlat Butonu */}
        <div className="pt-2 shrink-0">
          <ConfirmButton
            onConfirm={startTurn}
            confirmText="BAŞLATMAK İÇİN TEKRAR BASIN"
            className="w-full nb-btn bg-pop-green py-3.5 text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" /> SÜREYİ BAŞLAT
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

  // ==================== 3. AKTİF OYUN EKRANI (SADE, SADECE PUAN) ====================
  if (phase === 'playing') {
    const progressPct = Math.max(0, Math.min(100, (timeLeft / turnDuration) * 100));
    const timerColor =
      timeLeft <= 10
        ? 'bg-pop-red text-paper animate-pulse'
        : timeLeft <= 20
        ? 'bg-pop-yellow text-ink'
        : 'bg-pop-green text-ink';

    return (
      <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col justify-between overflow-hidden select-none">
        {/* Üst Kontrol ve Puan Barı */}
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

            <span
              className={`nb-border px-3 py-1 rounded-lg text-xs font-black truncate max-w-[140px] ${activeTeamColor}`}
            >
              {activeTeamLabel}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSound}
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
                {isPaused ? (
                  <Play className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
              <FullscreenButton />
            </div>
          </div>

          {/* Sade Süre ve Puan Çubuğu */}
          <div className="nb-box bg-paper p-2.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className={`nb-border px-2.5 py-0.5 rounded-lg font-display text-base flex items-center gap-1 ${timerColor}`}
              >
                <Clock className="w-4 h-4" strokeWidth={2.5} /> {timeLeft}s
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isPaused || turnHistory.length === 0}
                  onClick={handleUndoLastAction}
                  title="Son hamleyi geri al"
                  className="nb-btn bg-cream px-2.5 py-1 text-xs flex items-center gap-1 disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" strokeWidth={3} /> GERİ AL
                </button>
                <div className="nb-border bg-pop-yellow px-3 py-0.5 rounded-lg font-display text-base">
                  PUAN: {activeTeamScore}
                </div>
              </div>
            </div>

            {/* Süre Çubuğu */}
            <div className="w-full h-2 bg-cream nb-border rounded-full overflow-hidden">
              <div
                className={`h-full w-full origin-left transition-transform duration-300 will-change-transform ${
                  timeLeft <= 10
                    ? 'bg-pop-red'
                    : timeLeft <= 20
                    ? 'bg-pop-yellow'
                    : 'bg-pop-green'
                }`}
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})` }}
              />
            </div>
          </div>
        </div>

        {/* Orta Tabu Kartı */}
        <div className="flex-1 min-h-0 flex flex-col justify-center my-2.5">
          {isPaused ? (
            <div className="nb-box bg-ink text-paper p-6 flex flex-col items-center justify-center text-center h-full max-h-[340px]">
              <Pause className="w-10 h-10 text-pop-yellow mb-3" strokeWidth={2.5} />
              <h3 className="font-display text-2xl mb-1">OYUN DURAKLATILDI</h3>
              <p className="text-xs font-semibold text-paper/80 max-w-xs mb-5">
                Devam etmek için aşağıdaki tuşa basın.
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
              className="nb-box bg-paper overflow-hidden flex flex-col h-full max-h-[350px] animate-nb-pop"
            >
              {/* Hedef Kelime */}
              <div className="bg-pop-purple text-ink border-b-3 border-ink px-4 py-4 text-center shrink-0">
                <div className="font-display text-2xl sm:text-3xl tracking-tight leading-tight break-words">
                  {currentCard.word}
                </div>
              </div>

              {/* 5 Yasaklı Kelime (Tek Liste Halinde Sade Görünüm) */}
              <div className="flex-1 min-h-0 px-6 py-3 flex flex-col justify-evenly divide-y-2 divide-ink/10 bg-paper text-center">
                {currentCard.forbidden.map((item, idx) => (
                  <div
                    key={idx}
                    className="py-1.5 font-bold text-base sm:text-lg text-ink flex items-center justify-center"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Alt 3 Aksiyon Butonu */}
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isPaused}
            onClick={() => handleCardAction('tabu')}
            className="nb-btn bg-pop-red text-paper py-3.5 flex flex-col items-center justify-center gap-1 disabled:opacity-40"
          >
            <Ban className="w-6 h-6" strokeWidth={3} />
            <span className="text-sm font-black">TABU</span>
          </button>

          <button
            type="button"
            disabled={isPaused || (passLimit !== -1 && passesLeft <= 0)}
            onClick={() => handleCardAction('pas')}
            className="nb-btn bg-pop-yellow text-ink py-3.5 flex flex-col items-center justify-center gap-1 disabled:opacity-40"
          >
            <SkipForward className="w-6 h-6" strokeWidth={3} />
            <span className="text-sm font-black">
              PAS {passLimit === -1 ? '' : `(${passesLeft})`}
            </span>
          </button>

          <button
            type="button"
            disabled={isPaused}
            onClick={() => handleCardAction('dogru')}
            className="nb-btn bg-pop-green text-ink py-3.5 flex flex-col items-center justify-center gap-1 disabled:opacity-40"
          >
            <Check className="w-6 h-6" strokeWidth={3.5} />
            <span className="text-sm font-black">DOĞRU</span>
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

  // ==================== 3.5 TUR ÖZETİ EKRANI ====================
  if (phase === 'summary') {
    const correctCount = turnHistory.filter((h) => h.action === 'dogru').length;
    const tabooCount = turnHistory.filter((h) => h.action === 'tabu').length;
    const passCount = turnHistory.filter((h) => h.action === 'pas').length;
    const netTurnPoints = turnHistory.reduce((sum, h) => sum + h.delta, 0);
    const willEndGame =
      activeTeam === 'B' &&
      (scoreA >= targetScore || scoreB >= targetScore || isTieBreaker) &&
      scoreA !== scoreB;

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
            <FullscreenButton />
            <span className={`nb-border px-2.5 py-1 rounded-lg text-xs font-black ${activeTeamColor}`}>
              {activeTeamLabel}
            </span>
          </div>
        </div>

        {/* Tur Özeti Kartı */}
        <div className="flex-1 min-h-0 flex flex-col gap-3 my-3 overflow-hidden">
          <div className="nb-box bg-pop-yellow p-4 text-center shrink-0 animate-nb-pop">
            <div className="text-xs font-black uppercase text-ink/70">⏱️ SÜRE BİTTİ</div>
            <h2 className="font-display text-2xl leading-tight mt-0.5">
              {netTurnPoints >= 0 ? `+${netTurnPoints}` : netTurnPoints} PUAN
            </h2>
            <div className="grid grid-cols-3 gap-2 mt-3">
              <div className="bg-pop-green nb-border rounded-xl py-1.5">
                <div className="font-display text-lg leading-none">{correctCount}</div>
                <div className="text-[10px] font-black mt-0.5">DOĞRU</div>
              </div>
              <div className="bg-pop-red text-paper nb-border rounded-xl py-1.5">
                <div className="font-display text-lg leading-none">{tabooCount}</div>
                <div className="text-[10px] font-black mt-0.5">TABU</div>
              </div>
              <div className="bg-paper nb-border rounded-xl py-1.5">
                <div className="font-display text-lg leading-none">{passCount}</div>
                <div className="text-[10px] font-black mt-0.5">PAS</div>
              </div>
            </div>
          </div>

          {/* Bu Turda Oynanan Kelimeler */}
          <div className="flex-1 min-h-0 nb-box bg-paper p-3 flex flex-col overflow-hidden">
            <div className="shrink-0 font-display text-xs text-ink/70 uppercase mb-2">
              BU TURDAKİ KARTLAR ({turnHistory.length})
            </div>
            {turnHistory.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs font-semibold text-ink/50 text-center">
                Bu turda tamamlanan kart olmadı.
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-1.5 pr-0.5">
                {turnHistory.map((item, idx) => (
                  <div
                    key={`${item.word}-${idx}`}
                    className="nb-border bg-cream rounded-xl px-3 py-2 flex items-center justify-between text-xs font-bold"
                  >
                    <span className="truncate pr-2">{item.word}</span>
                    <span
                      className={`shrink-0 nb-border rounded-md px-2 py-0.5 text-[10px] font-black ${
                        item.action === 'dogru'
                          ? 'bg-pop-green text-ink'
                          : item.action === 'tabu'
                          ? 'bg-pop-red text-paper'
                          : 'bg-pop-yellow text-ink'
                      }`}
                    >
                      {item.action === 'dogru'
                        ? 'DOĞRU +1'
                        : item.action === 'tabu'
                        ? tabooPenalty === 0
                          ? 'TABU'
                          : `TABU ${tabooPenalty}`
                        : 'PAS'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Devam Butonu */}
        <div className="pt-1 shrink-0">
          <button
            type="button"
            onClick={proceedAfterSummary}
            className="w-full nb-btn bg-pop-green py-3.5 text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <span>{willEndGame ? 'MAÇ SONUCUNU GÖR' : 'SIRADAKİ TAKIMA GEÇ'}</span>
            <ArrowRight className="w-5 h-5" strokeWidth={3} />
          </button>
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

  // ==================== 4. OYUN SONU (ŞAMPİYON) EKRANI ====================
  const winnerIsA = scoreA > scoreB;
  const winnerName = winnerIsA ? displayTeamA : displayTeamB;
  const winnerColor = winnerIsA ? 'bg-pop-blue text-paper' : 'bg-pop-pink text-ink';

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
          AYARLARI DÜZENLE
        </button>
      </div>
    </div>
  );
}
