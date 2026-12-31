// The route of TwinmapAPI.v1 (me:Route, me:RouteNext, me:AdvanceRoute): an addon publishes the stops Twinmap walks, so
// Next stop and the map fill. The app keeps a route the player made: that check is in app/src/shared/addon-route.test.ts.
const { test } = require('node:test');
const assert = require('node:assert');
const { load } = require('./api-world');

const STOPS = `{
  stops = {
    { map = 1429, x = 0.421, y = 0.659, title = "Goldshire" },
    { place = { map = 1429, x = 0.482, y = 0.420 }, title = "Northshire" },
  },
}`;

const sections = (addon, seconds = 8) => (addon.run(seconds), addon.app.look().sections);
// What the one addon asks, without its number.
const wants = (addon) => sections(addon).addonroute.all.map(({ n, set, ...row }) => row)[0];
const PLACES = [{ map: 1429, x: 42.1, y: 65.9, title: 'Goldshire' }, { map: 1429, x: 48.2, y: 42, title: 'Northshire' }];

test('Has and version tell the route, and a route goes to the app as places in percent of the map', async () => {
  const addon = await load(`ok, why = me:Route(${STOPS})`);
  assert.equal(addon.lua('return tostring(api.Has("route"))'), 'true');
  assert.equal(addon.lua('return tostring(api.version)'), '3');
  assert.equal(addon.lua('return tostring(ok)'), 'true');
  assert.deepEqual(wants(addon), { id: 'A', stops: PLACES, least: 1 });
  assert.match(addon.report(), /route: 2 stops, next 1/);
});

test('what goes is the whole route as it stands, with another number at every change', async () => {
  const addon = await load(`me:Route(${STOPS})`);
  let n = sections(addon).addonroute.all[0].n;
  const changed = () => { const now = sections(addon).addonroute.all[0].n, other = now !== n; n = now; return other; };
  addon.lua('me:AdvanceRoute()');
  assert.deepEqual(wants(addon), { id: 'A', stops: PLACES, least: 2 });
  assert.ok(changed());
  assert.ok(sections(addon).addonroute.all[0].set < n, 'the stops are those of before');
  addon.lua('me:AdvanceRoute()'); // a second one is another step, not the same word again
  assert.deepEqual(wants(addon), { id: 'A', stops: PLACES, least: 3 });
  assert.ok(changed());
  addon.lua(`me:AdvanceRoute() me:Route(${STOPS})`); // past the end, and the list it already has: no news
  assert.equal(changed(), false);
  addon.lua('me:RouteNext(1)');
  assert.deepEqual(wants(addon), { id: 'A', stops: PLACES, next: 1 });
  addon.lua('me:ClearRoute()');
  assert.deepEqual(wants(addon), { id: 'A', none: true });
  assert.ok(changed());
  addon.lua('me:ClearRoute()');
  assert.equal(changed(), false);
  assert.match(addon.said('me:AdvanceRoute()').why, /set it first/);
  assert.match(addon.said('me:RouteNext(1)').why, /set it first/);
  addon.lua(`me:Route(${STOPS}) me:RouteNext(2)`); // at once: both hold
  assert.deepEqual(wants(addon), { id: 'A', stops: PLACES, next: 2 });
  addon.lua(`me:ClearRoute() me:Route(${STOPS})`); // the way to put the same one back
  assert.ok(changed());
  assert.equal(sections(addon).addonroute.all[0].set, n);
});

test('an addon that changes its route all the time does not fill the strip', async () => {
  const addon = await load('');
  const seen = new Set();
  for (let i = 1; i <= 30; i++) {
    addon.lua(`me:Route({ stops = { { map = 1429, x = 0.4, y = 0.6, title = "Stop ${i}" } } })`);
    seen.add(sections(addon, 1).addonroute?.all[0].n);
  }
  assert.ok(seen.size <= 12, `${seen.size} in 30 seconds`);
  assert.equal(sections(addon).addonroute.all[0].stops[0].title, 'Stop 30');
});

test('a bad route is refused and nothing raises', async () => {
  const addon = await load('');
  for (const [code, why] of [
    ['me:Route("x")', /table of stops/],
    ['me:Route({})', /stops is a list/],
    ['me:Route({ stops = {} })', /at least one stop/],
    ['me:Route({ stops = { { map = 1429, x = 0.4, y = 0.6 } } })', /stop 1/],
    ['me:Route({ stops = { { map = 1429, x = 1.4, y = 0.6, title = "Far" } } })', /stop 1/],
    ['me:Route({ stops = { { map = 1429, x = 0.4, y = 0.6, title = "Here" } }, next = 0 })', /counted from 1/],
    ['me:RouteNext(0)', /counted from 1/],
    ['me:RouteNext()', /counted from 1/],
  ]) {
    const said = addon.said(code);
    assert.equal(said.ok, false, code);
    assert.match(said.why, why, code);
  }
});

test('two addons each keep their own word, and one turned off is not sent', async () => {
  const addon = await load(`me:Route(${STOPS})`, {
    before: `local other = api.Register("B") other:Route({ stops = { { map = 1411, x = 0.5, y = 0.5, title = "Crossroads" } } })`,
  });
  const all = sections(addon).addonroute.all;
  assert.deepEqual(all.map((r) => r.id).sort(), ['A', 'B']);
  addon.lua('(...).receivers.ext({ open = {}, off = { "A" } })');
  assert.deepEqual(sections(addon).addonroute.all.map((r) => r.id), ['B']);
});
