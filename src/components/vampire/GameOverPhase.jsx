import React from 'react';
import { RotateCcw, Users } from 'lucide-react';
import ConfirmButton from '../ConfirmButton';
import { ROLES } from '../../data/vampireRoles';

const WINNER_INFO = {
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
};

export default function GameOverPhase({ winner, players, startGame, onBackToSetup }) {
  const info = WINNER_INFO[winner];
  if (!info) return null;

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
                  <span className={`truncate ${p.alive ? '' : 'line-through'}`}>{p.name}</span>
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
          onClick={onBackToSetup}
          className="nb-btn bg-paper w-full py-3 text-xs flex items-center justify-center gap-2"
        >
          <Users className="w-4 h-4" strokeWidth={3} />
          Kuruluma ve Rol Ayarlarına Dön
        </button>
      </div>
    </div>
  );
}
