import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Trash2,
  Play,
  ArrowLeft,
  Eye,
  EyeOff,
  ChevronRight,
  Sparkles,
  RotateCcw,
  Users,
  ShieldAlert,
  HelpCircle,
  MessageCircle,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { IMPOSTER_WORDS } from '../data/imposterWords';

export default function ImposterGame({ onBack, savedPlayers, setSavedPlayers }) {
  // Phases: 'setup' | 'pass' | 'discussion' | 'revealed'
  const [phase, setPhase] = useState('setup');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Game round state
  const [currentWordObj, setCurrentWordObj] = useState(null);
  const [imposterIndex, setImposterIndex] = useState(null);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [isHoldingCard, setIsHoldingCard] = useState(false);
  const [hasSeenCurrentCard, setHasSeenCurrentCard] = useState(false);
  const [startingPlayerIndex, setStartingPlayerIndex] = useState(0);
  const [usedWordIndices, setUsedWordIndices] = useState([]);

  const addPlayer = (e) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;

    if (savedPlayers.length >= 10) {
      setErrorMsg('En fazla 10 oyuncu ekleyebilirsiniz.');
      return;
    }

    if (savedPlayers.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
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

    // Pick a random word not recently used
    let availableIndices = IMPOSTER_WORDS.map((_, i) => i).filter(
      (i) => !usedWordIndices.includes(i)
    );
    if (availableIndices.length === 0) {
      availableIndices = IMPOSTER_WORDS.map((_, i) => i);
      setUsedWordIndices([]);
    }

    const randomWordIdx =
      availableIndices[Math.floor(Math.random() * availableIndices.length)];
    setUsedWordIndices((prev) => [...prev, randomWordIdx]);
    setCurrentWordObj(IMPOSTER_WORDS[randomWordIdx]);

    // Pick random imposter
    const randImposter = Math.floor(Math.random() * savedPlayers.length);
    setImposterIndex(randImposter);

    // Pick random starting player for the discussion
    const randStarter = Math.floor(Math.random() * savedPlayers.length);
    setStartingPlayerIndex(randStarter);

    setCurrentTurnIndex(0);
    setIsHoldingCard(false);
    setHasSeenCurrentCard(false);
    setPhase('pass');
  };

  const handleHoldStart = (e) => {
    e.preventDefault();
    setIsHoldingCard(true);
    setHasSeenCurrentCard(true);
  };

  const handleHoldEnd = (e) => {
    if (e) e.preventDefault();
    setIsHoldingCard(false);
  };

  const handleNextPlayer = () => {
    setIsHoldingCard(false);
    setHasSeenCurrentCard(false);

    if (currentTurnIndex + 1 < savedPlayers.length) {
      setCurrentTurnIndex(currentTurnIndex + 1);
    } else {
      setPhase('discussion');
    }
  };

  const handleRevealImposter = () => {
    setPhase('revealed');
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsHoldingCard(false);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchend', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchend', handleGlobalMouseUp);
    };
  }, []);

  const currentPlayer = savedPlayers[currentTurnIndex];
  const isCurrentPlayerImposter = currentTurnIndex === imposterIndex;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col max-w-md mx-auto px-4 py-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between mb-6">
        <button
          onClick={phase === 'setup' ? onBack : () => setPhase('setup')}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors py-1.5 px-3 rounded-xl bg-slate-900/80 border border-slate-800 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          {phase === 'setup' ? 'Lobiye Dön' : 'Kuruluma Dön'}
        </button>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <span className="font-bold text-sm tracking-wide text-slate-200">
            İMPOSTER KİM?
          </span>
        </div>
      </header>

      {/* PHASE 1: SETUP */}
      {phase === 'setup' && (
        <div className="flex-1 flex flex-col">
          <div className="bg-gradient-to-br from-rose-500/15 via-purple-500/10 to-slate-900 border border-rose-500/20 rounded-2xl p-4 mb-6">
            <h1 className="text-xl font-extrabold text-white mb-1 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              Oyuncu Kurulumu
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Herkes gizli kelimeyi bilir, sadece <strong className="text-rose-400">1 İmposter</strong> kelimeyi bilmez ve sadece ufak bir ipucu görür. Telefonu sırayla dolaştırın!
            </p>
          </div>

          {/* Add Player Form */}
          <form onSubmit={addPlayer} className="flex gap-2 mb-4">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Oyuncu adı yazın..."
              maxLength={20}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-rose-500 focus:outline-none rounded-xl px-4 py-3 text-white placeholder-slate-500 font-medium"
            />
            <button
              type="submit"
              disabled={savedPlayers.length >= 10 || !newPlayerName.trim()}
              className="bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold px-4 py-3 rounded-xl transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <UserPlus className="w-5 h-5" />
              <span>Ekle</span>
            </button>
          </form>

          {errorMsg && (
            <div className="mb-4 text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </div>
          )}

          {/* Players List Header */}
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 px-1">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-slate-500" />
              Oyuncular ({savedPlayers.length} / 10)
            </span>
            <span>En az 3 kişi</span>
          </div>

          {/* Players List */}
          <div className="flex-1 overflow-y-auto space-y-2 mb-6 pr-1">
            {savedPlayers.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl">
                <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400 text-sm font-medium">
                  Henüz oyuncu eklenmedi
                </p>
                <p className="text-slate-600 text-xs mt-1">
                  Yukarıdan en az 3 arkadaşınızın ismini ekleyin.
                </p>
              </div>
            ) : (
              savedPlayers.map((player, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-slate-900/90 border border-slate-800/90 rounded-xl px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="font-semibold text-slate-100">{player}</span>
                  </div>
                  <button
                    onClick={() => removePlayer(index)}
                    className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                    aria-label="Oyuncuyu sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Start Game Button */}
          <button
            onClick={startNewRound}
            disabled={savedPlayers.length < 3}
            className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white shadow-rose-600/25 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
          >
            <Play className="w-5 h-5 fill-current" />
            {savedPlayers.length < 3
              ? `${3 - savedPlayers.length} Oyuncu Daha Ekleyin`
              : 'Oyunu Başlat'}
          </button>
        </div>
      )}

      {/* PHASE 2: PASS THE PHONE & HOLD TO FLIP CARD */}
      {phase === 'pass' && (
        <div className="flex-1 flex flex-col justify-between">
          {/* Progress indicator */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-400 mb-2">
              <span>
                Oyuncu {currentTurnIndex + 1} / {savedPlayers.length}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white">
              Telefonu <span className="text-rose-400">{currentPlayer}</span> kişisine verin
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Kimseye göstermeden aşağıdaki karta basılı tutarak rolünü gör!
            </p>
          </div>

          {/* 3D Interactive Card */}
          <div className="my-6 flex-1 flex items-center justify-center">
            <div
              onMouseDown={handleHoldStart}
              onTouchStart={handleHoldStart}
              onContextMenu={(e) => e.preventDefault()}
              className="w-full max-w-[300px] aspect-[3/4] perspective-1000 cursor-pointer select-none"
            >
              <div
                className={`relative w-full h-full duration-500 transform-style-3d transition-transform ${
                  isHoldingCard ? 'rotate-y-180' : ''
                }`}
              >
                {/* CARD FRONT (Default hidden state) */}
                <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-slate-700/80 shadow-2xl flex flex-col items-center justify-between p-6 text-center">
                  <div className="w-full flex justify-between items-center text-slate-500 text-xs font-bold">
                    <span>GİZLİ KART</span>
                    <span>#{currentTurnIndex + 1}</span>
                  </div>

                  <div className="my-auto flex flex-col items-center">
                    <div className="w-20 h-20 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-5 shadow-inner">
                      <Eye className="w-10 h-10 text-rose-400 animate-pulse" />
                    </div>
                    <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">
                      SIRADAKİ OYUNCU
                    </p>
                    <h3 className="text-3xl font-black text-white break-all">
                      {currentPlayer}
                    </h3>
                  </div>

                  <div className="w-full py-3 px-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Görmek için karta basılı tut</span>
                  </div>
                </div>

                {/* CARD BACK (Revealed while holding) */}
                <div
                  className={`absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-3xl border-2 shadow-2xl flex flex-col items-center justify-between p-6 text-center ${
                    isCurrentPlayerImposter
                      ? 'bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950 border-rose-500/60'
                      : 'bg-gradient-to-b from-emerald-950 via-slate-900 to-slate-950 border-emerald-500/60'
                  }`}
                >
                  <div className="w-full flex justify-between items-center text-xs font-bold uppercase tracking-wider">
                    <span
                      className={
                        isCurrentPlayerImposter ? 'text-rose-400' : 'text-emerald-400'
                      }
                    >
                      {isCurrentPlayerImposter ? 'GİZLİ GÖREV' : 'MASUM OYUNCU'}
                    </span>
                    <EyeOff className="w-4 h-4 text-slate-400" />
                  </div>

                  {isCurrentPlayerImposter ? (
                    <div className="my-auto flex flex-col items-center">
                      <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mb-4">
                        <ShieldAlert className="w-9 h-9 text-rose-400" />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1">
                        SENİN ROLÜN
                      </span>
                      <h3 className="text-3xl font-black text-white tracking-tight mb-5">
                        İMPOSTER!
                      </h3>

                      <div className="w-full bg-slate-950/80 border border-rose-500/30 rounded-2xl p-3.5">
                        <div className="flex items-center justify-center gap-1 text-xs font-bold text-amber-400 mb-1">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>KELİME İPUCUN</span>
                        </div>
                        <p className="text-base font-bold text-slate-100">
                          {currentWordObj?.hint}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="my-auto flex flex-col items-center">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-4">
                        <CheckCircle2 className="w-9 h-9 text-emerald-400" />
                      </div>
                      <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
                        GİZLİ KELİME
                      </span>
                      <div className="w-full bg-slate-950/80 border border-emerald-500/30 rounded-2xl py-4 px-3">
                        <h3 className="text-2xl font-black text-white">
                          {currentWordObj?.word}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400 mt-4 leading-relaxed">
                        Kelimeyi çok açık etme ki İmposter anlamasın!
                      </p>
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400 font-medium">
                    Gizlemek için parmağını çek
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Next Player Button */}
          <div>
            <button
              onClick={handleNextPlayer}
              disabled={!hasSeenCurrentCard}
              className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 disabled:bg-slate-900 disabled:border disabled:border-slate-800 disabled:text-slate-600 disabled:shadow-none"
            >
              <span>
                {!hasSeenCurrentCard
                  ? 'Önce Karta Basılı Tutup Rolünü Gör'
                  : currentTurnIndex + 1 < savedPlayers.length
                  ? 'Kartımı Gördüm, Sıradaki Oyuncuya Geç'
                  : 'Kartımı Gördüm, Oyuna Başla!'}
              </span>
              {hasSeenCurrentCard && <ChevronRight className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: DISCUSSION & TURN ORDER */}
      {phase === 'discussion' && (
        <div className="flex-1 flex flex-col justify-between">
          <div className="my-auto space-y-6">
            <div className="bg-gradient-to-b from-violet-600/20 via-slate-900 to-slate-900 border border-violet-500/30 rounded-3xl p-6 text-center shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-violet-400" />
              </div>

              <span className="inline-block text-xs font-bold uppercase tracking-widest text-violet-400 bg-violet-500/10 px-3 py-1 rounded-full mb-2">
                İLK SÖZ HAKKI
              </span>

              <h2 className="text-3xl font-black text-white mb-2">
                {savedPlayers[startingPlayerIndex]}
              </h2>

              <p className="text-sm text-slate-300 leading-relaxed">
                Oyuna <strong className="text-white">{savedPlayers[startingPlayerIndex]}</strong> başlıyor! Gizli kelimeyle alakalı <strong className="text-violet-300">tek bir kelime</strong> söyler ve sırayla devam edilir.
              </p>
            </div>

            {/* Speaking Order */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Konuşma Sırası
              </h3>
              <div className="flex flex-wrap gap-2">
                {savedPlayers.map((_, offset) => {
                  const idx = (startingPlayerIndex + offset) % savedPlayers.length;
                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border ${
                        offset === 0
                          ? 'bg-violet-500/15 border-violet-500/40 text-violet-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      <span className="text-[10px] font-bold opacity-60">
                        {offset + 1}.
                      </span>
                      <span>{savedPlayers[idx]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4">
            <button
              onClick={handleRevealImposter}
              className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white shadow-lg shadow-rose-600/25 transition-all cursor-pointer"
            >
              <Eye className="w-5 h-5" />
              <span>İmposter&apos;ı Göster</span>
            </button>
          </div>
        </div>
      )}

      {/* PHASE 4: REVEAL IMPOSTER & WORD */}
      {phase === 'revealed' && (
        <div className="flex-1 flex flex-col justify-between">
          <div className="my-auto space-y-4">
            <div className="bg-gradient-to-b from-rose-600/25 via-slate-900 to-slate-900 border-2 border-rose-500/50 rounded-3xl p-6 text-center shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-9 h-9 text-rose-400" />
              </div>

              <span className="text-xs font-bold uppercase tracking-widest text-rose-400">
                ARAMIZDAKİ İMPOSTER
              </span>
              <h2 className="text-4xl font-black text-white mt-1 mb-6">
                {savedPlayers[imposterIndex]}
              </h2>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="bg-slate-950/80 border border-emerald-500/30 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold uppercase text-emerald-400 block mb-1">
                    GİZLİ KELİME
                  </span>
                  <span className="text-base font-extrabold text-white">
                    {currentWordObj?.word}
                  </span>
                </div>

                <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold uppercase text-amber-400 block mb-1">
                    İMPOSTER İPUCU
                  </span>
                  <span className="text-sm font-bold text-slate-200">
                    {currentWordObj?.hint}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <button
              onClick={startNewRound}
              className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 transition-all cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Aynı Oyuncularla Yeni Tur</span>
            </button>

            <button
              onClick={() => setPhase('setup')}
              className="w-full py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Oyuncuları Düzenle</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
