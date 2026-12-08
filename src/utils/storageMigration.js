const LEGACY_PREFIX = 'oyun_gecesi_';
const NEW_PREFIX = 'partinyo_';

const MIGRATION_KEYS = [
  'settings',
  'active_game',
  'players',
  'imposter_state',
  'vampire_state',
  'taboo_state',
];

/**
 * Uygulama açılışında eski oyun_gecesi_* localStorage anahtarlarını
 * veri kaybı olmadan partinyo_* anahtarlarına taşır.
 */
export function migrateLegacyStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;

    for (const suffix of MIGRATION_KEYS) {
      const oldKey = `${LEGACY_PREFIX}${suffix}`;
      const newKey = `${NEW_PREFIX}${suffix}`;
      const oldValue = window.localStorage.getItem(oldKey);

      if (oldValue !== null && window.localStorage.getItem(newKey) === null) {
        window.localStorage.setItem(newKey, oldValue);
        window.localStorage.removeItem(oldKey);
      }
    }
  } catch {
    // Depolama erişim hatalarını yok say
  }
}
