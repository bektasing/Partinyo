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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ROLES, SPECIAL_ROLE_IDS, VAMPIRE_RULES } from '../data/vampireRoles';

const MIN_PLAYERS = 5;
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

// Vampirler her zaman diğerlerinden az olmalı
const maxVampires = (n) => Math.max(1, Math.floor((n - 1) / 2));

const checkWinner = (players) => {
  const alive = players.filter((p) => p.alive);
  const vampires = alive.filter((p) => p.role === 'vampir').length;
  if (vampires === 0) return 'koy';
  if (vampires >= alive.length - vampires) return 'vampir';
  return null;
};

/* ---------- Küçük yardımcı bileşenler ---------- */

function Script({ children }) {
  return (
    <div className="nb-box bg-paper p-4 pt-5 relative">
      <span className="absolute -top-3 left-4 bg-ink text-paper text-[11px] font-bold px-2 py-0.5 rounded-md">
        📢 ANLATICI OKUR
      </span>
      <p className="font-bold text-lg leading-snug">“{children}”</p>
    </div>
  );
}

function PlayerPicker({ players, selected, onSelect, isDisabled = () => false }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {players.map((p) => {
        const disabled = isDisabled(p);
        const active = selected === p.id;
        return (
          <button
            key={p.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(p.id)}
            className={`nb-border rounded-xl px-3 py-2.5 text-left font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              active ? 'bg-pop-yellow translate-x-[3px] translate-y-[3px]' : 'bg-paper nb-shadow-sm'
            }`}
          >
            <span className="text-lg leading-none">{ROLES[p.role].emoji}</span>
            <span className="truncate">{p.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function RoleBadge({ role }) {
  const r = ROLES[role];
  return (
    <span className={`${r.color} nb-border rounded-md px-2 py-0.5 text-sm font-bold inline-flex items-center gap-1`}>
      {r.emoji} {r.name}
    </span>
  );
}

/* ---------- Ana bileşen ---------- */

export default function VampireGame({ onBack, savedPlayers, setSavedPlayers }) {
  // Aşamalar: setup | reveal | handoff | night | announce | hunter | day | gameover
  const [phase, setPhase] = useState('setup');
  const [setupTab, setSetupTab] = useState('players'); // players | roles | rules
  const [newPlayerName, setNewPlayerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [config, setConfig] = useState({
    vampires: 1,
    doktor: true,
    gozcu: true,
    avci: false,
    deli: false,
  });

  // Oyun durumu
  const [players, setPlayers] = useState([]); // { id, name, role, alive }
  const [revealIndex, setRevealIndex] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [hasSeen, setHasSeen] = useState(false);
  const [nightNum, setNightNum] = useState(1);
  const [nightSteps, setNightSteps] = useState([]);
  const [nightStep, setNightStep] = useState(0);
  const [vampTarget, setVampTarget] = useState(null);
  const [doctorTarget, setDoctorTarget] = useState(null);
  const [seerTarget, setSeerTarget] = useState(null);
  const [seerRevealed, setSeerRevealed] = useState(false);
  const [lastProtected, setLastProtected] = useState(null);
  const [announce, setAnnounce] = useState(null); // { kind, deadId, next, hunterId }
  const [hunterTarget, setHunterTarget] = useState(null);
  const [hunterNext, setHunterNext] = useState('day');
  const [voteTarget, setVoteTarget] = useState(null); // oyuncu id'si veya 'none'
  const [winner, setWinner] = useState(null);

  /* ----- Kurulum hesapları ----- */
  const n = savedPlayers.length;
  const vampCount = Math.min(Math.max(1, config.vampires), maxVampires(Math.max(n, MIN_PLAYERS)));
  const specialIds = SPECIAL_ROLE_IDS.filter((id) => config[id]);
  const villagerCount = n - vampCount - specialIds.length;

  let setupError = null;
  if (n < MIN_PLAYERS) setupError = `${MIN_PLAYERS - n} kişi daha ekle`;
  else if (n > MAX_PLAYERS) setupError = `En fazla ${MAX_PLAYERS} kişi oynayabilir`;
  else if (villagerCount < 0) setupError = 'Roller oyuncu sayısından fazla';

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
    setSavedPlayers([...savedPlayers, trimmed]);
    setNewPlayerName('');
    setErrorMsg('');
  };

  const removePlayer = (idx) => {
    setSavedPlayers(savedPlayers.filter((_, i) => i !== idx));
    setErrorMsg('');
  };

  /* ----- Oyun akışı ----- */
  const startGame = () => {
    if (setupError) return;
    const roles = shuffle([
      ...Array(vampCount).fill('vampir'),
      ...specialIds,
      ...Array(villagerCount).fill('koylu'),
    ]);
    setPlayers(savedPlayers.map((name, i) => ({ id: i, name, role: roles[i], alive: true })));
    setRevealIndex(0);
    setIsHolding(false);
    setHasSeen(false);
    setNightNum(1);
    setLastProtected(null);
    setWinner(null);
    setPhase('reveal');
  };

  const nextReveal = () => {
    setIsHolding(false);
    setHasSeen(false);
    if (revealIndex + 1 < players.length) setRevealIndex(revealIndex + 1);
    else setPhase('handoff');
  };

  const startNight = (ps) => {
    const has = (role) => ps.some((p) => p.alive && p.role === role);
    setNightSteps([
      'sleep',
      'vampir',
      ...(has('doktor') ? ['doktor'] : []),
      ...(has('gozcu') ? ['gozcu'] : []),
      'wake',
    ]);
    setNightStep(0);
    setVampTarget(null);
    setDoctorTarget(null);
    setSeerTarget(null);
    setSeerRevealed(false);
    setPhase('night');
  };

  const endGame = (w) => {
    setWinner(w);
    setPhase('gameover');
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { y: 0.55 },
      colors: ['#FFD23F', '#FF6B9D', '#4D96FF', '#4ADE80', '#111111'],
      shapes: ['square'],
    });
  };

  const goNext = (next, ps) => {
    const w = checkWinner(ps);
    if (w) return endGame(w);
    if (next === 'day') {
      setVoteTarget(null);
      setPhase('day');
    } else {
      setNightNum((x) => x + 1);
      startNight(ps);
    }
  };

  const killPlayer = (id) => players.map((p) => (p.id === id ? { ...p, alive: false } : p));

  const resolveNight = () => {
    setLastProtected(doctorTarget);
    const killed = vampTarget !== null && vampTarget !== doctorTarget ? vampTarget : null;
    const ps = killed !== null ? killPlayer(killed) : players;
    setPlayers(ps);
    setAnnounce({
      kind: 'morning',
      deadId: killed,
      next: 'day',
      hunterId: killed !== null && ps[killed].role === 'avci' ? killed : null,
    });
    setPhase('announce');
  };

  const continueFromAnnounce = () => {
    if (announce.hunterId !== null) {
      setHunterNext(announce.next);
      setHunterTarget(null);
      setPhase('hunter');
      return;
    }
    goNext(announce.next, players);
  };

  const confirmHunterShot = () => {
    const ps = killPlayer(hunterTarget);
    setPlayers(ps);
    setAnnounce({ kind: 'hunter', deadId: hunterTarget, next: hunterNext, hunterId: null });
    setPhase('announce');
  };

  const confirmVote = () => {
    if (voteTarget === 'none') {
      setAnnounce({ kind: 'noLynch', deadId: null, next: 'night', hunterId: null });
      setPhase('announce');
      return;
    }
    const target = players[voteTarget];
    const ps = killPlayer(voteTarget);
    setPlayers(ps);
    if (target.role === 'deli') {
      endGame('deli');
      return;
    }
    setAnnounce({
      kind: 'lynch',
      deadId: voteTarget,
      next: 'night',
      hunterId: target.role === 'avci' ? voteTarget : null,
    });
    setPhase('announce');
  };

  const handleBack = () => {
    if (phase === 'setup') return onBack();
    if (phase === 'gameover' || window.confirm('Oyunu bitirip kuruluma dönmek istiyor musun?')) {
      setPhase('setup');
    }
  };

  // Parmak kartın dışında kalksa bile kartı kapat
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

  const alivePlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);
  const currentStep = nightSteps[nightStep];
  const nextNightStep = () => setNightStep((s) => s + 1);

  return (
    <div className="min-h-dvh max-w-md mx-auto px-5 py-6 flex flex-col">
      {/* Üst Bar */}
      <header className="flex items-center justify-between mb-6">
        <button onClick={handleBack} className="nb-btn bg-paper px-3 py-2 text-xs flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" strokeWidth={3} />
          {phase === 'setup' ? 'Lobi' : 'Kurulum'}
        </button>
        <div className="bg-pop-red text-paper nb-border nb-shadow-sm rounded-lg px-3 py-1.5 font-display text-sm rotate-2">
          VAMPİR KÖYLÜ
        </div>
      </header>

      {/* ============ KURULUM ============ */}
      {phase === 'setup' && (
        <div className="flex-1 flex flex-col">
          {/* Sekmeler */}
          <div className="grid grid-cols-3 gap-2.5 mb-6">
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
                  className={`nb-border rounded-xl py-3 font-display text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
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

          {/* --- Oyuncular --- */}
          {setupTab === 'players' && (
            <div className="flex-1 flex flex-col">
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
                  disabled={n >= MAX_PLAYERS || !newPlayerName.trim()}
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

              <div className="flex items-center justify-between mt-3 mb-3">
                <span className="font-display text-base flex items-center gap-2">
                  <Users className="w-5 h-5" strokeWidth={3} />
                  OYUNCULAR
                </span>
                <span
                  className={`nb-border rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    n >= MIN_PLAYERS ? 'bg-pop-green' : 'bg-paper'
                  }`}
                >
                  {n}/{MAX_PLAYERS}
                </span>
              </div>

              <div className="flex-1 mb-4">
                <p className="text-xs font-bold text-ink/60 mb-3">
                  ⚠ Anlatıcıyı listeye ekleme, o oynamaz.
                </p>
                {n === 0 ? (
                  <div className="border-3 border-dashed border-ink rounded-2xl py-10 text-center bg-paper/60">
                    <div className="text-4xl mb-2">🏘️</div>
                    <p className="font-bold">Köy henüz boş</p>
                    <p className="text-sm font-medium text-ink/60">En az {MIN_PLAYERS} kişi ekle</p>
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
            </div>
          )}

          {/* --- Roller --- */}
          {setupTab === 'roles' && (
            <div className="flex-1 mb-4 space-y-4">
              {/* Vampir sayısı */}
              <div className="nb-box bg-pop-red p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🧛</span>
                  <div>
                    <h3 className="font-display text-base text-paper [text-shadow:2px_2px_0_#111]">VAMPİR</h3>
                    <p className="text-xs font-bold">En fazla {maxVampires(Math.max(n, MIN_PLAYERS))}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, vampires: Math.max(1, vampCount - 1) })}
                    disabled={vampCount <= 1}
                    className="nb-btn bg-paper w-10 h-10 flex items-center justify-center"
                    aria-label="Vampir azalt"
                  >
                    <Minus className="w-5 h-5" strokeWidth={3} />
                  </button>
                  <span className="font-display text-2xl w-8 text-center">{vampCount}</span>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, vampires: vampCount + 1 })}
                    disabled={vampCount >= maxVampires(Math.max(n, MIN_PLAYERS))}
                    className="nb-btn bg-paper w-10 h-10 flex items-center justify-center"
                    aria-label="Vampir arttır"
                  >
                    <Plus className="w-5 h-5" strokeWidth={3} />
                  </button>
                </div>
              </div>

              {/* Özel roller */}
              {SPECIAL_ROLE_IDS.map((id) => {
                const r = ROLES[id];
                const on = config[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setConfig({ ...config, [id]: !on })}
                    className={`w-full text-left nb-border rounded-2xl p-4 flex items-center gap-3 cursor-pointer transition-all ${
                      on ? `${r.color} nb-shadow` : 'bg-paper/70 opacity-70'
                    }`}
                  >
                    <span className="text-3xl">{r.emoji}</span>
                    <div className="flex-1">
                      <h3 className="font-display text-base">{r.name.toLocaleUpperCase('tr')}</h3>
                      <p className="text-xs font-semibold leading-snug">{r.desc}</p>
                    </div>
                    <span
                      className={`shrink-0 w-8 h-8 nb-border rounded-lg flex items-center justify-center ${
                        on ? 'bg-ink text-paper' : 'bg-paper'
                      }`}
                    >
                      {on && <Check className="w-5 h-5" strokeWidth={3.5} />}
                    </span>
                  </button>
                );
              })}

              <div className="bg-ink text-paper rounded-xl px-4 py-3 text-sm font-bold text-center">
                {vampCount} vampir · {specialIds.length} özel · {Math.max(0, villagerCount)} köylü
              </div>
            </div>
          )}

          {/* --- Kurallar --- */}
          {setupTab === 'rules' && (
            <div className="flex-1 mb-4 space-y-3">
              {VAMPIRE_RULES.map((rule, i) => (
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

              <h3 className="font-display text-base pt-3">ROLLER</h3>
              {Object.entries(ROLES).map(([id, r]) => (
                <div key={id} className="bg-paper nb-border rounded-xl p-3 flex gap-3 items-start">
                  <span className="text-2xl leading-none">{r.emoji}</span>
                  <div>
                    <h4 className="font-bold">{r.name}</h4>
                    <p className="text-sm font-medium leading-snug">{r.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {setupError && n >= MIN_PLAYERS && (
            <div className="mb-3 bg-pop-red text-paper nb-border rounded-lg px-3 py-2 text-sm font-bold">
              ⚠ {setupError}
            </div>
          )}

          <button
            onClick={startGame}
            disabled={!!setupError}
            className="nb-btn bg-pop-pink w-full py-4 text-lg flex items-center justify-center gap-2"
          >
            {n < MIN_PLAYERS ? (
              setupError
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" strokeWidth={3} />
                Oyunu Başlat
              </>
            )}
          </button>
        </div>
      )}

      {/* ============ ROL DAĞITIMI ============ */}
      {phase === 'reveal' && players[revealIndex] && (() => {
        const p = players[revealIndex];
        const r = ROLES[p.role];
        const otherVampires = players.filter((x) => x.role === 'vampir' && x.id !== p.id);
        return (
          <div className="flex-1 flex flex-col">
            <div className="flex gap-1.5 mb-5">
              {players.map((_, i) => (
                <div
                  key={i}
                  className={`h-3 flex-1 nb-border rounded-full ${
                    i < revealIndex ? 'bg-ink' : i === revealIndex ? 'bg-pop-yellow' : 'bg-paper'
                  }`}
                />
              ))}
            </div>

            <div className="text-center mb-4">
              <p className="text-sm font-bold text-ink/60">
                OYUNCU {revealIndex + 1} / {players.length}
              </p>
              <h2 className="font-display text-2xl leading-tight mt-1">
                Telefonu{' '}
                <span className="bg-pop-yellow nb-border px-2 rounded-md inline-block -rotate-1">{p.name}</span>
                <br />
                kişisine ver
              </h2>
            </div>

            <div className="flex-1 flex items-center justify-center py-2">
              <div
                key={revealIndex}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setIsHolding(true);
                  setHasSeen(true);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setIsHolding(true);
                  setHasSeen(true);
                }}
                onContextMenu={(e) => e.preventDefault()}
                className="animate-nb-pop w-full max-w-[290px] aspect-[3/4] perspective-1000 cursor-pointer select-none touch-none"
              >
                <div
                  className={`relative w-full h-full transform-style-3d transition-transform duration-300 ${
                    isHolding ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Ön yüz */}
                  <div className="absolute inset-0 backface-hidden nb-border nb-shadow-lg rounded-2xl bg-pop-purple flex flex-col p-5 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <span className="bg-paper nb-border rounded-md px-2 py-0.5 text-xs font-bold">GİZLİ ROL</span>
                      <span className="font-display text-lg">#{revealIndex + 1}</span>
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-center text-center">
                      <div className="w-24 h-24 bg-paper nb-border nb-shadow rounded-full flex items-center justify-center mb-5 animate-nb-wiggle">
                        <Fingerprint className="w-14 h-14" strokeWidth={2} />
                      </div>
                      <h3 className="font-display text-3xl leading-tight break-words max-w-full text-paper [text-shadow:3px_3px_0_#111]">
                        {p.name}
                      </h3>
                    </div>
                    <div className="bg-ink text-paper rounded-xl py-3 text-center font-bold text-sm">
                      👆 BASILI TUT & GÖR
                    </div>
                  </div>

                  {/* Arka yüz */}
                  <div
                    className={`absolute inset-0 backface-hidden rotate-y-180 nb-border nb-shadow-lg rounded-2xl flex flex-col items-center justify-center p-6 text-center overflow-hidden ${r.color}`}
                  >
                    <span className="text-6xl mb-3">{r.emoji}</span>
                    <h3 className="font-display text-4xl leading-tight">{r.name.toLocaleUpperCase('tr')}</h3>
                    <p className="text-sm font-semibold leading-snug mt-3">{r.desc}</p>
                    {p.role === 'vampir' && otherVampires.length > 0 && (
                      <div className="mt-4 bg-paper nb-border rounded-xl px-3 py-2 w-full">
                        <p className="text-xs font-bold">DİĞER VAMPİRLER</p>
                        <p className="font-display text-base break-words">
                          {otherVampires.map((v) => v.name).join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={nextReveal}
              disabled={!hasSeen}
              className="nb-btn bg-pop-yellow w-full py-4 text-base mt-5 flex items-center justify-center gap-2"
            >
              {!hasSeen ? (
                'Önce rolüne bak'
              ) : (
                <>
                  {revealIndex + 1 < players.length ? 'Sıradaki Oyuncu' : 'Herkes Gördü'}
                  <ArrowRight className="w-5 h-5" strokeWidth={3} />
                </>
              )}
            </button>
          </div>
        );
      })()}

      {/* ============ TELEFONU ANLATICIYA VER ============ */}
      {phase === 'handoff' && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col justify-center gap-6">
            <div className="nb-box bg-pop-yellow p-6 text-center animate-nb-pop">
              <span className="text-6xl">📱</span>
              <h2 className="font-display text-3xl leading-tight mt-3">TELEFONU ANLATICIYA VERİN</h2>
              <p className="text-sm font-semibold mt-3">
                Bundan sonra telefon anlatıcıda kalır. Anlatıcı rolleri görebilir, ekranı kimseye göstermesin!
              </p>
            </div>
          </div>
          <button
            onClick={() => startNight(players)}
            className="nb-btn bg-pop-purple w-full py-4 text-lg mt-6 flex items-center justify-center gap-2"
          >
            <Moon className="w-5 h-5" strokeWidth={3} />
            İlk Geceyi Başlat
          </button>
        </div>
      )}

      {/* ============ GECE ============ */}
      {phase === 'night' && (
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <span className="bg-ink text-paper rounded-lg px-3 py-1 font-display text-sm flex items-center gap-2">
              <Moon className="w-4 h-4" strokeWidth={3} /> GECE {nightNum}
            </span>
            <span className="text-xs font-bold">
              Adım {nightStep + 1}/{nightSteps.length}
            </span>
          </div>

          <div className="flex-1 flex flex-col gap-5">
            {currentStep === 'sleep' && (
              <>
                <div className="text-center text-6xl mt-4">🌙</div>
                <Script>Herkes gözlerini kapatsın. Köy derin bir uykuya dalıyor...</Script>
              </>
            )}

            {currentStep === 'vampir' && (
              <>
                <Script>
                  Vampirler uyansın{nightNum === 1 ? ' ve birbirinizi tanıyın' : ''}. Bu gece kimi avlamak
                  istiyorsunuz?
                </Script>
                <PlayerPicker
                  players={alivePlayers}
                  selected={vampTarget}
                  onSelect={setVampTarget}
                  isDisabled={(p) => p.role === 'vampir'}
                />
              </>
            )}

            {currentStep === 'doktor' && (
              <>
                <Script>Vampirler uyusun. Doktor uyansın. Bu gece kimi korumak istiyorsun?</Script>
                <PlayerPicker
                  players={alivePlayers}
                  selected={doctorTarget}
                  onSelect={setDoctorTarget}
                  isDisabled={(p) => p.id === lastProtected}
                />
                {lastProtected !== null && players[lastProtected]?.alive && (
                  <p className="text-xs font-bold text-ink/60">
                    {players[lastProtected].name} dün gece korundu, bu gece korunamaz.
                  </p>
                )}
              </>
            )}

            {currentStep === 'gozcu' && (
              <>
                <Script>Doktor uyusun. Gözcü uyansın. Kimin kimliğini merak ediyorsun?</Script>
                {!seerRevealed ? (
                  <PlayerPicker
                    players={alivePlayers}
                    selected={seerTarget}
                    onSelect={setSeerTarget}
                    isDisabled={(p) => p.role === 'gozcu'}
                  />
                ) : (
                  <div
                    className={`nb-box p-8 text-center animate-nb-pop ${
                      players[seerTarget].role === 'vampir' ? 'bg-pop-red' : 'bg-pop-green'
                    }`}
                  >
                    <p className="font-bold text-sm">{players[seerTarget].name}</p>
                    <h3 className="font-display text-4xl leading-tight mt-1">
                      {players[seerTarget].role === 'vampir' ? 'VAMPİR 🧛' : 'VAMPİR DEĞİL'}
                    </h3>
                    <p className="text-xs font-bold mt-3">Ekranı gözcüye göster</p>
                  </div>
                )}
              </>
            )}

            {currentStep === 'wake' && (
              <>
                <div className="text-center text-6xl mt-4">🌅</div>
                <Script>Herkes uyusun... Ve güneş doğuyor! Herkes gözlerini açsın.</Script>
              </>
            )}
          </div>

          {/* Gece butonları */}
          <div className="mt-6">
            {currentStep === 'sleep' && (
              <button onClick={nextNightStep} className="nb-btn bg-pop-purple w-full py-4 text-base">
                Herkes Uyudu
              </button>
            )}
            {currentStep === 'vampir' && (
              <button
                onClick={nextNightStep}
                disabled={vampTarget === null}
                className="nb-btn bg-pop-red text-paper w-full py-4 text-base"
              >
                {vampTarget === null ? 'Kurban seçin' : `${players[vampTarget].name} hedef alındı`}
              </button>
            )}
            {currentStep === 'doktor' && (
              <button
                onClick={nextNightStep}
                disabled={doctorTarget === null}
                className="nb-btn bg-pop-blue w-full py-4 text-base"
              >
                {doctorTarget === null ? 'Korunacak kişiyi seçin' : `${players[doctorTarget].name} korunuyor`}
              </button>
            )}
            {currentStep === 'gozcu' &&
              (!seerRevealed ? (
                <button
                  onClick={() => setSeerRevealed(true)}
                  disabled={seerTarget === null}
                  className="nb-btn bg-pop-purple w-full py-4 text-base"
                >
                  Sonucu Göster
                </button>
              ) : (
                <button onClick={nextNightStep} className="nb-btn bg-pop-purple w-full py-4 text-base">
                  Gözcü Uyusun
                </button>
              ))}
            {currentStep === 'wake' && (
              <button
                onClick={resolveNight}
                className="nb-btn bg-pop-yellow w-full py-4 text-base flex items-center justify-center gap-2"
              >
                <Sun className="w-5 h-5" strokeWidth={3} />
                Sabah Oldu
              </button>
            )}
          </div>
        </div>
      )}

      {/* ============ DUYURU (ölüm / asılma / avcı) ============ */}
      {phase === 'announce' && announce && (() => {
        const dead = announce.deadId !== null ? players[announce.deadId] : null;
        const texts = {
          morning: dead ? `Bu gece vampirler ${dead.name} kişisini öldürdü!` : 'Bu gece kimse ölmedi!',
          lynch: `Köy halkı ${dead?.name} kişisini astı!`,
          noLynch: 'Köy bugün kimseyi asmadı.',
          hunter: `Avcı son nefesinde ${dead?.name} kişisini vurdu!`,
        };
        const emoji = { morning: dead ? '⚰️' : '🎉', lynch: '🪢', noLynch: '🤷', hunter: '🏹' }[announce.kind];
        return (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col justify-center gap-5">
              <div className="text-center text-7xl animate-nb-pop">{emoji}</div>
              <Script>{texts[announce.kind]}</Script>
              {dead && (
                <div className={`nb-box ${ROLES[dead.role].color} p-5 text-center`}>
                  <p className="text-sm font-bold">{dead.name} kişisinin rolü:</p>
                  <h3 className="font-display text-3xl mt-1">
                    {ROLES[dead.role].emoji} {ROLES[dead.role].name.toLocaleUpperCase('tr')}
                  </h3>
                </div>
              )}
            </div>
            <button
              onClick={continueFromAnnounce}
              className="nb-btn bg-pop-yellow w-full py-4 text-base mt-6 flex items-center justify-center gap-2"
            >
              {announce.hunterId !== null ? 'Avcı Ateş Ediyor' : 'Devam'}
              <ArrowRight className="w-5 h-5" strokeWidth={3} />
            </button>
          </div>
        );
      })()}

      {/* ============ AVCI ============ */}
      {phase === 'hunter' && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col gap-5">
            <div className="text-center text-6xl">🏹</div>
            <Script>Avcı, son nefesinde birini yanında götürebilir. Kimi vuruyorsun?</Script>
            <PlayerPicker players={alivePlayers} selected={hunterTarget} onSelect={setHunterTarget} />
          </div>
          <button
            onClick={confirmHunterShot}
            disabled={hunterTarget === null}
            className="nb-btn bg-pop-orange w-full py-4 text-base mt-6"
          >
            {hunterTarget === null ? 'Hedef seçin' : `${players[hunterTarget].name} kişisini vur`}
          </button>
        </div>
      )}

      {/* ============ GÜNDÜZ ============ */}
      {phase === 'day' && (
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <span className="bg-pop-yellow nb-border rounded-lg px-3 py-1 font-display text-sm flex items-center gap-2">
              <Sun className="w-4 h-4" strokeWidth={3} /> GÜN {nightNum}
            </span>
            <span className="text-xs font-bold">{alivePlayers.length} kişi hayatta</span>
          </div>

          <div className="flex-1 flex flex-col gap-5">
            <Script>Tartışma zamanı! Şüphelendiğiniz kişiyi konuşun ve oylamayla birini asın.</Script>

            <div>
              <h3 className="font-display text-base mb-3">KİM ASILACAK?</h3>
              <PlayerPicker players={alivePlayers} selected={voteTarget} onSelect={setVoteTarget} />
              <button
                type="button"
                onClick={() => setVoteTarget('none')}
                className={`w-full mt-2.5 nb-border rounded-xl px-3 py-2.5 font-bold cursor-pointer transition-all ${
                  voteTarget === 'none' ? 'bg-pop-yellow translate-x-[3px] translate-y-[3px]' : 'bg-paper nb-shadow-sm'
                }`}
              >
                🤷 Kimse asılmasın
              </button>
            </div>

            {deadPlayers.length > 0 && (
              <div>
                <h3 className="font-display text-sm mb-2 text-ink/60">ÖLENLER</h3>
                <div className="flex flex-wrap gap-2">
                  {deadPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="bg-paper/60 border-2 border-ink/40 rounded-lg px-2 py-0.5 text-sm font-bold line-through decoration-2"
                    >
                      {ROLES[p.role].emoji} {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={confirmVote}
            disabled={voteTarget === null}
            className="nb-btn bg-pop-red text-paper w-full py-4 text-base mt-6 flex items-center justify-center gap-2"
          >
            {voteTarget === null
              ? 'Oylama sonucunu seçin'
              : voteTarget === 'none'
              ? 'Geceye Geç'
              : `${players[voteTarget].name} kişisini as`}
          </button>
        </div>
      )}

      {/* ============ OYUN SONU ============ */}
      {phase === 'gameover' && winner && (() => {
        const info = {
          koy: { title: 'KÖYLÜLER KAZANDI!', emoji: '🧑‍🌾', color: 'bg-pop-green', text: 'Tüm vampirler yakalandı.' },
          vampir: {
            title: 'VAMPİRLER KAZANDI!',
            emoji: '🧛',
            color: 'bg-pop-red',
            text: 'Vampirler köyü ele geçirdi.',
          },
          deli: { title: 'DELİ KAZANDI!', emoji: '🤪', color: 'bg-pop-yellow', text: 'Köy halkı Deli’yi astı, herkesi kandırdı!' },
        }[winner];
        return (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 flex flex-col gap-5">
              <div className={`nb-box ${info.color} p-6 text-center animate-nb-pop`}>
                <span className="text-6xl">{info.emoji}</span>
                <h2 className="font-display text-3xl leading-tight mt-2">{info.title}</h2>
                <p className="text-sm font-bold mt-2">{info.text}</p>
              </div>

              <div>
                <h3 className="font-display text-base mb-3">ROLLER</h3>
                <ul className="space-y-2">
                  {players.map((p) => (
                    <li
                      key={p.id}
                      className={`bg-paper nb-border rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${
                        p.alive ? '' : 'opacity-60'
                      }`}
                    >
                      <span className={`font-bold truncate ${p.alive ? '' : 'line-through decoration-2'}`}>
                        {p.name}
                      </span>
                      <RoleBadge role={p.role} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4 mt-6">
              <button
                onClick={startGame}
                className="nb-btn bg-pop-pink w-full py-4 text-lg flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" strokeWidth={3} />
                Yeni Oyun
              </button>
              <button
                onClick={() => setPhase('setup')}
                className="nb-btn bg-paper w-full py-3 text-sm flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" strokeWidth={3} />
                Kuruluma Dön
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
