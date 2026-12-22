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
// The positions sent so far, oldest first.
const positions = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'pos').map((b) => JSON.parse(b.text));
const DEADMINES = 'GAME.instance = { name = "Deadmines", kind = "party", id = 36 }; GAME.zone, GAME.sub, GAME.map, GAME.x = "The Deadmines", "", nil, nil';

test('in the open world the position names no instance', () => {
  const addon = enterWorld('GAME.north, GAME.west = -9465, 74');
  addon.run(10);
  assert.deepEqual(positions(addon), [{ zone: 'Elwynn Forest', sub: 'Goldshire', map: 1429, x: 42.34, y: 65.71, facing: 90 }]);
});

test('entering a dungeon the position says which one and where in it, to the yard', () => {
  const addon = enterWorld();
  addon.run(10);
  addon.lua(DEADMINES + '; GAME.north, GAME.west = -16.4, -383.6');
  addon.run(2);
  assert.deepEqual(positions(addon)[1], { zone: 'The Deadmines', sub: '', facing: 90, inst: { id: 36, name: 'Deadmines', kind: 'party', x: -16, y: -384 } });

  // A step under a yard sends nothing; a longer one does.
  addon.lua('GAME.north = -16.2');
  addon.run(2);
  assert.equal(positions(addon).length, 2);
  addon.lua('GAME.north = -20');
  addon.run(2);
  assert.deepEqual(positions(addon)[2].inst, { id: 36, name: 'Deadmines', kind: 'party', x: -20, y: -384 });
});

test('where the game does not tell the place, the instance is sent without it', () => {
  const addon = enterWorld(DEADMINES);
  addon.run(10);
  assert.deepEqual(positions(addon), [{ zone: 'The Deadmines', sub: '', facing: 90, inst: { id: 36, name: 'Deadmines', kind: 'party' } }]);
});

test('leaving the dungeon the next position has no instance', () => {
  const addon = enterWorld(DEADMINES + '; GAME.north, GAME.west = -16.4, -383.6');
  addon.run(10);
  addon.lua('GAME.instance, GAME.north, GAME.west = nil, -11208, 1673; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.423');
  addon.run(2);
  const all = positions(addon);
  assert.equal(all.length, 2);
  assert.ok(all[0].inst && !('inst' in all[1]));
  assert.equal(all[1].zone, 'Westfall');
});

test('under a roof the position says so, and stops saying it outside', () => {
  const addon = enterWorld('GAME.indoors = true');
  addon.run(10);
  addon.lua('GAME.indoors = false');
  addon.run(2);
  assert.deepEqual(positions(addon).map((p) => p.indoors), [true, undefined]);
});

test('the position tells how fast the character runs, and on a mount', () => {
  const addon = enterWorld('GAME.run = 7');
  addon.run(10);
  addon.lua('GAME.run, GAME.mount = 11.2, true');
  addon.run(2);
  assert.deepEqual(positions(addon).map((p) => [p.speed, p.mount]), [[7, undefined], [11.2, true]]);
});

test('the instance goes out during a fight too', () => {
  const addon = enterWorld();
  addon.run(10);
  addon.lua('GAME.combat = true; ' + DEADMINES);
  addon.run(2);
  assert.equal(positions(addon)[1].inst.id, 36);
});

test('a value the game hides during a fight is never sent', () => {
  // The game marks such values: here the instance's name and the place are hidden, its number is not.
  const addon = enterWorld(DEADMINES + '; GAME.north, GAME.west = -16.4, -383.6; function issecretvalue(v) return v == "Deadmines" or v == -16.4 end');
  addon.run(10);
  assert.deepEqual(positions(addon)[0].inst, { id: 36, kind: 'party' });
});

