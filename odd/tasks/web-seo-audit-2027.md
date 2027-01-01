# Web SEO and consistency audit (2027-01-01)

## Objective
Fix SEO problems and contradictions on agendadereservas.com (audit of the 49 sitemap URLs).

## Constraints
- Do not touch app.agendadereservas.com or the cita2 app repo (read-only; use origin/main).
- No invented figures, customers, testimonials, sources or features.
- Commit, push, open PR. No merge, no production deploy.
- Defaults while owner data is pending: no customer counts, no testimonials, no 30-day guarantee, terms unchanged (report app billing behaviour).
- Support time: least demanding (under 24 h).
- Prices (ex VAT), single data file src/content/pricing.json: Services 29, Restaurant 39, Tourism 29; 15-day trial without card; WhatsApp +28, AI Assistant +29 (100 conversations/month), Online payments +18, SMS +15, Voice +29, Invoicing +29, Certified invoicing +42, Email inbox +29.

## Tasks
- [x] F1 Credibility (points 1-8). Delegated writer. Build 49 pages, npm test 34/0, dist scan clean for counts, ratings, testimonials, guarantee, 2 h support.
- [x] F2 Comparisons (points 9-12)
- [x] F3 Structure and content (points 13-21)
- [x] F4 Technical (points 22-28)
- [x] V Whole-site verification and Lighthouse before/after (home, /restaurantes/, /precios/)
- [ ] D Push, PR, 28-point table

## Notes
- PR #2 (claude/marketing-verified-features): only the "80%" removals still applied; its sector copy was superseded on main.
- Own prices: src/content/pricing.json, via src/lib/pricing.js and %price:plan.period% tokens resolved in src/middleware.js. Runtime and build-time overrides from api.agendadereservas.com/pricing removed.

## Evidence (2027-01-01)
- Build: 50 pages; npm test 2/2; whole-site script: one H1, unique title/description, canonical, sitemap (50, with lastmod), 0 broken internal links or anchors.
- Lighthouse mobile, local static server, LCP before -> after: home 6.2 -> 1.7 s, /restaurantes/ 4.6 -> 1.5 s, /precios/ 2.2 -> 1.4 s.
- Pending: 301 redirects need a Netlify deploy preview; production PageSpeed not measured.
- RDD is off globally; no native review run.
