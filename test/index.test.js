// -----------------------------------------------------------------------------
// The wiring of index.js: a saved configuration makes the scene triggers start
// afresh. The SDK class is the real one, without its network calls.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GladysIntegration } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from './helpers/fakeGladys.js';
import { stopRefreshLoop } from '../src/devices/refreshLoop.js';
import { DEVICE_TYPE as STOP_TYPE } from '../src/devices/stop.js';
import { clearSceneMemory, publishSceneEvents } from '../src/scenes/triggers.js';

test('a saved configuration forgets the waits the scenes compared with', async (t) => {
  process.env.GLADYS_HOST_API_URL ??= 'http://127.0.0.1:9';
  process.env.GLADYS_INTEGRATION_TOKEN ??= 'test-token';
  process.env.GLADYS_INTEGRATION_SELECTOR ??= 'octranspo';
  let saveConfig;
  const sdk = GladysIntegration.prototype;
  t.mock.method(sdk, 'connect', async () => {});
  t.mock.method(sdk, 'handleShutdown', () => {});
  t.mock.method(sdk, 'getHouses', async () => []);
  t.mock.method(sdk, 'publishDiscoveredDevices', async () => {});
  t.mock.method(sdk, 'setConnectionStatus', async () => {});
  t.mock.method(sdk, 'onConfigUpdated', (handler) => (saveConfig = handler));
  t.after(() => stopRefreshLoop());
  t.after(() => clearSceneMemory());
  await import('../index.js');

  const gladys = createFakeGladys();
  const stop = { type: STOP_TYPE, key: 'stop', deviceExternalId: () => 'stop' };
  const now = Math.floor(Date.now() / 1000);
  const read = (run, minutes) =>
    publishSceneEvents(
      gladys,
      stop,
      'Stop',
      [{ run, tripId: run, passage: `${run}|1`, route: '6', time: now + minutes * 60, minutes }],
      'en',
    );
  const fired = () => gladys.sceneEvents.map(({ data }) => data.threshold);
  await read('A', 11);
  await read('A', 9);
  assert.deepEqual(fired(), ['10'], 'without a new configuration, the crossing fires');
  await read('B', 11);
  await saveConfig({});
  await read('B', 9);
  assert.deepEqual(fired(), ['10'], 'a wait read before the configuration is not compared');
});
