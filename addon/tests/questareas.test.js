const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

// The last whole section of this name, its blocks put back together.
function section(addon, name) {
  const parts = addon.plain().map(decodeStrip).filter((b) => b.section === name);
  const last = parts.findLast((b) => new Set(parts.filter((p) => p.version === b.version).map((p) => p.part)).size === b.total);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}

// A game with a zone (1412) and the one beside it (1413) on a continent (1414). Quest 5 has an area in two pieces, one with
// a hole; 6 a place alone; 7 is ready to hand in; 8 is told on both maps. ASKED counts the points asked about.
const WORLD = `
  GAME.map, ASKED, READY = 1412, 0, true
  CONTEXT, LOADED = GAME.map, GAME.map -- the map named for the areas, and the one they were fetched for
  function QuestMapUpdateAllQuests() LOADED = CONTEXT end
  -- The game's own quest log puts its map back to the character's at every news of a quest: here, at every frame. HELD: how
  -- often it found it changed.
  HELD, OPEN = 0, nil
  local Clock, frame = GetTime, nil
  function GetTime()
    local now = Clock()
    if now ~= frame then
      frame = now
      local want = OPEN or GAME.map
      if CONTEXT ~= want or LOADED ~= want then HELD, CONTEXT, LOADED = HELD + 1, want, want end
    end
    return now
  end
  WorldMapFrame = { IsShown = function() return OPEN ~= nil end } -- OPEN: the map the player looks at
  C_Map.GetMapInfo = function(id) return id == 1414 and { mapID = 1414, mapType = 2, parentMapID = 947 } or { mapID = id, mapType = 3, parentMapID = 1414 } end
  C_Map.GetMapChildrenInfo = function() return { { mapID = 1413 }, { mapID = 1412 } } end
  DONE = { [7] = true }
  C_QuestLog = {
    IsComplete = function(id) return DONE[id] == true end,
    GetMapForQuestPOIs = function() return CONTEXT end,
    SetMapForQuestPOIs = function(map) CONTEXT = map end,
    GetQuestsOnMap = function(map)
      if map == 1412 then return { { questID = 6, x = 0.3829, y = 0.3731 }, { questID = 5, x = 0.45, y = 0.3 }, { questID = 7, x = 0.5, y = 0.5 }, { questID = 8, x = 0.9, y = 0.9 } } end
      return { { questID = 8, x = 0.1, y = 0.9 } }
    end,
  }
  local function round(x, y, cx, cy, r) return (x - cx) ^ 2 + (y - cy) ^ 2 <= r * r end
  local Make = CreateFrame
  function CreateFrame(kind, ...)
    local f = Make(kind, ...)
    if kind == "QuestPOIFrame" then
      function f:SetMapID(map) self.map = map end
      function f:DrawNone() self.quest = nil end
      local born = Clock() -- in the frame it was made it tells of nothing
      assert(select("#", ...) == 0, "under the interface, which the player may hide")
      function f:DrawBlob(quest) self.quest = quest end
      function f:UpdateMouseOverTooltip(x, y)
        if self.quest == 5 then ASKED = ASKED + 1 end
        if READY and Clock() ~= born and LOADED == self.map and CONTEXT == self.map and self.quest == 5 and (round(x, y, 0.45, 0.3, 0.2) and not round(x, y, 0.45, 0.3, 0.05) or round(x, y, 0.8, 0.8, 0.04)) then return 5, 1 end
      end
    end
    return f
  end
`;
// asked: the app draws the game's areas, and the addon was told so.
function enterWorld(before, { asked = true } = {}) {
  const addon = loadAddon(DIR);
  addon.lua(WORLD + `TwinmapForeverDB.inbox = { seq = 0, parts = { questareas = ${asked || 'nil'} } }` + '\n' + (before ?? ''));
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}

