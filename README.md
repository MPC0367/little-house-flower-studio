# Little House Flower: Studio and back end

This repo holds the **Studio** (the staff app) and the **back-end source**. The customer website is a separate repo.

- Studio: https://mpc0367.github.io/little-house-flower-studio/ (GitHub Pages publishes `docs/` on `main`)
- Website: https://mpc0367.github.io/Little-House-Flower/ (repo https://github.com/MPC0367/Little-House-Flower)

They were one repo until 14 October 2026; the history before that is in the website repo.

This is a client demonstration with synthetic data. The Studio opens without a password. Its `/api/` requests go through `docs/pages-sw.js` to the hosted demo back end, the same one the website uses. Do not use it for real customer data.

## What is here

- `hosted-backend/`: the source of the hosted demo back end and of the website and Studio files (`hosted-backend/public/`). Its build, migration and deployment steps are in `hosted-backend/README.md`. Runtime secrets and database contents are not in the repo.
- `local-preview/`: the earlier local application, kept for development.
- `docs/`: the published Studio. **Generated**; do not edit by hand.
- `scripts/build-studio-pages.mjs`: writes `docs/` from `hosted-backend/public/studio/` and `shared/`, with the paths set for `/little-house-flower-studio/`. The Studio's photographs are not copied: it uses the website's `/Little-House-Flower/img/` and `/media/`, which are on the same origin.
- `scripts/build-storefront.mjs`: writes `hosted-backend/public/storefront.js` (the website's one script) from the ordered source files listed in `scripts/storefront-sources.json`. Edit the sources, never `storefront.js`.
- `hosted-backend/public/shared/opening-film.js`: the opening film's rules, used by the Studio (`studio/opening.js`). The Studio's opening is the supplied film and nothing else: never a still picture, never on screen longer than the film; if the film cannot start within 2 s the page opens without it.
- `hosted-backend/public/opening.js`: the website's own opening since 24 December 2026, a drawn butterfly that brings the logo to life. Its pictures (`media/opening/`) are made from the exact logo by `scripts/logo/`. It plays in full once per visit and in short on later home loads, never on other pages or with reduced motion, and a device that cannot keep up is let in early.
- `scripts/fetch-fonts.mjs`: fetches the typefaces once into `media/fonts/` and writes `fonts.css`, so the website asks Google for nothing.
- `scripts/serve-pages.mjs`: a local stand-in for github.io with the website (`../site`) and the Studio (`docs/`) on one origin (preview `lhf-pages`, http://127.0.0.1:5590/Little-House-Flower/). It relays nothing to the hosted back end.
- `tests/shop.mjs`, `tests/order.mjs`, `tests/pages.mjs`, `tests/opening.mjs`: the website. How the shop behaves (with both sides of the 31 December price end), a whole order to the LINE message, every page at any width with the accessibility rules, and the opening. They need only `serve-pages.mjs`, and refuse every request that would leave this computer.
- `tests/opening-film.mjs`: the Studio's opening film, including a device that refuses video; run it against `serve-pages.mjs`.
- `scripts/pages/`: the Studio's loader and API bridge, from which the build makes `docs/pages-access.js` and `docs/pages-sw.js`.
- `scripts/build-github-pages.mjs`: writes the **website** files into the website repo (by default `../site`, the folder beside this one). It leaves the Studio out and writes the forwarding page at the website's old `/studio/` address.

## The Studio and the shop's Google Sheet

The Studio (`hosted-backend/public/studio/`) works with either of two sources of orders:

- **The demo back end** (default): synthetic orders on the hosted demo, as the published Studio shows.
- **The shop's Google Sheet**, the way O2's own dashboard app works with its Sheet: the Sheet stays the record people can open and edit, and a Studio script (`google/studio.gs`, a separate Apps Script project that never touches the website's order script) is the only thing that writes to it for the Studio. Each person signs in with a personal key the owner issues; every write is logged in the Sheet's hidden `_Activity` tab. The script's own header explains set-up, keys and deployment. It has not been deployed to Google; deploying it and connecting the live Sheet are the owner's decisions.

Locally, without Google: `node scripts/sheet-emulator.mjs` (preview `lhf-sheet`, http://127.0.0.1:5585/exec) runs the real `studio.gs` against a synthetic copy of the Sheet in `.emulator/` (git-ignored; `google/emulator/fixture.mjs` makes it, with test keys in `.emulator/keys.json`). Connect the Studio to it in Settings. `google/emulator/apps-script.mjs` stands in for the Apps Script services the script uses; it proves the logic and the contract, not Google's quotas or timing.

Tests: `node --test tests/studio-sheet.test.mjs` (the Sheet script) and `cd hosted-backend && node --test tests/*.test.mjs` (the back end).

Studio checks against the local stack (serve-pages on 5590, the hosted back end on 5580, and for the Sheet the emulator on 5585), each with `LHF_PLAYWRIGHT_MODULE=<path to @playwright/test/index.mjs>`: `tests/opening-film.mjs`, `tests/studio-journey.mjs`, `tests/studio-sheet-journey.mjs`. They write synthetic bookings to the LOCAL back end only.

## Rebuilding

```
node scripts/build-storefront.mjs        # the website's storefront.js, from its sources
node scripts/build-studio-pages.mjs      # the Studio, into docs/
node scripts/build-github-pages.mjs      # the website, into ../site
```

Raise `release` in both build scripts (and `VERSION` in the website's own `pages-access.js`) when files change, so browsers fetch the new ones.

Publish only with the owner's authorization: deploy the back end first, then push this repo (Studio) and the website repo. Never commit a password, environment file, customer export or database.
