// Where an arrow points with no guide behind it (M14-F6): TomTom's arrow, through a stand-in with the shapes of TomTom
// 4.4.1 (a uid is { map, x, y, title, from }, as the game gave them in M14-F1), and the game's own map pin.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

function enterWorld(before) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
function section(addon, name) {
  const parts = addon.plain().map(decodeStrip).filter((b) => b && b.section === name);
  const last = parts.at(-1);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}

// TomTom as 4.4.1 is: waypoints by map and key, the arrow on the last one added (autoqueue), callbacks fired after.
const TOMTOM = `
  local loaded = C_AddOns.IsAddOnLoaded
  C_AddOns.IsAddOnLoaded = function(name) if name == "TomTom" then return true end return loaded(name) end
  local handlers, active = {}, nil
  local function Fire(event, ...) for _, fn in pairs(handlers[event] or {}) do fn(event, ...) end end
  TomTom = { waypoints = {}, private = {}, callbacks = {} }
  function TomTom.RegisterCallback(owner, event, fn) handlers[event] = handlers[event] or {} handlers[event][owner] = fn end
  function TomTom.private.GetCrazyArrowTarget() return active, active and active.title end
  function TomTom:AddWaypoint(m, x, y, opts)
    local uid = { m, x, y, title = opts and opts.title, from = opts and opts.from or "?" }
    self.waypoints[m] = self.waypoints[m] or {}
    self.waypoints[m][uid] = uid
    active = uid
    Fire("ArrowTargetChanged", uid)
    Fire("WaypointAdded", uid)
    return uid
  end
  function TomTom:RemoveWaypoint(uid)
    self.waypoints[uid[1]][uid] = nil
    if uid == active then active = nil Fire("ArrowTargetChanged", nil) end
    Fire("WaypointRemoved", uid)
  end
`;
const PIN = (x, y, tracked) => `C_Map.SetUserWaypoint(UiMapPoint.CreateFromCoordinates(1429, ${x}, ${y})) C_SuperTrack.SetSuperTrackedUserWaypoint(${tracked})`;

test('with no TomTom and no map pin nothing goes out', () => {
  const addon = enterWorld();
  addon.run(6);
  assert.equal(section(addon, 'waypoint'), undefined);
});

test("TomTom's arrow goes out with who put it there, and {} when it is taken off", () => {
  const addon = enterWorld(TOMTOM);
  addon.run(6);
  assert.equal(section(addon, 'waypoint'), undefined);
  addon.lua('WP = TomTom:AddWaypoint(1429, 0.4769, 0.4142, { title = "Sell Junk and Repair", from = "WoWPro" })');
  addon.run(2);
  assert.deepEqual(section(addon, 'waypoint'), { m: 1429, x: 47.69, y: 41.42, label: 'Sell Junk and Repair', from: 'WoWPro' });
  // For the reader of WoW-Pro (M14-F10): only a target WoW-Pro put there.
  assert.equal(addon.lua('local ns = ... return ns.TomTomTarget("WoWPro").label'), 'Sell Junk and Repair');
  assert.equal(addon.lua('local ns = ... return ns.TomTomTarget("Questie")'), null);
  addon.lua('TomTom:AddWaypoint(1429, 0.4719, 0.3223, { title = "|cFFFFFFFFMining|r Consultant" })');
  addon.run(2);
  assert.deepEqual(section(addon, 'waypoint'), { m: 1429, x: 47.19, y: 32.23, label: 'Mining Consultant' });
  addon.lua('TomTom:RemoveWaypoint(TomTom.private.GetCrazyArrowTarget())');
  addon.run(2);
  assert.deepEqual(section(addon, 'waypoint'), []); // {} as the encoder writes an empty table
});

test("the game's map pin goes out; followed by the game's arrow it comes before TomTom's, not followed after", () => {
  const addon = enterWorld(TOMTOM);
  addon.lua(PIN(0.4749, 0.4156, false));
  addon.run(6);
  assert.deepEqual(section(addon, 'waypoint'), { m: 1429, x: 47.49, y: 41.56, pin: true });
  addon.lua('TomTom:AddWaypoint(1429, 0.4841, 0.2931, { title = "Skirmish at Echo Ridge", from = "WoWPro" })');
  addon.run(2);
  assert.equal(section(addon, 'waypoint').label, 'Skirmish at Echo Ridge');
  addon.lua('C_SuperTrack.SetSuperTrackedUserWaypoint(true)');
  addon.run(2);
  assert.deepEqual(section(addon, 'waypoint'), { m: 1429, x: 47.49, y: 41.56, pin: true });
  assert.equal(addon.lua('local ns = ... return ns.MapPin().tracked'), 'true');
  addon.lua('TomTom:RemoveWaypoint(TomTom.private.GetCrazyArrowTarget()) C_Map.ClearUserWaypoint()');
  addon.run(2);
  assert.deepEqual(section(addon, 'waypoint'), []); // {} as the encoder writes an empty table
});

test("a stand-in of TomTom (another addon's, with no callbacks) is not read", () => {
  const addon = enterWorld(`TomTom = { waypoints = { [1429] = { k = { 1429, 0.4749, 0.4156, title = "Brother Danil" } } }, private = {} }
    function TomTom.private.GetCrazyArrowTarget() return TomTom.waypoints[1429].k end`);
  addon.run(6);
  assert.equal(section(addon, 'waypoint'), undefined);
  assert.equal(addon.lua('local ns = ... return ns.TomTomTarget()'), null);
});

test('a reader hears the target come, move and go, at once from TomTom and within half a second from the map pin', () => {
  const addon = enterWorld(TOMTOM);
  addon.run(6);
  addon.lua('local ns = ... HEARD = 0 ns.OnWaypoint(function() HEARD = HEARD + 1 end)');
  addon.lua('TomTom:AddWaypoint(1429, 0.5, 0.5, { title = "A", from = "WoWPro" })');
  assert.equal(addon.lua('return HEARD'), '1');
  addon.run(2);
  assert.equal(addon.lua('return HEARD'), '1');
  addon.lua(PIN(0.3, 0.3, true));
  addon.run(1);
  assert.equal(addon.lua('return HEARD'), '2');
  addon.lua('C_Map.ClearUserWaypoint()');
  addon.run(1);
  assert.equal(addon.lua('return HEARD'), '3');
});
