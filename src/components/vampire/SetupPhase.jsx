import React from 'react';
import { Plus, Minus, X, Users, BookOpen, Play, Drama } from 'lucide-react';
import ConfirmButton from '../ConfirmButton';
import { ROLES, ROLE_ORDER, RULE_CATEGORIES, TEAM_LABELS } from '../../data/vampireRoles';

const PLAYER_COLORS = [
  'bg-pop-yellow',
  'bg-pop-blue',
  'bg-pop-green',
  'bg-pop-orange',
  'bg-pop-purple',
  'bg-pop-pink',
];

export default function SetupPhase({
  setupTab,
  setSetupTab,
  newPlayerName,
  setNewPlayerName,
  addPlayer,
  removePlayer,
  savedPlayers,
  errorMsg,
  narratorMode,
  setNarratorMode,
  customRoles,
  totalConfiguredRoles,
  resetToDefaultRoles,
  autoBalanceVillagers,
  adjustRoleCount,
  setupError,
  startGame,
  minPlayers,
  maxPlayers,
}) {
  const n = savedPlayers.length;

  return (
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
              className={`nb-border rounded-xl py-2.5 font-display text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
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
              disabled={n >= maxPlayers || !newPlayerName.trim()}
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
              className={`nb-border px-3 py-1.5 rounded-xl font-display text-xs cursor-pointer transition-colors ${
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
              KÖY HALKI ({n}/{maxPlayers})
            </span>
            <span className="text-[11px] font-bold text-ink/60">En az {minPlayers} kişi</span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar mb-3">
            {n === 0 ? (
              <div className="border-3 border-dashed border-ink rounded-2xl py-10 text-center bg-paper/60">
                <div className="text-4xl mb-2">🏘️</div>
                <p className="font-bold">Henüz oyuncu eklenmedi</p>
                <p className="text-xs font-medium text-ink/60">En az {minPlayers} arkadaşını ekle</p>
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
        {n < minPlayers ? (
          `${minPlayers - n} Kişi Daha Ekle`
        ) : (
          <>
            <Play className="w-5 h-5 fill-current" strokeWidth={3} />
            Oyunu Başlat ({n} Oyuncu)
          </>
        )}
      </ConfirmButton>
    </div>
  );
}
