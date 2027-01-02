// PathLab in the game without Shortest Path: what Twinmap follows becomes its goal, and its route goes to the app.
// The stand-in answers as PathLab 3.6.0 does: a goal refused gives back false, the notices come a frame later, the steps
// are missing on a ride, and the route tells a ride with no more than "ride", in pieces.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
// PL.calls: what it was asked, in order; PL.goal: the goal it is on; PL.route: its route; PL.off: turned off; PL.tell(event): a notice.
const PATHLAB = `
  GAME.north, GAME.west, GAME.facing = 0, 0, 0
  PL = { calls = {}, last = 100, routes = 0 }
  function PL.tell(event, id) PL.heard(event, id or PL.goal and PL.goal.id) end
  function PL.ends(event) local id = PL.goal.id; PL.goal, PL.route = nil, nil; PL.tell(event, id) end
  PathlabAPI = { version = 3,
    SetGoal = function(m, x, y, title, options)
      if PL.off then return false end
      PL.last = PL.last + 1
      PL.calls[#PL.calls + 1] = ("%s: %s %d %.2f %.2f"):format(options.owner, title, m, x, y)
      PL.goal = { id = PL.last, owner = options.owner, title = title, map = 0, x = 500, y = 0, state = PL.state or "planning" }
      return true, PL.last
    end,
    ClearGoal = function(id)
      if not PL.goal or PL.goal.id ~= id then return false end
      PL.calls[#PL.calls + 1] = "clear"
      PL.ends("cleared")
      return true
    end,
    GetGoal = function() return PL.goal end,
    GetRoute = function() PL.routes = PL.routes + 1 return PL.route end,
    Subscribe = function(callback) PL.heard = callback return function() end end,
  }`;
const PIN = '(...).receivers.pin({ m = 1429, x = 50, y = 25, name = "North Gate", t = 41 })';
const ROUTE = `(...).receivers.route({ t = 7, at = 1, stops = {
  { m = 1429, x = 50, y = 25, rx = 0.5, ry = 0.5, name = "One" }, { m = 1429, x = 20, y = 50, rx = 0.5, ry = 0.5, name = "Two" } } })`;
// 500 yards north on foot: a bend of a yard, which is thinned away, and a corner, which stays.
const WALK = `PL.goal.state, PL.goal.seconds, PL.goal.steps = "route", 71, { { kind = "walk", seconds = 71 } }
  PL.route = { { map = 0, kind = "walk", points = { { x = 0.2, y = 0 }, { x = 150, y = 1 }, { x = 300, y = 0 }, { x = 300, y = 100.4 }, { x = 500, y = 0 } } } }
  PL.tell("route")`;

function enterWorld(before) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
const told = (addon, name) => addon.plain().map(decodeStrip).filter((b) => b.section === name);
// The last a section said, its parts put together.
function last(addon, name) {
  const blocks = told(addon, name), v = blocks.at(-1)?.version;
  const text = new Map(blocks.filter((b) => b.version === v).map((b) => [b.part, b.text]));
  return text.size ? JSON.parse([...text].sort(([a], [b]) => a - b).map(([, t]) => t).join('')) : undefined;
}
const calls = (addon) => addon.lua('return table.concat(PL.calls, " | ")');
const noError = (addon) => assert.equal(addon.lua('return tostring((...).pathLabError)'), 'nil');

test('without PathLab, or with one too old, nothing is told and our arrow points as before', () => {
  for (const before of ['GAME.north, GAME.west, GAME.facing = 0, 0, 0', `${PATHLAB} PathlabAPI.version = 2`]) {
    const addon = enterWorld(before);
    addon.lua(PIN);
    addon.run(8);
    assert.equal(last(addon, 'journey'), undefined);
    assert.equal(last(addon, 'journeyway'), undefined);
    assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
  }
});

test('a point sent from the app becomes the goal of PathLab, once; its route goes to the app and our arrow hides', () => {
  const addon = enterWorld(PATHLAB);
  addon.lua(PIN);
  addon.run(8);
  assert.equal(calls(addon), 'Twinmap: North Gate 1429 0.50 0.25');
  assert.deepEqual(last(addon, 'journey'), { loading: true });
  assert.equal(addon.arrow(), null, 'PathLab has an arrow of its own');
  addon.lua(WALK);
  addon.run(4);
  assert.deepEqual(last(addon, 'journey'), { way: 101, owner: 'Twinmap', name: 'North Gate', m: 1429, x: 50, y: 25, left: 70, legs: [{ mode: 'walk', s: 70 }] });
  assert.deepEqual(last(addon, 'journeyway'), { way: 101, legs: [{ m: 'walk', c: 0, p: [0, 0, 300, 0, 0, 100, 200, -100] }] });
  assert.equal(calls(addon), 'Twinmap: North Gate 1429 0.50 0.25', 'asked once');

  // The route is read again only when PathLab says it is another; one worked out again leaves the one told.
  const read = addon.lua('return PL.routes');
  addon.run(8);
  assert.equal(addon.lua('return PL.routes'), read);
  addon.lua('PL.goal.state, PL.goal.steps = "planning", nil');
  addon.run(4);
  assert.equal(last(addon, 'journey').left, 70);
  noError(addon);
});

