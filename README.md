# Aschenjagd

Grimdark fitness RPG as a web app (PWA) for iPhone. The gym is the dungeon:
real workouts earn XP, loot and story progress.

- Game design: see the GDD (Claude Doc "GDD – Grimdark Fitness RPG").
- Plain HTML, CSS and JavaScript, no build step. All data stays in the
  browser's localStorage on the device.
- `sw.js` caches the app for offline use. Bump `CACHE` in `sw.js` after
  changing files so installed copies update.