test("the game's own areas go out traced: the pieces, the hole, and a place alone", () => {
  const addon = enterWorld();
  addon.run(12);
  const told = section(addon, 'questareas').q;
  assert.deepEqual(told.map((q) => q.slice(0, 4)), [[5, 1412, 4500, 3000], [6, 1412, 3829, 3731], [8, 1412, 9000, 9000]], 'not the one ready to hand in; the one on both maps once');
  assert.deepEqual(told.map((q) => q.length - 4), [3, 0, 0]);
  // Every point lies on the edge of one of the three circles.
  for (const ring of told[0].slice(4)) {
    assert.ok(ring.length < 130, `${ring.length} numbers`);
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] / 1e4, y = ring[i + 1] / 1e4;
      const off = Math.min(...[[0.45, 0.3, 0.2], [0.45, 0.3, 0.05], [0.8, 0.8, 0.04]].map(([cx, cy, r]) => Math.abs(Math.hypot(x - cx, y - cy) - r)));
      assert.ok(off < 0.0004, `${x}, ${y} is ${off} off`);
    }
  }
});

test('an area is traced once, and one the game has not got yet is looked for again', () => {
  const addon = enterWorld('READY = false');
  addon.run(4);
  addon.lua('READY = true');
  addon.run(25);
  assert.equal(section(addon, 'questareas').q[0].length, 7);
  addon.lua('ASKED = 0');
  addon.run(15);
  addon.lua('assert(ASKED == 0, "asked " .. ASKED .. " more")');
});

// The character on the zone beside: quest 5 is on 1412.
const AWAY = `
  GAME.map, CONTEXT, LOADED = 1413, 1413, 1413
  -- Time goes by as points are asked about, so that a trace takes many frames.
  local spent = 0
  function debugprofilestop() spent = spent + 0.01 return spent end
`;

// The app asks, or no longer does, as Inbox.lua tells it.
const tell = (addon, on) => addon.lua(`local ns = ... ns.db.inbox.parts.questareas = ${on || 'nil'} ns.receivers.questareas(ns.db.inbox.parts.questareas, "questareas")`);

test('nothing is traced or sent until the app asks, and a trace under way stops when it no longer does', () => {
  const addon = enterWorld(AWAY + 'MADE = 0 local Fetched = QuestMapUpdateAllQuests function QuestMapUpdateAllQuests() MADE = MADE + 1 Fetched() end', { asked: false });
  addon.run(20);
  addon.lua('assert(ASKED == 0 and MADE == 0, "traced unasked")');
  assert.equal(section(addon, 'questareas'), undefined);
  tell(addon, true);
  for (let i = 0; i < 40; i++) addon.lua('if ASKED == 0 then T_run(0.1) end'); // until it is at quest 5, of another zone
  addon.lua('assert(ASKED > 0 and ASKED < 11000, "not under way: " .. ASKED)');
  tell(addon, false);
  addon.lua('ASKED, MADE = 0, 0 assert(CONTEXT == 1413 and LOADED == 1413, "the map was not given back")');
  addon.run(20);
  addon.lua('assert(ASKED == 0 and MADE == 0, "gone on with")');
  assert.equal(section(addon, 'questareas'), undefined);
  tell(addon, true);
  addon.run(40);
  assert.equal(section(addon, 'questareas').q.find((q) => q[0] === 5).length, 7);
});

