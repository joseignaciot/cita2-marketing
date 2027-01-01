# Product shots

Regenerates `src/assets/product/*.png` from the real cita2 app running locally.

## Requirements

- A cita2 checkout with `node_modules` (`CITA2_DIR`).
- The local Docker stack already running (`cita2-ci-*`). If it is not, `scripts/ci-local-stack.sh up` in cita2
  creates it. `up` wipes the database, so never run it while someone else is using the stack.
- Ports 3001 and 4190 free.

## Run

```bash
CITA2_DIR=/path/to/cita2 scripts/capture-product-shots/run.sh
ONLY=peluquerias,turismo CITA2_DIR=/path/to/cita2 scripts/capture-product-shots/run.sh
```

`run.sh` holds the stack lock, starts the API (outbound connections blocked, no credentials) and Vite, and stops
both when it ends. `TARGET_DATE=YYYY-MM-DD` sets the day shown (default: the first Thursday three or more days
ahead), `SKIP_SEED=1` reuses the data, and `OUT_DIR` changes the output folder.

## Local database changes

- Writes the three `business_type_configs` rows (full side menu).
- Creates one account and tenant per sector (`demo-<sector>@example.com`, random password on every run).
  Each run wipes and reseeds those tenants only.

## Files

- `sectors.json`: business name, professionals and services per sector.
- `seed-service.sql`: data for the service-business sectors. Restaurant and tourism use cita2's
  `scripts/demo-seed/` (the tourism seed is patched in memory, see `capture.mjs`).
- `seed-restaurant-tables.sql`: occupied/reserved/free mix on the floor plan.
- `seed-menu.sql`, `capture.mjs`, `run.sh`.
