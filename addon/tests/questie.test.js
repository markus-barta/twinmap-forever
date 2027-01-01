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
// A section cut in several blocks, put back together: the last whole one.
function section(addon, name) {
  const parts = addon.plain().map(decodeStrip).filter((b) => b.section === name);
  const last = parts.at(-1);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}

// A stand-in Questie: the icons it holds (each a frame of the game, by name), and three quests in
// the log: one finished, one with a creature and an object still to find, one with nothing to find.
const QUESTIE = `
  COMPLETE = { [12] = true }
  C_QuestLog = { IsComplete = function(id) return COMPLETE[id] == true end }
  FRAMES, COUNT = {}, 0
  function Icon(quest, kind, area, x, y, more)
    COUNT = COUNT + 1
    local name = "QuestieFrame" .. COUNT
    local f = { data = { Id = quest, Type = kind }, AreaID = area, x = x, y = y, miniMapIcon = false }
    for k, v in pairs(more or {}) do f[k] = v end
    _G[name] = f
    FRAMES[quest] = FRAMES[quest] or {}
    FRAMES[quest][name] = name
    return f
  end
  local spawns = { { 1 } }
  ACTIVE = {
    [12] = { quest = { Objectives = { { Completed = true, spawnList = { { TooltipKey = "m_5", Spawns = spawns } } } } } },
    [102] = { quest = { Objectives = { { spawnList = { { TooltipKey = "m_117", Spawns = spawns }, { TooltipKey = "o_42", Waypoints = spawns } } } } } },
    [300] = { quest = { Objectives = {}, SpecialObjectives = { { spawnList = { { Spawns = spawns } } } } } },
  }
  QuestieLoader = { _modules = {
    QuestieMap = { questIdFrames = FRAMES },
    ActiveQuests = { GetAll = function() return ACTIVE end },
  } }
`;
const ICONS = `
  Icon(64, "available", 40, 56.5, 47.25)
  Icon(64, "available", 40, 56.5, 47.25)                         -- a second giver on the same spot
  Icon(64, "available", 40, 56.5, 47.25, { miniMapIcon = true }) -- its twin on the minimap
  Icon(6, "available", 12, 24.234, 74.456)
  Icon(7, "available", 12, 30, 30, { hidden = true })            -- turned off in Questie
  Icon(12, "complete", 12, 42.1, 65.9)
  Icon(102, "monster", 40, 50.05, 20)
  Icon(102, "object", 40, 44, 21.5)
  Icon(300, "event", 1497, 72.41, 11.37)
`;

test('the icons Questie holds go out, each with its quest and its place, an objective with what it asks for', () => {
  const addon = enterWorld(QUESTIE + ICONS);
  addon.run(12);
  assert.deepEqual(section(addon, 'questie'), {
    icons: {
      // quest, area, x, y: the last two in hundredths of a percent.
      a: [6, 12, 2423, 7446, 64, 40, 5650, 4725],
      t: [12, 12, 4210, 6590],
      o: [102, 40, 4400, 2150, 102, 40, 5005, 2000, 300, 1497, 7241, 1137],
      // What each objective asks for, in the same order: an object, to slay, an event.
      k: 'ose',
    },
    active: [
      { id: 12, done: true, targets: [] },
      { id: 102, done: false, targets: ['m_117', 'o_42'] },
      { id: 300, done: false, targets: [] },
    ],
  });
});

test('a quest finished is told within fifteen seconds, and one handed in is gone', () => {
  const addon = enterWorld(QUESTIE + ICONS);
  addon.run(12);
  // Questie takes the icons of what was to find away and puts one where the quest is handed in.
  addon.lua('COMPLETE[102] = true; ACTIVE[102].quest.Objectives[1].Completed = true; FRAMES[102] = nil; Icon(102, "complete", 40, 10, 20)');
  addon.run(15);
  const told = section(addon, 'questie');
  assert.deepEqual(told.active.find((q) => q.id === 102), { id: 102, done: true, targets: [] });
  assert.deepEqual(told.icons.t, [12, 12, 4210, 6590, 102, 40, 1000, 2000]);
  assert.deepEqual(told.icons.o, [300, 1497, 7241, 1137]);
  addon.lua('ACTIVE[12] = nil; FRAMES[12] = nil');
  addon.run(15);
  assert.deepEqual(section(addon, 'questie').active.map((q) => q.id), [102, 300]);
  assert.deepEqual(section(addon, 'questie').icons.t, [102, 40, 1000, 2000]);
});

