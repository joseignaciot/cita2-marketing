# SEO: pages with impressions but few clicks

## Objective
Improve title, meta description, opening answer, content and internal links of four pages that Search Console shows but that get few or no clicks (2026-10-01 to 2026-12-31).

## Scope and constraints
- Branch `fix/web-seo-ctr-pages`, stacked on `fix/web-seo-audit-2027` (PR 3, unmerged).
- No invented figures, customers, testimonials, sources or features. Competitor prices only from an official page read on the day, with the date shown.
- Own prices only through `src/content/pricing.json`.
- Do not touch app.agendadereservas.com. No push, PR, merge or deploy without the user's go-ahead.

## Tasks
- [x] T1 `/guias/depositos-reservas-restaurante/` (1919 impressions, pos 6.8, 9 clicks)
- [x] T2 `/vs/booksy/` (939, pos 13.7, 0 clicks; queries "booksy precio(s)")
- [x] T3 `/vs/koibox/` (582, pos 10.5, 2 clicks)
- [x] T4 `/guias/software-cabinas-estetica/` (2593, pos 29.6, 0 clicks), with internal links to it

## Checks
`npm test`, `npm run build`, whole-site check (one H1, unique title/description, canonical, internal links).

## Route
Delegated direct: one writer (2+ non-trivial files).

## Evidence
- Queries: Search Console page+query, 2026-10-01 to 2026-12-31.
- T1: restaurant table bookings do not charge deposits in the app (`settings.payments.paymentModeNotForTables`, origin/main); the guide now offers the card guarantee (behind the Online Payments module, `ModuleGate module="payments"`). Suggested 10-25 € range comes from the app's own panel text.
- T2, T3: competitor prices unchanged from the 2027-01-01 official-page check; annual totals are arithmetic.
- T4: removed unsourced setup time, support response time, price range and bonos/packs claim.
- `npm test` 2 pass; `npm run build` 50 pages; site check: 0 problems on public pages (only the CMS `/admin/`).

## Follow-up found (outside this task's files)
- `gestionar-turnos-restaurante`, `restaurantes`, `funcionalidades` still state that table bookings charge deposits.

## Follow-up: table deposits
The app never charges deposits on table bookings (`settings.payments.paymentModeNotForTables`); it offers a card guarantee. Corrected the remaining claims in `gestionar-turnos-restaurante`, `restaurantes`, `restaurantes.json`, `funcionalidades`, `guias/index` and `DashboardMockup`. Build 50 pages, tests 2 pass, site check: only the CMS `/admin/` page is flagged. Not checked visually.
