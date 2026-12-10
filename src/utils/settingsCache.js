const SETTINGS_KEY = 'partinyo_settings';

let cachedSettings = null;

/**
 * Ayarları bellekten okur; ilk erişimde bir kez localStorage'dan yükler.
 * Her tıklama veya ses efektinde senkron localStorage/JSON.parse maliyetini önler.
 */
export function getCachedAppSettings() {
  if (cachedSettings !== null) return cachedSettings;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    cachedSettings = raw ? JSON.parse(raw) : {};
  } catch {
    cachedSettings = {};
  }
  return cachedSettings;
}

export function setCachedAppSettings(nextSettings) {
  cachedSettings = nextSettings ? { ...nextSettings } : {};
}
