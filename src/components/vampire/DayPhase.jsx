import React from 'react';
import { ArrowRight, Sun, Volume2, Skull } from 'lucide-react';
import ConfirmButton from '../ConfirmButton';
import { ROLES } from '../../data/vampireRoles';

export function MorningReportPhase({ morningReport, pendingHunters, finishMorningReport }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <span className="bg-pop-yellow nb-border rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
            <Sun className="w-4 h-4" /> GÜNEŞ DOĞDU!
          </span>
          <span className="text-xs font-bold text-ink/70">Ölen: {morningReport.dead.length} kişi</span>
        </div>

        <div className="bg-paper nb-box p-4 mb-4">
          <div className="flex items-center gap-2 text-xs font-display text-pop-red mb-2">
            <Volume2 className="w-4 h-4" />
            <span>GRUP HALİNDE YÜKSEK SESLE OKUYUN</span>
          </div>
          <h3 className="font-display text-2xl leading-tight mb-2">Köyde Sabah Oldu...</h3>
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
  );
}

export function HunterRevengePhase({
  players,
  alivePlayers,
  currentHunterId,
  hunterTarget,
  setHunterTarget,
  confirmHunterShot,
  onNoTargetsContinue,
  gridColsClass,
}) {
  if (currentHunterId === null) return null;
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
                  className={`nb-border rounded-xl p-3 text-xs font-bold cursor-pointer transition-colors ${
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
          onClick={onNoTargetsContinue}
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
            {hunterTarget === null ? 'Hedef Seçin' : `${players[hunterTarget]?.name} Kişisini Vur!`}
          </span>
        </ConfirmButton>
      )}
    </div>
  );
}

export function DayPhase({
  nightNum,
  alivePlayers,
  deadPlayers,
  players,
  voteTarget,
  setVoteTarget,
  confirmVote,
  gridColsClass,
}) {
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
        <div className="flex items-center justify-between mb-3">
          <span className="bg-pop-yellow nb-border rounded-lg px-2.5 py-1 text-xs font-display flex items-center gap-1.5">
            <Sun className="w-4 h-4" /> GÜNDÜZ {nightNum}
          </span>
          <span className="text-xs font-bold text-ink/70">{alivePlayers.length} kişi hayatta</span>
        </div>

        <div className="bg-pop-purple/15 nb-box p-3.5 mb-4 text-left">
          <h3 className="font-display text-base">KÖY TOPLANTISI</h3>
          <p className="text-xs font-semibold text-ink/80 mt-1 leading-snug">
            Şüpheli hareketleri tartışın, herkes kendini savunsun ve günün sonunda birini asmak için
            oy kullanın.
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
                className={`nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-colors ${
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
            className={`w-full nb-border rounded-xl p-2.5 text-xs font-bold cursor-pointer transition-colors ${
              voteTarget === 'none' ? 'bg-pop-green text-ink' : 'bg-paper text-ink'
            }`}
          >
            🤷 Bugün Kimse Asılmasın (Pas Geç)
          </button>
        </div>

        {deadPlayers.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] font-bold text-ink/60 mb-1.5 uppercase">MEZARLIK (ÖLENLER)</p>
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
  );
}