test('a point let go clears the goal; one reached by the distance of PathLab is followed no longer', () => {
  const addon = enterWorld(PATHLAB);
  addon.lua(PIN);
  addon.run(6);
  addon.lua(WALK);
  addon.run(4);
  addon.lua('(...).Forget()');
  addon.run(5);
  assert.equal(calls(addon).split(' | ').at(-1), 'clear');
  assert.deepEqual(last(addon, 'journey'), [], 'told that there is none');

  addon.lua('(...).receivers.pin({ m = 1429, x = 50, y = 75, name = "South Gate", t = 42 })');
  addon.run(3);
  addon.lua('PL.ends("arrived")');
  addon.run(3);
  assert.equal(addon.lua('return tostring((...).PinFollowed())'), 'nil');
  assert.equal(calls(addon).split(' | ').at(-1), 'Twinmap: South Gate 1429 0.50 0.75', 'nothing left to clear');
  noError(addon);
});

test('a route is given a stop at a time: the next when ours says it is there, or when PathLab does', () => {
  const addon = enterWorld(`${PATHLAB} GAME.x, GAME.y = 0.1, 0.1`);
  addon.lua(ROUTE);
  addon.run(4);
  assert.equal(calls(addon), 'Twinmap: One 1429 0.50 0.25');
  addon.lua('GAME.x, GAME.y = 0.5, 0.25');
  addon.run(3);
  assert.equal(calls(addon), 'Twinmap: One 1429 0.50 0.25 | Twinmap: Two 1429 0.20 0.50');
  addon.lua('PL.ends("arrived")');
  addon.run(4);
  assert.deepEqual(last(addon, 'route'), { t: 7, at: 3, of: 2 }, 'the route is done');
  noError(addon);
});

test('a goal the player clears or replaces in PathLab is not given again, and our arrow comes back', () => {
  const addon = enterWorld(PATHLAB);
  addon.lua(PIN);
  addon.run(6);
  addon.lua('PL.ends("cleared")');
  addon.run(5);
  assert.equal(calls(addon), 'Twinmap: North Gate 1429 0.50 0.25');
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
  assert.deepEqual(last(addon, 'journey'), []);
  // A goal of the player's own is told too, with no addon named for a source in words.
  addon.lua('PL.goal = { id = 900, source = "the pin of the map", map = 0, x = 500, y = 0 }');
  addon.lua(WALK);
  addon.run(4);
  assert.deepEqual(last(addon, 'journey'), { way: 900, m: 1429, x: 50, y: 25, left: 70, legs: [{ mode: 'walk', s: 70 }] });
  assert.equal(calls(addon), 'Twinmap: North Gate 1429 0.50 0.25');
  // The same point sent again is asked again.
  addon.lua(PIN.replace('t = 41', 't = 43'));
  addon.run(3);
  assert.equal(calls(addon).split(' | ').length, 2);
  noError(addon);
});

test('turned off, or with no way there, PathLab leaves the journey to Twinmap; turned on it takes it', () => {
  const addon = enterWorld(`${PATHLAB} PL.off = true`);
  addon.lua(PIN);
  addon.run(8);
  assert.deepEqual(last(addon, 'journey'), { free: true }, 'the app plans the journey itself');
  assert.equal(addon.lua('return tostring((...).PathLabLeads())'), 'false');
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
  addon.lua('PL.off = nil');
  addon.run(3);
  assert.equal(calls(addon), 'Twinmap: North Gate 1429 0.50 0.25');
  assert.equal(addon.lua('return tostring((...).PathLabLeads())'), 'true');
  addon.lua('PL.goal.state = "noway"');
  addon.run(4);
  assert.deepEqual(last(addon, 'journey'), { free: true });
  assert.equal(addon.lua('return tostring((...).PathLabLeads())'), 'false');
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
  noError(addon);
});

