// The guide of Guidelime on the strip (M14-F5): read through a stand-in of its private tables, with the shapes read in
// the game on 29 November 2026 (M14-F1, TUGs 6-9 Elwynn Forest), its arrow, and the commands the app gives it.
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
const command = (addon, value) => addon.lua(`local ns = ...; ns.receivers.guidecmd(${value})`);

const NAME = 'TUGs The Ultimate (Leveling) Guides 6-9 Elwynn Forest';
// Guidelime with "/lime debug true": four steps, the first done, the second skipped, the third active, the fourth not
// available. CALLS: what the addon asked of it. Without DEBUG, Guidelime.addon is not there.
const GUIDELIME = (debug = true) => `
  CALLS = {}
  local QUESTS = { [783] = "A Threat Within", [60] = "Kobold Candles", [47] = "Gold Dust Exchange" }
  local function go(map, x, y, done) return { t = "GOTO", generated = true, mapID = map, x = x, y = y, completed = done } end
  local steps = {
    { text = "TurnIn: [QT783]", completed = true, available = true, elements = { { t = "TEXT", text = "TurnIn: " }, go(1429, 48.17, 42.95, true), { t = "TURNIN", questId = 783, completed = true } } },
    { text = "Accept: [QA60]", skip = true, available = true, elements = { { t = "TEXT", text = "Accept: " }, go(1429, 43.32, 65.7), { t = "ACCEPT", questId = 60 } } },
    { text = "Set your [S] at [G43.8,65.8Elwynn Forest]", active = true, available = true, elements = { { t = "TEXT", text = "Set your " }, { t = "SET_HEARTH", text = "" }, { t = "TEXT", text = " to Elwynn Forest at " }, { t = "GOTO", mapID = 1429, x = 43.8, y = 65.8 }, { t = "TARGET", generated = true, title = "" } } },
    { text = "Accept: [QA47] [QA60]", available = false, elements = { { t = "TEXT", text = "Accept: " }, { t = "ACCEPT", questId = 47 }, { t = "TEXT", text = " and " }, { t = "ACCEPT", questId = 60 }, { t = "LOC", mapID = 1429, x = 42.1, y = 65.9 } } },
  }
  local guide = { name = "${NAME}", group = "TUGs The Ultimate (Leveling) Guides", steps = steps, firstActiveIndex = 3 }
  SAGE = { name = "Sage Guide 1-6 Northshire", group = "Sage Guide", firstActiveIndex = 1, steps = {
    { active = true, available = true, elements = { { t = "TEXT", text = "At Deputy Willem " }, { t = "ACCEPT", questId = 783 } } },
    { available = true, elements = { { t = "TURNIN", questId = 783 } } },
  } }
  local addon
  addon = {
    guides = {
      ["${NAME}"] = { group = "TUGs The Ultimate (Leveling) Guides", title = "Elwynn Forest", minLevel = 6, maxLevel = 9, faction = "Alliance" },
      ["Sage Guide 1-6 Northshire"] = { group = "Sage Guide", title = "Northshire", minLevel = 1, maxLevel = 6, faction = "Alliance" },
      ["TUGs The Ultimate (Leveling) Guides 1-6 Durotar"] = { group = "TUGs The Ultimate (Leveling) Guides", title = "Durotar", minLevel = 1, maxLevel = 6, faction = "Horde" },
    },
    CG = { currentGuide = guide },
    QT = { getQuestNameById = function(id) return QUESTS[id] end },
    G = { loadGuide = function(name)
      CALLS[#CALLS + 1] = "loadGuide " .. name
      if name == "Sage Guide 1-6 Northshire" then addon.CG.currentGuide = SAGE end
    end },
  }
  Guidelime = {}
  ${debug ? 'Guidelime.addon = addon' : ''}
  GuidelimeData = { version = "6.026" }
  GuidelimeDataChar = { currentGuide = "${NAME}" }
  GuidelimeArrow = { element = steps[3].elements[4] }
  steps[3].elements[4].step = steps[3]
  SlashCmdList.Guidelime = function(msg) CALLS[#CALLS + 1] = msg end
  GAME.faction = "Alliance"
  -- Guidelime moves on to the fourth step, as it does when the third is done.
  function MOVE()
    steps[3].active, steps[3].completed, steps[4].available, steps[4].active = false, true, true, true
    guide.firstActiveIndex = 4
    GuidelimeArrow.element = steps[4].elements[5]
    steps[4].elements[5].step = steps[4]
  end
`;

