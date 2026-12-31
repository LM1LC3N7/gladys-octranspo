# TODO

## Next patch

- Migration review minors: see `_lots/migration-reviews/w12-gladys-octranspo-r1.md`.

Next patch: without a key, one repeat a weekday at Lincoln Fields (3014), route 85: the two platforms are 5 min 50 s apart but Transitous cuts the seconds, so 6 minutes (src/scenes/triggers.js:119); with a key, the loops of the 226 last just 6 minutes

Next patch: code 9056 holds two stops 10 km apart (also 6636, 9820); one id in 404 and the other empty reads « no departure » (stopTimes, 4 codes); say in the French doc that count is empty for a removed stop

Next patch, optional: count as failed a read the last good feed stands in for (`getTripUpdates`, `STALE_FEED_MAX_MS`), so that "0 min" goes about 5 minutes after an empty or cut answer rather than 8. Not done: the read has to be flagged through `getTripUpdates`, `onPoll` and `pollDevice`, and cut answers alternating with errors would make the board flicker between 999 and the real waits

Next patch: say in the docs (EN, FR) that « next departures » gives empty numbers for an unknown or removed stop

## Decisions

- **"Departure approaching" (2026-12-31)**: `src/scenes/triggers.js` follows a
  passage: one run, its calls less than 6 minutes apart when the code covers
  several stops (10 minutes when the feed gives no rank). The memory is lost at a restart. An event Gladys refuses is not
  sent again. `stop_sequence` could not be checked without a key: when it is
  missing, the feed itself says if a later call follows.
- Logo/trademark (2026-12-08): logo NOT used: the Terms of Use at https://www.octranspo.com/en/legal-notices/ forbid using OC Transpo's name or trademarks (logo included) without prior written approval; OC Transpo Corporation read on that page (Trademarks section).
