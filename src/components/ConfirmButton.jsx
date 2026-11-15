import React, { useState, useEffect } from 'react';

// Yanlışlıkla basılmasını önleyen çift doğrulamalı buton:
// İlk dokunuş "emin misin?" uyarısına geçer, ikinci dokunuş işlemi onaylar.
export default function ConfirmButton({
  onConfirm,
  disabled = false,
  className = '',
  confirmText = 'Emin misin? Tekrar dokun',
  children,
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);

  useEffect(() => {
    if (disabled) setArmed(false);
  }, [disabled]);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
      className={`${className} ${armed ? 'bg-pop-yellow! text-ink! animate-nb-pop' : ''}`}
    >
      {armed ? <span>⚠ {confirmText}</span> : children}
    </button>
  );
}
