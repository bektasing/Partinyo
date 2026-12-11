import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { firePartyConfetti } from '../utils/confetti';
import ConfirmDialog from './ConfirmDialog';
import { useBrowserGuard, FullscreenButton } from './BrowserGuard';
import { playGameSound } from '../utils/sound';
import { DEFAULT_ROLES_BY_COUNT } from '../data/vampireRoles';
import SetupPhase from './vampire/SetupPhase';
import { RevealPhase, NightHandoffPhase } from './vampire/RevealPhase';
import { NightPlayerPhase, NightNarratorPhase } from './vampire/NightPhase';
import { MorningReportPhase, HunterRevengePhase, DayPhase } from './vampire/DayPhase';
import GameOverPhase from './vampire/GameOverPhase';

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 20;
const VAMPIRE_STORAGE_KEY = 'partinyo_vampire_state';

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const checkWinner = (playerList) => {
  const alive = playerList.filter((p) => p.alive);
  const vampires = alive.filter((p) => p.role === 'vampir').length;
  const innocents = alive.length - vampires;
  if (vampires === 0) return 'koy';
  if (vampires >= innocents) return 'vampir';
  return null;
};

const loadSavedVampireState = () => {
  try {
    const raw = localStorage.getItem(VAMPIRE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function VampireGame({ onBack, savedPlayers, setSavedPlayers, appSettings }) {
  const savedInitialState = loadSavedVampireState();
  // Aşamalar: setup | reveal | night-handoff | night-player | night-narrator | morning-report | hunter-revenge | day | gameover
  const [phase, setPhase] = useState(() => savedInitialState?.phase || 'setup');
  const [setupTab, setSetupTab] = useState(() => savedInitialState?.setupTab || 'players');
  const [narratorMode, setNarratorMode] = useState(() => savedInitialState?.narratorMode || false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Özelleştirilebilir rol sayıları
  const [hasCustomRoles, setHasCustomRoles] = useState(() => Boolean(savedInitialState?.hasCustomRoles));
  const [customRoles, setCustomRoles] = useState(() => {
    if (savedInitialState?.customRoles) return savedInitialState.customRoles;
    const count = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, savedPlayers.length || 4));
    return { ...DEFAULT_ROLES_BY_COUNT[count] };
  });

  // Oyun Durumu
  const [players, setPlayers] = useState(() => savedInitialState?.players || []);
  const [revealIndex, setRevealIndex] = useState(() => savedInitialState?.revealIndex || 0);
  const [isHolding, setIsHolding] = useState(false);
  const [hasSeen, setHasSeen] = useState(() => savedInitialState?.hasSeen || false);

  // Gece Döngüsü
  const [nightNum, setNightNum] = useState(() => savedInitialState?.nightNum || 1);
  const [nightTurnIndex, setNightTurnIndex] = useState(() => savedInitialState?.nightTurnIndex || 0);
  const [isPlayerCardOpen, setIsPlayerCardOpen] = useState(
    () => savedInitialState?.isPlayerCardOpen || false
  );
  const [lookoutInspectTarget, setLookoutInspectTarget] = useState(
    () => savedInitialState?.lookoutInspectTarget ?? null
  );

  // Anlatıcılı mod adımı ve seçimler
  const [narratorStep, setNarratorStep] = useState(() => savedInitialState?.narratorStep || 0);
  const [vampireTarget, setVampireTarget] = useState(() => savedInitialState?.vampireTarget ?? null);
  const [narratorDoctorTargets, setNarratorDoctorTargets] = useState(
    () => savedInitialState?.narratorDoctorTargets || {}
  );
  const [narratorSheriffTargets, setNarratorSheriffTargets] = useState(
    () => savedInitialState?.narratorSheriffTargets || {}
  );
  const [lastProtected, setLastProtected] = useState(() => savedInitialState?.lastProtected || {});

  // Anlatıcısız modda oyuncu bazlı gece hamleleri
  const [currentPick, setCurrentPick] = useState(() => savedInitialState?.currentPick ?? null);
  const [vampireVotes, setVampireVotes] = useState(() => savedInitialState?.vampireVotes || []);
  const [doctorPicks, setDoctorPicks] = useState(() => savedInitialState?.doctorPicks || []);
  const [sheriffShots, setSheriffShots] = useState(() => savedInitialState?.sheriffShots || []);

  // Sabah Raporu & Avcı
  const [morningReport, setMorningReport] = useState(
    () => savedInitialState?.morningReport || { events: [], dead: [] }
  );
  const [pendingHunters, setPendingHunters] = useState(
    () => savedInitialState?.pendingHunters || []
  );
  const [currentHunterId, setCurrentHunterId] = useState(
    () => savedInitialState?.currentHunterId ?? null
  );
  const [hunterTarget, setHunterTarget] = useState(() => savedInitialState?.hunterTarget ?? null);
  const [afterHunterPhase, setAfterHunterPhase] = useState(
    () => savedInitialState?.afterHunterPhase || 'day'
  );

  // Gündüz
  const [voteTarget, setVoteTarget] = useState(() => savedInitialState?.voteTarget ?? null);
  const [winner, setWinner] = useState(() => savedInitialState?.winner ?? null);

  // Oyun durumunu localStorage'a debounce ile kaydet (hızlı tıklamalarda main-thread takılmasını önler)
  useEffect(() => {
    if (phase === 'setup') {
      try {
        localStorage.removeItem(VAMPIRE_STORAGE_KEY);
      } catch {}
      return undefined;
    }

    const payload = {
      phase,
      setupTab,
      narratorMode,
      hasCustomRoles,
      customRoles,
      players,
      revealIndex,
      hasSeen,
      nightNum,
      nightTurnIndex,
      isPlayerCardOpen,
      lookoutInspectTarget,
      narratorStep,
      vampireTarget,
      narratorDoctorTargets,
      narratorSheriffTargets,
      lastProtected,
      currentPick,
      vampireVotes,
      doctorPicks,
      sheriffShots,
      morningReport,
      pendingHunters,
      currentHunterId,
      hunterTarget,
      afterHunterPhase,
      voteTarget,
      winner,
    };

    const saveNow = () => {
      try {
        localStorage.setItem(VAMPIRE_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // depolama hatalarını yok say
      }
    };

    const timer = setTimeout(saveNow, 250);
    window.addEventListener('pagehide', saveNow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', saveNow);
    };
  }, [
    phase,
    setupTab,
    narratorMode,
    hasCustomRoles,
    customRoles,
    players,
    revealIndex,
    hasSeen,
    nightNum,
    nightTurnIndex,
    isPlayerCardOpen,
    lookoutInspectTarget,
    narratorStep,
    vampireTarget,
    narratorDoctorTargets,
    narratorSheriffTargets,
    lastProtected,
    currentPick,
    vampireVotes,
    doctorPicks,
    sheriffShots,
    morningReport,
    pendingHunters,
    currentHunterId,
    hunterTarget,
    afterHunterPhase,
    voteTarget,
    winner,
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

  // Parmak kalkınca kartı kapat
  useEffect(() => {
    const end = () => setIsHolding(false);
    window.addEventListener('mouseup', end);
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    return () => {
      window.removeEventListener('mouseup', end);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, []);

  const n = savedPlayers.length;
  const totalConfiguredRoles = Object.values(customRoles).reduce((a, b) => a + (b || 0), 0);

  const resetToDefaultRoles = (count = n) => {
    const validCount = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count));
    if (DEFAULT_ROLES_BY_COUNT[validCount]) {
      setCustomRoles({ ...DEFAULT_ROLES_BY_COUNT[validCount] });
      setHasCustomRoles(false);
    }
  };

  const adjustRoleCount = (roleKey, delta) => {
    const current = customRoles[roleKey] || 0;
    const nextVal = Math.max(0, current + delta);
    setHasCustomRoles(true);
    setCustomRoles((prev) => ({ ...prev, [roleKey]: nextVal }));
  };

  const autoBalanceVillagers = () => {
    const nonVillagers = Object.entries(customRoles).reduce(
      (sum, [key, count]) => (key !== 'koylu' ? sum + (count || 0) : sum),
      0
    );
    const neededVillagers = Math.max(0, n - nonVillagers);
    setHasCustomRoles(true);
    setCustomRoles((prev) => ({ ...prev, koylu: neededVillagers }));
  };

  const addPlayer = (e) => {
    e.preventDefault();
    const trimmed = newPlayerName.trim();
    if (!trimmed) return;
    if (n >= MAX_PLAYERS) {
      setErrorMsg(`En fazla ${MAX_PLAYERS} oyuncu ekleyebilirsin.`);
      return;
    }
    if (savedPlayers.some((p) => p.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr'))) {
      setErrorMsg('Bu isimde bir oyuncu zaten var.');
      return;
    }
    const updated = [...savedPlayers, trimmed];
    setSavedPlayers(updated);
    setNewPlayerName('');
    setErrorMsg('');
    if (!hasCustomRoles && DEFAULT_ROLES_BY_COUNT[updated.length]) {
      setCustomRoles({ ...DEFAULT_ROLES_BY_COUNT[updated.length] });
    }
  };

  const removePlayer = (idx) => {
    const updated = savedPlayers.filter((_, i) => i !== idx);
    setSavedPlayers(updated);
    setErrorMsg('');
    if (!hasCustomRoles && DEFAULT_ROLES_BY_COUNT[updated.length]) {
      setCustomRoles({ ...DEFAULT_ROLES_BY_COUNT[updated.length] });
    }
  };

  let setupError = null;
  if (n < MIN_PLAYERS) {
    setupError = `${MIN_PLAYERS - n} kişi daha ekle (En az ${MIN_PLAYERS})`;
  } else if (n > MAX_PLAYERS) {
    setupError = `En fazla ${MAX_PLAYERS} oyuncu olabilir`;
  } else if (totalConfiguredRoles !== n) {
    setupError = `Rollerin toplamı (${totalConfiguredRoles}), oyuncu sayısına (${n}) eşit olmalı!`;
  } else if ((customRoles.vampir || 0) === 0) {
    setupError = 'En az 1 Vampir olmalıdır!';
  } else if ((customRoles.vampir || 0) >= n - (customRoles.vampir || 0)) {
    setupError = 'Vampir sayısı köylülerden fazla veya eşit olamaz!';
  }

  const startGame = () => {
    if (setupError) return;
    const roleDeck = [];
    Object.entries(customRoles).forEach(([roleKey, count]) => {
      for (let i = 0; i < (count || 0); i++) roleDeck.push(roleKey);
    });

    const shuffled = shuffle(roleDeck);
    const initialPlayers = savedPlayers.map((name, i) => ({
      id: i,
      name,
      role: shuffled[i],
      alive: true,
      bullets: shuffled[i] === 'serif' ? 2 : 0,
    }));

    setPlayers(initialPlayers);
    setRevealIndex(0);
    setIsHolding(false);
    setHasSeen(false);
    setNightNum(1);
    setLastProtected({});
    setWinner(null);
    setPendingHunters([]);
    setPhase('reveal');
  };

  const nextReveal = () => {
    setIsHolding(false);
    setHasSeen(false);
    if (revealIndex + 1 < players.length) {
      setRevealIndex(revealIndex + 1);
    } else {
      setPhase('night-handoff');
    }
  };

  const startNight = () => {
    setVampireTarget(null);
    setNarratorDoctorTargets({});
    setNarratorSheriffTargets({});
    setLookoutInspectTarget(null);
    setCurrentPick(null);
    setVampireVotes([]);
    setDoctorPicks([]);
    setSheriffShots([]);
    setNightTurnIndex(0);
    setIsPlayerCardOpen(false);
    setNarratorStep(0);
    setPhase(narratorMode ? 'night-narrator' : 'night-player');
  };

  const alivePlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);
  const currentNightPlayer = alivePlayers[nightTurnIndex];

  const aliveVampires = alivePlayers.filter((p) => p.role === 'vampir');
  const aliveDoctors = alivePlayers.filter((p) => p.role === 'doktor');
  const aliveSeers = alivePlayers.filter((p) => p.role === 'gozcu');
  const aliveSheriffsWithBullets = alivePlayers.filter((p) => p.role === 'serif' && p.bullets > 0);

  const narratorSteps = [
    { type: 'sleep' },
    ...(aliveVampires.length > 0 ? [{ type: 'vampir' }] : []),
    ...aliveDoctors.map((doc) => ({
      type: 'doktor',
      actor: doc,
      label: aliveDoctors.length > 1 ? `Doktor (${doc.name})` : 'Doktor',
    })),
    ...aliveSeers.map((seer) => ({
      type: 'gozcu',
      actor: seer,
      label: aliveSeers.length > 1 ? `Gözcü (${seer.name})` : 'Gözcü',
    })),
    ...aliveSheriffsWithBullets.map((sh) => ({
      type: 'serif',
      actor: sh,
      label: aliveSheriffsWithBullets.length > 1 ? `Şerif (${sh.name})` : 'Şerif',
    })),
  ];

  const safeNarratorStep = Math.min(narratorStep, Math.max(0, narratorSteps.length - 1));
  const activeNarratorStep = narratorSteps[safeNarratorStep] || { type: 'sleep' };

  const resolveNight = ({ votes = [], docs = [], shots = [] }) => {
    const events = [];
    const deadList = [];
    const protectedIds = docs.map((d) => d.targetId);
    const markDead = (id, reason) => {
      if (!deadList.some((d) => d.id === id)) deadList.push({ id, reason });
    };

    let chosenVictimId = null;
    if (votes.length > 0) {
      const tally = {};
      votes.forEach((id) => {
        tally[id] = (tally[id] || 0) + 1;
      });
      const max = Math.max(...Object.values(tally));
      const top = Object.keys(tally)
        .filter((id) => tally[id] === max)
        .map(Number);
      chosenVictimId = top[Math.floor(Math.random() * top.length)];
    }

    if (chosenVictimId !== null) {
      const victim = players[chosenVictimId];
      if (protectedIds.includes(chosenVictimId)) {
        events.push({
          type: 'saved',
          title: 'Vampir Saldırısı Engellendi!',
          text: `Vampirler bu gece ${victim.name} kişisine saldırdı... Ancak Doktor tam zamanında yetişip onu kurtardı! Kimse ölmedi.`,
        });
      } else {
        markDead(victim.id, 'vampir');
        events.push({
          type: 'kill',
          title: 'Vampirler Kurban Aldı!',
          text: `Vampirler bu gece ${victim.name} kişisini öldürdü!`,
        });
      }
    } else {
      events.push({
        type: 'info',
        title: 'Sakin Bir Gece',
        text: 'Vampirler bu gece kimseye saldırmadı.',
      });
    }

    shots.forEach(({ sheriffId, targetId }) => {
      const target = players[targetId];
      const sheriff = players[sheriffId];
      if (!target || !sheriff) return;

      if (protectedIds.includes(targetId)) {
        events.push({
          type: 'info',
          title: 'Şerif Ateş Etti Ama...',
          text: `Şerif bu gece ${target.name} kişisini vurdu, ancak Doktor onu koruduğu için kurşun işlemedi!`,
        });
      } else if (target.role === 'vampir') {
        markDead(targetId, 'serif');
        events.push({
          type: 'vampKill',
          title: 'Şerif Tam İsabet Vurdu!',
          text: `Şerif bu gece ${target.name} kişisini vurdu. Vurulan kişi bir VAMPİRDİ! 🧛`,
        });
      } else {
        markDead(targetId, 'serif');
        markDead(sheriffId, 'suicide');
        events.push({
          type: 'suicide',
          title: 'Şerifin Trajik Hatası!',
          text: `Şerif bu gece ${target.name} kişisini vurdu. Fakat ${target.name} masumdu! Şerif (${sheriff.name}) bu vicdan azabına dayanamadı ve sabaha karşı intihar etti! 💀`,
        });
      }
    });

    const shooterIds = shots.map((x) => x.sheriffId);
    const deadIds = deadList.map((d) => d.id);
    const updatedPlayers = players.map((p) => {
      let next = p;
      if (shooterIds.includes(p.id)) next = { ...next, bullets: Math.max(0, next.bullets - 1) };
      if (deadIds.includes(p.id)) next = { ...next, alive: false };
      return next;
    });

    const newLast = {};
    docs.forEach((d) => {
      newLast[d.doctorId] = d.targetId;
    });

    setPlayers(updatedPlayers);
    setLastProtected(newLast);
    setMorningReport({ events, dead: deadList });
    setPendingHunters(
      deadList
        .map((d) => updatedPlayers[d.id])
        .filter((p) => p.role === 'avci')
        .map((p) => p.id)
    );
    setPhase('morning-report');
  };

  const advanceNightPlayer = () => {
    const p = alivePlayers[nightTurnIndex];
    let votes = vampireVotes;
    let docs = doctorPicks;
    let shots = sheriffShots;

    if (p.role === 'vampir' && currentPick !== null) {
      votes = [...votes, { voterId: p.id, targetId: currentPick }];
      setVampireVotes(votes);
    }
    if (p.role === 'doktor' && currentPick !== null) {
      docs = [...docs, { doctorId: p.id, targetId: currentPick }];
      setDoctorPicks(docs);
    }
    if (p.role === 'serif' && currentPick !== null && p.bullets > 0) {
      shots = [...shots, { sheriffId: p.id, targetId: currentPick }];
      setSheriffShots(shots);
    }

    setCurrentPick(null);
    setIsPlayerCardOpen(false);
    setLookoutInspectTarget(null);

    if (nightTurnIndex + 1 < alivePlayers.length) {
      setNightTurnIndex(nightTurnIndex + 1);
    } else {
      resolveNight({ votes: votes.map((v) => v.targetId), docs, shots });
    }
  };

  const resolveNarratorNight = () => {
    const docs = aliveDoctors
      .map((doc) => ({ doctorId: doc.id, targetId: narratorDoctorTargets[doc.id] }))
      .filter((d) => d.targetId !== undefined && d.targetId !== null);
    const shots = aliveSheriffsWithBullets
      .map((sh) => ({ sheriffId: sh.id, targetId: narratorSheriffTargets[sh.id] }))
      .filter((s) => s.targetId !== undefined && s.targetId !== null);

    resolveNight({
      votes: vampireTarget !== null ? [vampireTarget] : [],
      docs,
      shots,
    });
  };

  const endGame = (w) => {
    setWinner(w);
    setPhase('gameover');
    playGameSound('win', appSettings?.soundEnabled !== false);
    firePartyConfetti({
      particleCount: 60,
      spread: 75,
      origin: { y: 0.55 },
      colors: ['#FFD23F', '#FF6B9D', '#4D96FF', '#4ADE80', '#111111'],
      shapes: ['square'],
    });
  };

  const hasAliveHunterTargets = (playerList, hunterId) =>
    playerList.some((p) => p.alive && p.id !== hunterId);

  const finishMorningReport = () => {
    const validHunterIdx = pendingHunters.findIndex((hId) => hasAliveHunterTargets(players, hId));
    if (validHunterIdx !== -1) {
      setCurrentHunterId(pendingHunters[validHunterIdx]);
      setPendingHunters(pendingHunters.slice(validHunterIdx + 1));
      setHunterTarget(null);
      setAfterHunterPhase('day');
      setPhase('hunter-revenge');
      return;
    }
    if (pendingHunters.length > 0) setPendingHunters([]);

    const w = checkWinner(players);
    if (w) {
      endGame(w);
      return;
    }

    setVoteTarget(null);
    setPhase('day');
  };

  const confirmHunterShot = () => {
    if (hunterTarget === null) return;
    const targetPlayer = players[hunterTarget];
    const updated = players.map((p) => (p.id === hunterTarget ? { ...p, alive: false } : p));
    setPlayers(updated);

    const queue = [...pendingHunters, ...(targetPlayer.role === 'avci' ? [targetPlayer.id] : [])];
    const validNextIdx = queue.findIndex((hId) => hasAliveHunterTargets(updated, hId));
    if (validNextIdx !== -1) {
      setCurrentHunterId(queue[validNextIdx]);
      setPendingHunters(queue.slice(validNextIdx + 1));
      setHunterTarget(null);
      return;
    }
    if (pendingHunters.length > 0) setPendingHunters([]);

    const w = checkWinner(updated);
    if (w) {
      endGame(w);
      return;
    }

    if (afterHunterPhase === 'day') {
      setVoteTarget(null);
      setPhase('day');
    } else {
      setNightNum((prev) => prev + 1);
      startNight();
    }
  };

  const confirmVote = () => {
    if (voteTarget === null) return;
    if (voteTarget === 'none') {
      setNightNum((prev) => prev + 1);
      startNight();
      return;
    }

    const victim = players[voteTarget];
    const updated = players.map((p) => (p.id === voteTarget ? { ...p, alive: false } : p));
    setPlayers(updated);

    if (victim.role === 'saklaban') {
      endGame('saklaban');
      return;
    }

    if (victim.role === 'avci' && hasAliveHunterTargets(updated, victim.id)) {
      setCurrentHunterId(victim.id);
      setHunterTarget(null);
      setAfterHunterPhase('night');
      setPhase('hunter-revenge');
      return;
    }

    const w = checkWinner(updated);
    if (w) {
      endGame(w);
      return;
    }

    setNightNum((prev) => prev + 1);
    startNight();
  };

  const handleBack = () => {
    if (phase === 'setup') return onBack();
    if (phase === 'gameover') {
      try {
        localStorage.removeItem(VAMPIRE_STORAGE_KEY);
      } catch {}
      setPhase('setup');
      return undefined;
    }
    setShowExitConfirm(true);
    return undefined;
  };

  useBrowserGuard(handleBack);

  const gridColsClass = alivePlayers.length > 8 ? 'grid-cols-3 gap-1.5' : 'grid-cols-2 gap-2';

  return (
    <div className="h-dvh max-h-dvh w-full max-w-lg mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col overflow-hidden">
      {/* Üst Bar */}
      <header className="shrink-0 flex items-center justify-between mb-3">
        <button
          onClick={handleBack}
          className="nb-btn bg-paper px-3 py-2 text-xs flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={3} />
          {phase === 'setup' ? 'Lobi' : 'Kurulum'}
        </button>
        <div className="flex items-center gap-2">
          <FullscreenButton />
          <div className="bg-pop-red text-paper nb-border nb-shadow-sm rounded-lg px-3 py-1.5 font-display text-xs sm:text-sm rotate-1 flex items-center gap-1.5">
            <span>🧛</span> VAMPİR KÖYLÜ
          </div>
        </div>
      </header>

      {phase === 'setup' && (
        <SetupPhase
          setupTab={setupTab}
          setSetupTab={setSetupTab}
          newPlayerName={newPlayerName}
          setNewPlayerName={setNewPlayerName}
          addPlayer={addPlayer}
          removePlayer={removePlayer}
          savedPlayers={savedPlayers}
          errorMsg={errorMsg}
          narratorMode={narratorMode}
          setNarratorMode={setNarratorMode}
          customRoles={customRoles}
          totalConfiguredRoles={totalConfiguredRoles}
          resetToDefaultRoles={resetToDefaultRoles}
          autoBalanceVillagers={autoBalanceVillagers}
          adjustRoleCount={adjustRoleCount}
          setupError={setupError}
          startGame={startGame}
          minPlayers={MIN_PLAYERS}
          maxPlayers={MAX_PLAYERS}
        />
      )}

      {phase === 'reveal' && (
        <RevealPhase
          players={players}
          revealIndex={revealIndex}
          isHolding={isHolding}
          setIsHolding={setIsHolding}
          hasSeen={hasSeen}
          setHasSeen={setHasSeen}
          nextReveal={nextReveal}
          soundEnabled={appSettings?.soundEnabled !== false}
        />
      )}

      {phase === 'night-handoff' && (
        <NightHandoffPhase narratorMode={narratorMode} startNight={startNight} />
      )}

      {phase === 'night-player' && (
        <NightPlayerPhase
          nightNum={nightNum}
          nightTurnIndex={nightTurnIndex}
          alivePlayers={alivePlayers}
          players={players}
          currentNightPlayer={currentNightPlayer}
          isPlayerCardOpen={isPlayerCardOpen}
          setIsPlayerCardOpen={setIsPlayerCardOpen}
          currentPick={currentPick}
          setCurrentPick={setCurrentPick}
          vampireVotes={vampireVotes}
          lastProtected={lastProtected}
          lookoutInspectTarget={lookoutInspectTarget}
          setLookoutInspectTarget={setLookoutInspectTarget}
          advanceNightPlayer={advanceNightPlayer}
          gridColsClass={gridColsClass}
        />
      )}

      {phase === 'night-narrator' && (
        <NightNarratorPhase
          nightNum={nightNum}
          narratorSteps={narratorSteps}
          safeNarratorStep={safeNarratorStep}
          activeNarratorStep={activeNarratorStep}
          setNarratorStep={setNarratorStep}
          alivePlayers={alivePlayers}
          players={players}
          vampireTarget={vampireTarget}
          setVampireTarget={setVampireTarget}
          narratorDoctorTargets={narratorDoctorTargets}
          setNarratorDoctorTargets={setNarratorDoctorTargets}
          narratorSheriffTargets={narratorSheriffTargets}
          setNarratorSheriffTargets={setNarratorSheriffTargets}
          lastProtected={lastProtected}
          lookoutInspectTarget={lookoutInspectTarget}
          setLookoutInspectTarget={setLookoutInspectTarget}
          resolveNarratorNight={resolveNarratorNight}
          gridColsClass={gridColsClass}
        />
      )}

      {phase === 'morning-report' && (
        <MorningReportPhase
          morningReport={morningReport}
          pendingHunters={pendingHunters}
          finishMorningReport={finishMorningReport}
        />
      )}

      {phase === 'hunter-revenge' && (
        <HunterRevengePhase
          players={players}
          alivePlayers={alivePlayers}
          currentHunterId={currentHunterId}
          hunterTarget={hunterTarget}
          setHunterTarget={setHunterTarget}
          confirmHunterShot={confirmHunterShot}
          onNoTargetsContinue={() => {
            const w = checkWinner(players);
            if (w) endGame(w);
            else setPhase(afterHunterPhase === 'day' ? 'day' : 'setup');
          }}
          gridColsClass={gridColsClass}
        />
      )}

      {phase === 'day' && (
        <DayPhase
          nightNum={nightNum}
          alivePlayers={alivePlayers}
          deadPlayers={deadPlayers}
          players={players}
          voteTarget={voteTarget}
          setVoteTarget={setVoteTarget}
          confirmVote={confirmVote}
          gridColsClass={gridColsClass}
        />
      )}

      {phase === 'gameover' && (
        <GameOverPhase
          winner={winner}
          players={players}
          startGame={startGame}
          onBackToSetup={() => setPhase('setup')}
        />
      )}

      <ConfirmDialog
        open={showExitConfirm}
        title="Oyundan çıkılsın mı?"
        message="Devam eden oyun silinir ve kuruluma dönersin."
        confirmLabel="Evet, çık"
        onConfirm={() => {
          setShowExitConfirm(false);
          try {
            localStorage.removeItem(VAMPIRE_STORAGE_KEY);
          } catch {}
          setPhase('setup');
        }}
        onCancel={() => setShowExitConfirm(false)}
      />
    </div>
  );
}
