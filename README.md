# Partinyo

A 100% offline, free, and ad-free pass-and-play party game app for Web, iOS, and Android.

Live web demo: https://partinyo.vercel.app/

> Note: The application UI and game content are currently in Turkish.

## Games Included

- **Imposter (İmposter Kim?):** 360-word pool where players pass the phone to receive roles and identify the spy.
- **Vampire / Villager (Vampir Köylü):** 7 distinct roles, supporting both narrator-free pass-and-play and classic narrator mode.
- **Taboo (Tabu):** 500-card deck for two teams with configurable round timers and pass limits.

## Key Features

- **100% Offline:** Works without an internet connection (PWA-ready on the web).
- **Zero Ads & Zero Tracking:** No analytics, telemetry, or external servers; game state and settings are stored locally via `localStorage`.
- **Shared Player Roster:** Reuse the same player list across games.
- **Neo-Brutalist UI:** High-contrast, touch-first interface.
- **Cross-Platform:** Single codebase targeting Web, iOS, and Android.

## Tech Stack

- React
- Vite
- Tailwind CSS
- Capacitor

## Local Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build

# Sync the web build with iOS and Android projects
npx cap sync
```

## License

Licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).
