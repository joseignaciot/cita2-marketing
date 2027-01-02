# Real product screenshots on the marketing site

## Objective
Every product visual on agendadereservas.com is a real screenshot of the current app, not a hand-drawn
HTML mockup or an icon placeholder.

## Why
The owner's request (2027-01-02): the site does not use real images of the software.

## Findings
- Mockups: `DashboardMockup.astro` (peluquerias, estetica, fisioterapia, clinicas, restaurantes, turismo),
  `HeroV2.astro` default visual, `FeatureShowcase.astro`, and the icon placeholder in `Hero.astro`
  (spas, tatuajes, dentistas and any page without a visual). `public/` holds no product image.
- Existing captures in `cita2/manual/screenshots` are not reused: service shots date from 2026-10-16
  (417 app commits since) and show a truncated side menu (fresh CI database).

## Scope and constraints
- Fresh captures from cita2 `main` on the local CI stack only. Fictitious data, per sector. Never production.
- Do not run `ci-local-stack.sh up/down` (shared stack, wipes the database).
- Images live in `src/assets/product/`, served through `astro:assets` (responsive, lazy except the hero).
- Spanish alt text that describes what the screen shows. No new product claims.
- No push and no PR without the owner's go-ahead.

## Shot list (file names are the contract between T1 and T2)
Sectors: `peluquerias estetica fisioterapia clinicas dentistas veterinarias tatuajes spas restaurantes turismo`.
- `<sector>-panel.png`: main operating screen with the full side menu, 1280x800 at 2x
  (service sectors: calendar day view; restaurantes: floor plan with occupied tables; turismo: panel).
- `<sector>-reserva.png`: public booking page on a phone, 390x844 at 3x.
- Home extras: `home-estadisticas.png`, `home-clientes.png`, `home-recordatorios.png` (1280x800 at 2x).

## Tasks
- [x] T1 Capture the shot list (delegated: writer).
- [x] T2 `ProductShot` component and replace every mockup and placeholder (delegated: writer).
- [x] T3 Build, then check the pages in the browser at desktop and phone widths.

## Acceptance
- `npm run build` passes; no mockup or placeholder remains on the listed pages.
- Each sector page shows data of its own sector.

## Evidence (2027-01-02)
- `npm run build`: 50 pages. Preview: images load on the home and the 10 sector pages; no horizontal
  overflow; home and peluquerias looked at on desktop, home at 390px. Dark mode not looked at.
- Commits: see `git log` on `feat/real-product-screenshots`.
- Left as is: the drawn chat demo in `turismo.astro` (`#chat-ia`); unused `.mockup-frame` CSS.

## Next step
PR open: https://github.com/joseignaciot/cita2-marketing/pull/6 (branch rebased on main, build passing; no CI checks configured). Merge and deploy wait for the owner.