test('with Shortest Path too, PathLab is given nothing and read for nothing', () => {
  const addon = enterWorld(`${PATHLAB} ShortestPathForever = { API = { Journey = function() return nil, "none" end } }`);
  addon.lua(PIN);
  addon.run(8);
  assert.equal(calls(addon), '');
  assert.equal(last(addon, 'journeyway'), undefined);
});

// On foot to a flight master, a flight of two pieces, on foot to a zeppelin, which sails to the other continent, and a walk there.
const FAR = `PL.goal.state, PL.goal.seconds, PL.goal.steps = "route", 801, { { kind = "walk", seconds = 21 },
    { kind = "flight", seconds = 200, from = "Stormwind, Elwynn", to = "Booty Bay, Stranglethorn" }, { kind = "walk", seconds = 30 },
    { kind = "transport", seconds = 500, waitSeconds = 123, from = "Grom'gol, Stranglethorn", to = "Orgrimmar, Durotar" }, { kind = "walk", seconds = 50 } }
  PL.route = { { map = 0, kind = "walk", points = { { x = 0, y = 0 }, { x = 100, y = 0 } } },
    { map = 0, kind = "ride", points = { { x = 100, y = 0 }, { x = 500, y = 15 }, { x = 900, y = 0 } } },
    { map = 0, kind = "ride", points = { { x = 900, y = 0 }, { x = 900, y = -500 } } },
    { map = 0, kind = "walk", points = { { x = 900, y = -500 }, { x = 950, y = -500 } } },
    { map = 0, endMap = 1, kind = "ride", points = { { x = 950, y = -500 }, { x = 1300, y = -4600 } } },
    { map = 1, kind = "walk", points = { { x = 1300, y = -4600 }, { x = 1400, y = -4600 } } },
    { map = 1, kind = "walk", later = true, points = { { x = 1400, y = -4600 }, { x = 9000, y = -4600 } } } }
  PL.tell("route")`;

test('a journey with rides: each leg by what it is, and the line with the colour of each ride; on board the walk before is gone', () => {
  const addon = enterWorld(PATHLAB);
  addon.lua(PIN);
  addon.run(6);
  addon.lua(FAR);
  addon.run(4);
  assert.deepEqual(last(addon, 'journey').legs, [
    { mode: 'walk', s: 20, to: 'Stormwind, Elwynn' },
    { mode: 'flight', s: 200, to: 'Booty Bay, Stranglethorn' },
    { mode: 'walk', s: 30, to: "Grom'gol, Stranglethorn" },
    { mode: 'zeppelin', s: 500, wait: 125, to: 'Orgrimmar, Durotar' },
    { mode: 'walk', s: 50 },
  ]);
  const way = last(addon, 'journeyway');
  assert.deepEqual(way.legs.map((l) => [l.m, l.c, l.d]), [['walk', 0, undefined], ['flight', 0, undefined], ['flight', 0, undefined], ['walk', 0, undefined], ['zeppelin', 0, 1], ['walk', 1, undefined]]);
  assert.deepEqual(way.legs[1].p, [100, 0, 800, 0], 'a flight thinned to 20 yards');

  addon.lua('PL.goal.steps, PL.goal.seconds = nil, 700');
  addon.run(4);
  assert.deepEqual(last(addon, 'journey').legs.map((l) => l.mode), ['flight', 'walk', 'zeppelin', 'walk']);
  assert.equal(last(addon, 'journey').left, 700);
  assert.deepEqual(last(addon, 'journeyway').legs.map((l) => l.m), ['flight', 'flight', 'walk', 'zeppelin', 'walk']);
  noError(addon);
});

test('a long and crooked way arrives whole, thinned to what the strip carries', () => {
  const addon = enterWorld(PATHLAB);
  addon.lua(PIN);
  addon.run(6);
  // 4,000 points of a way that bends at every one of them, 10 yards to either side.
  addon.lua(`${WALK}
    local points = {}
    for i = 1, 4000 do points[i] = { x = i * 3, y = 600 * math.sin(i / 300) + (i % 2) * 10 } end
    PL.route[1].points = points
    PL.tell("route")`);
  addon.run(6);
  const p = last(addon, 'journeyway').legs[0].p;
  assert.ok(p.length / 2 > 20 && p.length / 2 <= 600, `${p.length / 2} points`);
  let x = 0, y = 0;
  for (let i = 0; i < p.length; i += 2) (x += p[i]), (y += p[i + 1]);
  assert.deepEqual([x, Math.round(y)], [12000, Math.round(600 * Math.sin(4000 / 300))], 'it ends where the way does');
  noError(addon);
});
