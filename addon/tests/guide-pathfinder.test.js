// The guide of Forever Pathfinder on the strip (M14-F7), read through a stand-in of its data and saved variables with
// the shapes read in the game on 29 November 2026 (M14-F1): no commands, its ticks looked at, its pin the game's.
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

// A human priest at level 4. Its guide: chapter 1 of three entries (the first two done), chapter 2 of three, one of
// them twice (as its window, once). Elwynn Forest is the zone from 0.3 to 0.5 across the continent, 0.6 to 0.8 down.
// Ticks of another character are in the same table. The variant a10 is the one of its options, decoded at its login.
const PATHFINDER = `
  GAME.race, GAME.class, GAME.level = "Human", "PRIEST", 4
  C_AddOns.GetAddOnMetadata = function(name, field) if name == "ForeverPathfinder" and field == "Version" then return "1.10.26" end end
  ForeverPathfinderDB = {}
  ForeverPathfinderChar = { opt = {}, done = { ["human-priest:a1"] = true, ["human-priest:a2"] = true, ["dwarf-priest:a3"] = true } }
  ForeverPathfinderZoneMaps = { e = { { 1453, 0.1, 0.1, 0.2, 0.2, "Stormwind City" }, { 1429, 0.3, 0.6, 0.5, 0.8, "Elwynn Forest" } } }
  ForeverPathfinderDungeons = { en = { A = { { "The Deadmines: Westfall", 17, 26 } } } }
  ForeverPathfinderLinks = { en = {
    [11] = { p = { { "e", 0.407, 0.6811, "Priest Trainer", z = 1429 } }, q = {} },
    [13] = { p = { { "e", 0.4, 0.7, "Sam Sarsaparilla" }, { "e", 0.45, 0.75, "Marshal Dughan", z = 1429 } }, q = { "The Great Outdoors" } },
  } }
  local v = { build = "Shadow", _ch = { "1. Northshire Valley", "2. Goldshire and farms" }, _tasks = {
    { 1, 1, "^spell_holy_holysmite^Trainer: Smite, Lesser Heal", 11, "a1" },
    { 1, 1, "Class letter: Marshal McBride, Northshire Abbey.", 12, "a2" },
    { 4, 1, "The Great Outdoors (Sam Sarsaparilla, Goldshire): pick it up as soon as you can (needs lvl 4).", 13, "a3" },
    { 5, 2, "The Deadmines: Westfall with a group of five. Stay for the whole instance and its quests at the end.", 14, "b1" },
    { 5, 2, "The Deadmines: Westfall with a group of five. Stay for the whole instance and its quests at the end.", 14, "b2" },
    { 6, 2, "Camping 101: Cooking", 15, "b3" },
  } }
  ForeverPathfinderData = { en = { ["human-priest"] = { name = "Human Priest", faction = "A", builds = { { "a", "Shadow" } }, v = { a10 = v, b10 = { tasks = 3 } } } } }
  PF = v
`;
const ID = 'human-priest/a10';
const PIN = (x, y) => `C_Map.SetUserWaypoint(UiMapPoint.CreateFromCoordinates(1429, ${x}, ${y})) C_SuperTrack.SetSuperTrackedUserWaypoint(true)`;

test("Pathfinder's guide goes out whole: the entries as its window lists them, chapters where they start, levels, places on the zone", () => {
  const addon = enterWorld(PATHFINDER);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Forever Pathfinder', v: '1.10.26', id: ID, title: 'Human Priest', group: 'Shadow', cmds: [],
    steps: [
      { n: 1, title: 'Trainer: Smite, Lesser Heal', ch: '1. Northshire Valley', lv: 1, at: { m: 1429, x: 53.5, y: 40.55 } },
      { n: 2, title: 'Class letter: Marshal McBride, Northshire Abbey.', lv: 1 },
      { n: 3, title: 'The Great Outdoors', note: '(Sam Sarsaparilla, Goldshire): pick it up as soon as you can (needs lvl 4).', lv: 4, at: { m: 1429, x: 50, y: 50 } },
      { n: 4, title: 'The Deadmines: Westfall with a group of five', note: 'Stay for the whole instance and its quests at the end.', ch: '2. Goldshire and farms', lv: 5 },
      { n: 5, title: 'Camping 101: Cooking', lv: 6 },
    ],
  });
  // The first not done of the chapter of level 4; no pin of its own yet.
  assert.deepEqual(section(addon, 'guidelive'), { id: ID, cur: 3, st: 'ddcnn' });
  assert.equal(section(addon, 'guides'), undefined);
});

test('a tick in Pathfinder moves the step on within a second, and a chapter all done moves it to the next', () => {
  const addon = enterWorld(PATHFINDER);
  addon.run(12);
  addon.lua('ForeverPathfinderChar.done["human-priest:a3"] = true');
  addon.run(1);
  assert.deepEqual(section(addon, 'guidelive'), { id: ID, cur: 4, st: 'dddcn' });
  addon.lua('ForeverPathfinderChar.done["human-priest:a2"] = nil');
  addon.run(1);
  // The first not done of the chapter of the level again, as its window says it.
  assert.deepEqual(section(addon, 'guidelive'), { id: ID, cur: 2, st: 'dcdnn' });
});

test("the game's pin is Pathfinder's only near a place of the entry to do now", () => {
  const addon = enterWorld(PATHFINDER);
  addon.run(12);
  addon.lua(PIN(0.505, 0.49));
  addon.run(1);
  assert.deepEqual(section(addon, 'guidelive').target, { m: 1429, x: 50.5, y: 49, label: 'The Great Outdoors' });
  // Its second place counts too.
  addon.lua(PIN(0.74, 0.76));
  addon.run(1);
  assert.deepEqual(section(addon, 'guidelive').target, { m: 1429, x: 74, y: 76, label: 'The Great Outdoors' });
  // Somewhere else: not Pathfinder's.
  addon.lua(PIN(0.2, 0.2));
  addon.run(1);
  assert.equal(section(addon, 'guidelive').target, undefined);
});

test('another language in Pathfinder: the guide goes out again in it', () => {
  const addon = enterWorld(PATHFINDER + `
    ForeverPathfinderData.it = { ["human-priest"] = { name = "Umano Sacerdote", builds = { { "a", "Ombra" } }, v = { a10 = { build = "Ombra", _ch = { "1. Valle" }, _tasks = { { 1, 1, "Allenatore", 11, "a1" } } } } } }`);
  addon.run(12);
  addon.lua('ForeverPathfinderDB.lang = "it"');
  addon.run(12);
  const g = section(addon, 'guide');
  assert.equal(g.title, 'Umano Sacerdote');
  // Its links in English where there are none in the language, as Pathfinder reads them.
  assert.deepEqual(g.steps, [{ n: 1, title: 'Allenatore', ch: '1. Valle', lv: 1, at: { m: 1429, x: 53.5, y: 40.55 } }]);
});

test('a field Pathfinder no longer has: the guide is not read, the app is told which', () => {
  const addon = enterWorld(PATHFINDER + 'PF._ch = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Forever Pathfinder', v: '1.10.26', unread: ['v._tasks, v._ch'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('a race or class Pathfinder has no guide for: no guide open', () => {
  const addon = enterWorld(PATHFINDER + 'GAME.race = "Goblin"');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Forever Pathfinder', v: '1.10.26', none: true });
});
