// -----------------------------------------------------------------------------
// Transitous client: departures of a stop code, route labels, descriptions.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearTransitousCache,
  describeStop,
  formatRoutes,
  gtfsId,
  knownStop,
  scheduledDepartures,
  stopTimes,
  tidyHeadsign,
  TransitousError,
} from '../src/api/transitous.js';
import { distanceMeters, stopByCode } from '../src/api/stops.js';
import { departureCrossings } from '../src/scenes/triggers.js';
import { stopTimesPayload } from './helpers/fixtures.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const HOME = { lat: 45.4259, lon: -75.692 };
const NOW = Date.UTC(2026, 9, 11, 16, 0, 0);

beforeEach(() => clearTransitousCache());
afterEach(() => restoreFetch());

test('Transitous ids give back the GTFS ids', () => {
  assert.equal(gtfsId('ca-on-OCTranspo_3009_stn'), '3009_stn');
  assert.equal(gtfsId('20261011_06:12_ca-on-OCTranspo_1234-56'), '1234-56');
  assert.equal(gtfsId(undefined), '');
});

test('a stop code is asked by its GTFS id, with a User-Agent', async () => {
  const calls = stubFetch({ '/v5/stoptimes': stopTimesPayload(NOW, [{ minutes: 3 }]) });
  await stopTimes('1658');
  assert.match(calls[0].url, /stopId=ca-on-OCTranspo_1245&n=10/);
  assert.match(calls[0].headers['User-Agent'], /^gladys-octranspo\/.*github\.com/);
  // A station is asked once, for all its platforms.
  await stopTimes('3009');
  assert.match(calls[1].url, /stopId=ca-on-OCTranspo_3009_stn&n=10/);
  await assert.rejects(stopTimes('00000'), TransitousError);
});

test('the departures: route labels from the table, other bays and termini dropped', async () => {
  stubFetch({
    '/v5/stoptimes': stopTimesPayload(NOW, [
      { minutes: 3 },
      { minutes: 7, routeId: '7', shortName: '7', headsign: 'St-Laurent', delayMinutes: 2 },
      // Transitous answers for the whole station group: the other side of the
      // street is another sign.
      { minutes: 8, stopId: '1155' },
      { minutes: 9, cancelled: true },
      { minutes: 10, pickupType: 'NOT_ALLOWED' },
      // A route the table does not know: the short name, without its zeros.
      {
        minutes: 11,
        routeId: 'new',
        shortName: '0R5',
        headsign: 'Hospital ~ Hôpital',
        realTime: true,
      },
    ]),
  });
  const departures = await stopTimes('1658');
  assert.deepEqual(
    departures.map(({ route, headsign, delaySeconds, realtime }) => [
      route,
      headsign,
      delaySeconds,
      realtime,
    ]),
    [
      ['6', 'Greenboro', 0, false],
      ['7', 'St-Laurent', 120, false],
      ['R5', 'Hospital / Hôpital', 0, true],
    ],
  );
});

test('headsigns lose the route they repeat', () => {
  assert.equal(tidyHeadsign('3 Main/To Marine Dr Station', '3'), 'Main/To Marine Dr Station');
  assert.equal(tidyHeadsign('Canada Line To YVR-Airport', 'Canada Line'), 'YVR-Airport');
  assert.equal(tidyHeadsign('UBC', '99'), 'UBC');
  assert.equal(tidyHeadsign('99', '99'), '99');
  assert.equal(tidyHeadsign('Hospital ~ Hôpital', '45'), 'Hospital / Hôpital');
});

test('scheduled departures have the shape of the real-time board', async () => {
  stubFetch({
    '/v5/stoptimes': stopTimesPayload(NOW, [
      { minutes: -5 },
      { minutes: 4, routeId: '7', shortName: '7', headsign: 'St-Laurent' },
      { minutes: 2 },
    ]),
  });
  const board = await scheduledDepartures({ id: '1658', routes: [] }, { now: NOW });
  assert.deepEqual(
    board.map(({ route, minutes, realtime, headsign }) => [route, minutes, realtime, headsign]),
    [
      ['6', 2, false, 'Greenboro'],
      ['7', 4, false, 'St-Laurent'],
    ],
  );
  const filtered = await scheduledDepartures({ id: '1658', routes: ['7'] }, { now: NOW });
  assert.deepEqual(
    filtered.map((departure) => departure.route),
    ['7'],
  );
});