test("Guidelime's guide goes out whole, by its steps, with the quests named as its window names them", () => {
  const addon = enterWorld(GUIDELIME());
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Guidelime', v: '6.026', id: NAME, title: 'Elwynn Forest', group: 'TUGs The Ultimate (Leveling) Guides',
    cmds: ['skip', 'complete', 'guide'],
    steps: [
      { n: 1, title: 'TurnIn: A Threat Within', lines: [{ k: 'turnin', t: 'A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.17, y: 42.95 } },
      { n: 2, title: 'Accept: Kobold Candles', lines: [{ k: 'accept', t: 'Kobold Candles', q: 60 }], at: { m: 1429, x: 43.32, y: 65.7 } },
      { n: 3, title: 'Set your to Elwynn Forest at', lines: [], at: { m: 1429, x: 43.8, y: 65.8 } },
      { n: 4, title: 'Accept: Gold Dust Exchange and Kobold Candles', lines: [{ k: 'accept', t: 'Gold Dust Exchange', q: 47 }, { k: 'accept', t: 'Kobold Candles', q: 60 }], at: { m: 1429, x: 42.1, y: 65.9 } },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: NAME, cur: 3, st: 'dscx', ln: [[3]],
    target: { m: 1429, x: 43.8, y: 65.8, label: 'Set your to Elwynn Forest at' },
  });
  // Only the guides of the character's faction, by pack and level.
  assert.deepEqual(section(addon, 'guides').list.map((g) => g.id), ['Sage Guide 1-6 Northshire', NAME]);
});

test('the step that moves in Guidelime goes out at the next look, without a message', () => {
  const addon = enterWorld(GUIDELIME());
  addon.run(12);
  addon.lua('MOVE()');
  addon.run(2);
  const live = section(addon, 'guidelive');
  assert.equal(live.cur, 4);
  assert.equal(live.st, 'dsdc');
  assert.deepEqual(live.target, { m: 1429, x: 42.1, y: 65.9, label: 'Accept: Gold Dust Exchange and Kobold Candles', k: 'accept', q: 47 });
});

test('a command of the app reaches Guidelime at a frame after, once: skip, complete and the guide', () => {
  const addon = enterWorld(GUIDELIME());
  addon.run(12);
  const id = JSON.stringify(NAME);
  command(addon, `{ t = 1, c = "skip", g = ${id} }`);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '', 'not in the frame it came');
  addon.run(0.1);
  command(addon, `{ t = 1, c = "skip", g = ${id} }`); // the same again: nothing
  command(addon, `{ t = 2, c = "complete", g = ${id} }`);
  command(addon, `{ t = 3, c = "next", g = ${id} }`); // a command Guidelime has not
  command(addon, `{ t = 4, c = "goto", g = ${id}, n = 2 }`); // neither
  command(addon, '{ t = 5, c = "guide", to = "Sage Guide 1-6 Northshire" }');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'skip,complete,loadGuide Sage Guide 1-6 Northshire');
});

test('a Guidelime without a field the reader needs: the app is told which, and no guide', () => {
  const addon = enterWorld(GUIDELIME() + 'Guidelime.addon.QT.getQuestNameById = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Guidelime', v: '6.026', unread: ['QT.getQuestNameById'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('without its debug Guidelime keeps its guide to itself: the app is told so, and gets only the arrow', () => {
  const addon = enterWorld(GUIDELIME(false));
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Guidelime', v: '6.026', private: '/lime debug true' });
  assert.deepEqual(section(addon, 'guidelive'), { target: { m: 1429, x: 43.8, y: 65.8 } });
  assert.equal(section(addon, 'guides'), undefined);
  command(addon, `{ t = 1, c = "skip", g = ${JSON.stringify(NAME)} }`);
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '');
});

test('another guide opened in Guidelime: its step goes out with it, never under the name of the one before', () => {
  const addon = enterWorld(GUIDELIME());
  addon.run(12);
  addon.lua('Guidelime.addon.G.loadGuide("Sage Guide 1-6 Northshire")');
  addon.run(3);
  assert.equal(section(addon, 'guide').id, 'Sage Guide 1-6 Northshire');
  const { target, ...live } = section(addon, 'guidelive');
  assert.deepEqual(live, { id: 'Sage Guide 1-6 Northshire', cur: 1, st: 'cn', ln: [[1, [0]], [2, [0]]] });
  const lives = addon.plain().map(decodeStrip).filter((b) => b && b.section === 'guidelive').map((b) => JSON.parse(b.text));
  assert.ok(lives.every((l) => l.st.length === (l.id === NAME ? 4 : 2)), 'no step of one guide under the name of another');
});

test('a Guidelime without its debug, with a guide open, is followed before another guide addon with none open', () => {
  const addon = enterWorld('Polestar = { On = function() end, Engine = { GetGuide = function() return nil end } }' + GUIDELIME(false));
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Guidelime', v: '6.026', private: '/lime debug true' });
});
