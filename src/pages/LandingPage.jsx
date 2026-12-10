import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Drama,
  Moon,
  Ban,
  WifiOff,
  ShieldCheck,
  Smartphone,
  Check,
} from 'lucide-react';

const HERO_BADGES = [
  '%100 Ücretsiz',
  'Sıfır Reklam',
  'Çevrimdışı Çalışır',
];

const SHOWCASE_GAMES = [
  {
    id: 'imposter',
    title: 'İmposter Kim?',
    description:
      'Herkes aynı gizli kelimeyi görür, tek kişi hariç. Blöf yapanı yakala.',
    badges: ['3–10 Kişi', '360 Kelime'],
    color: 'bg-pop-pink',
    tilt: 'md:-rotate-1',
    icon: Drama,
    to: '/oyna?game=imposter',
  },
  {
    id: 'vampir-koylu',
    title: 'Vampir Köylü',
    description:
      'Anlatıcıya gerek yok. Telefon elden ele döner, gece kararlar verilir.',
    badges: ['4–20 Kişi', '7 Rol', 'Anlatıcısız'],
    color: 'bg-pop-purple',
    tilt: 'md:rotate-1',
    icon: Moon,
    to: '/oyna?game=vampir-koylu',
  },
  {
    id: 'yasakli-kelime',
    title: 'Tabu',
    description:
      'Yasaklı kelimelere düşmeden anlat, rakip gözcüyü atlat.',
    badges: ['4+ Kişi', '500 Kart'],
    color: 'bg-pop-orange',
    tilt: 'md:-rotate-1',
    icon: Ban,
    to: '/oyna?game=yasakli-kelime',
  },
];

