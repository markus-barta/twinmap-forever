const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

// A character in the world, the quest 123 super-tracked, the app heard with its setting on. Since build 71309 the game
// hides the distance inside instances: the place comes from where the game draws its mark for the pin on the screen.
// The camera 15 yards behind the character, looking a little down, the mark off by up to half a pixel at random.
function world({ far = true } = {}) {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { far = ${far} } }; local ns = ...
    FLIGHT_MASTERS, AREA_POIS = ns.FLIGHT_MASTERS, ns.AREA_POIS; QUEST = 123
    GAME.secret = true; GAME.cam = { yaw = 1.0, pitch = -0.3, zoom = 15, jitter = 0.5 }`);
  hears(addon, 'reading');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
  return addon;
}
// Whether the addon hears the app, as in distance.test.js.
const hears = (addon, signal) => addon.lua(`local ns = ...; SIGNAL = "${signal}"
  if not HELD then HELD = true; rawset(ns, "signal", nil)
    setmetatable(ns, { __index = function(_, k) if k == "signal" then return SIGNAL end end, __newindex = function(t, k, v) if k ~= "signal" then rawset(t, k, v) end end }) end`);
const enter = (addon) => (addon.lua('GAME.instance = { name = "The Stockade", kind = "party", id = 34 }; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.north = "The Stockade", "", nil, nil, nil; GAME.far = { x = 104.37, y = 22.81, z = -31.62 }'), addon.fire('PLAYER_ENTERING_WORLD'));
const leave = (addon) => (addon.lua('GAME.instance, GAME.north, GAME.west = nil, -8913, 554; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.y = "Stormwind City", "", 1453, 0.5, 0.5'), addon.fire('PLAYER_ENTERING_WORLD'), addon.run(2));
const positions = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'pos').map((b) => JSON.parse(b.text));
const lastFar = (addon) => positions(addon).filter((p) => p.inst).at(-1)?.inst.far;
const untouched = (addon) => addon.lua('return PINNED == nil and QUEST == 123 and SuperTrackedFrame.alpha == 1');
// The place ours tells now: how far it is from the character, in yards, and how sure it says it is; null when none.
const place = (addon) => {
  const v = addon.lua('local x, y, z, r, a, from = (...).Far(); if not x then return nil end local t = GAME.far; return math.sqrt((x - t.x) ^ 2 + (y - t.y) ^ 2 + (z - t.z) ^ 2) .. " " .. r .. " " .. tostring(from)');
  return v && { off: Number(v.split(' ')[0]), r: Number(v.split(' ')[1]), from: v.split(' ')[2] };
};
// The places told over some seconds, the world moved by move before each frame.
const over = (addon, seconds, move = '') => {
  const out = [];
  for (let i = 0; i < seconds * 60; i++) {
    if (move) addon.lua(move);
    addon.run(1 / 60);
    out.push(place(addon));
  }
  return out;
};
const worst = (list) => Math.max(...list.map((p) => p.off));

test('standing still the place is found from the mark on the screen, sure, and goes with the position', () => {
  const addon = world();
  enter(addon);
  addon.run(1);
  const still = over(addon, 4);
  assert.ok(still.every(Boolean), 'told all along');
  assert.ok(worst(still) < 2, `within two yards: ${worst(still)}`);
  assert.ok(still.every((p) => p.r < 1.5 && p.from === 'nil'), 'sure, and ours');
  const far = lastFar(addon);
  assert.ok(far && far.m === undefined && far.n === undefined && far.a <= 0.2, `with the position: ${JSON.stringify(far)}`);
  assert.equal(addon.lua('return (PINNED[1] == 0 or PINNED[1] == 2) and SuperTrackedFrame.alpha == 0 and QUEST == 0'), 'true', 'a pin of ours, the game\'s arrow hidden, the quest let go meanwhile');

  leave(addon);
  assert.equal(untouched(addon), 'true', 'out of the dungeon what the player tracked is back');
});

test('with nothing tracked on the way in, the place is found from the mark all the same', () => {
  const addon = world();
  addon.lua('QUEST = 0');
  enter(addon);
  addon.run(1);
  const still = over(addon, 4);
  assert.ok(still.every(Boolean), 'told all along');
  assert.ok(worst(still) < 2, `within two yards: ${worst(still)}`);
});

test('without the noise of the mark the place is exact, walking and turning the camera too', () => {
  const addon = world();
  addon.lua('GAME.cam.jitter = 0');
  enter(addon);
  addon.run(1);
  assert.ok(worst(over(addon, 2)) < 0.05, 'standing');
  addon.lua('GAME.speed = 7');
  const walk = over(addon, 6, 'GAME.far.x, GAME.far.y = GAME.far.x + 7 * math.cos(1) / 60, GAME.far.y + 7 * math.sin(1) / 60');
  assert.ok(walk.every(Boolean) && worst(walk) < 1, `walking: ${worst(walk)}`);
  addon.lua('GAME.speed = 0');
  addon.run(1);
  const turn = over(addon, 4, 'GAME.cam.yaw = GAME.cam.yaw + 1 / 60');
  assert.ok(turn.every(Boolean) && worst(turn) < 0.5, `turning: ${worst(turn)}`);
});

test('walking it follows, and turning the camera it holds', () => {
  const addon = world();
  enter(addon);
  addon.run(2);
  addon.lua('GAME.speed = 7');
  const walk = over(addon, 8, 'GAME.far.x, GAME.far.y = GAME.far.x + 7 * math.cos(1) / 60, GAME.far.y + 7 * math.sin(1) / 60');
  const offs = walk.map((p) => p.off).sort((a, b) => a - b);
  assert.ok(walk.every(Boolean), 'told all along');
  assert.ok(offs[offs.length >> 1] < 2.5 && offs.at(-1) < 8, `walking 56 yards: ${offs[offs.length >> 1]} in the median, ${offs.at(-1)} at most`);
  addon.lua('GAME.speed = 0');
  addon.run(3);
  const turn = over(addon, 6, 'GAME.cam.yaw = GAME.cam.yaw + 1 / 60'); // a whole turn in six seconds
  assert.ok(turn.every(Boolean) && worst(turn) < 2, `turning: ${worst(turn)}`);
});

for (const [what, how] of [['centre of the mark', 'camSecret = "center"'], ['place of the mark', 'camSecret = "valid"'], ['edge', 'camSecret = "clamped"'],
  ['zoom', 'camSecret = "zoom"'], ['centre of the mark', 'camFails = "center"'], ['zoom', 'camFails = "zoom"']]) {
  test(`the ${what} ${how.startsWith('camSecret') ? 'hidden' : 'failing'} stops it for the session, with what the player tracked given back`, () => {
    const addon = world();
    enter(addon);
    addon.run(3);
    assert.ok(place(addon));
    addon.lua(`GAME.${how}`);
    addon.run(1);
    assert.equal(untouched(addon), 'true');
    assert.equal(place(addon), null);
    const after = positions(addon).length;
    addon.lua('GAME.camSecret, GAME.camFails = nil, nil'); // even if the game gives it again: nothing more this session
    addon.run(5);
    assert.ok(positions(addon).slice(after).every((p) => !p.inst?.far), 'no place told after');
    assert.equal(untouched(addon), 'true');
  });
}

test('a pin the game will not super-track stops it for the session, with what the player tracked given back', () => {
  const addon = world();
  addon.lua('PINNED = { 1, 77 }');
  enter(addon);
  addon.run(3);
  assert.ok(place(addon));
  // The pins of ours refused from now on; the player's own (a pin of the map, kind 1) still taken.
  addon.lua('local was = C_SuperTrack.SetSuperTrackedMapPin; C_SuperTrack.SetSuperTrackedMapPin = function(kind, id) if kind ~= 1 then error("refused") end return was(kind, id) end');
  addon.run(1);
  assert.equal(addon.lua('return PINNED[1] .. " " .. PINNED[2] .. " " .. QUEST .. " " .. SuperTrackedFrame.alpha'), '1 77 123 1');
  assert.equal(place(addon), null);
});

test('with the camera looking at the floor no pin is in view: after a minute it stops for the dungeon, with what the player tracked given back', () => {
  const addon = world();
  addon.lua('GAME.cam.pitch = -0.8');
  enter(addon);
  addon.run(10);
  assert.equal(place(addon), null);
  assert.equal(addon.lua('return SuperTrackedFrame.alpha'), '0', 'still trying');
  addon.run(55);
  assert.equal(untouched(addon), 'true');
  addon.lua('GAME.cam.pitch = -0.3');
  addon.run(5);
  assert.equal(untouched(addon), 'true', 'not again in this dungeon');
  leave(addon);
  enter(addon);
  addon.run(3);
  assert.ok(place(addon), 'again in the next one');
});

test('while the locator of MapUtils or of Dungeon Maps Navigation runs, ours does not', () => {
  for (const theirs of ['D4_InstancePos = { pos = { active = true } }', 'DungeonNavLocator = { IsRunning = function() return true end, Get = function() end }']) {
    const addon = world();
    addon.lua(`${theirs}; PINS = 0; local was = C_SuperTrack.SetSuperTrackedMapPin; C_SuperTrack.SetSuperTrackedMapPin = function(...) PINS = PINS + 1; return was(...) end`);
    enter(addon);
    addon.run(5);
    assert.equal(addon.lua('return PINS'), '0', theirs);
    assert.equal(untouched(addon), 'true');
    assert.equal(lastFar(addon), undefined);
  }
});

test('the locator of another addon starting while ours runs gets the pin, and ours starts again when it ends', () => {
  const addon = world();
  enter(addon);
  addon.run(3);
  assert.ok(place(addon));
  addon.lua('THEIRS_KEPT = PINNED; D4_InstancePos = { pos = { active = true } }; C_SuperTrack.SetSuperTrackedMapPin(2, 999)');
  addon.run(3);
  assert.equal(addon.lua('return PINNED[1] .. " " .. PINNED[2] .. " " .. SuperTrackedFrame.alpha'), '2 999 1', 'its pin is left alone');
  addon.lua('D4_InstancePos.pos.active = false; PINNED = THEIRS_KEPT');
  addon.run(4);
  assert.ok(place(addon), 'ours again');
  leave(addon);
  assert.equal(untouched(addon), 'true');
});

test('with the app\'s setting off, or the app not heard, it does not run', () => {
  const off = world({ far: false });
  enter(off);
  off.run(5);
  assert.equal(untouched(off), 'true');
  assert.equal(lastFar(off), undefined);

  const quiet = world();
  hears(quiet, 'fonts not readable');
  enter(quiet);
  quiet.run(5);
  assert.equal(untouched(quiet), 'true');
  hears(quiet, 'reading');
  quiet.run(4);
  assert.ok(place(quiet), 'heard again: it runs');
  quiet.lua('(...).linkPaused = true');
  quiet.run(2);
  assert.equal(untouched(quiet), 'true');
});

// Patch 1.60.2 keeps C_Navigation for the game's own code, but for GetNextWaypointForMap (its PTR, build 71567).
test('with C_Navigation closed to addons, nothing is asked, pinned or hidden, and no place is told', () => {
  const addon = world();
  addon.lua(`C_Navigation = { GetNextWaypointForMap = function() ASKED = true end }; TOUCHED = 0
    for _, name in ipairs({ "SetSuperTrackedMapPin", "ClearSuperTrackedMapPin", "SetSuperTrackedQuestID", "SetSuperTrackedUserWaypoint" }) do
      local was = C_SuperTrack[name]; C_SuperTrack[name] = function(...) TOUCHED = TOUCHED + 1; return was(...) end
    end
    local was = SuperTrackedFrame.SetAlpha; SuperTrackedFrame.SetAlpha = function(...) TOUCHED = TOUCHED + 1; return was(...) end`);
  enter(addon);
  assert.ok(over(addon, 5).every((p) => p === null), 'no place');
  assert.ok(positions(addon).some((p) => p.inst), 'the dungeon is told all the same, for the minimap');
  assert.equal(lastFar(addon), undefined);
  leave(addon);
  assert.equal(addon.lua('return TOUCHED == 0 and ASKED == nil'), 'true', 'what the player tracks is left alone');
  assert.equal(untouched(addon), 'true');
});