test('with no icon on the map the lists go out empty', () => {
  const addon = enterWorld(QUESTIE);
  addon.run(12);
  assert.deepEqual(section(addon, 'questie').icons, { a: [], t: [], o: [] });
});

test('with the objectives off in Questie the log goes out beside, without what the player hid', () => {
  const addon = enterWorld(QUESTIE + ICONS + `
    Questie = { db = { profile = { enableObjectives = true }, char = { hidden = {} } } }
    C_QuestLog.GetQuestObjectives = function(id)
      if id == 102 then return { { type = "monster", finished = false }, { type = "item", finished = false }, { type = "object", finished = true } } end
      return { { type = "event", finished = false } }
    end
  `);
  addon.run(12);
  assert.equal(section(addon, 'questie').log, undefined, 'objectives on: its icons are enough');
  addon.lua('Questie.db.profile.enableObjectives = false');
  addon.run(15);
  // 12 is ready to hand in: not here.
  assert.deepEqual(section(addon, 'questie').log, [{ id: 102, done: false, o: [1, 0, 3, 0, 2, 1] }, { id: 300, done: false, o: [0, 0] }]);
  // One objective hidden in Questie's tracker, and a whole quest.
  addon.lua('ACTIVE[102].quest.Objectives[1].HideIcons = true; Questie.db.char.hidden[300] = true');
  addon.run(15);
  assert.deepEqual(section(addon, 'questie').log, [{ id: 102, done: false, o: [1, 1, 3, 0, 2, 1] }]);
  // Only the tracked quests wanted, and this one is not.
  addon.lua('QuestieLoader._modules.QuestieQuest = { ShouldShowQuestNotes = function(_, id) return id ~= 102 end }');
  addon.run(15);
  assert.equal(section(addon, 'questie').log?.length ?? 0, 0);
});

test('the quests of a dungeon or a raid are told, by Questie, of those to take and to hand in', () => {
  const addon = enterWorld(QUESTIE + ICONS + `
    QuestieLoader._modules.QuestieDB = { IsDungeonQuest = function(id) return id == 64 or id == 102 end, IsRaidQuest = function(id) return id == 12 end }
  `);
  addon.run(12);
  assert.deepEqual(section(addon, 'questie').d, [12, 64], 'not 102, which has only objectives on the map');
  addon.lua('QuestieLoader._modules.QuestieDB.IsDungeonQuest = function() error("changed") end; FRAMES[12] = nil');
  addon.run(15);
  assert.equal(section(addon, 'questie').d, undefined, 'a Questie that no longer has them stops nothing');
});

test("without Questie the game's own tag tells the quests of a dungeon or a raid", () => {
  const addon = enterWorld(`
    C_QuestLog = {
      GetNumQuestLogEntries = function() return 4 end,
      GetInfo = function(i) return { questID = ({ 30, 20, 10, 40 })[i] } end,
      GetQuestTagInfo = function(id) return ({ [30] = { tagID = 81 }, [20] = { tagID = 1 }, [10] = { tagID = 88 } })[id] end,
    }
  `);
  addon.run(12);
  const told = section(addon, 'quests');
  assert.deepEqual(told.log.map((q) => q.id), [10, 20, 30, 40]);
  assert.deepEqual(told.d, [10, 30]);
});

test('without Questie nothing is sent about quests', () => {
  const addon = enterWorld();
  addon.run(12);
  assert.equal(section(addon, 'questie'), undefined);
});

const many = (n) => `for i = 1, ${n} do Icon(1000 + i % 150, i % 3 == 0 and "monster" or "available", 10 + i % 40, (i * 7.31) % 100, (i * 3.17) % 100) end`;

test('a long list is cut in several blocks, and the position still goes out between them', () => {
  const addon = enterWorld(QUESTIE + many(400));
  addon.run(12);
  const told = section(addon, 'questie');
  assert.equal((told.icons.a.length + told.icons.o.length) / 4, 400);
  const blocks = addon.plain().map(decodeStrip);
  const first = blocks.findIndex((b) => b.section === 'questie'), last = blocks.findLastIndex((b) => b.section === 'questie' && b.version === blocks[first].version);
  assert.ok(blocks[first].total > 1, 'one block was enough');
  addon.lua('GAME.x = 0.5');
  const before = addon.plain().length;
  addon.lua('Icon(5000, "available", 12, 1, 1)');
  addon.lua('GAME.x = 0.6');
  addon.run(6);
  const after = addon.plain().slice(before).map(decodeStrip);
  const from = after.findIndex((b) => b.section === 'questie'), to = after.findLastIndex((b) => b.section === 'questie');
  assert.ok(last > first && to > from);
});