test('a bus added in real time is one run at every quay of a station', async () => {
  const payload = stopTimesPayload(NOW, [
    { minutes: 12, stopId: '9833' },
    { minutes: 14, stopId: 'CD990' },
    { minutes: 30, stopId: '9833' },
  ]);
  // Transitous cuts it into one trip per stop, named after the time there.
  const names = ['20261231_12:02_', '20261231_12:04_', '20270101_12:02_'];
  payload.stopTimes.forEach((entry, index) => {
    entry.tripId = `${names[index]}ca-on-OCTranspo_-1355358863`;
  });
  stubFetch({ '/v5/stoptimes': payload });
  const board = await scheduledDepartures({ id: '3009', routes: [] }, { now: NOW });
  assert.deepEqual(
    board.map(({ run, tripId }) => [run, tripId]),
    [
      ['20261231_ca-on-OCTranspo_-1355358863', '-1355358863'],
      ['20261231_ca-on-OCTranspo_-1355358863', '-1355358863'],
      // The same trip another day is another bus.
      ['20270101_ca-on-OCTranspo_-1355358863', '-1355358863'],
    ],
  );
  // Announced once, for both quays.
  const passages = [];
  const fired = [];
  for (let minute = 0; minute < 15; minute += 1) {
    const now = NOW + minute * 60_000;
    const departures = await scheduledDepartures({ id: '3009', routes: [] }, { now });
    fired.push(...departureCrossings(passages, departures, now / 1000));
  }
  assert.deepEqual(
    fired.map(({ threshold }) => threshold),
    [10, 5, 3, 2, 1],
  );
  // No trip, no run: such a bus is not followed.
  for (const entry of payload.stopTimes) delete entry.tripId;
  const [nameless] = await scheduledDepartures({ id: '3009', routes: [] }, { now: NOW });
  assert.equal(nameless.run, undefined);
});

test('a stop description is cached for a day, and survives a failed refresh', async () => {
  const calls = stubFetch({
    '/v5/stoptimes': stopTimesPayload(NOW, [
      { minutes: 1, routeId: '7', shortName: '7', headsign: 'St-Laurent' },
      { minutes: 2 },
      { minutes: 3 },
    ]),
  });
  const description = await describeStop('1658', { now: NOW });
  assert.equal(formatRoutes(description), '6 → Greenboro, 7 → St-Laurent');
  assert.equal(description.name, 'Rideau / King Edward');
  // The trips seen at the stop name the route of a bare real-time prediction.
  assert.deepEqual(description.trips.get('T0'), { route: '7', headsign: 'St-Laurent' });
  await describeStop('1658', { now: NOW + 3_600_000 });
  assert.equal(calls.length, 1);
  assert.equal(knownStop('1658'), description);

  restoreFetch();
  stubFetch({ '/v5/stoptimes': { status: 503, body: 'down' } });
  const stale = await describeStop('1658', { now: NOW + 2 * 86_400_000 });
  assert.equal(stale, description);
  assert.equal(await describeStop('00000', { now: NOW }), null);
});

test('a route serving both directions lists both', async () => {
  stubFetch({
    '/v5/stoptimes': stopTimesPayload(NOW, [
      { minutes: 1, headsign: 'West' },
      { minutes: 2, headsign: 'East' },
      { minutes: 3, headsign: 'West' },
    ]),
  });
  assert.equal(formatRoutes(await describeStop('1658', { now: NOW })), '6 → West/East');
});

test('distances', () => {
  assert.equal(distanceMeters(HOME, HOME), 0);
  const oneKmNorth = { lat: HOME.lat + 1 / 111.2, lon: HOME.lon };
  assert.ok(Math.abs(distanceMeters(HOME, oneKmNorth) - 1000) < 5);
});

/**
 * Transitous at a crossing: it answers for the stops around too, soonest first and
 * `n` at most, unless asked for this stop only (as measured on 2026-12-31).
 */
const crossing = (own) => (href) => {
  const query = new URL(href).searchParams;
  const alone = query.get('radius') === '1' && query.get('exactRadius') === 'true';
  const busy = Array.from({ length: 30 }, (_, i) => ({ minutes: 1 + 3 * i, stopId: 'busy' }));
  const listed = [...own, ...(alone ? [] : busy)].sort((a, b) => a.minutes - b.minutes);
  return stopTimesPayload(NOW, listed.slice(0, Number(query.get('n'))));
};

test('a quiet stop next to a busy one shows its own departures, in one request', async () => {
  // Brian Coburn / Tenth Line, next to a busy stop.
  const own = [{ minutes: 125, stopId: stopByCode('5914').query[0] }];
  const calls = stubFetch({ '/v5/stoptimes': crossing(own) });
  assert.equal((await stopTimes('5914')).length, 1);
  assert.equal(calls.length, 1);
  assert.notEqual(formatRoutes(await describeStop('5914')), '');
});

test('a station is asked with its platforms, a code of several poles pole by pole', async () => {
  const stop = stopByCode('5914');
  const { ids, query } = stop;
  const calls = stubFetch({ '/v5/stoptimes': crossing([]) });
  const alone = () =>
    calls.splice(0).map(({ url }) => new URL(url).searchParams.get('exactRadius') === 'true');
  try {
    stop.ids = [...query, 'platform'];
    await stopTimes('5914');
    assert.deepEqual(alone(), [false]);
    stop.query = [...query, 'platform'];
    await stopTimes('5914');
    assert.deepEqual(alone(), [true, true]);
  } finally {
    Object.assign(stop, { ids, query });
  }
});