test('in a dungeon or a battleground the position says where the minimap is on the window, and nowhere else', () => {
  // A minimap of 198 units at a scale of 0.64 on a window 1440 pixels high, as measured in the game.
  const MINIMAP = `
    GAME.width, GAME.height = 2560, 1440
    Minimap = {
      GetCenter = function() return 2006.5, 1043.75 end, GetWidth = function() return 198 end,
      GetEffectiveScale = function() return 0.64 end, GetZoom = function() return MINIZOOM or 0 end,
    }
    function GetCVar(name) return name == "rotateMinimap" and ROTATES or "0" end`;
  const addon = enterWorld(MINIMAP);
  addon.run(10);
  assert.equal(positions(addon).at(-1).inst, undefined);
  assert.equal(JSON.stringify(positions(addon)).includes('mini'), false);

  addon.lua(DEADMINES);
  addon.run(2);
  assert.deepEqual(positions(addon).at(-1).inst, { id: 36, name: 'Deadmines', kind: 'party', mini: { x: 2408, y: 188, size: 238, zoom: 0 } });

  // The zoom changed, then the minimap set to turn with the character: both are said.
  addon.lua('MINIZOOM = 2');
  addon.run(2);
  assert.equal(positions(addon).at(-1).inst.mini.zoom, 2);
  // How many yards it shows, where the game tells: it changes between under a roof and the open.
  assert.equal(positions(addon).at(-1).inst.mini.r, undefined);
  addon.lua('GAME.miniRadius = 233.3333');
  addon.run(2);
  assert.equal(positions(addon).at(-1).inst.mini.r, 233.3);
  addon.lua('ROTATES = "1"');
  addon.run(2);
  assert.equal(positions(addon).at(-1).inst.mini.turns, true);

  // The mouse over the minimap: said for a few seconds after, then no more.
  addon.lua('ROTATES = "0"');
  addon.run(4);
  assert.equal(positions(addon).at(-1).inst.mini.hid, undefined);
  addon.lua('Minimap.IsMouseOver = function() return true end');
  addon.run(0.1);
  addon.lua('Minimap.IsMouseOver = function() return false end');
  addon.run(1);
  assert.equal(positions(addon).at(-1).inst.mini.hid, true);
  addon.run(4);
  assert.equal(positions(addon).at(-1).inst.mini.hid, undefined);

  // A window over the middle of the minimap (bags, a tooltip), of the game or of an addon: said as the mouse is. Not one beside it,
  // nor one under the minimap, nor one hidden.
  addon.lua(`Minimap.GetFrameStrata = function() return "LOW" end
    BAGS = CreateFrame("Frame"); BAGS.IsVisible = function() return SHOWN end; BAGS.GetFrameStrata = function() return STRATA or "HIGH" end
    BAGS.GetEffectiveAlpha = function() return 1 end; BAGS.GetNumRegions = function() return 3 end; BAGS.GetEffectiveScale = function() return 0.64 end
    BAGS.GetRect = function() return 1900, BOTTOM, 300, 400 end
    UIParent.GetChildren = function() return BAGS end
    SHOWN, BOTTOM = true, 300`);
  addon.run(1);
  assert.equal(positions(addon).at(-1).inst.mini.hid, undefined);
  addon.lua('BOTTOM = 900');
  addon.run(1);
  assert.equal(positions(addon).at(-1).inst.mini.hid, true);
  for (const change of ['SHOWN = false', 'SHOWN, STRATA = true, "BACKGROUND"']) {
    addon.lua(change);
    addon.run(4);
    assert.equal(positions(addon).at(-1).inst.mini.hid, undefined, change);
  }
  // The game's bags, each in its window, are inside a frame of the whole screen that shows nothing itself: seen in there.
  addon.lua(`STRATA = nil
    HOLDER = CreateFrame("Frame"); HOLDER.IsVisible = function() return true end; HOLDER.GetFrameStrata = function() return "MEDIUM" end
    HOLDER.GetEffectiveAlpha = function() return 1 end; HOLDER.GetNumRegions = function() return 0 end; HOLDER.GetEffectiveScale = function() return 0.64 end
    HOLDER.GetRect = function() return 0, 0, 4000, 2250 end
    HOLDER.GetChildren = function() return BAGS end
    UIParent.GetEffectiveScale = function() return 0.64 end; UIParent.GetWidth = function() return 4000 end; UIParent.GetHeight = function() return 2250 end
    UIParent.GetChildren = function() return HOLDER end`);
  addon.run(1);
  assert.equal(positions(addon).at(-1).inst.mini.hid, true);
  addon.lua('BOTTOM = 300');
  addon.run(4);
  assert.equal(positions(addon).at(-1).inst.mini.hid, undefined);
  addon.lua('BOTTOM = 900; UIParent.GetEffectiveScale, UIParent.GetWidth, UIParent.GetHeight = nil, nil, nil');
  addon.lua('STRATA = nil; WorldMapFrame = { IsVisible = function() return true end }');
  addon.run(1);
  assert.equal(positions(addon).at(-1).inst.mini.hid, true);
  addon.lua('WorldMapFrame = nil; UIParent.GetChildren = nil');
  addon.run(4);

  // A loading screen: after it the position says for a few seconds how long it lasted, and the minimap is said covered.
  addon.fire('PLAYER_LEAVING_WORLD');
  addon.fire('LOADING_SCREEN_ENABLED');
  addon.run(12.3);
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.fire('LOADING_SCREEN_DISABLED');
  addon.run(1);
  const after = positions(addon).at(-1);
  assert.ok(Math.abs(after.load - 12.3) < 0.2, String(after.load));
  assert.equal(after.inst.mini.hid, true);
  addon.run(4);
  assert.equal(positions(addon).at(-1).load, undefined);
  assert.equal(positions(addon).at(-1).inst.mini.hid, undefined);

  // A battleground: there too the game tells addons no place (M34-F1), and the minimap is said as in a dungeon.
  addon.lua('GAME.instance = { name = "Warsong Gulch", kind = "pvp", id = 489 }');
  addon.run(2);
  assert.equal(positions(addon).at(-1).inst.mini.size, 238);

  // Out again: nothing of the minimap goes out.
  addon.lua('GAME.instance = nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.42');
  addon.run(2);
  assert.equal(positions(addon).at(-1).inst, undefined);
});