const WHY_ITEMS = [
  {
    title: 'İnternetsiz Çalışır',
    description:
      'Uçakta, kampta veya çekmeyen kafede telefon elden ele döner.',
    icon: WifiOff,
    iconBg: 'bg-pop-green',
  },
  {
    title: 'Elden Ele Koruma',
    description:
      'Yanlışlıkla çıkma ve başkasının rolünü görme kazalarına karşı korumalı.',
    icon: ShieldCheck,
    iconBg: 'bg-pop-yellow',
  },
  {
    title: 'Yakında Mağazalarda',
    description:
      'App Store ve Google Play sürümleri yolda; şimdilik tarayıcıdan ana ekrana ekleyebilirsin.',
    icon: Smartphone,
    iconBg: 'bg-pop-blue text-paper',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-hidden flex flex-col">
      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-6 sm:py-8 flex-1 flex flex-col">
        {/* 1. Üst Bar (Navbar) */}
        <header className="flex items-center justify-between gap-4 pb-8 sm:pb-12">
          <Link
            to="/"
            className="inline-block font-display text-xl sm:text-2xl leading-none tracking-tight bg-pop-purple nb-border nb-shadow-sm px-3.5 py-2 -rotate-1 rounded-xl hover:rotate-0 transition-transform"
          >
            PARTİNYO
          </Link>

          <Link
            to="/oyna"
            className="nb-btn bg-pop-yellow px-4 sm:px-5 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 shrink-0"
          >
            Hemen Oyna
          </Link>
        </header>

        <main className="flex-1 space-y-14 sm:space-y-20">
          {/* 2. Hero Alanı */}
          <section className="pt-2 sm:pt-4">
            <div className="inline-block nb-border nb-shadow-sm bg-pop-yellow rounded-full px-3.5 py-1 text-xs font-bold -rotate-1 mb-5">
              ★ ARKADAŞLARLA PARTİ OYUNLARI
            </div>

            <h1 className="font-display text-[2.25rem] sm:text-[3.35rem] md:text-[4rem] leading-[1.03] tracking-tight max-w-4xl">
              Tek telefon, sıfır reklam,{' '}
              <span className="inline-block bg-pop-yellow nb-border nb-shadow-sm px-2.5 py-0.5 rounded-xl -rotate-1 mt-1 sm:mt-2">
                sabaha kadar oyun.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-xl font-semibold text-ink/80 max-w-2xl leading-relaxed">
              İmposter Kim, Vampir Köylü ve Tabu. Üyelik yok, indirme yok, internet bile gerekmez.
              Telefonu ortaya koy ve başla.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-5">
              <Link
                to="/oyna"
                className="nb-btn bg-pop-yellow px-7 py-4 text-base sm:text-lg inline-flex items-center justify-center gap-2.5 self-start"
              >
                Oyuna Gir <ArrowRight className="w-5 h-5" strokeWidth={3} />
              </Link>

              <div className="flex flex-wrap items-center gap-2.5">
                {HERO_BADGES.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1.5 bg-paper nb-border nb-shadow-sm rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Oyun Vitrini */}
          <section aria-labelledby="games-heading">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2
                id="games-heading"
                className="font-display text-xl sm:text-2xl tracking-tight"
              >
                ŞU AN OYNANABİLENLER
              </h2>
              <span className="hidden sm:inline-block nb-border bg-paper rounded-full px-3 py-1 text-xs font-bold">
                3 Parti Oyunu
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SHOWCASE_GAMES.map((game) => {
                const Icon = game.icon;
                return (
                  <Link
                    key={game.id}
                    to={game.to}
                    className={`group relative flex flex-col justify-between nb-box ${game.color} p-5 sm:p-6 transition-transform duration-100 ${game.tilt} hover:rotate-0 hover:-translate-x-0.5 hover:-translate-y-1 hover:shadow-[7px_7px_0_0_#111111] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="w-14 h-14 bg-paper nb-border rounded-xl flex items-center justify-center shrink-0">
                          <Icon className="w-7 h-7" strokeWidth={2.5} />
                        </div>

                        <div className="flex flex-wrap justify-end gap-1.5">
                          {game.badges.map((badge) => (
                            <span
                              key={badge}
                              className="bg-paper nb-border rounded-md px-2 py-0.5 text-[11px] font-bold leading-tight"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      </div>

                      <h3 className="font-display text-2xl leading-tight">{game.title}</h3>
                      <p className="mt-2.5 text-sm sm:text-[15px] font-semibold leading-snug text-ink/90">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t-2 border-ink/15 flex items-center justify-between">
                      <span className="font-display text-sm uppercase tracking-wide">
                        Oyna
                      </span>
                      <span className="w-10 h-10 bg-ink text-paper rounded-full flex items-center justify-center group-hover:translate-x-1 transition-transform">
                        <ArrowRight className="w-5 h-5" strokeWidth={3} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 4. Neden Partinyo? */}
          <section aria-labelledby="why-heading">
            <h2
              id="why-heading"
              className="font-display text-xl sm:text-2xl tracking-tight mb-6"
            >
              NEDEN PARTİNYO?
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WHY_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="nb-box bg-paper p-5 flex flex-col gap-3"
                  >
                    <div
                      className={`w-12 h-12 ${item.iconBg} nb-border rounded-xl flex items-center justify-center`}
                    >
                      <Icon className="w-6 h-6" strokeWidth={2.5} />
                    </div>
                    <h3 className="font-display text-lg leading-tight">{item.title}</h3>
                    <p className="text-sm font-medium text-ink/80 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-16 sm:mt-20 pt-6 border-t-[3px] border-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-base bg-pop-purple nb-border px-2.5 py-1 rounded-lg">
              PARTİNYO
            </span>
            <span className="text-xs sm:text-sm font-bold text-ink/75">
              Ücretsiz &amp; reklamsız parti oyunları
            </span>
          </div>

          <Link
            to="/oyna"
            className="inline-flex items-center gap-1.5 text-sm font-display uppercase hover:underline underline-offset-4 self-start sm:self-auto"
          >
            Hemen Oyna <ArrowRight className="w-4 h-4" strokeWidth={3} />
          </Link>
        </footer>
      </div>
    </div>
  );
}
