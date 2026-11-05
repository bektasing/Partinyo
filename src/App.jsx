import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  ShieldAlert,
  Users,
  Smartphone,
  Sparkles,
  Lock,
  ChevronRight
} from 'lucide-react';
import ImposterGame from './components/ImposterGame';

const GAMES = [
  {
    id: 'imposter',
    title: 'İmposter Kim?',
    description:
      'Herkes gizli kelimeyi bilir ama 1 kişi sadece ipucunu görür! Telefonu dolaştır, kelimeni söyle ve aranızdaki casusu yakala.',
    players: '3 - 10 Kişi',
    device: 'Tek Telefon',
    badge: 'Popüler',
    available: true,
    gradient: 'from-rose-500/20 via-pink-500/10 to-slate-900',
    border: 'border-rose-500/30 hover:border-rose-500/60',
    iconBg: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  },
  {
    id: 'coming-soon-1',
    title: 'Yasaklı Kelime',
    description:
      'Yasaklı kelimeleri kullanmadan takım arkadaşlarına anahtar kelimeyi en hızlı şekilde anlat!',
    players: '4+ Kişi',
    device: 'Tek Telefon',
    badge: 'Yakında',
    available: false,
    gradient: 'from-slate-900 to-slate-900/60',
    border: 'border-slate-800/80',
    iconBg: 'bg-slate-800 text-slate-500 border-slate-700',
  },
  {
    id: 'coming-soon-2',
    title: 'Kim Daha Çok?',
    description:
      'Grubun enlerini seçmeye hazır mısınız? Soruyu oku ve aynı anda parmakla göster!',
    players: '3 - 12 Kişi',
    device: 'Tek Telefon',
    badge: 'Yakında',
    available: false,
    gradient: 'from-slate-900 to-slate-900/60',
    border: 'border-slate-800/80',
    iconBg: 'bg-slate-800 text-slate-500 border-slate-700',
  }
];

export default function App() {
  const [activeGame, setActiveGame] = useState(null);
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
      localStorage.setItem('oyun_gecesi_players', JSON.stringify(savedPlayers));
    } catch {
      // ignore storage errors
    }
  }, [savedPlayers]);

  if (activeGame === 'imposter') {
    return (
      <ImposterGame
        onBack={() => setActiveGame(null)}
        savedPlayers={savedPlayers}
        setSavedPlayers={setSavedPlayers}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col max-w-md mx-auto px-4 py-8">
      {/* Header */}
      <header className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-300 text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>ARKADAŞLARLA PARTİ OYUNLARI</span>
        </div>
        <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-violet-300 bg-clip-text text-transparent flex items-center justify-center gap-2.5">
          <Gamepad2 className="w-9 h-9 text-violet-400" />
          Oyun Gecesi
        </h1>
        <p className="text-sm text-slate-400 mt-2">
          İstediğin oyunu seç, arkadaşlarını ekle ve hemen oynamaya başla!
        </p>
      </header>

      {/* Games List */}
      <main className="flex-1 space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Oyun Listesi
          </h2>
          {savedPlayers.length > 0 && (
            <span className="text-xs text-slate-500 font-medium">
              {savedPlayers.length} kayıtlı oyuncu hazır
            </span>
          )}
        </div>

        {GAMES.map((game) => (
          <div
            key={game.id}
            onClick={() => game.available && setActiveGame(game.id)}
            className={`relative rounded-3xl p-5 bg-gradient-to-br ${game.gradient} border ${game.border} transition-all ${
              game.available
                ? 'cursor-pointer active:scale-[0.99] shadow-lg'
                : 'opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${game.iconBg}`}
                >
                  {game.available ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : (
                    <Lock className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold text-white">
                      {game.title}
                    </h3>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        game.available
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {game.badge}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {game.players}
                    </span>
                    <span className="flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5" />
                      {game.device}
                    </span>
                  </div>
                </div>
              </div>

              {game.available && (
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {game.description}
            </p>
          </div>
        ))}
      </main>

      <footer className="mt-8 text-center text-xs text-slate-600">
        Oyun Gecesi • Yeni oyunlar yakında eklenecek
      </footer>
    </div>
  );
}
