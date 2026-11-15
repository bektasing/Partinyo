import React, { useState, useEffect } from 'react';
import {
  Plus,
  X,
  Play,
  ArrowLeft,
  ArrowRight,
  Eye,
  RotateCcw,
  Users,
  Fingerprint,
  VenetianMask,
  Megaphone,
  BookOpen,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import ConfirmDialog from './ConfirmDialog';
import ConfirmButton from './ConfirmButton';
import { IMPOSTER_WORDS } from '../data/imposterWords';

// Oyuncu rozetleri için sırayla dönen renkler
const PLAYER_COLORS = [
  'bg-pop-yellow',
  'bg-pop-blue',
  'bg-pop-green',
  'bg-pop-orange',
  'bg-pop-purple',
  'bg-pop-pink',
];

// Kurallar sekmesinde gösterilen adımlar
const RULES = [
  {
    title: 'Oyuncuları ekle',
    text: '3 ile 10 kişi arasında oynanır. Herkesin ismini ekleyip oyunu başlat.',
    color: 'bg-pop-yellow',
  },
  {
    title: 'Telefonu dolaştır',
    text: 'Ekranda adı yazan kişi telefonu alır, kimseye göstermeden karta basılı tutar ve kartını görür.',
    color: 'bg-pop-blue',
  },
  {
    title: 'Kelime ya da imposter',
    text: 'Herkes aynı gizli kelimeyi görür. Sadece 1 kişi imposter olur ve kelime yerine tek kelimelik bir ipucu görür.',
    color: 'bg-pop-green',
  },
  {
    title: 'Sırayla kelime söyle',
    text: 'Oyun rastgele birini seçer. O kişiden başlayarak herkes gizli kelimeyle alakalı tek bir kelime söyler.',
    color: 'bg-pop-orange',
  },
  {
    title: 'İmposter’ı bul',
    text: 'Masumlar kelimeyi çok belli etmeden imposter’ı yakalamaya, imposter ise bilmediğini belli etmemeye çalışır.',
    color: 'bg-pop-purple',
  },
  {
    title: 'Kararı verin',
    text: 'Kimin imposter olduğuna kendi aranızda karar verin, sonra “İmposter’ı Göster” tuşuna basıp gerçeği öğrenin!',
    color: 'bg-pop-pink',
  },
];

const IMPOSTER_STORAGE_KEY = 'oyun_gecesi_imposter_state';

const loadSavedImposterState = () => {
  try {
    const raw = localStorage.getItem(IMPOSTER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function ImposterGame({ onBack, savedPlayers, setSavedPlayers }) {
  const savedInitialState = loadSavedImposterState();
  // Aşamalar: 'setup' | 'pass' | 'discussion' | 'revealed'
  const [phase, setPhase] = useState(() => savedInitialState?.phase || 'setup');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [setupTab, setSetupTab] = useState('players'); // 'players' | 'rules'

  // Tur durumu
  const [currentWordObj, setCurrentWordObj] = useState(() => savedInitialState?.currentWordObj ?? null);
  const [imposterIndex, setImposterIndex] = useState(() => savedInitialState?.imposterIndex ?? null);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(() => savedInitialState?.currentTurnIndex || 0);
  const [isHoldingCard, setIsHoldingCard] = useState(false);
  const [isCardUnlocked, setIsCardUnlocked] = useState(false);
  const [hasSeenCurrentCard, setHasSeenCurrentCard] = useState(() => savedInitialState?.hasSeenCurrentCard || false);
  const [startingPlayerIndex, setStartingPlayerIndex] = useState(() => savedInitialState?.startingPlayerIndex || 0);
  const [usedWordIndices, setUsedWordIndices] = useState(() => savedInitialState?.usedWordIndices || []);

  // Oyun durumunu localStorage'a kaydet (yenilemede kaybolmasın)
  useEffect(() => {
    try {
      if (phase === 'setup') {
        localStorage.removeItem(IMPOSTER_STORAGE_KEY);
      } else {
        localStorage.setItem(
          IMPOSTER_STORAGE_KEY,
          JSON.stringify({
            phase,
            currentWordObj,
            imposterIndex,
            currentTurnIndex,
            hasSeenCurrentCard,
            startingPlayerIndex,
            usedWordIndices,
          })
        );
      }
    } catch {
      // depolama hatalarını yok say
    }
  }, [
    phase,
    currentWordObj,
    imposterIndex,
    currentTurnIndex,
    hasSeenCurrentCard,
    startingPlayerIndex,
    usedWordIndices,
  ]);

  // Sayfa yenileme/kapatma kazasını engelle
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (phase !== 'setup') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase]);

  const addPlayer = (e) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;

    if (savedPlayers.length >= 10) {
      setErrorMsg('En fazla 10 oyuncu ekleyebilirsin.');
      return;
    }
    if (savedPlayers.some((p) => p.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr'))) {
      setErrorMsg('Bu isimde bir oyuncu zaten var.');
      return;
    }

    setSavedPlayers([...savedPlayers, trimmed]);
    setNewPlayerName('');
    setErrorMsg('');
  };

  const removePlayer = (indexToRemove) => {
    setSavedPlayers(savedPlayers.filter((_, idx) => idx !== indexToRemove));
    setErrorMsg('');
  };

  const startNewRound = () => {
    if (savedPlayers.length < 3) {
      setErrorMsg('Oyunu başlatmak için en az 3 oyuncu gerekli!');
      return;
    }
    if (savedPlayers.length > 10) {
      setErrorMsg('İmposter Kim? en fazla 10 kişiyle oynanır. Fazla oyuncuları sil.');
      return;
    }

    // Yakın zamanda kullanılmamış rastgele bir kelime seç
    let availableIndices = IMPOSTER_WORDS.map((_, i) => i).filter(
      (i) => !usedWordIndices.includes(i)
    );
    let used = usedWordIndices;
    if (availableIndices.length === 0) {
      availableIndices = IMPOSTER_WORDS.map((_, i) => i);
      used = [];
    }
    const randomWordIdx = availableIndices[Math.floor(Math.random() * availableIndices.length)];
    setUsedWordIndices([...used, randomWordIdx]);
    setCurrentWordObj(IMPOSTER_WORDS[randomWordIdx]);

    // Rastgele imposter ve rastgele başlangıç oyuncusu
    setImposterIndex(Math.floor(Math.random() * savedPlayers.length));
    setStartingPlayerIndex(Math.floor(Math.random() * savedPlayers.length));

    setCurrentTurnIndex(0);
    setIsHoldingCard(false);
    setHasSeenCurrentCard(false);
    setIsCardUnlocked(false);
    setErrorMsg('');
    setPhase('pass');
  };

  const handleHoldStart = (e) => {
    e.preventDefault();
    setIsHoldingCard(true);
    setHasSeenCurrentCard(true);
  };

  const handleHoldEnd = () => setIsHoldingCard(false);

  const handleNextPlayer = () => {
    setIsHoldingCard(false);
    setHasSeenCurrentCard(false);
    setIsCardUnlocked(false);
    if (currentTurnIndex + 1 < savedPlayers.length) {
      setCurrentTurnIndex(currentTurnIndex + 1);
    } else {
      setPhase('discussion');
    }
  };

  const handleRevealImposter = () => {
    setPhase('revealed');
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.55 },
      colors: ['#FFD23F', '#FF6B9D', '#4D96FF', '#4ADE80', '#111111'],
      shapes: ['square'],
    });
  };

  // Parmak kartın dışında kalksa bile kartı kapat
  useEffect(() => {
    window.addEventListener('mouseup', handleHoldEnd);
    window.addEventListener('touchend', handleHoldEnd);
    window.addEventListener('touchcancel', handleHoldEnd);
    return () => {
      window.removeEventListener('mouseup', handleHoldEnd);
      window.removeEventListener('touchend', handleHoldEnd);
      window.removeEventListener('touchcancel', handleHoldEnd);
    };
  }, []);

  const currentPlayer = savedPlayers[currentTurnIndex];
  const isCurrentPlayerImposter = currentTurnIndex === imposterIndex;

  return (
    <div className="min-h-dvh max-w-md mx-auto px-5 py-6 flex flex-col">
      {/* Üst Bar */}
      <header className="flex items-center justify-between mb-6">
        <button
          onClick={() => {
            if (phase === 'setup') onBack();
            else if (phase === 'revealed') setPhase('setup');
            else setShowExitConfirm(true);
          }}
          className="nb-btn bg-paper px-3 py-2 text-xs flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={3} />
          {phase === 'setup' ? 'Lobi' : 'Kurulum'}
        </button>

        <div className="bg-pop-pink nb-border nb-shadow-sm rounded-lg px-3 py-1.5 font-display text-sm rotate-2">
          İMPOSTER KİM?
        </div>
      </header>

      {/* ============ 1. KURULUM ============ */}
      {phase === 'setup' && (
        <div className="flex-1 flex flex-col">
          {/* Sekmeler */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              { id: 'players', label: 'Oyuncular', icon: Users },
              { id: 'rules', label: 'Kurallar', icon: BookOpen },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = setupTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSetupTab(tab.id)}
                  className={`nb-border rounded-xl py-3 font-display text-sm uppercase flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    active
                      ? 'bg-pop-yellow translate-x-[3px] translate-y-[3px]'
                      : 'bg-paper nb-shadow-sm hover:bg-pop-yellow/40'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={3} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {setupTab === 'players' ? (
          <>
          {/* Oyuncu Ekleme */}
          <form onSubmit={addPlayer} className="flex gap-3 mb-3">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Oyuncu adı..."
              maxLength={20}
              className="flex-1 min-w-0 bg-paper nb-border nb-shadow-sm rounded-xl px-4 py-3 text-base font-bold placeholder:text-ink/40 focus:outline-none focus:bg-pop-yellow/30"
            />
            <button
              type="submit"
              disabled={savedPlayers.length >= 10 || !newPlayerName.trim()}
              className="nb-btn bg-pop-green px-4 flex items-center justify-center shrink-0"
              aria-label="Oyuncu ekle"
            >
              <Plus className="w-6 h-6" strokeWidth={3.5} />
            </button>
          </form>

          {errorMsg && (
            <div className="mb-3 bg-pop-red text-paper nb-border rounded-lg px-3 py-2 text-sm font-bold animate-nb-pop">
              ⚠ {errorMsg}
            </div>
          )}

          {/* Liste Başlığı */}
          <div className="flex items-center justify-between mt-3 mb-3">
            <span className="font-display text-base flex items-center gap-2">
              <Users className="w-5 h-5" strokeWidth={3} />
              OYUNCULAR
            </span>
            <span
              className={`nb-border rounded-full px-2.5 py-0.5 text-xs font-bold ${
                savedPlayers.length > 10 ? 'bg-pop-red text-paper' : savedPlayers.length >= 3 ? 'bg-pop-green' : 'bg-paper'
              }`}
            >
              {savedPlayers.length}/10
            </span>
          </div>

          {/* Oyuncu Listesi */}
          <div className="flex-1 mb-6">
            {savedPlayers.length === 0 ? (
              <div className="border-3 border-dashed border-ink rounded-2xl py-10 text-center bg-paper/60">
                <div className="text-4xl mb-2">👥</div>
                <p className="font-bold">Henüz kimse yok</p>
                <p className="text-sm font-medium text-ink/60">En az 3 kişi ekle</p>
              </div>
            ) : (
              <ul className="flex flex-wrap gap-2.5">
                {savedPlayers.map((player, index) => (
                  <li
                    key={player}
                    className={`animate-nb-pop flex items-center gap-2 ${
                      PLAYER_COLORS[index % PLAYER_COLORS.length]
                    } nb-border nb-shadow-sm rounded-xl pl-2 pr-1 py-1`}
                  >
                    <span className="w-6 h-6 bg-ink text-paper rounded-md text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="font-bold text-base max-w-[9rem] truncate">{player}</span>
                    <button
                      onClick={() => removePlayer(index)}
                      className="w-7 h-7 rounded-md hover:bg-ink hover:text-paper flex items-center justify-center cursor-pointer transition-colors"
                      aria-label={`${player} oyuncusunu sil`}
                    >
                      <X className="w-4 h-4" strokeWidth={3} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          </>
          ) : (
            /* Kurallar */
            <div className="flex-1 mb-6 space-y-3">
              {RULES.map((rule, i) => (
                <div
                  key={i}
                  className={`nb-box ${rule.color} p-4 flex gap-3 items-start ${
                    i % 2 === 0 ? '-rotate-[0.5deg]' : 'rotate-[0.5deg]'
                  }`}
                >
                  <span className="shrink-0 w-8 h-8 bg-ink text-paper rounded-lg font-display text-base flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-base leading-tight">{rule.title}</h3>
                    <p className="text-sm font-semibold leading-snug mt-1">{rule.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Başlat */}
          <button
            onClick={startNewRound}
            disabled={savedPlayers.length < 3 || savedPlayers.length > 10}
            className="nb-btn bg-pop-pink w-full py-4 text-lg flex items-center justify-center gap-2"
          >
            {savedPlayers.length < 3 ? (
              <>{3 - savedPlayers.length} kişi daha ekle</>
            ) : savedPlayers.length > 10 ? (
              <>{savedPlayers.length - 10} kişiyi çıkar (max 10)</>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" strokeWidth={3} />
                Oyunu Başlat
              </>
            )}
          </button>
        </div>
      )}

      {/* ============ 2. TELEFONU DOLAŞTIR & KART ============ */}
      {phase === 'pass' && (
        <div className="flex-1 flex flex-col justify-between">
          {/* İlerleme ve Başlık */}
          <div>
            <div className="flex gap-1.5 mb-5">
              {savedPlayers.map((_, i) => (
                <div
                  key={i}
                  className={`h-3 flex-1 nb-border rounded-full ${
                    i < currentTurnIndex
                      ? 'bg-ink'
                      : i === currentTurnIndex
                      ? 'bg-pop-yellow'
                      : 'bg-paper'
                  }`}
                />
              ))}
            </div>

            <div className="text-center mb-4">
              <p className="text-sm font-bold text-ink/60">
                OYUNCU {currentTurnIndex + 1} / {savedPlayers.length}
              </p>
              <h2 className="font-display text-2xl leading-tight mt-1">
                Telefonu{' '}
                <span className="bg-pop-yellow nb-border px-2 rounded-md inline-block -rotate-1">
                  {currentPlayer}
                </span>
                <br />
                kişisine ver
              </h2>
            </div>
          </div>

          {/* KİLİTLİ DEVİR EKRANI: Telefon elden ele gezerken kartın yanlışlıkla açılmasını engeller */}
          {!isCardUnlocked ? (
            <div className="my-auto py-6 flex flex-col items-center justify-center text-center animate-nb-pop">
              <div className="w-24 h-24 bg-paper nb-border nb-shadow rounded-full flex items-center justify-center mb-5 animate-nb-wiggle text-4xl">
                🤫
              </div>
              <p className="font-display text-lg mb-1">
                Telefonu {currentPlayer} eline alsın!
              </p>
              <p className="text-xs font-semibold text-ink/70 max-w-xs mb-6 leading-relaxed">
                Elden ele dolaşırken kelimenin veya imposter rolünün yanlışlıkla açılmaması için ekran kilitlendi. Telefonu kimseye göstermeden eline al ve butona dokun.
              </p>
              <ConfirmButton
                onConfirm={() => setIsCardUnlocked(true)}
                confirmText={`Gerçekten ${currentPlayer} misin? Tekrar dokun`}
                className="nb-btn bg-pop-yellow w-full max-w-[280px] py-4 text-base flex items-center justify-center gap-2"
              >
                <Fingerprint className="w-5 h-5" strokeWidth={2.5} />
                <span>Ben {currentPlayer}, Kartı Aç</span>
              </ConfirmButton>
            </div>
          ) : (
            /* KART: Yalnızca doğru oyuncu çift doğrulama ile açtıktan sonra ekranda görünür */
            <div className="flex-1 flex flex-col justify-between py-2 animate-nb-pop">
              <div className="flex-1 flex items-center justify-center py-2">
                <div
                  key={currentTurnIndex}
                  onMouseDown={handleHoldStart}
                  onTouchStart={handleHoldStart}
                  onContextMenu={(e) => e.preventDefault()}
                  className="w-full max-w-[290px] aspect-[3/4] perspective-1000 cursor-pointer select-none touch-none"
                >
                  <div
                    className={`relative w-full h-full transform-style-3d transition-transform duration-300 ${
                      isHoldingCard ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* ÖN YÜZ */}
                    <div className="absolute inset-0 backface-hidden nb-border nb-shadow-lg rounded-2xl bg-pop-blue flex flex-col p-5 overflow-hidden">
                      <div className="flex justify-between items-center">
                        <span className="bg-paper nb-border rounded-md px-2 py-0.5 text-xs font-bold">
                          GİZLİ KART
                        </span>
                        <span className="font-display text-lg">#{currentTurnIndex + 1}</span>
                      </div>

                      <div className="flex-1 flex flex-col items-center justify-center text-center">
                        <div className="w-24 h-24 bg-paper nb-border nb-shadow rounded-full flex items-center justify-center mb-5 animate-nb-wiggle">
                          <Fingerprint className="w-14 h-14" strokeWidth={2} />
                        </div>
                        <h3 className="font-display text-3xl leading-tight break-words max-w-full text-paper [text-shadow:3px_3px_0_#111]">
                          {currentPlayer}
                        </h3>
                      </div>

                      <div className="bg-ink text-paper rounded-xl py-3 text-center font-bold text-sm">
                        👆 BASILI TUT & GÖR
                      </div>
                    </div>

                    {/* ARKA YÜZ — sade */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-y-180 nb-border nb-shadow-lg rounded-2xl flex flex-col items-center justify-center p-6 text-center overflow-hidden ${
                        isCurrentPlayerImposter ? 'bg-pop-red' : 'bg-paper'
                      }`}
                    >
                      {isCurrentPlayerImposter ? (
                        <>
                          <h3 className="font-display text-4xl text-paper [text-shadow:3px_3px_0_#111]">
                            İMPOSTER
                          </h3>
                          <p className="mt-8 text-sm font-bold">İPUCU</p>
                          <p className="font-display text-3xl break-words max-w-full">
                            {currentWordObj?.hint}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-ink/60">KELİME</p>
                          <h3 className="font-display text-4xl leading-tight break-words max-w-full mt-1">
                            {currentWordObj?.word}
                          </h3>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <ConfirmButton
                onConfirm={handleNextPlayer}
                disabled={!hasSeenCurrentCard}
                confirmText="Kartını gördün mü? Tekrar dokun"
                className="nb-btn bg-pop-yellow w-full py-4 text-base mt-4 flex items-center justify-center gap-2"
              >
                {!hasSeenCurrentCard ? (
                  'Önce Karta Basılı Tutup Rolünü Gör'
                ) : currentTurnIndex + 1 < savedPlayers.length ? (
                  <>
                    Sıradaki Oyuncu <ArrowRight className="w-5 h-5" strokeWidth={3} />
                  </>
                ) : (
                  <>
                    Herkes Gördü, Başla! <ArrowRight className="w-5 h-5" strokeWidth={3} />
                  </>
                )}
              </ConfirmButton>
            </div>
          )}
        </div>
      )}

      {/* ============ 3. TARTIŞMA ============ */}
      {phase === 'discussion' && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col justify-center gap-6">
            <div className="nb-box bg-pop-purple p-6 text-center animate-nb-pop">
              <div className="w-16 h-16 bg-paper nb-border rounded-full flex items-center justify-center mx-auto mb-4 -rotate-6">
                <Megaphone className="w-8 h-8" strokeWidth={2.5} />
              </div>
              <p className="font-bold text-sm mb-1">İLK SÖZ</p>
              <h2 className="font-display text-4xl leading-tight break-words mb-3">
                {savedPlayers[startingPlayerIndex]}
              </h2>
              <p className="text-sm font-semibold bg-paper nb-border rounded-xl p-3 leading-snug">
                Kelimeyle alakalı <u>tek bir kelime</u> söyle. Sonra sırayla devam edin!
              </p>
            </div>

            <div>
              <h3 className="font-display text-base mb-3">KONUŞMA SIRASI</h3>
              <ol className="flex flex-wrap gap-2">
                {savedPlayers.map((_, offset) => {
                  const idx = (startingPlayerIndex + offset) % savedPlayers.length;
                  return (
                    <li
                      key={idx}
                      className={`nb-border rounded-lg px-2.5 py-1 text-sm font-bold flex items-center gap-1.5 ${
                        offset === 0 ? 'bg-pop-yellow nb-shadow-sm' : 'bg-paper'
                      }`}
                    >
                      <span className="text-ink/50">{offset + 1}.</span>
                      {savedPlayers[idx]}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <button
            onClick={handleRevealImposter}
            className="nb-btn bg-pop-red text-paper w-full py-5 text-lg mt-6 flex items-center justify-center gap-2"
          >
            <Eye className="w-6 h-6" strokeWidth={3} />
            İmposter'ı Göster
          </button>
        </div>
      )}

      {/* ============ 4. SONUÇ ============ */}
      {phase === 'revealed' && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col justify-center gap-5">
            <div className="nb-box bg-pop-red p-6 text-center animate-nb-pop">
              <div className="w-20 h-20 bg-ink text-paper nb-border rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-6">
                <VenetianMask className="w-12 h-12" strokeWidth={2} />
              </div>
              <p className="font-bold text-sm text-paper mb-1">İMPOSTER BUYDU:</p>
              <h2 className="font-display text-5xl leading-tight break-words text-paper [text-shadow:4px_4px_0_#111]">
                {savedPlayers[imposterIndex]}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="nb-box bg-pop-green p-4 -rotate-1">
                <p className="text-xs font-bold mb-1">GİZLİ KELİME</p>
                <p className="font-display text-xl leading-tight break-words">
                  {currentWordObj?.word}
                </p>
              </div>
              <div className="nb-box bg-pop-yellow p-4 rotate-1">
                <p className="text-xs font-bold mb-1">İPUCU</p>
                <p className="font-bold text-base leading-tight">{currentWordObj?.hint}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 mt-6">
            <button
              onClick={startNewRound}
              className="nb-btn bg-pop-pink w-full py-4 text-lg flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" strokeWidth={3} />
              Yeni Tur
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="nb-btn bg-paper w-full py-3 text-sm flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4" strokeWidth={3} />
              Oyuncuları Düzenle
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showExitConfirm}
        title="Oyundan çıkılsın mı?"
        message="Devam eden tur silinir ve kuruluma dönersin."
        confirmLabel="Evet, çık"
        onConfirm={() => {
          setShowExitConfirm(false);
          try { localStorage.removeItem(IMPOSTER_STORAGE_KEY); } catch {}
          setPhase('setup');
        }}
        onCancel={() => setShowExitConfirm(false)}
      />
    </div>
  );
}