test('a quest that is a place alone is looked for four times, then only at news or when an objective is done', () => {
  // Every fetch of the game's tells of news, as it may: ours are not to make another look.
  const addon = enterWorld(`
    C_QuestLog.GetQuestsOnMap = function(map) return map == 1412 and { { questID = 6, x = 0.3829, y = 0.3731 } } or {} end
    GAME.map, CONTEXT, LOADED = 1413, 1413, 1413
    DRAWN, LEFT = 0, false
    C_QuestLog.GetQuestObjectives = function() return { { finished = LEFT } } end
    local Make = CreateFrame
    function CreateFrame(kind, ...)
      local f = Make(kind, ...)
      if kind == "QuestPOIFrame" then local Draw = f.DrawBlob function f:DrawBlob(...) DRAWN = DRAWN + 1 return Draw(self, ...) end end
      return f
    end
    local Fetched = QuestMapUpdateAllQuests
    function QuestMapUpdateAllQuests() Fetched() T_fire("QUEST_POI_UPDATE") end
  `);
  const looks = (n, why) => addon.lua(`assert(DRAWN == ${n}, "${why}: " .. DRAWN)`);
  addon.run(95);
  looks(4, 'at first');
  addon.fire('QUEST_POI_UPDATE');
  addon.run(70);
  looks(5, 'at news');
  addon.lua('LEFT = true');
  addon.run(70);
  looks(9, 'with an objective done');
});

test('unchanged areas go out again after two minutes, not after half a minute', () => {
  const addon = enterWorld();
  const sent = () => new Set(addon.plain().map(decodeStrip).filter((b) => b.section === 'questareas').map((b) => b.version)).size;
  addon.run(20);
  const before = sent();
  addon.run(90);
  assert.equal(sent(), before);
  addon.run(40);
  assert.equal(sent(), before + 1);
});

// A full log over several zones, in a game where time goes by: each point asked, and each fetch of a map, takes its while.
const FULL = (fetch) => `
  GAME.map, CONTEXT, LOADED = 1413, 1413, 1413
  MS, FRAMES, WORST, TRACED = 0, 0, 0, 0
  function debugprofilestop() return MS end
  function QuestMapUpdateAllQuests() MS = MS + ${fetch} LOADED = CONTEXT end
  C_Map.GetMapChildrenInfo = function() return { { mapID = 1411 }, { mapID = 1412 }, { mapID = 1413 } } end
  C_QuestLog.GetQuestsOnMap = function(map)
    local rows = {}
    for id = map * 10, map * 10 + 1 do rows[#rows + 1] = { questID = id, x = 0.5, y = 0.5 } end
    return rows
  end
  local Make = CreateFrame
  function CreateFrame(kind, ...)
    local f = Make(kind, ...)
    if kind == "QuestPOIFrame" then
      function f:UpdateMouseOverTooltip(x, y)
        MS = MS + 0.002
        if LOADED == self.map and CONTEXT == self.map and (x - 0.5) ^ 2 + (y - 0.5) ^ 2 < 0.04 then return self.quest, 1 end
      end
    end
    return f
  end
  -- What the areas took of each frame: only they use the clock here.
  local last = 0
  local meter = CreateFrame("Frame")
  meter:SetScript("OnUpdate", function() WORST, last = math.max(WORST, MS - last), MS end)
`;
test('a frame of a trace costs its 2 ms at most, the map of another zone taken and given back in them', () => {
  const addon = enterWorld(FULL(0.3));
  addon.run(25);
  const told = section(addon, 'questareas').q;
  assert.deepEqual(told.map((q) => q.length), [5, 5, 5, 5, 5, 5]);
  addon.lua('assert(WORST > 1 and WORST <= 2.05, "the worst frame: " .. WORST)');
  addon.lua('assert(HELD == 0, "left changed " .. HELD .. " times")');
});
test('a map slow to fetch: the trace still ends, each frame the two fetches and a little', () => {
  const addon = enterWorld(FULL(3));
  addon.run(60);
  assert.ok(section(addon, 'questareas').q.every((q) => q.length === 5));
  addon.lua('assert(WORST <= 2 * 3 + 0.6, "the worst frame: " .. WORST)');
});
test("a full log traced while the player opens and closes the map, on one zone and another: whole areas only, and the map never changed under the player", () => {
  const addon = enterWorld(FULL(0.3));
  for (let i = 0; i < 24; i++) {
    addon.lua(`OPEN = ${[1411, 'nil', 1412, 'nil'][i % 4]} local want = OPEN or GAME.map CONTEXT, LOADED = want, want`);
    addon.run(0.7);
    for (const q of section(addon, 'questareas')?.q ?? []) assert.ok(q.length === 4 || q.length === 5 && q[4].length > 20);
  }
  addon.lua('assert(HELD == 0, "changed under the player " .. HELD .. " times")');
  addon.lua('OPEN, CONTEXT, LOADED = nil, 1413, 1413');
  addon.run(30);
  assert.ok(section(addon, 'questareas').q.every((q) => q.length === 5));
});

