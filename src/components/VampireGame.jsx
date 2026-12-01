import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  X,
  Users,
  BookOpen,
  Play,
  Moon,
  Sun,
  RotateCcw,
  Fingerprint,
  Drama,
  Check,
  Shield,
  Eye,
  Crosshair,
  Volume2,
  Skull,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import ConfirmDialog from './ConfirmDialog';
import ConfirmButton from './ConfirmButton';
import { useBrowserGuard, FullscreenButton } from './BrowserGuard';
import { playGameSound } from '../utils/sound';
import {
  ROLES,
  ROLE_ORDER,
  DEFAULT_ROLES_BY_COUNT,
  RULE_CATEGORIES,
  TEAM_LABELS,
} from '../data/vampireRoles';

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 20;

const PLAYER_COLORS = [
  'bg-pop-yellow',
  'bg-pop-blue',
  'bg-pop-green',
  'bg-pop-orange',
  'bg-pop-purple',
  'bg-pop-pink',
];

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

const VAMPIRE_STORAGE_KEY = 'oyun_gecesi_vampire_state';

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
  const [setupTab, setSetupTab] = useState(() => savedInitialState?.setupTab || 'players'); // players | roles | rules
  const [narratorMode, setNarratorMode] = useState(() => savedInitialState?.narratorMode || false); // default: false (anlatıcısız / elden ele)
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
  const [players, setPlayers] = useState(() => savedInitialState?.players || []); // { id, name, role, alive, bullets }
  const [revealIndex, setRevealIndex] = useState(() => savedInitialState?.revealIndex || 0);
  const [isHolding, setIsHolding] = useState(false);
  const [hasSeen, setHasSeen] = useState(() => savedInitialState?.hasSeen || false);

  // Gece Döngüsü
  const [nightNum, setNightNum] = useState(() => savedInitialState?.nightNum || 1);
  const [nightTurnIndex, setNightTurnIndex] = useState(() => savedInitialState?.nightTurnIndex || 0); // elden ele gezerkenki canlı oyuncu sırası
  const [isPlayerCardOpen, setIsPlayerCardOpen] = useState(() => savedInitialState?.isPlayerCardOpen || false);
  const [lookoutInspectTarget, setLookoutInspectTarget] = useState(() => savedInitialState?.lookoutInspectTarget ?? null);

  // Anlatıcılı mod için adım ve seçimler
  const [narratorStep, setNarratorStep] = useState(() => savedInitialState?.narratorStep || 0);
  const [vampireTarget, setVampireTarget] = useState(() => savedInitialState?.vampireTarget ?? null);
  const [narratorDoctorTargets, setNarratorDoctorTargets] = useState(
    () => savedInitialState?.narratorDoctorTargets || {}
  ); // { [doctorId]: targetId }
  const [narratorSheriffTargets, setNarratorSheriffTargets] = useState(
    () => savedInitialState?.narratorSheriffTargets || {}
  ); // { [sheriffId]: targetId | null }
  const [lastProtected, setLastProtected] = useState(() => savedInitialState?.lastProtected || {}); // { doktorId: hedefId }

  // Anlatıcısız modda oyuncu bazlı gece hamleleri
  const [currentPick, setCurrentPick] = useState(() => savedInitialState?.currentPick ?? null);
  const [vampireVotes, setVampireVotes] = useState(() => savedInitialState?.vampireVotes || []); // { voterId, targetId }
  const [doctorPicks, setDoctorPicks] = useState(() => savedInitialState?.doctorPicks || []); // { doctorId, targetId }
  const [sheriffShots, setSheriffShots] = useState(() => savedInitialState?.sheriffShots || []); // { sheriffId, targetId }

  // Sabah Raporu & Avcı
  const [morningReport, setMorningReport] = useState(() => savedInitialState?.morningReport || { events: [], dead: [] });
  const [pendingHunters, setPendingHunters] = useState(() => savedInitialState?.pendingHunters || []); // [hunterId]
  const [currentHunterId, setCurrentHunterId] = useState(() => savedInitialState?.currentHunterId ?? null);
  const [hunterTarget, setHunterTarget] = useState(() => savedInitialState?.hunterTarget ?? null);
  const [afterHunterPhase, setAfterHunterPhase] = useState(() => savedInitialState?.afterHunterPhase || 'day');

  // Gündüz
  const [voteTarget, setVoteTarget] = useState(() => savedInitialState?.voteTarget ?? null);
  const [winner, setWinner] = useState(() => savedInitialState?.winner ?? null);

  // Oyun durumunu localStorage'a kaydet (yenilemede kaybolmasın)
  useEffect(() => {
    try {
      if (phase === 'setup') {
        localStorage.removeItem(VAMPIRE_STORAGE_KEY);
      } else {
        localStorage.setItem(
          VAMPIRE_STORAGE_KEY,
          JSON.stringify({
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
          })
        );
      }
    } catch {
      // depolama hatalarını yok say
    }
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

  const n = savedPlayers.length;

  // Oyuncu sayısı değiştikçe varsayılan rolleri güncelle (eğer oyuncu kurcalamadıysa)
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
    setCustomRoles((prev) => ({
      ...prev,
      [roleKey]: nextVal,
    }));
  };

  const autoBalanceVillagers = () => {
    const nonVillagers = Object.entries(customRoles).reduce(
      (sum, [key, count]) => (key !== 'koylu' ? sum + (count || 0) : sum),
      0
    );
    const neededVillagers = Math.max(0, n - nonVillagers);
    setHasCustomRoles(true);
    setCustomRoles((prev) => ({
      ...prev,
      koylu: neededVillagers,
    }));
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

  /* ----- Oyunu Başlat ----- */
  const startGame = () => {
    if (setupError) return;

    // Rolleri listele ve karıştır
    const roleDeck = [];
    Object.entries(customRoles).forEach(([roleKey, count]) => {
      for (let i = 0; i < (count || 0); i++) {
        roleDeck.push(roleKey);
      }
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

  /* ----- Rol Gösterme Sırası ----- */
  const nextReveal = () => {
    setIsHolding(false);
    setHasSeen(false);
    if (revealIndex + 1 < players.length) {
      setRevealIndex(revealIndex + 1);
    } else {
      // Herkes gördü, geceye geçiş
      setPhase('night-handoff');
    }
  };

  /* ----- Geceyi Başlat ----- */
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

    if (narratorMode) {
      setPhase('night-narrator');
    } else {
      setPhase('night-player');
    }
  };

  // Yaşayan oyuncular
  const alivePlayers = players.filter((p) => p.alive);
  const currentNightPlayer = alivePlayers[nightTurnIndex];

  // Anlatıcılı mod için yalnızca yaşayan ve aktif aksiyonu olan rollerden oluşan dinamik gece adımları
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

  /* ----- Elden Ele Gece Hamlesi Onayla & Sıradakine Geç ----- */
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
      // Telefon son oyuncudan çıktı -> oylar sayılır, gece çözülür
      resolveNight({ votes: votes.map((v) => v.targetId), docs, shots });
    }
  };

  /* ----- Anlatıcılı mod: tek seferde gece çözümü ----- */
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

  /* ----- Gece Sonuçlarını Hesapla ve Sabah Raporu Oluştur ----- */
  const resolveNight = ({ votes = [], docs = [], shots = [] }) => {
    const events = [];
    const deadList = [];
    const protectedIds = docs.map((d) => d.targetId);
    const markDead = (id, reason) => {
      if (!deadList.some((d) => d.id === id)) deadList.push({ id, reason });
    };

    // 1. Vampir oyları havuzda toplanır, en çok oyu alan kurban olur
    let vampireTarget = null;
    if (votes.length > 0) {
      const tally = {};
      votes.forEach((id) => {
        tally[id] = (tally[id] || 0) + 1;
      });
      const max = Math.max(...Object.values(tally));
      const top = Object.keys(tally)
        .filter((id) => tally[id] === max)
        .map(Number);
      vampireTarget = top[Math.floor(Math.random() * top.length)];

    }

    if (vampireTarget !== null) {
      const victim = players[vampireTarget];
      if (protectedIds.includes(vampireTarget)) {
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

    // 2. Şerif atışları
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

    // Şeriflerin mermisini düş, ölenleri işaretle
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

    // Ölenler arasındaki avcılar son hamlelerini yapacak
    setPendingHunters(
      deadList.map((d) => updatedPlayers[d.id]).filter((p) => p.role === 'avci').map((p) => p.id)
    );

    setPhase('morning-report');
  };

  const hasAliveHunterTargets = (playerList, hunterId) =>
    playerList.some((p) => p.alive && p.id !== hunterId);

  /* ----- Sabah Raporundan Sonra İlerle ----- */
  const finishMorningReport = () => {
    // Eğer intikam alması gereken avcı ve vurabileceği yaşayan hedef varsa önce ona git
    const validHunterIdx = pendingHunters.findIndex((hId) => hasAliveHunterTargets(players, hId));
    if (validHunterIdx !== -1) {
      const nextHunter = pendingHunters[validHunterIdx];
      setCurrentHunterId(nextHunter);
      setPendingHunters(pendingHunters.slice(validHunterIdx + 1));
      setHunterTarget(null);
      setAfterHunterPhase('day');
      setPhase('hunter-revenge');
      return;
    }
    if (pendingHunters.length > 0) {
      setPendingHunters([]);
    }

    // Kazanan kontrolü
    const w = checkWinner(players);
    if (w) {
      endGame(w);
      return;
    }

    setVoteTarget(null);
    setPhase('day');
  };

  /* ----- Avcı İntikamı Onayla ----- */
  const confirmHunterShot = () => {
    if (hunterTarget === null) return;
    const targetPlayer = players[hunterTarget];
    const updated = players.map((p) => (p.id === hunterTarget ? { ...p, alive: false } : p));
    setPlayers(updated);

    // Vurulan da avcıysa sıraya eklenir, bekleyen başka avcılar varsa ve yaşayan hedef kaldıysa sırayla vurur
    const queue = [...pendingHunters, ...(targetPlayer.role === 'avci' ? [targetPlayer.id] : [])];
    const validNextIdx = queue.findIndex((hId) => hasAliveHunterTargets(updated, hId));
    if (validNextIdx !== -1) {
      setCurrentHunterId(queue[validNextIdx]);
      setPendingHunters(queue.slice(validNextIdx + 1));
      setHunterTarget(null);
      return;
    }
    if (pendingHunters.length > 0) {
      setPendingHunters([]);
    }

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

  /* ----- Gündüz Oylaması ----- */
  const confirmVote = () => {
    if (voteTarget === null) return;

    if (voteTarget === 'none') {
      // Kimse asılmadı -> Geceye geç
      setNightNum((prev) => prev + 1);
      startNight();
      return;
    }

    const victim = players[voteTarget];
    const updated = players.map((p) => (p.id === voteTarget ? { ...p, alive: false } : p));
    setPlayers(updated);

    // Deli asıldıysa direkt kazanır
    if (victim.role === 'saklaban') {
      endGame('saklaban');
      return;
    }

    // Asılan kişi Avcı ise ve vurabileceği yaşayan hedef varsa intikam hakkı doğar
    if (victim.role === 'avci' && hasAliveHunterTargets(updated, victim.id)) {
      setCurrentHunterId(victim.id);
      setHunterTarget(null);
      setAfterHunterPhase('night');
      setPhase('hunter-revenge');
      return;
    }

    // Kazanan kontrolü
    const w = checkWinner(updated);
    if (w) {
      endGame(w);
      return;
    }

    // Geceye devam
    setNightNum((prev) => prev + 1);
    startNight();
  };

  /* ----- Oyun Bitti ----- */
  const endGame = (w) => {
    setWinner(w);
    setPhase('gameover');
    playGameSound('win', appSettings?.soundEnabled !== false);
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.55 },
      colors: ['#FFD23F', '#FF6B9D', '#4D96FF', '#4ADE80', '#111111'],
      shapes: ['square'],
    });
  };

  const handleBack = () => {
    if (phase === 'setup') return onBack();
    if (phase === 'gameover') {
      try { localStorage.removeItem(VAMPIRE_STORAGE_KEY); } catch {}
      setPhase('setup');
      return undefined;
    }
    setShowExitConfirm(true);
    return undefined;
  };

  // Sayfa kaydırmasını kilitle ve tarayıcı geri tuşunu yakala
  useBrowserGuard(handleBack);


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

  const deadPlayers = players.filter((p) => !p.alive);

  const gridColsClass = alivePlayers.length > 8 ? 'grid-cols-3 gap-1.5' : 'grid-cols-2 gap-2';

  return (
    <div className="h-dvh max-h-dvh w-full max-w-md mx-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col overflow-hidden">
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

      {/* ========================================================= */}
      {/* 1. KURULUM FAZI */}
      {/* ========================================================= */}
      {phase === 'setup' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Sekmeler */}
          <div className="shrink-0 grid grid-cols-3 gap-2 mb-3">
            {[
              { id: 'players', label: 'Oyuncular', icon: Users },
              { id: 'roles', label: 'Roller', icon: Drama },
              { id: 'rules', label: 'Kurallar', icon: BookOpen },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = setupTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSetupTab(tab.id)}
                  className={`nb-border rounded-xl py-2.5 font-display text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? 'bg-pop-yellow translate-x-[2px] translate-y-[2px]'
                      : 'bg-paper nb-shadow-sm hover:bg-pop-yellow/40'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={3} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* OYUNCULAR SEKMESİ */}
          {setupTab === 'players' && (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <form onSubmit={addPlayer} className="flex gap-2.5 mb-3">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Oyuncu adı yazın..."
                  maxLength={18}
                  className="flex-1 min-w-0 bg-paper nb-border nb-shadow-sm rounded-xl px-4 py-3 text-base font-bold placeholder:text-ink/40 focus:outline-none focus:bg-pop-yellow/20"
                />
                <button
                  type="submit"
                  disabled={n >= MAX_PLAYERS || !newPlayerName.trim()}
                  className="nb-btn bg-pop-green px-4 flex items-center justify-center shrink-0"
                >
                  <Plus className="w-6 h-6" strokeWidth={3.5} />
                </button>
              </form>

              {errorMsg && (
                <div className="mb-3 bg-pop-red text-paper nb-border rounded-lg px-3 py-2 text-xs font-bold animate-nb-pop">
                  ⚠ {errorMsg}
                </div>
              )}

              {/* Mod Seçimi (Anlatıcısız / Anlatıcılı) */}
              <div className="nb-box bg-pop-blue/20 p-3 mb-4 flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xs">OYUN MODU</p>
                  <p className="text-[11px] font-semibold text-ink/70">
                    {narratorMode
                      ? 'Moderatörlü (Bir kişi oyunu yönetir)'
                      : 'Elden Ele (Kimse dışarıda kalmaz)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNarratorMode(!narratorMode)}
                  className={`nb-border px-3 py-1.5 rounded-xl font-display text-xs cursor-pointer transition-all ${
                    narratorMode
                      ? 'bg-pop-purple text-paper nb-shadow-sm'
                      : 'bg-pop-green text-ink nb-shadow-sm'
                  }`}
                >
                  {narratorMode ? 'Anlatıcılı 📢' : 'Anlatıcısız 📱'}
                </button>
              </div>

              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-xs flex items-center gap-1.5">
                  <Users className="w-4 h-4" strokeWidth={3} />
                  KÖY HALKI ({n}/{MAX_PLAYERS})
                </span>
                <span className="text-[11px] font-bold text-ink/60">En az 4 kişi</span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar mb-3">
                {n === 0 ? (
                  <div className="border-3 border-dashed border-ink rounded-2xl py-10 text-center bg-paper/60">
                    <div className="text-4xl mb-2">🏘️</div>
                    <p className="font-bold">Henüz oyuncu eklenmedi</p>
                    <p className="text-xs font-medium text-ink/60">En az 4 arkadaşını ekle</p>
                  </div>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {savedPlayers.map((player, index) => (
                      <li
                        key={player}
                        className={`animate-nb-pop flex items-center gap-2 ${
                          PLAYER_COLORS[index % PLAYER_COLORS.length]
                        } nb-border nb-shadow-sm rounded-xl pl-2.5 pr-1 py-1`}
                      >
                        <span className="w-5 h-5 bg-ink text-paper rounded text-[11px] font-bold flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="font-bold text-sm max-w-[8.5rem] truncate">{player}</span>
                        <button
                          onClick={() => removePlayer(index)}
                          className="w-6 h-6 rounded hover:bg-ink hover:text-paper flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={3} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* ROLLER SEKMESİ */}
          {setupTab === 'roles' && (
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar mb-3 space-y-2 pr-0.5">
              <div className="flex items-center justify-between bg-paper nb-border rounded-xl p-3">
                <div>
                  <p className="font-display text-sm">ROL DAĞILIMI</p>
                  <p className="text-xs font-bold text-ink/70">
                    Toplam: {totalConfiguredRoles} / {n} Oyuncu
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resetToDefaultRoles(n)}
                    className="nb-border bg-pop-yellow px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-pop-yellow/70 cursor-pointer"
                  >
                    Varsayılan
                  </button>
                  <button
                    type="button"
                    onClick={autoBalanceVillagers}
                    className="nb-border bg-pop-green px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-pop-green/70 cursor-pointer"
                  >
                    Köylüyü Dengele
                  </button>
                </div>
              </div>

              {ROLE_ORDER.map((roleKey) => {
                const r = ROLES[roleKey];
                const count = customRoles[roleKey] || 0;
                return (
                  <div
                    key={roleKey}
                    className={`nb-box ${r.color} p-2.5 flex items-center justify-between gap-2.5`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-3xl shrink-0">{r.emoji}</span>
                      <div className="min-w-0">
                        <h4 className="font-display text-sm leading-tight flex items-center gap-1.5">
                          <span>{r.name}</span>
                        </h4>
                        <p className="text-[11px] font-semibold leading-tight text-ink/80 truncate">
                          {r.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 bg-paper nb-border rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() => adjustRoleCount(roleKey, -1)}
                        disabled={count <= 0}
                        className="w-7 h-7 bg-ink text-paper rounded-lg flex items-center justify-center font-bold text-base disabled:opacity-30 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" strokeWidth={3} />
                      </button>
                      <span className="font-display text-lg w-5 text-center">{count}</span>
                      <button
                        type="button"
                        onClick={() => adjustRoleCount(roleKey, 1)}
                        className="w-7 h-7 bg-ink text-paper rounded-lg flex items-center justify-center font-bold text-base cursor-pointer"
                      >
                        <Plus className="w-4 h-4" strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* KURALLAR SEKMESİ */}
          {setupTab === 'rules' && (
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar mb-3 space-y-4 pr-0.5">
              {RULE_CATEGORIES.map((cat) => (
                <section key={cat.id} className="space-y-2.5">
                  <h3
                    className={`${cat.color} nb-border nb-shadow-sm rounded-lg px-3 py-1.5 font-display text-sm inline-flex items-center gap-2`}
                  >
                    <span>{cat.emoji}</span>
                    {cat.title}
                  </h3>

                  {cat.roles
                    ? ROLE_ORDER.map((roleKey) => {
                        const r = ROLES[roleKey];
                        return (
                          <div key={roleKey} className="bg-paper nb-border rounded-xl p-3 flex gap-3">
                            <div
                              className={`${r.color} nb-border rounded-lg w-11 h-11 shrink-0 flex items-center justify-center text-2xl`}
                            >
                              {r.emoji}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-display text-sm">{r.name}</h4>
                                <span className="text-[10px] font-bold bg-ink text-paper rounded px-1.5 py-0.5">
                                  {TEAM_LABELS[r.team]}
                                </span>
                              </div>
                              <p className="text-xs font-semibold leading-snug mt-1 text-ink/85">
                                {r.detail}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    : cat.items.map((item) => (
                        <div key={item.title} className="bg-paper nb-border rounded-xl p-3">
                          <h4 className="font-display text-sm">{item.title}</h4>
                          <p className="text-xs font-semibold leading-snug mt-1 text-ink/85">
                            {item.text}
                          </p>
                        </div>
                      ))}
                </section>
              ))}
            </div>
          )}

          {/* Hata Uyarısı */}
          {setupError && (
            <div className="mb-3 bg-pop-red text-paper nb-border rounded-xl px-3.5 py-2 text-xs font-bold animate-nb-pop">
              ⚠ {setupError}
            </div>
          )}

          {/* Başlat Butonu */}
          <ConfirmButton
            onConfirm={startGame}
            disabled={!!setupError}
            confirmText="Roller ayarlandı mı? Tekrar dokun"
            className="shrink-0 nb-btn bg-pop-pink w-full py-3.5 text-base mb-1 flex items-center justify-center gap-2"
          >
            {n < MIN_PLAYERS ? (
              `${MIN_PLAYERS - n} Kişi Daha Ekle`
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" strokeWidth={3} />
                Oyunu Başlat ({n} Oyuncu)
              </>
            )}
          </ConfirmButton>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ROL DAĞITIMI (PASS-AND-PLAY KARTLAR) */}
      {/* ========================================================= */}
      {phase === 'reveal' && players[revealIndex] && (() => {
        const p = players[revealIndex];
        const r = ROLES[p.role];
        const otherVampires = players.filter((x) => x.role === 'vampir' && x.id !== p.id);

        return (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            {/* İlerleme */}
            <div className="shrink-0">
              <div className="flex gap-1 mb-4">
                {players.map((_, i) => (
                  <div
                    key={i}
                    className={`h-2.5 flex-1 nb-border rounded-full ${
                      i < revealIndex
                        ? 'bg-ink'
                        : i === revealIndex
                        ? 'bg-pop-yellow'
                        : 'bg-paper'
                    }`}
                  />
                ))}
              </div>

              <div className="text-center">
                <p className="text-xs font-bold text-ink/60">
                  OYUNCU {revealIndex + 1} / {players.length}
                </p>
                <h2 className="font-display text-2xl leading-tight mt-0.5">
                  Telefonu{' '}
                  <span className="bg-pop-yellow nb-border px-2 rounded-md inline-block -rotate-1">
                    {p.name}
                  </span>
                  {' '}kişisine ver
                </h2>
              </div>
            </div>

            {/* Kart */}
            <div className="flex-1 min-h-0 py-2 flex items-center justify-center">
              <div
                key={revealIndex}
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (!isHolding) playGameSound('flip', appSettings?.soundEnabled !== false);
                  setIsHolding(true);
                  setHasSeen(true);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  if (!isHolding) playGameSound('flip', appSettings?.soundEnabled !== false);
                  setIsHolding(true);
                  setHasSeen(true);
                }}
                onContextMenu={(e) => e.preventDefault()}
                className="animate-nb-pop h-full max-h-[320px] aspect-[3/4] max-w-[260px] w-auto perspective-1000 cursor-pointer select-none touch-none"
              >
                <div
                  className={`relative w-full h-full transform-style-3d transition-transform duration-300 ${
                    isHolding ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Ön Yüz */}
                  <div className="absolute inset-0 backface-hidden nb-border nb-shadow-lg rounded-2xl bg-pop-purple flex flex-col p-5 overflow-hidden justify-between">
                    <div className="flex justify-between items-center">
                      <span className="bg-paper nb-border rounded-md px-2 py-0.5 text-xs font-bold">
                        GİZLİ ROL
                      </span>
                      <span className="font-display text-base">#{revealIndex + 1}</span>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center my-auto">
                      <div className="w-20 h-20 bg-paper nb-border nb-shadow rounded-full flex items-center justify-center mb-4 animate-nb-wiggle">
                        <Fingerprint className="w-12 h-12" strokeWidth={2} />
                      </div>
                      <h3 className="font-display text-3xl leading-tight break-words max-w-full text-paper [text-shadow:3px_3px_0_#111]">
                        {p.name}
                      </h3>
                    </div>

                    <div className="bg-ink text-paper rounded-xl py-2.5 text-center font-bold text-xs">
                      👆 KARTA BASILI TUT
                    </div>
                  </div>

                  {/* Arka Yüz */}
                  <div
                    className={`absolute inset-0 backface-hidden rotate-y-180 nb-border nb-shadow-lg rounded-2xl flex flex-col items-center justify-between p-5 text-center overflow-hidden ${r.color}`}
                  >
                    <div className="w-full flex justify-between items-center text-xs font-bold">
                      <span className="bg-paper nb-border rounded px-2 py-0.5">SENİN ROLÜN</span>
                      <span>#{revealIndex + 1}</span>
                    </div>

                    <div className="my-auto flex flex-col items-center">
                      <span className="text-6xl mb-2">{r.emoji}</span>
                      <h3 className="font-display text-3xl leading-tight">{r.name}</h3>
                      <p className="text-xs font-semibold leading-snug mt-2 max-w-[220px]">
                        {r.desc}
                      </p>

                      {p.role === 'vampir' && otherVampires.length > 0 && (
                        <div className="mt-3 bg-paper nb-border rounded-xl p-2 w-full text-left">
                          <p className="text-[10px] font-bold text-ink/70 uppercase">
                            DİĞER VAMPİRLER
                          </p>
                          <p className="font-bold text-xs">
                            {otherVampires.map((v) => v.name).join(', ')}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="bg-ink text-paper rounded-xl py-2 w-full text-center font-bold text-[11px]">
                      GİZLEMEK İÇİN BIRAK
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <ConfirmButton
              onConfirm={nextReveal}
              disabled={!hasSeen}
              confirmText="Rolünü gördün mü? Tekrar dokun"
              className="shrink-0 nb-btn bg-pop-yellow w-full py-3.5 text-base mt-2 mb-1 flex items-center justify-center gap-2"
            >
              {!hasSeen ? (
                'Önce Karta Basıp Rolünü Gör'
              ) : revealIndex + 1 < players.length ? (
                <>
                  Sıradaki Oyuncuya Geç <ArrowRight className="w-5 h-5" strokeWidth={3} />
                </>
              ) : (
                <>
                  Herkes Gördü, Geceye Başla! <ArrowRight className="w-5 h-5" strokeWidth={3} />
                </>
              )}
            </ConfirmButton>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 3. GECEYE GEÇİŞ ARA EKRANI */}
      {/* ========================================================= */}
      {phase === 'night-handoff' && (
        <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          <div className="my-auto text-center space-y-4">
            <div className="w-20 h-20 bg-pop-purple nb-border nb-shadow rounded-3xl flex items-center justify-center mx-auto text-4xl -rotate-3">
              🌙
            </div>
            <h2 className="font-display text-3xl">GECE ÇÖKÜYOR</h2>
            <div className="nb-box bg-pop-yellow p-4 text-left space-y-2 text-sm font-semibold">
              <p>
                {narratorMode ? (
                  <>
                    📢 <strong>Telefonu Anlatıcıya verin!</strong> Anlatıcı herkesi sırayla
                    uyandıracak.
                  </>
                ) : (
                  <>
                    📱 <strong>Telefon elden ele dolaşacak!</strong> Herkes kimseye göstermeden
                    hamlesini yapacak veya masum gibi davranacak.
                  </>
                )}
              </p>
              <p className="text-xs text-ink/75">
                Köy derin bir uykuya daldı... Herkes gözlerini kapatsın!
              </p>
            </div>
          </div>

          <ConfirmButton
            onConfirm={startNight}
            confirmText="Herkes hazır mı? Tekrar dokun"
            className="shrink-0 nb-btn bg-pop-purple text-paper w-full py-3.5 text-base mb-1 flex items-center justify-center gap-2"
          >
            <Moon className="w-5 h-5" strokeWidth={3} />
            İlk Geceyi Başlat
          </ConfirmButton>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. GECE EVRESİ — ANLATICISIZ (ELDEN ELE GEZEN MOD) */}
      {/* ========================================================= */}
      {phase === 'night-player' && currentNightPlayer && (() => {
        const p = currentNightPlayer;
        const role = ROLES[p.role];
        const isVamp = p.role === 'vampir';
        const isDoc = p.role === 'doktor';
        const isSeer = p.role === 'gozcu';
        const isSheriff = p.role === 'serif';
        const otherVampires = players.filter((x) => x.role === 'vampir' && x.id !== p.id);
        const needsPick =
          (isVamp && currentPick === null) ||
          (isDoc && currentPick === null) ||
          (isSeer && lookoutInspectTarget === null);

        return (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            {/* Üst Bilgi */}
            <div className="shrink-0">
              <div className="flex justify-between items-center mb-3">
                <span className="bg-ink text-paper rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5" /> GECE {nightNum}
                </span>
                <span className="text-xs font-bold text-ink/70">
                  Oyuncu {nightTurnIndex + 1} / {alivePlayers.length}
                </span>
              </div>

              {!isPlayerCardOpen ? (
                <div className="text-center mt-6">
                  <div className="text-5xl mb-3 animate-nb-wiggle">🤫</div>
                  <h2 className="font-display text-2xl">
                    Telefonu{' '}
                    <span className="bg-pop-yellow nb-border px-2 rounded-md inline-block">
                      {p.name}
                    </span>{' '}
                    kişisine ver
                  </h2>
                  <p className="text-xs font-semibold text-ink/70 mt-2 max-w-xs mx-auto">
                    Telefonu sadece {p.name} eline almalı ve kimseye göstermeden açmalıdır.
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <span className="text-xs font-bold text-ink/60 uppercase">GİZLİ GECE HAMLESİ</span>
                  <h3 className="font-display text-2xl">{p.name}</h3>
                </div>
              )}
            </div>

            {/* Orta Alan: Kapalıyken Buton, Açıkken Rol Hamlesi */}
            <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto no-scrollbar py-2">
              {!isPlayerCardOpen ? (
                <div className="text-center space-y-4">
                  <ConfirmButton
                    onConfirm={() => setIsPlayerCardOpen(true)}
                    confirmText={`Gerçekten ${p.name} misin? Tekrar dokun`}
                    className="nb-btn bg-pop-yellow w-full max-w-[280px] mx-auto py-5 text-base flex flex-col items-center justify-center gap-1.5"
                  >
                    <Fingerprint className="w-8 h-8" strokeWidth={2.5} />
                    <span>Ben {p.name}, Ekranı Aç</span>
                  </ConfirmButton>
                  <p className="text-[11px] font-bold text-ink/50">
                    Gizliliğin için etrafındakilere çaktırma!
                  </p>
                </div>
              ) : (
                <div className="animate-nb-pop space-y-4">
                  {/* KÖYLÜ / AVCI / ŞAKLABAN (Gece hamlesi olmayanlar) */}
                  {!isVamp && !isDoc && !isSeer && !isSheriff && (
                    <div className={`nb-box ${role.color} p-5 text-center`}>
                      <span className="text-5xl block mb-2">{role.emoji}</span>
                      <h4 className="font-display text-2xl">{role.name.toUpperCase()}</h4>
                      <p className="text-xs font-bold mt-3 leading-relaxed">
                        Bu gece yapman gereken bir hamle yok. Şüphe çekmemek için birkaç saniye
                        ekrana bak, ardından aşağıdaki butona basıp telefonu sıradaki kişiye ver!
                      </p>
                    </div>
                  )}

                  {/* VAMPİR HAMLESİ */}
                  {isVamp && (
                    <div className="nb-box bg-pop-red p-4 text-paper">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-3xl">🧛</span>
                        <div>
                          <h4 className="font-display text-lg text-paper leading-tight">VAMPİR</h4>
                          {otherVampires.length > 0 && (
                            <p className="text-[11px] font-bold opacity-80">
                              Ortakların: {otherVampires.map((v) => v.name).join(', ')}
                            </p>
                          )}
                        </div>
                      </div>

                      {vampireVotes.length > 0 && (
                        <div className="bg-ink text-paper rounded-xl p-2.5 text-xs font-bold mb-3 space-y-1">
                          <p className="opacity-70 uppercase text-[10px]">
                            Ortaklarının oyları (sadece görebilirsin)
                          </p>
                          {vampireVotes.map((v, i) => (
                            <p key={i}>
                              {players[v.voterId].name} →{' '}
                              <span className="text-pop-yellow">{players[v.targetId].name}</span>
                            </p>
                          ))}
                        </div>
                      )}

                      <p className="text-xs font-bold mb-2 text-paper">
                        Senin oyun kime? (En çok oyu alan ölür)
                      </p>
                      <div className={`grid ${gridColsClass}`}>
                        {alivePlayers
                          .filter((target) => target.role !== 'vampir')
                          .map((target) => (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => setCurrentPick(target.id)}
                              className={`nb-border rounded-xl p-2 text-xs font-bold text-ink cursor-pointer transition-all ${
                                currentPick === target.id
                                  ? 'bg-pop-yellow translate-x-[2px] translate-y-[2px]'
                                  : 'bg-paper hover:bg-slate-100'
                              }`}
                            >
                              {target.name}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* DOKTOR HAMLESİ */}
                  {isDoc && (
                    <div className="nb-box bg-pop-blue p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-3xl">🩺</span>
                        <div>
                          <h4 className="font-display text-lg leading-tight">DOKTOR</h4>
                          <p className="text-[11px] font-bold opacity-80">
                            Kendin dahil birini koruyabilirsin
                          </p>
                        </div>
                      </div>

                      {Boolean(lastProtected && lastProtected[p.id] !== undefined && players[lastProtected[p.id]]?.alive) && (
                        <p className="text-[11px] font-bold text-pop-red mb-2 bg-paper nb-border rounded-lg p-1.5">
                          ⚠ {players[lastProtected[p.id]].name} dün gece korundu, bu gece korunamaz.
                        </p>
                      )}

                      <div className={`grid ${gridColsClass}`}>
                        {alivePlayers.map((target) => {
                          const disabled = Boolean(lastProtected && lastProtected[p.id] !== undefined && target.id === lastProtected[p.id]);
                          return (
                            <button
                              key={target.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => setCurrentPick(target.id)}
                              className={`nb-border rounded-xl p-2 text-xs font-bold text-ink transition-all ${
                                disabled
                                  ? 'opacity-40 cursor-not-allowed bg-slate-200'
                                  : currentPick === target.id
                                  ? 'bg-pop-yellow translate-x-[2px] translate-y-[2px] cursor-pointer'
                                  : 'bg-paper hover:bg-slate-100 cursor-pointer'
                              }`}
                            >
                              {target.name} {target.id === p.id && '(Sen)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* GÖZCÜ HAMLESİ */}
                  {isSeer && (
                    <div className="nb-box bg-pop-purple p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-3xl">🔮</span>
                        <div>
                          <h4 className="font-display text-lg leading-tight">GÖZCÜ</h4>
                          <p className="text-[11px] font-bold opacity-80">
                            Birinin vampir olup olmadığını öğren
                          </p>
                        </div>
                      </div>

                      {lookoutInspectTarget === null ? (
                        <div className={`grid ${gridColsClass}`}>
                          {alivePlayers
                            .filter((target) => target.id !== p.id)
                            .map((target) => (
                              <button
                                key={target.id}
                                type="button"
                                onClick={() => setLookoutInspectTarget(target.id)}
                                className="nb-border bg-paper rounded-xl p-2 text-xs font-bold text-ink hover:bg-pop-yellow/40 cursor-pointer"
                              >
                                {target.name}
                              </button>
                            ))}
                        </div>
                      ) : (
                        <div
                          className={`nb-box p-4 text-center ${
                            players[lookoutInspectTarget].role === 'vampir'
                              ? 'bg-pop-red text-paper'
                              : 'bg-pop-green text-ink'
                          }`}
                        >
                          <p className="text-xs font-bold">
                            {players[lookoutInspectTarget].name} kişisinin kimliği:
                          </p>
                          <h4 className="font-display text-2xl mt-1">
                            {players[lookoutInspectTarget].role === 'vampir'
                              ? 'VAMPİR! 🧛'
                              : 'MASUM 🧑‍🌾'}
                          </h4>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ŞERİF HAMLESİ */}
                  {isSheriff && (
                    <div className="nb-box bg-pop-yellow p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-3xl">⭐</span>
                        <div>
                          <h4 className="font-display text-lg leading-tight">ŞERİF</h4>
                          <p className="text-[11px] font-bold opacity-80">
                            Kalan Mermi: {p.bullets} adet
                          </p>
                        </div>
                      </div>

                      {p.bullets <= 0 ? (
                        <div className="bg-paper nb-border rounded-xl p-3 text-xs font-bold text-center">
                          Tüm mermilerini kullandın! Bu gece ateş edemezsin.
                        </div>
                      ) : (
                        <>
                          <p className="text-[11px] font-bold text-pop-red mb-2 bg-paper nb-border rounded-lg p-1.5">
                            ⚠ Dikkat: Yanlışlıkla masum vurursan sabaha vicdan azabından ölürsün!
                          </p>
                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={() => setCurrentPick(null)}
                              className={`w-full nb-border rounded-xl p-2 text-xs font-bold cursor-pointer ${
                                currentPick === null ? 'bg-pop-green' : 'bg-paper'
                              }`}
                            >
                              ✕ Bu Gece Ateş Etme (Pas Geç)
                            </button>
                            <div className={`grid ${gridColsClass}`}>
                              {alivePlayers
                                .filter((target) => target.id !== p.id)
                                .map((target) => (
                                  <button
                                    key={target.id}
                                    type="button"
                                    onClick={() => setCurrentPick(target.id)}
                                    className={`nb-border rounded-xl p-2 text-xs font-bold cursor-pointer ${
                                      currentPick === target.id
                                        ? 'bg-pop-red text-paper'
                                        : 'bg-paper'
                                    }`}
                                  >
                                    🎯 {target.name}
                                  </button>
                                ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* İlerle Butonu */}
            <div className="shrink-0 mt-2 mb-1">
              {isPlayerCardOpen && (
                <ConfirmButton
                  onConfirm={advanceNightPlayer}
                  disabled={needsPick}
                  confirmText="Emin misin? Tekrar dokun"
                  className="nb-btn bg-pop-green w-full py-3.5 text-base flex items-center justify-center gap-2"
                >
                  <span>
                    {needsPick
                      ? 'Önce seçimini yap'
                      : nightTurnIndex + 1 < alivePlayers.length
                      ? 'Tamam, Sıradaki Oyuncuya Ver'
                      : 'Son Oyuncuyum, Geceyi Bitir!'}
                  </span>
                  {!needsPick && <ArrowRight className="w-5 h-5" strokeWidth={3} />}
                </ConfirmButton>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 5. GECE EVRESİ — ANLATICILI MOD (MODERATÖRLÜ) */}
      {/* ========================================================= */}
      {phase === 'night-narrator' && (() => {
        const step = activeNarratorStep;
        const isLastNarratorStep = safeNarratorStep >= narratorSteps.length - 1;
        const needsNarratorPick =
          (step.type === 'vampir' && vampireTarget === null) ||
          (step.type === 'doktor' &&
            (narratorDoctorTargets[step.actor.id] === undefined ||
              narratorDoctorTargets[step.actor.id] === null));

        const goNextNarratorStep = () => {
          setLookoutInspectTarget(null);
          setNarratorStep((s) => Math.min(s + 1, narratorSteps.length - 1));
        };

        return (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
              <div className="flex justify-between items-center mb-4">
                <span className="bg-ink text-paper rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5" /> GECE {nightNum}
                </span>
                <span className="text-xs font-bold text-ink/70">
                  Anlatıcı ({safeNarratorStep + 1}/{narratorSteps.length})
                </span>
              </div>

              {step.type === 'sleep' && (
                <div className="space-y-4">
                  <div className="nb-box bg-pop-purple p-4">
                    <p className="text-[11px] font-bold uppercase text-paper/80">📢 ANLATICI OKUR</p>
                    <h3 className="font-display text-xl text-paper mt-1">
                      “Köy uykuya dalıyor... Herkes gözlerini kapatsın!”
                    </h3>
                  </div>
                </div>
              )}

              {step.type === 'vampir' && (
                <div className="space-y-4">
                  <div className="nb-box bg-pop-red text-paper p-4">
                    <p className="text-[11px] font-bold uppercase opacity-80">📢 ANLATICI OKUR</p>
                    <h3 className="font-display text-xl mt-1">
                      “Vampirler uyansın! Kimi avlamak istiyorsunuz?”
                    </h3>
                  </div>
                  <div className={`grid ${gridColsClass}`}>
                    {alivePlayers
                      .filter((p) => p.role !== 'vampir')
                      .map((target) => (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => setVampireTarget(target.id)}
                          className={`nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer ${
                            vampireTarget === target.id
                              ? 'bg-pop-yellow text-ink'
                              : 'bg-paper text-ink'
                          }`}
                        >
                          {target.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {step.type === 'doktor' && (() => {
                const docId = step.actor.id;
                const prevProtectedId = lastProtected?.[docId];
                const currentDocPick = narratorDoctorTargets[docId] ?? null;

                return (
                  <div className="space-y-4">
                    <div className="nb-box bg-pop-blue p-4">
                      <p className="text-[11px] font-bold uppercase opacity-80">📢 ANLATICI OKUR</p>
                      <h3 className="font-display text-xl mt-1">
                        “{step.label} uyansın! Kimi korumak istiyorsun?”
                      </h3>
                    </div>
                    {prevProtectedId !== undefined && players[prevProtectedId]?.alive && (
                      <p className="text-[11px] font-bold text-pop-red bg-paper nb-border rounded-lg p-2">
                        ⚠ {players[prevProtectedId].name} dün gece korundu, bu gece korunamaz.
                      </p>
                    )}
                    <div className={`grid ${gridColsClass}`}>
                      {alivePlayers.map((target) => {
                        const isBlocked = prevProtectedId !== undefined && target.id === prevProtectedId;
                        return (
                          <button
                            key={target.id}
                            type="button"
                            disabled={isBlocked}
                            onClick={() =>
                              setNarratorDoctorTargets((prev) => ({ ...prev, [docId]: target.id }))
                            }
                            className={`nb-border rounded-xl p-2.5 text-xs font-bold ${
                              isBlocked
                                ? 'opacity-40 cursor-not-allowed bg-slate-200'
                                : currentDocPick === target.id
                                ? 'bg-pop-yellow cursor-pointer'
                                : 'bg-paper cursor-pointer'
                            }`}
                          >
                            {target.name} {target.id === docId && '(Kendisi)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {step.type === 'gozcu' && (
                <div className="space-y-4">
                  <div className="nb-box bg-pop-purple p-4">
                    <p className="text-[11px] font-bold uppercase opacity-80">📢 ANLATICI OKUR</p>
                    <h3 className="font-display text-xl mt-1">
                      “{step.label} uyansın! Kimin kimliğini görmek istiyorsun?”
                    </h3>
                  </div>
                  <div className={`grid ${gridColsClass}`}>
                    {alivePlayers
                      .filter((target) => target.id !== step.actor.id)
                      .map((target) => (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => setLookoutInspectTarget(target.id)}
                          className={`nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer ${
                            lookoutInspectTarget === target.id ? 'bg-pop-yellow' : 'bg-paper'
                          }`}
                        >
                          {target.name}
                        </button>
                      ))}
                  </div>
                  {lookoutInspectTarget !== null && (
                    <div
                      className={`nb-box p-3 text-center ${
                        players[lookoutInspectTarget].role === 'vampir'
                          ? 'bg-pop-red text-paper'
                          : 'bg-pop-green text-ink'
                      }`}
                    >
                      <p className="text-xs font-bold">
                        {players[lookoutInspectTarget].name}:{' '}
                        {players[lookoutInspectTarget].role === 'vampir'
                          ? 'VAMPİR 🧛'
                          : 'MASUM 🧑‍🌾'}
                      </p>
                      <p className="text-[10px] font-semibold opacity-75">
                        (Sadece Gözcüye baş parmağınla işaret et)
                      </p>
                    </div>
                  )}
                </div>
              )}

              {step.type === 'serif' && (() => {
                const sheriffId = step.actor.id;
                const currentShot = narratorSheriffTargets[sheriffId] ?? null;

                return (
                  <div className="space-y-4">
                    <div className="nb-box bg-pop-yellow p-4">
                      <p className="text-[11px] font-bold uppercase opacity-80">📢 ANLATICI OKUR</p>
                      <h3 className="font-display text-xl mt-1">
                        “{step.label} uyansın! Birini vurmak istiyor musun?”
                      </h3>
                      <p className="text-[11px] font-bold opacity-80 mt-1">
                        Kalan Mermi: {step.actor.bullets} adet
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setNarratorSheriffTargets((prev) => ({ ...prev, [sheriffId]: null }))
                      }
                      className={`w-full nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer ${
                        currentShot === null ? 'bg-pop-green' : 'bg-paper'
                      }`}
                    >
                      ✕ Ateş Etmedi (Pas Geçti)
                    </button>
                    <div className={`grid ${gridColsClass}`}>
                      {alivePlayers
                        .filter((target) => target.id !== sheriffId)
                        .map((target) => (
                          <button
                            key={target.id}
                            type="button"
                            onClick={() =>
                              setNarratorSheriffTargets((prev) => ({
                                ...prev,
                                [sheriffId]: target.id,
                              }))
                            }
                            className={`nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer ${
                              currentShot === target.id ? 'bg-pop-red text-paper' : 'bg-paper'
                            }`}
                          >
                            🎯 {target.name}
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="shrink-0 mt-3 mb-1">
              {!isLastNarratorStep ? (
                <button
                  type="button"
                  disabled={needsNarratorPick}
                  onClick={goNextNarratorStep}
                  className="nb-btn bg-pop-yellow w-full py-4 text-base flex items-center justify-center gap-2"
                >
                  <span>{needsNarratorPick ? 'Önce seçim yapın' : 'Sıradaki Karaktere Geç'}</span>
                  {!needsNarratorPick && <ArrowRight className="w-5 h-5" strokeWidth={3} />}
                </button>
              ) : (
                <ConfirmButton
                  onConfirm={resolveNarratorNight}
                  disabled={needsNarratorPick}
                  confirmText="Seçimler tamam mı? Tekrar dokun"
                  className="nb-btn bg-pop-green w-full py-4 text-base flex items-center justify-center gap-2"
                >
                  <Sun className="w-5 h-5" strokeWidth={3} />
                  <span>
                    {needsNarratorPick ? 'Önce seçim yapın' : 'Geceyi Bitir, Sabahı Başlat'}
                  </span>
                </ConfirmButton>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 6. SABAH RAPORU (SESLİ OKUNACAK METİN) */}
      {/* ========================================================= */}
      {phase === 'morning-report' && (
        <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <span className="bg-pop-yellow nb-border rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
                <Sun className="w-4 h-4" /> GÜNEŞ DOĞDU!
              </span>
              <span className="text-xs font-bold text-ink/70">
                Ölen: {morningReport.dead.length} kişi
              </span>
            </div>

            <div className="bg-paper nb-box p-4 mb-4">
              <div className="flex items-center gap-2 text-xs font-display text-pop-red mb-2">
                <Volume2 className="w-4 h-4" />
                <span>GRUP HALİNDE YÜKSEK SESLE OKUYUN</span>
              </div>
              <h3 className="font-display text-2xl leading-tight mb-2">
                Köyde Sabah Oldu...
              </h3>
              <p className="text-xs font-medium text-ink/70 leading-relaxed">
                Herkes gözlerini açsın! Gece boyunca yaşanan olaylar aşağıda:
              </p>
            </div>

            <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto no-scrollbar pr-0.5">
              {morningReport.events.map((evt, idx) => (
                <div
                  key={idx}
                  className={`nb-box p-3.5 text-xs font-bold leading-relaxed ${
                    evt.type === 'kill' || evt.type === 'suicide'
                      ? 'bg-pop-red text-paper'
                      : evt.type === 'saved' || evt.type === 'vampKill'
                      ? 'bg-pop-green text-ink'
                      : 'bg-paper text-ink'
                  }`}
                >
                  <p className="font-display text-sm mb-1">{evt.title}</p>
                  <p>{evt.text}</p>
                </div>
              ))}

              {morningReport.dead.length === 0 && (
                <div className="nb-box bg-pop-green p-4 text-center">
                  <span className="text-3xl block mb-1">🎉</span>
                  <h4 className="font-display text-base">Bu Gece Kimse Ölmedi!</h4>
                  <p className="text-xs font-semibold mt-1">Doktor veya şans köyü korudu.</p>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={finishMorningReport}
            className="shrink-0 nb-btn bg-pop-yellow w-full py-3.5 text-base mt-3 mb-1 flex items-center justify-center gap-2"
          >
            <span>
              {pendingHunters.length > 0 ? 'Avcının İntikamına Geç!' : 'Gündüz Tartışmasına Geç'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={3} />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. AVCI İNTİKAMI (ELENDİĞİ AN KİMİ VURMAK İSTERSİN?) */}
      {/* ========================================================= */}
      {phase === 'hunter-revenge' && currentHunterId !== null && (() => {
        const hunter = players[currentHunterId];
        const hunterTargets = alivePlayers.filter((p) => p.id !== hunter?.id);
        return (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar text-center flex flex-col justify-center space-y-3 py-1">
              <div className="w-20 h-20 bg-pop-orange nb-border nb-shadow rounded-3xl flex items-center justify-center mx-auto text-4xl -rotate-2">
                🏹
              </div>
              <h2 className="font-display text-3xl">AVCI ELENDİ!</h2>
              <div className="nb-box bg-paper p-4 text-left">
                <p className="text-xs font-bold text-pop-red uppercase mb-1">
                  SON NEFESİNDE BİRİNİ VURMA HAKKI
                </p>
                <p className="text-sm font-semibold">
                  Telefonu hemen Avcı&apos;ya (<strong>{hunter?.name}</strong>) verin!
                </p>
              </div>

              <div className="text-left">
                <p className="font-display text-sm mb-2">KİMİ YANINDA ÖLÜME GÖTÜRMEK İSTERSİN?</p>
                {hunterTargets.length === 0 ? (
                  <div className="nb-box bg-paper p-3 text-center text-xs font-bold">
                    Hayatta vurulabilecek kimse kalmadı.
                  </div>
                ) : (
                  <div className={`grid ${gridColsClass}`}>
                    {hunterTargets.map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => setHunterTarget(target.id)}
                        className={`nb-border rounded-xl p-3 text-xs font-bold cursor-pointer transition-all ${
                          hunterTarget === target.id
                            ? 'bg-pop-red text-paper translate-x-[2px] translate-y-[2px]'
                            : 'bg-paper text-ink hover:bg-pop-yellow/40'
                        }`}
                      >
                        🎯 {target.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {hunterTargets.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  const w = checkWinner(players);
                  if (w) endGame(w);
                  else setPhase(afterHunterPhase === 'day' ? 'day' : 'setup');
                }}
                className="shrink-0 nb-btn bg-pop-yellow w-full py-3.5 text-base mt-2 mb-1 flex items-center justify-center gap-2"
              >
                <span>Devam Et</span>
                <ArrowRight className="w-5 h-5" strokeWidth={3} />
              </button>
            ) : (
              <ConfirmButton
                onConfirm={confirmHunterShot}
                disabled={hunterTarget === null}
                confirmText="Emin misin? Tekrar dokun"
                className="shrink-0 nb-btn bg-pop-red text-paper w-full py-3.5 text-base mt-2 mb-1 flex items-center justify-center gap-2"
              >
                <Skull className="w-5 h-5" />
                <span>
                  {hunterTarget === null
                    ? 'Hedef Seçin'
                    : `${players[hunterTarget]?.name} Kişisini Vur!`}
                </span>
              </ConfirmButton>
            )}
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 8. GÜNDÜZ TARTIŞMASI VE OYLAMA */}
      {/* ========================================================= */}
      {phase === 'day' && (
        <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between mb-3">
              <span className="bg-pop-yellow nb-border rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
                <Sun className="w-4 h-4" /> GÜNDÜZ {nightNum}
              </span>
              <span className="text-xs font-bold text-ink/70">
                {alivePlayers.length} kişi hayatta
              </span>
            </div>

            <div className="bg-pop-purple/15 nb-box p-3.5 mb-4 text-left">
              <h3 className="font-display text-base">KÖY TOPLANTISI</h3>
              <p className="text-xs font-semibold text-ink/80 mt-1 leading-snug">
                Şüpheli hareketleri tartışın, herkes kendini savunsun ve günün sonunda birini asmak
                için oy kullanın.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-display text-xs">OYLAMA SONUCU: KİM ASILACAK?</span>
              </div>

              <div className={`grid ${gridColsClass}`}>
                {alivePlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setVoteTarget(p.id)}
                    className={`nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all ${
                      voteTarget === p.id
                        ? 'bg-pop-red text-paper translate-x-[2px] translate-y-[2px]'
                        : 'bg-paper text-ink hover:bg-slate-100'
                    }`}
                  >
                    🪢 {p.name}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setVoteTarget('none')}
                className={`w-full nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-all ${
                  voteTarget === 'none' ? 'bg-pop-green text-ink' : 'bg-paper text-ink'
                }`}
              >
                🤷 Bugün Kimse Asılmasın (Pas Geç)
              </button>
            </div>

            {deadPlayers.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-bold text-ink/60 mb-1.5 uppercase">
                  MEZARLIK (ÖLENLER)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {deadPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="bg-paper/70 border-2 border-ink/40 rounded-lg px-2 py-0.5 text-xs font-bold line-through text-ink/70"
                    >
                      {ROLES[p.role]?.emoji} {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <ConfirmButton
            onConfirm={confirmVote}
            disabled={voteTarget === null}
            confirmText="Oylama kesin mi? Tekrar dokun"
            className="shrink-0 nb-btn bg-pop-red text-paper w-full py-3.5 text-base mt-3 mb-1 flex items-center justify-center gap-2"
          >
            {voteTarget === null
              ? 'Oylama Kararını Seçin'
              : voteTarget === 'none'
              ? 'Geceye Geç'
              : `${players[voteTarget]?.name} Kişisini As!`}
          </ConfirmButton>
        </div>
      )}

      {/* ========================================================= */}
      {/* 9. OYUN SONU (KAZANAN EKRANI) */}
      {/* ========================================================= */}
      {phase === 'gameover' && winner && (() => {
        const info = {
          koy: {
            title: 'KÖYLÜLER KAZANDI!',
            emoji: '🧑‍🌾',
            color: 'bg-pop-green',
            desc: 'Tüm vampirler asıldı veya vuruldu. Köy huzura kavuştu!',
          },
          vampir: {
            title: 'VAMPİRLER KAZANDI!',
            emoji: '🧛',
            color: 'bg-pop-red',
            desc: 'Vampirlerin sayısı yaşayan köylüleri aştı. Köy karanlığa gömüldü!',
          },
          saklaban: {
            title: 'ŞAKLABAN KAZANDI!',
            emoji: '🤡',
            color: 'bg-pop-yellow',
            desc: 'Köy halkı oyuna geldi ve Şaklabanı astı! Şaklaban tek başına kazandı!',
          },
        }[winner];

        return (
          <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
            <div className="flex-1 min-h-0 flex flex-col justify-center space-y-3 overflow-hidden">
              <div className={`nb-box ${info.color} p-6 text-center animate-nb-pop`}>
                <span className="text-6xl block mb-2">{info.emoji}</span>
                <h2 className="font-display text-3xl leading-tight">{info.title}</h2>
                <p className="text-xs font-bold mt-2 text-ink/90">{info.desc}</p>
              </div>

              <div className="flex-1 min-h-0 bg-paper nb-box p-3.5 flex flex-col overflow-hidden">
                <h4 className="shrink-0 font-display text-xs mb-2 text-ink/70 uppercase">
                  TÜM OYUNCULAR VE ROLLERİ
                </h4>
                <div className="flex-1 min-h-0 space-y-1.5 overflow-y-auto no-scrollbar pr-0.5">
                  {players.map((p) => {
                    const r = ROLES[p.role];
                    return (
                      <div
                        key={p.id}
                        className={`nb-border rounded-xl p-2.5 flex items-center justify-between text-xs font-bold ${
                          p.alive ? 'bg-white' : 'bg-slate-100 opacity-60'
                        }`}
                      >
                        <span className={`truncate ${p.alive ? '' : 'line-through'}`}>
                          {p.name}
                        </span>
                        <span className={`${r.color} nb-border rounded-md px-2 py-0.5`}>
                          {r.emoji} {r.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="shrink-0 space-y-2.5 pt-3 mb-1">
              <ConfirmButton
                onConfirm={startGame}
                confirmText="Yeni oyun başlasın mı? Tekrar dokun"
                className="nb-btn bg-pop-pink w-full py-4 text-base flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" strokeWidth={3} />
                Aynı Kadroyla Yeni Oyun
              </ConfirmButton>
              <button
                onClick={() => setPhase('setup')}
                className="nb-btn bg-paper w-full py-3 text-xs flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" strokeWidth={3} />
                Kuruluma ve Rol Ayarlarına Dön
              </button>
            </div>
          </div>
        );
      })()}

      <ConfirmDialog
        open={showExitConfirm}
        title="Oyundan çıkılsın mı?"
        message="Devam eden oyun silinir ve kuruluma dönersin."
        confirmLabel="Evet, çık"
        onConfirm={() => {
          setShowExitConfirm(false);
          try { localStorage.removeItem(VAMPIRE_STORAGE_KEY); } catch {}
          setPhase('setup');
        }}
        onCancel={() => setShowExitConfirm(false)}
      />
    </div>
  );
}
