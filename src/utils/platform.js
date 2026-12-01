import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { KeepAwake } from '@capacitor-community/keep-awake';

export function isNativePlatform() {
  return Capacitor.isNativePlatform();
}

export function isHapticsSupported() {
  if (isNativePlatform()) return true;
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function isFullscreenSupported() {
  if (isNativePlatform()) return false;
  return Boolean(
    typeof document !== 'undefined' &&
      (document.fullscreenEnabled || document.webkitFullscreenEnabled)
  );
}

/**
 * Dokunsal geri bildirim (native iOS/Android Haptics + web navigator.vibrate fallback)
 * @param {'light'|'medium'|'heavy'} strength
 */
export async function triggerHaptic(strength = 'light') {
  if (isNativePlatform()) {
    try {
      const styleMap = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      };
      await Haptics.impact({ style: styleMap[strength] || ImpactStyle.Light });
    } catch {
      // Native haptic hatasını sessizce geç
    }
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      const msMap = { light: 15, medium: 25, heavy: 35 };
      navigator.vibrate(msMap[strength] || 15);
    } catch {
      // Web vibrate hatasını sessizce geç
    }
  }
}

/**
 * Ekranı uyanık tutma (native KeepAwake + web Wake Lock API fallback)
 * React useEffect içinde doğrudan cleanup fonksiyonu döndürür.
 */
export function enableKeepAwakeEffect(enabled) {
  if (!enabled) {
    if (isNativePlatform()) {
      KeepAwake.allowSleep().catch(() => {});
    }
    return undefined;
  }

  if (isNativePlatform()) {
    KeepAwake.keepAwake().catch(() => {});
    return () => {
      KeepAwake.allowSleep().catch(() => {});
    };
  }

  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return undefined;
  }

  let wakeLock = null;
  const requestWakeLock = async () => {
    try {
      if (document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch {
      // Desteklenmiyorsa veya izin verilmediyse yok say
    }
  };

  requestWakeLock();
  document.addEventListener('visibilitychange', requestWakeLock);
  return () => {
    document.removeEventListener('visibilitychange', requestWakeLock);
    if (wakeLock) {
      wakeLock.release().catch(() => {});
    }
  };
}

/**
 * Android fiziksel/gesture geri tuşunu dinler.
 */
export function registerNativeBackHandler(onBack) {
  if (!isNativePlatform()) return () => {};

  let listenerHandle = null;
  let cancelled = false;

  CapApp.addListener('backButton', () => {
    onBack?.();
  })
    .then((handle) => {
      if (cancelled) {
        handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    if (listenerHandle) {
      listenerHandle.remove();
    }
  };
}

/**
 * Native açılışta StatusBar ve SplashScreen'i neo-brutalist temaya uyarlar.
 */
export async function initNativeUI() {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Light });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#FFF4E0' });
    }
  } catch {
    // StatusBar hatasını yok say
  }
  try {
    await SplashScreen.hide();
  } catch {
    // SplashScreen hatasını yok say
  }
}
