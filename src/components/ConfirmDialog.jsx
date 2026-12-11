import React, { useEffect } from 'react';

// Tarayıcı bildirimi yerine oyunun içinde görünen onay paneli (tüm oyunlarda ortak)
export default function ConfirmDialog({
  open,
  title = 'Emin misin?',
  message,
  confirmLabel = 'Evet',
  cancelLabel = 'Vazgeç',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-[max(1.25rem,env(safe-area-inset-left))] pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-ink/60"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-nb-pop w-full max-w-sm nb-box bg-pop-yellow p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-4xl mb-2">⚠️</div>
        <h3 className="font-display text-2xl leading-tight">{title}</h3>
        {message && <p className="text-sm font-semibold mt-2 leading-snug">{message}</p>}

        <div className="grid grid-cols-2 gap-3 mt-5">
          <button
            type="button"
            onClick={onCancel}
            className="nb-btn bg-paper py-3 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="nb-btn bg-pop-red text-paper py-3 text-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