test('an area that comes long after is found as soon as the game has news', () => {
  const told = enterWorld('READY = false');
  told.run(40);
  told.lua('READY = true');
  told.fire('QUEST_POI_UPDATE');
  told.run(12);
  assert.equal(section(told, 'questareas').q[0].length, 7);
});

test('a quest of another zone: its area is fetched and traced whole, and the game never finds its map changed', () => {
  const addon = enterWorld(AWAY);
  addon.run(40);
  const row = section(addon, 'questareas').q.find((q) => q[0] === 5);
  assert.equal(row[1], 1412);
  assert.equal(row.length, 7);
  addon.lua('assert(HELD == 0, "left changed " .. HELD .. " times")');
});
test('a quest told on a map beside its own too is traced on its own, where its area is not cut off', () => {
  // The character on 1413, which reaches over a part of 1412: the quest is told on both, by the edge of 1413.
  const both = AWAY + `
    C_QuestLog.GetQuestsOnMap = function(map) return { { questID = 5, x = 0.45, y = map == 1412 and 0.3 or 0.95 } } end
  `;
  for (const own of ['function GetQuestUiMapID() return 1412 end', 'function GetQuestUiMapID() return 0 end']) { // 0: the game does not say
    const addon = enterWorld(both + own);
    addon.run(20);
    const row = section(addon, 'questareas').q[0];
    assert.deepEqual(row.slice(0, 4), [5, 1412, 4500, 3000]);
    assert.equal(row.length, 7);
  }
  const edge = enterWorld(both + 'function GetQuestUiMapID() return 1413 end');
  edge.run(20);
  assert.equal(section(edge, 'questareas').q[0][1], 1413, 'its own map, though nearer the edge');
});
test('a trace the game stops answering is not kept: no half of an area goes out', () => {
  // The player looks at the zone of the quest, and turns to another map while it is traced.
  const addon = enterWorld(AWAY + 'OPEN, CONTEXT, LOADED = 1412, 1412, 1412 LIMIT = 6000');
  addon.lua('local Blob = CreateFrame function CreateFrame(kind, ...) local f = Blob(kind, ...) if kind == "QuestPOIFrame" then local Asked = f.UpdateMouseOverTooltip function f:UpdateMouseOverTooltip(x, y) LIMIT = LIMIT - 1 if LIMIT == 0 then OPEN = 1413 end return Asked(self, x, y) end end return f end');
  for (let i = 0; i < 12; i++) {
    addon.run(3);
    const row = section(addon, 'questareas')?.q.find((q) => q[0] === 5);
    assert.ok(!row || row.length === 4 || row.length === 7, `${row?.length - 4} rings`);
  }
  addon.lua('OPEN = nil');
  addon.run(30);
  assert.equal(section(addon, 'questareas').q.find((q) => q[0] === 5).length, 7);
});

test('a game without quests on its map, and a dungeon, send no areas', () => {
  const addon = enterWorld('C_QuestLog.GetQuestsOnMap = nil');
  addon.run(8);
  assert.equal(section(addon, 'questareas'), undefined);
  const inside = enterWorld('C_Map.GetMapInfo = function(id) return { mapID = id, mapType = 4, parentMapID = 0 } end');
  inside.run(8);
  assert.equal(section(inside, 'questareas'), undefined);
});
