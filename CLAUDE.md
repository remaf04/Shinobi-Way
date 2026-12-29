# Lantern Shinobi

Read `spec.md` before changing any game logic. It locks the combat math, data shapes and milestone scope. Change the spec first, then the code.

- `npm run dev` runs the game, `npm test` runs the tests, `npm run build` type-checks and writes one file, `dist/index.html`.
- Content and numbers go in `src/data/*.json`, never in components.
- `src/game/` stays pure: no React, DOM, timers or `Math.random`.
- Build one milestone at a time (spec section 14).
