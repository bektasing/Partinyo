import React, { useState, useEffect, useRef } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import {
  isFullscreenSupported,
  registerNativeBackHandler,
} from '../utils/platform';

let activeGuardCount = 0;

/**
 * Oyun içindeyken:
 * 1) Sayfa kaydırmasını (html/body scroll) tamamen kilitler.
 * 2) Tarayıcı geri tuşuna veya ekran kenarından kaydırma hareketine yanlışlıkla basıldığında
 *    siteden çıkmayı engeller ve oyun içi geri/çıkış onayını tetikler.
 * 3) Uzun basmada tarayıcı sağ tık / kopyala menüsünün çıkmasını engeller.
 */
export function useBrowserGuard(onBackAttempt) {
  const callbackRef = useRef(onBackAttempt);
  useEffect(() => {
    callbackRef.current = onBackAttempt;
  }, [onBackAttempt]);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    activeGuardCount += 1;

    // Tarayıcı geri tuşu / kenar kaydırma koruması (yalnızca oyun aktifken)
    if (!window.history.state?.partinyoGuard) {
      window.history.pushState(
        { ...(window.history.state || {}), partinyoGuard: true },
        ''
      );
    }

    const handlePopState = () => {
      window.history.pushState(
        { ...(window.history.state || {}), partinyoGuard: true },
        ''
      );
      if (callbackRef.current) callbackRef.current();
    };

    const handleContextMenu = (e) => {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('contextmenu', handleContextMenu);
    const removeNativeBack = registerNativeBackHandler(() => {
      if (callbackRef.current) callbackRef.current();
    });

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('contextmenu', handleContextMenu);
      removeNativeBack();

      activeGuardCount = Math.max(0, activeGuardCount - 1);
      // Oyun kapandığında eklenen koruma kaydını temizle (StrictMode çift mount'a dayanıklı)
      setTimeout(() => {
        if (activeGuardCount === 0 && window.history.state?.partinyoGuard) {
          window.history.back();
        }
      }, 0);
    };
  }, []);
}

/**
 * Tarayıcı adres çubuğunu ve alt navigasyon tuşlarını gizlemek için Tam Ekran butonu
 */
export function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(isFullscreenSupported());

    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  if (!supported) return null;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch {
      // Kullanıcı veya tarayıcı izin vermezse sessizce geç
    }
  };

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Yap (Tarayıcı Tuşlarını Gizle)'}
      aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Yap'}
      className="nb-btn bg-paper p-2 text-xs flex items-center justify-center"
    >
      {isFullscreen ? (
        <Minimize2 className="w-4 h-4" strokeWidth={3} />
      ) : (
        <Maximize2 className="w-4 h-4" strokeWidth={3} />
      )}
    </button>
  );
}
