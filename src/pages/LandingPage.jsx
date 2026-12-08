import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-dvh max-w-2xl mx-auto px-5 py-12 flex flex-col items-center justify-center text-center">
      <div className="inline-block nb-border nb-shadow-sm bg-pop-yellow rounded-full px-3.5 py-1 text-xs font-bold -rotate-2 mb-6">
        ★ ARKADAŞLARLA PARTİ OYUNLARI
      </div>

      <h1 className="font-display text-[3rem] sm:text-[4rem] leading-none tracking-tight">
        <span className="inline-block bg-pop-purple nb-border nb-shadow-lg px-5 py-3 -rotate-1 rounded-2xl">
          PARTİNYO
        </span>
      </h1>

      <p className="mt-6 text-base sm:text-lg font-semibold text-ink/80 max-w-md">
        Tek telefonla, internetsiz oynanan arkadaş parti oyunları. Hemen bir oyun seç ve başla.
      </p>

      <Link
        to="/oyna"
        className="mt-8 nb-btn bg-pop-yellow px-7 py-4 text-base inline-flex items-center gap-2.5"
      >
        Hemen Oyna <ArrowRight className="w-5 h-5" strokeWidth={3} />
      </Link>
    </div>
  );
}
