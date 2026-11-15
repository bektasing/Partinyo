import React, { useState, useEffect } from 'react';
import { Users, Smartphone, ArrowRight, Lock, Drama, Ban, Hand, Moon } from 'lucide-react';
import ImposterGame from './components/ImposterGame';
import VampireGame from './components/VampireGame';
import TabooGame from './components/TabooGame';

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
  {
    id: 'kim-daha-cok',
    title: 'Kim Daha Çok?',
    description: 'Soruyu oku, herkes aynı anda birini göstersin!',
    players: '3-12 Kişi',
    device: 'Tek Telefon',
    available: false,
    color: 'bg-pop-green',
    icon: Hand,
    tilt: '-rotate-1',
  },
];

export default function App() {
  const [activeGame, setActiveGame] = useState(() => {
    try {
      return localStorage.getItem('oyun_gecesi_active_game') || null;
    } catch {
      return null;
    }
  });

  const [savedPlayers, setSavedPlayers] = useState(() => {
    try {
      const raw = localStorage.getItem('oyun_gecesi_players');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      if (activeGame) {
        localStorage.setItem('oyun_gecesi_active_game', activeGame);
      } else {
        localStorage.removeItem('oyun_gecesi_active_game');
      }
    } catch {
      // depolama hatalarını yok say
    }
  }, [activeGame]);

  useEffect(() => {
    try {
      localStorage.setItem('oyun_gecesi_players', JSON.stringify(savedPlayers));
    } catch {
      // depolama hatalarını yok say
    }
  }, [savedPlayers]);

  const handleBackToLobby = () => {
    try {
      localStorage.removeItem('oyun_gecesi_active_game');
      localStorage.removeItem('oyun_gecesi_vampire_state');
      localStorage.removeItem('oyun_gecesi_imposter_state');
      localStorage.removeItem('oyun_gecesi_taboo_state');
    } catch {}
    setActiveGame(null);
  };

  if (activeGame === 'imposter') {
    return (
      <ImposterGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
      />
    );
  }

  if (activeGame === 'vampir-koylu') {
    return (
      <VampireGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
      />
    );
  }

  if (activeGame === 'yasakli-kelime') {
    return (
      <TabooGame
        onBack={handleBackToLobby}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
      />
    );
  }

  return (
    <div className="min-h-dvh max-w-md mx-auto px-5 py-8 flex flex-col">
      {/* Logo / Başlık */}
      <header className="mb-10 mt-2">
        <div className="inline-block nb-border nb-shadow-sm bg-pop-yellow rounded-full px-3 py-1 text-xs font-bold mb-4 -rotate-2">
          ★ ARKADAŞLARLA PARTİ OYUNLARI
        </div>

        <h1 className="font-display text-[3.4rem] leading-[0.9] tracking-tight">
          OYUN
          <br />
          <span className="inline-block bg-pop-purple nb-border nb-shadow px-3 mt-2 rotate-1 rounded-xl">
            GECESİ
          </span>
        </h1>

        <p className="mt-5 text-base font-semibold text-ink/80 max-w-xs">
          Bir oyun seç, arkadaşlarını topla, telefonu ortaya koy.
        </p>
      </header>

      {/* Oyun Listesi */}
      <main className="flex-1">
        <div className="flex items-end justify-between mb-4">
          <h2 className="font-display text-xl">OYUNLAR</h2>
          {savedPlayers.length > 0 && (
            <span className="text-xs font-bold bg-paper nb-border rounded-full px-2.5 py-0.5">
              {savedPlayers.length} oyuncu kayıtlı
            </span>
          )}
        </div>

        <div className="space-y-5">
          {GAMES.map((game) => {
            const Icon = game.icon;
            return (
              <button
                key={game.id}
                type="button"
                disabled={!game.available}
                onClick={() => game.available && setActiveGame(game.id)}
                className={`group relative w-full text-left nb-box ${game.color} p-5 transition-transform duration-100 ${
                  game.available
                    ? `${game.tilt} cursor-pointer hover:rotate-0 hover:-translate-y-1 active:translate-x-1 active:translate-y-1 active:shadow-none`
                    : 'opacity-60 grayscale-[40%] cursor-not-allowed'
                }`}
              >
                {!game.available && (
                  <span className="absolute -top-3 right-4 bg-ink text-paper text-[11px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1 rotate-3">
                    <Lock className="w-3 h-3" /> YAKINDA
                  </span>
                )}
                {game.available && (
                  <span className="absolute -top-3 right-4 bg-pop-yellow nb-border text-[11px] font-bold px-2.5 py-0.5 rounded-md rotate-3">
                    OYNA!
                  </span>
                )}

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
                  {game.available && (
                    <span className="w-10 h-10 bg-ink text-paper rounded-full flex items-center justify-center group-hover:translate-x-1 transition-transform">
                      <ArrowRight className="w-5 h-5" strokeWidth={3} />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </main>

      <footer className="mt-10 text-center text-xs font-bold text-ink/50">
        OYUN GECESİ © {new Date().getFullYear()} — YENİ OYUNLAR YOLDA
      </footer>
    </div>
  );
}
