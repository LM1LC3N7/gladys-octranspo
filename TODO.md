# TODO

## Next patch

- Migration review minors: see `_lots/migration-reviews/w12-gladys-octranspo-r1.md`.

## Decisions

- **"Departure approaching" (2026-12-31)**: `src/scenes/triggers.js` follows a
  passage: one run, its calls less than 6 minutes apart when the code covers
  several stops (10 minutes when the feed gives no rank). The memory is lost at a restart. An event Gladys refuses is not
  sent again. `stop_sequence` could not be checked without a key: when it is
  missing, the feed itself says if a later call follows.
- Logo/trademark (2026-12-08): logo NOT used: the Terms of Use at https://www.octranspo.com/en/legal-notices/ forbid using OC Transpo's name or trademarks (logo included) without prior written approval; OC Transpo Corporation read on that page (Trademarks section).