test('the minimap is put at its widest on the way into a dungeon and back as it was on the way out', () => {
  const MINIMAP = `
    ZOOM = 3
    Minimap = {
      GetCenter = function() return 100, 100 end, GetWidth = function() return 198 end, GetEffectiveScale = function() return 0.64 end,
      GetZoom = function() return ZOOM end, SetZoom = function(_, zoom) ZOOM = zoom; SETS = (SETS or 0) + 1 end,
    }
    function GetCVar() return "0" end`;
  const zoom = (addon) => addon.lua('return ZOOM');
  const addon = enterWorld(MINIMAP);
  addon.run(10);
  assert.equal(zoom(addon), 3); // the open world: left alone

  addon.lua(DEADMINES);
  addon.run(2);
  assert.equal(zoom(addon), 0);
  assert.equal(positions(addon).at(-1).inst.mini.zoom, 0);
  // The player zooms in inside: that is theirs, it is not put back.
  addon.lua('ZOOM = 2');
  addon.run(5);
  assert.equal(zoom(addon), 2);
  addon.lua('ZOOM = 0');

  addon.lua('GAME.instance = nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.42');
  addon.run(2);
  assert.equal(zoom(addon), 3);

  // Out with a zoom the game or the player set meanwhile: left as it is, and the next way in starts afresh.
  addon.lua(DEADMINES);
  addon.run(2);
  addon.lua('ZOOM = 1; GAME.instance = nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.42');
  addon.run(2);
  assert.equal(zoom(addon), 1);
  assert.equal(addon.lua('return SETS'), 3);
});

test('inside a dungeon a line in red under the minimap asks to keep it clear; a right click hides it until the next', () => {
  const addon = enterWorld(`
    GAME.width, GAME.height = 2560, 1440
    Minimap = {
      GetCenter = function() return 2006.5, 1043.75 end, GetWidth = function() return 198 end,
      GetEffectiveScale = function() return 0.64 end, GetZoom = function() return 0 end,
    }`);
  addon.run(10);
  const shown = () => addon.lua('return TwinmapForeverReminder and tostring(TwinmapForeverReminder.shown) or "none"');
  assert.equal(shown(), 'none', 'nothing in the open world');
  addon.lua(DEADMINES);
  addon.run(2);
  assert.equal(shown(), 'true', 'on the way in');
  assert.equal(addon.lua('return TwinmapForeverReminder.text.text'), 'Twinmap: keep the minimap clear,\nnot rotated, zoomed all the way out');
  assert.equal(addon.lua('return TwinmapForeverReminder.point'), 'TOP');
  addon.lua('TwinmapForeverReminder.OnMouseUp(TwinmapForeverReminder, "LeftButton")');
  assert.equal(shown(), 'true', 'a left click leaves it');
  addon.lua('TwinmapForeverReminder.OnMouseUp(TwinmapForeverReminder, "RightButton")');
  assert.equal(shown(), 'false', 'a right click hides it');
  addon.run(5);
  assert.equal(shown(), 'false', 'and it stays hidden in this dungeon');
  addon.lua('GAME.instance = nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.42');
  addon.run(2);
  assert.equal(shown(), 'false', 'gone on the way out');
  addon.lua(DEADMINES);
  addon.run(2);
  assert.equal(shown(), 'true', 'there again in the next dungeon');
});
