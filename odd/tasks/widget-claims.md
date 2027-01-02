# Widget claims

## Objective
Stop advertising an embeddable booking widget to sectors that cannot generate it. The app only generates embed code per activity (tourism); verify this in code.

## Constraints
No invented features or figures. App repo read-only. Copy in Spanish. No merge, no deploy.

## Tasks
- [x] T1 (delegated: many files) Correct widget claims site-wide.
- [x] T2 Build, tests, grep of remaining mentions.

## Evidence
- Verified in app code: booking iframe only per activity (`ServiceWidgetLinks.tsx`, tourism), module `booking_widget` at 0 €; restaurants only for digital menus; services none.
- `npm run build` 50 pages, `npm test` 2 pass 0 fail, no `%price:` in dist.
