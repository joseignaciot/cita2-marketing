# Review fixes (code review of 2026-12-09)

## Objective
Fix the 4 important findings on already published pages. Authorized by the user ("Sí, corrígelos"). Push and deploy are not authorized yet.

## Tasks
- [x] T1 Barber guide: saving claim must match the 47 EUR plan shown next to it (`src/pages/guias/digitalizar-agenda-barberia.astro`). Route: inline.
- [x] T2 Booksy table: remove the unsupported "USD base" row (`src/pages/vs/booksy.astro`). Route: inline.
- [x] T3 Hairdresser sector: state that SMS and WhatsApp are paid and their extra costs (`src/content/sectors/peluquerias.json`). Route: inline.
- [x] T4 Cookie consent: no GA4 cookies before consent; accept, reject and change later (`src/components/ConsentBanner.astro`, `src/layouts/Layout.astro`, `src/pages/legal/cookies.astro`). Route: inline (one non-trivial file).

## Checks
Site build; consent flow verified in a browser on the local dev server. No meaningful unit-test RED for static copy or the banner.

## Evidence
- Build: 49 pages. `npm test`: 30 pass, 0 fail. New copy present in `dist`, "USD base" row gone.
- Browser (local preview): no _ga cookies before consent; _ga and _ga_47H0N7KECZ after accept and after reload; removed after reject; banner reopens from the cookie policy; no console errors; mobile layout checked. Dark mode not checked.
- Commits: `fix(copy)` (T1-T3) and `fix(analytics)` (T4) on `claude/google-analytics-reporting-61ad46`.

## Next step
Push and deploy await the user.
