import React from 'react';
import { ArrowRight, Fingerprint, Moon } from 'lucide-react';
import ConfirmButton from '../ConfirmButton';
import { ROLES } from '../../data/vampireRoles';
import { playGameSound } from '../../utils/sound';

export function RevealPhase({
  players,
  revealIndex,
  isHolding,
  setIsHolding,
  hasSeen,
  setHasSeen,
  nextReveal,
  soundEnabled,
}) {
  const p = players[revealIndex];
  if (!p) return null;
  const r = ROLES[p.role];
  const otherVampires = players.filter((x) => x.role === 'vampir' && x.id !== p.id);

  const handleHoldStart = (e) => {
    e.preventDefault();
    if (!isHolding) playGameSound('flip', soundEnabled);
    setIsHolding(true);
    setHasSeen(true);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      {/* İlerleme */}
      <div className="shrink-0">
        <div className="flex gap-1 mb-4">
          {players.map((_, i) => (
            <div
              key={i}
              className={`h-2.5 flex-1 nb-border rounded-full ${
                i < revealIndex ? 'bg-ink' : i === revealIndex ? 'bg-pop-yellow' : 'bg-paper'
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
            </span>{' '}
            kişisine ver
          </h2>
        </div>
      </div>

      {/* Kart */}
      <div className="flex-1 min-h-0 py-2 flex items-center justify-center">
        <div
          key={revealIndex}
          onMouseDown={handleHoldStart}
          onTouchStart={handleHoldStart}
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
                <p className="text-xs font-semibold leading-snug mt-2 max-w-[220px]">{r.desc}</p>

                {p.role === 'vampir' && otherVampires.length > 0 && (
                  <div className="mt-3 bg-paper nb-border rounded-xl p-2 w-full text-left">
                    <p className="text-[10px] font-bold text-ink/70 uppercase">DİĞER VAMPİRLER</p>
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
}

export function NightHandoffPhase({ narratorMode, startNight }) {
  return (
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
  );
}
