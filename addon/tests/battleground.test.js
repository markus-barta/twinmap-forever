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
const sent = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'bg').map((b) => JSON.parse(b.text));
const AB = 'GAME.instance = { name = "Arathi Basin", kind = "pvp", id = 529 }; GAME.zone, GAME.sub, GAME.map, GAME.x = "Arathi Basin", "", 1461, nil;' +
  'GAME.pois = { { 1624, "Gold Mine", 0.590, 0.282, 16 }, { 1629, "Farm", 0.588, 0.584, 31 } }';

test('in a battleground its bases go out with the picture the game gives each, and again when one changes', () => {
  const addon = enterWorld(AB);
  addon.run(10);
  assert.deepEqual(sent(addon), [{ id: 529, map: 1461, p: [[59, 28.2, 16, 'Gold Mine'], [58.8, 58.4, 31, 'Farm']], f: [] }]);
  // The Horde takes the farm: another point, another picture, the same place.
  addon.lua('GAME.pois[2] = { 1633, "Farm", 0.588, 0.585, 34 }');
  addon.run(2);
  assert.deepEqual(sent(addon).at(-1).p[1], [58.8, 58.5, 34, 'Farm']);
});

test('the flags go out where the game shows them, with their picture, and a flag not shown is left out', () => {
  const addon = enterWorld('GAME.instance = { name = "Warsong Gulch", kind = "pvp", id = 489 }; GAME.map = 1460; GAME.flags = { { 0.45, 0.2, 137200 }, { nil, nil, 137204 } }');
  addon.run(10);
  assert.deepEqual(sent(addon), [{ id: 489, map: 1460, p: [], f: [[45, 20, 137200]] }]);
  addon.lua('GAME.flags[2] = { 0.5, 0.6, 137204 }');
  addon.run(2);
  assert.deepEqual(sent(addon).at(-1).f, [[45, 20, 137200], [50, 60, 137204]]);
});

test('a place with no flag, that the game answers 0 0, is left out', () => {
  const addon = enterWorld('GAME.instance = { name = "Darkspear Islands", kind = "pvp", id = 2997 }; GAME.map = 2524; GAME.flags = { { 0.611, 0.621, 137218 }, { 0, 0, 0 } }');
  addon.run(10);
  assert.deepEqual(sent(addon)[0].f, [[61.1, 62.1, 137218]]);
});

test('Warsong Gulch (Winter) has no map of the game: its flags are asked on Warsong Gulch\'s', () => {
  const addon = enterWorld('GAME.instance = { name = "Warsong Gulch (Winter)", kind = "pvp", id = 2996 }; GAME.map = nil; GAME.flags = { { 0.45, 0.2, 137200 } }');
  addon.run(10);
  assert.deepEqual(sent(addon)[0], { id: 2996, map: 1460, p: [], f: [] });
});

test('outside a battleground nothing of it goes out, in a dungeon either', () => {
  const addon = enterWorld('GAME.pois = { { 1624, "Gold Mine", 0.590, 0.282, 16 } }; GAME.flags = { { 0.45, 0.2, 137200 } }');
  addon.run(10);
  addon.lua('GAME.instance = { name = "Deadmines", kind = "party", id = 36 }');
  addon.run(10);
  assert.deepEqual(sent(addon), []);
});
