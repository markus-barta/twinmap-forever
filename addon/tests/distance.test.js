const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
// The Stockade, where the game tells no place; the character somewhere in it, in yards of the instance.
const STOCKADE = 'GAME.instance = { name = "The Stockade", kind = "party", id = 34 }; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.north = "The Stockade", "", nil, nil, nil; GAME.far = { x = 104.37, y = 22.81, z = -31.62 }';

// Whether the addon hears the app: what the inbox says of its reads (ns.signal), held at SIGNAL. The stand-in
// client has no fonts, and the inbox would give up on them.
const hears = (addon, signal) => addon.lua(`local ns = ...; SIGNAL = "${signal}"
  if not HELD then HELD = true; rawset(ns, "signal", nil)
    setmetatable(ns, { __index = function(_, k) if k == "signal" then return SIGNAL end end, __newindex = function(t, k, v) if k ~= "signal" then rawset(t, k, v) end end }) end`);

// A character in the world, the quest 123 super-tracked, the app heard; with the participation programme on or
// off, and the app's setting (the part far) as given: undefined for an app from before it.
function world(on, far) {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { log = ${on}, far = ${far ?? 'nil'} } }; local ns = ...; FLIGHT_MASTERS = ns.FLIGHT_MASTERS; QUEST = 123`);
  hears(addon, 'reading');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
  return addon;
}
const enter = (addon) => (addon.lua(STOCKADE), addon.fire('PLAYER_ENTERING_WORLD'));
const positions = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'pos').map((b) => JSON.parse(b.text));
const lastFar = (addon) => positions(addon).filter((p) => p.inst).at(-1)?.inst.far;
const off = (far, addon) => Math.hypot(...['x', 'y', 'z'].map((k) => far[k] - Number(addon.lua(`return GAME.far.${k}`))));

test('with the programme on, inside a dungeon the place found from the flight masters goes with the position', () => {
  const addon = world(true);
  enter(addon);
  addon.run(12);
  const far = lastFar(addon);
  assert.ok(far, 'a place is told');
  assert.ok(off(far, addon) < 0.2, `within the rounding: ${JSON.stringify(far)}`);
  assert.ok(far.r < 0.1);
  assert.equal(addon.lua('return SuperTrackedFrame.alpha'), '0', 'the game\'s arrow is hidden meanwhile');
  assert.equal(addon.lua('return PINNED[1]'), '2', 'a flight master is pinned');

  // Running: the distances are read one after the other, each moved by the run since.
  for (let i = 0; i < 80; i++) {
    addon.lua('GAME.far.x, GAME.far.y = GAME.far.x + 0.5, GAME.far.y + 0.3');
    addon.run(0.1);
  }
  // The place itself, not the last one sent: the strip goes out at its own pace, a few tenths of a second behind.
  const running = JSON.parse(addon.lua('local ns = ...; local x, y, z = ns.Far(); return x and ("{\\"x\\":" .. x .. ",\\"y\\":" .. y .. ",\\"z\\":" .. z .. "}") or "null"'));
  assert.ok(running && off(running, addon) < 1, `running, within a yard: ${JSON.stringify(running)}`);
  assert.ok(off(lastFar(addon), addon) < 5, 'and the one sent not far behind');

  // Out of the dungeon: the pin goes, the quest tracked before comes back, the arrow shows again.
  addon.lua('GAME.instance, GAME.north, GAME.west = nil, -8913, 554; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.y = "Stormwind City", "", 1453, 0.5, 0.5');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
  assert.equal(addon.lua('return PINNED == nil and QUEST == 123 and SuperTrackedFrame.alpha == 1'), 'true');
});

test('with the programme off, nothing is pinned and no place is told', () => {
  const addon = world(false);
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(addon.lua('return PINNED == nil and SuperTrackedFrame.alpha == 1'), 'true');
});

test('with Waypoint UI loaded, nothing is pinned and no place is told', () => {
  const addon = world(true);
  addon.lua('local was = C_AddOns.IsAddOnLoaded; C_AddOns.IsAddOnLoaded = function(name) return name == "WaypointUI" or was(name) end');
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(addon.lua('return PINNED == nil and QUEST == 123 and SuperTrackedFrame.alpha == 1'), 'true');
});

test('where the game tells the place itself, the flight masters are not asked', () => {
  const addon = world(true);
  enter(addon);
  addon.lua('GAME.north, GAME.west = 104, 23');
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(addon.lua('return PINNED == nil'), 'true');
});

test('the player tracking something else stops it for the rest of the dungeon', () => {
  const addon = world(true);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));
  addon.lua('QUEST = 456');
  addon.run(5);
  assert.equal(addon.lua('return SuperTrackedFrame.alpha == 1 and QUEST == 456'), 'true', 'the quest chosen stays');
  const after = positions(addon).length;
  addon.lua('GAME.far.x = GAME.far.x + 30');
  addon.run(10);
  assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far), 'no place told after');
  assert.equal(addon.lua('return QUEST'), '456');
});

// The locator of MapUtils, as ours sees it: the global its addons share, the pin it hops, and at its start and its
// end what it does with what it finds tracked (kept and given back, unless it is a flight master it used itself).
const theirsStarts = (addon) => addon.lua('THEIRS_KEPT = PINNED; D4_InstancePos = { pos = { active = true } }; C_SuperTrack.SetSuperTrackedMapPin(2, 999)');
const theirsEnds = (addon) => addon.lua('D4_InstancePos.pos.active = false; PINNED = THEIRS_KEPT');

test('the locator of another addon starting while ours runs gets the pin, and ours starts again when it ends', () => {
  const addon = world(true);
  addon.lua('PINNED = { 1, 77 }'); // a pin of the map the player tracks
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));

  theirsStarts(addon);
  const after = positions(addon).length;
  addon.lua('GAME.far.x = GAME.far.x + 30');
  addon.run(10);
  assert.equal(addon.lua('return PINNED[1] .. " " .. PINNED[2]'), '2 999', 'its pin is left alone');
  assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far), 'no place told meanwhile');

  // It ends inside the dungeon, giving back our flight master as if the player had tracked it: ours runs again.
  theirsEnds(addon);
  addon.run(12);
  assert.ok(off(lastFar(addon), addon) < 0.2, 'a place is told again');

  // Out of the dungeon the player's own pin is back, not a flight master.
  addon.lua('GAME.instance, GAME.north, GAME.west = nil, -8913, 554; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.y = "Stormwind City", "", 1453, 0.5, 0.5');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
  assert.equal(addon.lua('return PINNED[1] .. " " .. PINNED[2] .. " " .. QUEST .. " " .. SuperTrackedFrame.alpha'), '1 77 123 1');
});

test('the other locator ending with the dungeon leaves what the player tracked, and one already running keeps ours off', () => {
  const addon = world(true);
  addon.lua('PINNED = { 1, 77 }');
  enter(addon);
  addon.run(12);
  theirsStarts(addon);
  addon.run(3);
  addon.lua('GAME.instance, GAME.north, GAME.west = nil, -8913, 554; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.y = "Stormwind City", "", 1453, 0.5, 0.5');
  theirsEnds(addon);
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
  assert.equal(addon.lua('return PINNED[1] .. " " .. PINNED[2] .. " " .. SuperTrackedFrame.alpha'), '1 77 1');

  // In the next dungeon theirs is at work before ours looks: nothing of ours is pinned.
  addon.lua('PINNED = nil; D4_InstancePos.pos.active = true');
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(addon.lua('return PINNED == nil and SuperTrackedFrame.alpha == 1'), 'true');
});

test('a distance the game hides stops it, with the pin given back', () => {
  const addon = world(true);
  enter(addon);
  addon.run(12);
  addon.lua('GAME.secret = true');
  addon.run(3);
  addon.lua('GAME.far.x = GAME.far.x + 30');
  addon.run(3);
  assert.equal(lastFar(addon), undefined);
  assert.equal(addon.lua('return PINNED == nil and QUEST == 123 and SuperTrackedFrame.alpha == 1'), 'true');
});

const untouched = (addon) => addon.lua('return PINNED == nil and QUEST == 123 and SuperTrackedFrame.alpha == 1');

test('the app\'s setting off keeps it still, even with the programme on', () => {
  const addon = world(true, false);
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(untouched(addon), 'true');
});

test('the app\'s setting on runs it with the programme off, and the place goes with its age', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  const far = lastFar(addon);
  assert.ok(far && off(far, addon) < 0.2, `a place is told: ${JSON.stringify(far)}`);
  assert.ok(far.a >= 0 && far.a <= 1, `its age: ${far.a}`);
  assert.equal(far.m, undefined, 'ours');
});

test('the app turning the setting off stops it, with what the player tracked given back', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));
  addon.lua('(...).db.inbox.parts.far = false');
  addon.run(2);
  assert.equal(untouched(addon), 'true');
});

test('with the app not heard it does not run, and stops when the app goes quiet', () => {
  const addon = world(false, true);
  hears(addon, 'fonts not readable');
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(untouched(addon), 'true');

  hears(addon, 'reading');
  addon.run(12);
  assert.ok(lastFar(addon), 'heard again: it runs');
  addon.lua('(...).linkPaused = true'); // the app paused the strip
  addon.run(2);
  assert.equal(untouched(addon), 'true');
});

// MapUtils' locator at work, its place found and sure since `seen` seconds of the client's clock.
const theirsFound = (addon, at, seen) => addon.lua(`D4_InstancePos = { pos = { active = true, fix = { valid = true, confirmed = true, x = ${at.x}, y = ${at.y}, z = ${at.z}, residual = 0.8, time = GetTime() - ${seen} } } }`);

test('while the locator of MapUtils runs, its place is told, marked as its own', () => {
  const addon = world(false, true);
  theirsFound(addon, { x: 100.04, y: 20.01, z: -30 }, 0);
  enter(addon);
  addon.run(12);
  addon.lua('D4_InstancePos.pos.fix.time = GetTime() - 2'); // its last distance two seconds ago
  addon.run(1);
  const far = lastFar(addon);
  assert.deepEqual({ ...far, a: undefined }, { x: 100, y: 20, z: -30, r: 0.8, a: undefined, m: true });
  assert.ok(far.a >= 2 && far.a <= 3.1, `its age: ${far.a}`);
  assert.equal(untouched(addon), 'true', 'ours stays still');

  // Not yet sure: nothing.
  addon.lua('D4_InstancePos.pos.fix.confirmed = false');
  const after = positions(addon).length;
  addon.run(3);
  assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far));
});

test('the place of MapUtils goes with Waypoint UI loaded too, but not to an app from before the setting', () => {
  const addon = world(true, true);
  addon.lua('local was = C_AddOns.IsAddOnLoaded; C_AddOns.IsAddOnLoaded = function(name) return name == "WaypointUI" or was(name) end');
  theirsFound(addon, { x: 100, y: 20, z: -30 }, 0);
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon)?.m, true);

  const older = world(true);
  theirsFound(older, { x: 100, y: 20, z: -30 }, 0);
  enter(older);
  older.run(12);
  assert.equal(lastFar(older), undefined);
});

// Dungeon Maps Navigation's locator at work, its place as Get gives it once sure (DN_AT), its age and how unsure.
const dungeonNav = (addon) => addon.lua(`DN_RUN = true; DN_AGE, DN_UNSURE = 0.4, 2.5
  DungeonNavLocator = { IsRunning = function() return DN_RUN end, Get = function() if DN_AT then return DN_AT.x, DN_AT.y, DN_AT.z, 1.2, DN_AGE, 3, DN_UNSURE end end }`);

test('while the locator of Dungeon Maps Navigation runs, its place is told, marked as its own', () => {
  const addon = world(false, true);
  dungeonNav(addon);
  addon.lua('DN_AT = { x = 100.04, y = 20.01, z = -30 }');
  enter(addon);
  addon.run(12);
  assert.deepEqual(lastFar(addon), { x: 100, y: 20, z: -30, r: 2.5, a: 0.4, n: true });
  assert.equal(untouched(addon), 'true', 'ours stays still');

  // Not yet sure (Get tells nothing): nothing.
  addon.lua('DN_AT = nil');
  let after = positions(addon).length;
  addon.run(3);
  assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far));

  // Stopped (the world map opened): ours may start, and finds the place itself.
  addon.lua('DN_RUN = false');
  addon.run(12);
  const far = lastFar(addon);
  assert.ok(far && off(far, addon) < 0.2 && far.n === undefined, `ours: ${JSON.stringify(far)}`);
});

test('the place of Dungeon Maps Navigation does not go to an app from before the setting', () => {
  const addon = world(true);
  dungeonNav(addon);
  addon.lua('DN_AT = { x = 100, y = 20, z = -30 }');
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
});

test("with the distance hidden on the way in, as since build 71309, and the camera's zoom too, nothing is ever pinned", () => {
  const addon = world(false, true);
  addon.lua('GAME.secret = true; GAME.camSecret = "zoom"; PINS = 0; local was = C_SuperTrack.SetSuperTrackedMapPin; C_SuperTrack.SetSuperTrackedMapPin = function(...) PINS = PINS + 1; return was(...) end');
  enter(addon);
  addon.run(12);
  assert.equal(addon.lua('return PINS'), '0');
  assert.equal(lastFar(addon), undefined);
  assert.equal(untouched(addon), 'true');
});

test('a call that fails stops it, with what the player tracked given back', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));
  addon.lua('C_Navigation.GetDistance = function() error("closed") end');
  addon.run(2);
  assert.equal(untouched(addon), 'true');
  addon.lua('GAME.far.x = GAME.far.x + 30');
  addon.run(3);
  assert.equal(lastFar(addon), undefined);
});

test('distances that never meet stop it for the session, with what the player tracked given back', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));
  // Each flight master told at a distance of its own, from no one place.
  addon.lua('local was = C_Navigation.GetDistance; C_Navigation.GetDistance = function() local d = was(); return d > 0 and d + (PINNED[2] * 37) % 90 or d end');
  addon.run(120);
  assert.equal(untouched(addon), 'true');
  const after = positions(addon).length;
  addon.run(5);
  assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far), 'no place told after');
});

test('flight masters that stop answering stop it for the session', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  addon.lua('C_Navigation.GetDistance = function() return 0 end');
  addon.run(120);
  assert.equal(untouched(addon), 'true');
  assert.equal(lastFar(addon), undefined);
});

test('the age told is that of the newest distance in the place: where the game tells the same ones a while, it grows', () => {
  const addon = world(false, true);
  enter(addon);
  addon.run(12);
  const age = () => Number(addon.lua('local ns = ...; return select(5, ns.Far()) or -1'));
  assert.ok(age() >= 0 && age() < 0.6, `fresh: ${age()}`);
  // The distance no longer follows the pin: each flight master tells what the one before did.
  addon.lua('local was = C_Navigation.GetDistance; local held = was(); C_Navigation.GetDistance = function() return held end');
  addon.run(1.2);
  assert.ok(age() === -1 || age() >= 1.1, `aged: ${age()}`);
});

// The app's clock as it last told it (the part alive), so many seconds ago by the PC's clock.
const alive = (addon, ago) => addon.lua(`(...).db.inbox.parts.alive = time() - ${ago}`);

test('an app that told its clock lately is heard; one silent for four minutes is not, and it stops', () => {
  const addon = world(false, true);
  alive(addon, 30);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon), 'heard: it runs');

  addon.run(200); // no word since: the app was closed, its fonts still read
  assert.equal(untouched(addon), 'true');
  assert.equal(addon.lua('return (select(1, (...).Far()))'), undefined);

  alive(addon, 0); // the app open again
  addon.run(12);
  assert.ok(lastFar(addon));
});

test('an app that told its clock four minutes ago is not heard on the way in', () => {
  const addon = world(false, true);
  alive(addon, 240);
  enter(addon);
  addon.run(12);
  assert.equal(lastFar(addon), undefined);
  assert.equal(untouched(addon), 'true');
});

test('an app from before the clock is heard from the inbox alone, and with the programme on it runs as before', () => {
  const addon = world(true);
  addon.run(300);
  enter(addon);
  addon.run(12);
  assert.ok(lastFar(addon));
});
