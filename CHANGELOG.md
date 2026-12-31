# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.10] - 2026-12-31

### Fixed

- During an outage of OC Transpo (or Transitous, without a key), the last departures stayed on screen as
  if they were current, and the configuration page said "connected". After about 3 minutes (three failed
  reads in a row at least), a stop now shows 999 and "No data right now", and the configuration page
  says so, until the next good read.
- "Departure approaching" could announce, once the source was back, a bus already gone, or a threshold
  crossed up to 15 minutes earlier. A bus that left during the failure is no longer announced, and after
  5 minutes without a good read the thresholds crossed meanwhile are dropped.
- A stop number missing from the stop list, a typing mistake for instance, left its device empty: only the
  dashboard card said why. The device now shows 999 and "Unknown stop: check its number", and the scene
  action "Read the next departures" returns that text and empty numbers instead of failing.

## [0.1.9] - 2026-12-31

### Fixed

- A stop OC Transpo no longer serves said "No upcoming departure". The device, the dashboard card and the
  scene action now say "Stop no longer served" (« Arrêt plus desservi »), and the stop search and the
  nearby stops leave it out. Your device and its number stay, and it works again by itself if the stop is
  served again. The 7 stops concerned: 0027, 5163, 6265, 7379, 7380, 7468 and 7469.
  Those Transitous still lists keep their departures until it drops them.
- When Transitous does not know one of the platforms of a stop, the departures of the others are shown
  instead of an error for the whole stop. When it knows none, the departures are said to be unavailable.
- A bus several hours or days away read in minutes ("~5200 min"). In the summary, on the dashboard card
  and in the text of the scene action, a wait of more than 120 minutes now reads in hours ("~7 h"), and
  from 48 hours in days ("~3 d", « ~3 j » in French). The minutes of the devices and of the scenes stay
  in minutes.

### Changed

- The stop list is up to date (timetable until 2027-03-05): 17 more stops. Every stop keeps its number:
  your devices stay as they are.

## [0.1.8] - 2026-12-31

### Fixed

- Without an API key, a quiet stop next to a busy one could say "no departure" (999), or miss departures:
  Transitous also answered for the stops around it, whose buses filled the list. Only the stop
  itself is asked now, for instance 5914 (Brian Coburn / Tenth Line) and 8400. The lines and directions
  given with a stop no longer miss some for the same reason. The number of requests does not change.

## [0.1.7] - 2026-12-31

### Fixed

- "Departure approaching" trigger: it fires once per departure and threshold. It could start a scene several
  times for one bus:
  - in real time, when the estimate went back and forth around the threshold (6, 5, 6, 5 minutes);
  - with the timetable (no API key), at a quiet stop, when the list also holds the same trip of the
    next days: it fired at every refresh.
- The same trigger: a bus missing from one refresh, just when it crosses the threshold, now fires at
  the next one.
- The same trigger: a bus calling at two quays of a station that share one stop code, less than 6
  minutes apart, is announced once. A loop back at the stop later is announced again (lines 24 and
  226 at Chapel Hill).
- The same trigger, without an API key: a bus added in real time is one bus at every quay of a station.
- The same trigger: when the feed does not number the calls of a trip, both passages of a loop are
  announced if they are 10 minutes apart or more.
- The same trigger: a saved configuration does not announce the same bus again.
- The same trigger: a bus missing from the board, then back on it just after its departure, is not
  announced any more.

### Security

- `ws` 8.23.4 in the lock (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr,
  GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525; dependency of the integration SDK);
  the development tools updated there too (`npm audit`: 0).

## [0.1.6] - 2026-12-10

### Fixed

- Line status widget: the title showed "[object Object]".

## [0.1.5] - 2026-12-08

### Changed

- Trademark notice for OC Transpo (no logo: the terms of use reserve its trademarks)

## [0.1.4] - 2026-12-03

### Security

- `ws` 8.23.1 in the lock (GHSA-37g9-w4hg-h9qr, memory exhaustion from unbounded pong replies; dependency of the integration SDK).

## [0.1.3] - 2026-11-24

### Changed

- Integration SDK 0.16 (no change for the devices).
- Declared for Canada only (`countries: ["CA"]`): the Gladys catalog of an
  instance located elsewhere no longer lists it in its browse views (the
  search still finds it). Requires Gladys 5.3.0 or later.

## [0.1.2] - 2026-10-13

### Changed

- Shared tooling of the LM1LC3N7 Gladys integrations: CI on Node 22 and 24 with `npm audit`, Release workflow driven by this changelog, GitHub Releases from its sections, grouped Dependabot updates.
- Gladys integration SDK 0.15: poll-frequency and batch validation of the discovered devices, state heartbeat, the SDK fake Gladys for the tests.

## [0.1.1] - 2026-10-11

### Fixed

- A real-time feed served cut short or empty for a moment no longer empties
  the boards: the last good read stands in for up to 5 minutes.
- A trip on a detour, which the real-time feed lists twice, shows once on
  the board, with its route.
- The real-time requests accept any content type: some servers refuse a
  strict protobuf one.
- A real-time departure that Transitous has not listed yet gets the
  direction of its route when the route has only one at that stop.
- The status line says why no stop was found (no house location, location
  refused) even when the line status is the only device.

## [0.1.0] - 2026-10-11

### Added

- First version, derived from gladys-stm (STM Montréal) and gladys-translink.
- Next departures of every OC Transpo stop, buses and O-Train: from Transitous
  without any account (with the OC Transpo real time for most trips), from the
  OC Transpo GTFS-Realtime feed with a free key.
- The closest stops suggested from the house location; an O-Train station is
  one stop for all its platforms.
- Stop search by name or number, in the stop list shipped with the image.
- Dashboard widget, scene trigger and scene action (Gladys 5.1.0+).

[Unreleased]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.10...HEAD
[0.1.10]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.9...v0.1.10
[0.1.9]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.8...v0.1.9
[0.1.8]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.7...v0.1.8
[0.1.7]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-octranspo/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/LM1LC3N7/gladys-octranspo/releases/tag/v0.1.0
