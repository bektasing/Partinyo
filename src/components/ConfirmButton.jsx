import React, { useState, useEffect } from 'react';
import { triggerHaptic } from '../utils/platform';

function getAppSettings() {
  try {
    const raw = localStorage.getItem('oyun_gecesi_settings');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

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
        const settings = getAppSettings();
        const useDoubleConfirm = settings.doubleConfirm !== false;
        const useVibration = settings.vibrationEnabled !== false;

        if (!useDoubleConfirm) {
          if (useVibration) triggerHaptic('medium');
          onConfirm();
          return;
        }

        if (armed) {
          if (useVibration) triggerHaptic('heavy');
          setArmed(false);
          onConfirm();
        } else {
          if (useVibration) triggerHaptic('light');
          setArmed(true);
        }
      }}
      className={`${className} ${armed ? 'bg-pop-yellow! text-ink! animate-nb-pop' : ''}`}
    >
      {armed ? <span>⚠ {confirmText}</span> : children}
    </button>
  );
}