test('on a window 2560 wide, six hundred icons take under two seconds to cross', () => {
  const addon = enterWorld('GAME.width = 2560 ' + QUESTIE + many(600));
  addon.run(12);
  const blocks = addon.plain().map(decodeStrip).filter((b) => b.section === 'questie');
  // A block and its negative stay up 50 ms each (the addon's defaults): a tenth of a second a block.
  const seconds = blocks[0].total * 0.1;
  assert.ok(seconds < 2, `${blocks[0].total} blocks, ${seconds} s`);
});

// The game's own log, as either of its two ways tells it: a header, a quest ready to hand in, one
// with a creature killed and an item still to find, and under a second header one with nothing the game counts.
const LOG = `
  COMPLETE = { [12] = true }
  ROWS = { { header = true, title = "Elwynn Forest" }, { id = 12 }, { id = 102 }, { header = true, title = "Warrior" }, { id = 7 } }
  OBJECTIVES = { [102] = { { type = "monster", finished = true, text = "Kobold slain: 10/10" }, { type = "item", finished = false, text = "Gnoll Paw: 3/8" } }, [12] = { { type = "object", finished = true, text = "" } }, [7] = { { type = "event", finished = false } } }
`;
const MODERN = `
  C_QuestLog = {
    IsComplete = function(id) return COMPLETE[id] == true end,
    GetNumQuestLogEntries = function() return #ROWS end,
    GetInfo = function(i) return ROWS[i] and { isHeader = ROWS[i].header, questID = ROWS[i].id, title = ROWS[i].title or "A title" } end,
    GetQuestObjectives = function(id) return OBJECTIVES[id] end,
  }
`;
const LEGACY = `
  C_QuestLog = { IsComplete = function(id) return COMPLETE[id] == true end, GetQuestObjectives = function(id) return OBJECTIVES[id] end }
  function GetNumQuestLogEntries() return #ROWS end
  function GetQuestLogTitle(i) return ROWS[i].title or "A title", 5, nil, ROWS[i].header, false, false, 0, ROWS[i].id end
`;
// heads: the headers as the game shows them, each followed by its quests, in the log's order.
const TOLD = { log: [{ id: 7, done: false, o: [0, 0] }, { id: 12, done: true, o: [2, 1] }, { id: 102, done: false, o: [1, 1, 3, 0] }], heads: ['Elwynn Forest', 12, 102, 'Warrior', 7] };

test('without Questie the game\'s own log goes out: each quest, whether it is done, and its objectives by kind', () => {
  for (const api of [MODERN, LEGACY]) {
    const addon = enterWorld(LOG + api);
    addon.run(12);
    assert.deepEqual(section(addon, 'quests'), TOLD);
    assert.equal(section(addon, 'questie'), undefined);
  }
});

test('how far each quest is goes out as the game words it, with Questie and without; an objective with no words is left out', () => {
  for (const api of [MODERN, LEGACY, MODERN + QUESTIE.replace(/C_QuestLog = [^\n]+\n/, '') + ICONS]) {
    const addon = enterWorld(LOG + api);
    addon.run(12);
    assert.deepEqual(section(addon, 'objectives'), { q: [[102, 'Kobold slain: 10/10', 1, 'Gnoll Paw: 3/8', 0]] });
  }
  const none = enterWorld('C_QuestLog = nil');
  none.run(12);
  assert.equal(section(none, 'objectives'), undefined);
});

test('with Questie running the log is left to it', () => {
  const addon = enterWorld(LOG + MODERN + QUESTIE.replace(/C_QuestLog = [^\n]+\n/, '') + ICONS);
  addon.run(12);
  assert.equal(section(addon, 'quests'), undefined);
  assert.deepEqual(section(addon, 'questie').heads, TOLD.heads);
});

test('a quest under a header with no title is in no group, nor in the one before', () => {
  const addon = enterWorld(LOG + MODERN + 'ROWS[4].title = ""');
  addon.run(12);
  assert.deepEqual(section(addon, 'quests').heads, ['Elwynn Forest', 12, 102]);
});

test('a game with no way of telling its log sends none, and one with an empty log says so', () => {
  const none = enterWorld('C_QuestLog = nil');
  none.run(12);
  assert.equal(section(none, 'quests'), undefined);
  const empty = enterWorld('C_QuestLog = { GetNumQuestLogEntries = function() return 0 end }');
  empty.run(12);
  assert.deepEqual(section(empty, 'quests'), { log: [] });
});
