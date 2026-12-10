import React from 'react';
import { ArrowRight, Fingerprint, Moon, Sun } from 'lucide-react';
import ConfirmButton from '../ConfirmButton';
import { ROLES } from '../../data/vampireRoles';

export function NightPlayerPhase({
  nightNum,
  nightTurnIndex,
  alivePlayers,
  players,
  currentNightPlayer,
  isPlayerCardOpen,
  setIsPlayerCardOpen,
  currentPick,
  setCurrentPick,
  vampireVotes,
  lastProtected,
  lookoutInspectTarget,
  setLookoutInspectTarget,
  advanceNightPlayer,
  gridColsClass,
}) {
  if (!currentNightPlayer) return null;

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
              <span className="bg-pop-yellow nb-border px-2 rounded-md inline-block">{p.name}</span>{' '}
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

      {/* Orta Alan */}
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
            {/* Gece hamlesi olmayanlar */}
            {!isVamp && !isDoc && !isSeer && !isSheriff && (
              <div className={`nb-box ${role.color} p-5 text-center`}>
                <span className="text-5xl block mb-2">{role.emoji}</span>
                <h4 className="font-display text-2xl">{role.name.toUpperCase()}</h4>
                <p className="text-xs font-bold mt-3 leading-relaxed">
                  Bu gece yapman gereken bir hamle yok. Şüphe çekmemek için birkaç saniye ekrana bak,
                  ardından aşağıdaki butona basıp telefonu sıradaki kişiye ver!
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
                        className={`nb-border rounded-xl p-2 text-xs font-bold text-ink cursor-pointer transition-colors ${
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

                {Boolean(
                  lastProtected && lastProtected[p.id] !== undefined && players[lastProtected[p.id]]?.alive
                ) && (
                  <p className="text-[11px] font-bold text-pop-red mb-2 bg-paper nb-border rounded-lg p-1.5">
                    ⚠ {players[lastProtected[p.id]].name} dün gece korundu, bu gece korunamaz.
                  </p>
                )}

                <div className={`grid ${gridColsClass}`}>
                  {alivePlayers.map((target) => {
                    const disabled = Boolean(
                      lastProtected && lastProtected[p.id] !== undefined && target.id === lastProtected[p.id]
                    );
                    return (
                      <button
                        key={target.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setCurrentPick(target.id)}
                        className={`nb-border rounded-xl p-2 text-xs font-bold text-ink transition-colors ${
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
                      {players[lookoutInspectTarget].role === 'vampir' ? 'VAMPİR! 🧛' : 'MASUM 🧑‍🌾'}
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
                    <p className="text-[11px] font-bold opacity-80">Kalan Mermi: {p.bullets} adet</p>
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
                                currentPick === target.id ? 'bg-pop-red text-paper' : 'bg-paper'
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
}

export function NightNarratorPhase({
  nightNum,
  narratorSteps,
  safeNarratorStep,
  activeNarratorStep,
  setNarratorStep,
  alivePlayers,
  players,
  vampireTarget,
  setVampireTarget,
  narratorDoctorTargets,
  setNarratorDoctorTargets,
  narratorSheriffTargets,
  setNarratorSheriffTargets,
  lastProtected,
  lookoutInspectTarget,
  setLookoutInspectTarget,
  resolveNarratorNight,
  gridColsClass,
}) {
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
                      vampireTarget === target.id ? 'bg-pop-yellow text-ink' : 'bg-paper text-ink'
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
                  {players[lookoutInspectTarget].role === 'vampir' ? 'VAMPİR 🧛' : 'MASUM 🧑‍🌾'}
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
                onClick={() => setNarratorSheriffTargets((prev) => ({ ...prev, [sheriffId]: null }))}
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
            <span>{needsNarratorPick ? 'Önce seçim yapın' : 'Geceyi Bitir, Sabahı Başlat'}</span>
          </ConfirmButton>
        )}
      </div>
    </div>
  );
}
