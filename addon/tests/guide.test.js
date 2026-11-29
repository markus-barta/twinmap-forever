// The guide of another addon on the strip (M14): Polestar's, read through a stand-in of its calls with the shapes read
// in the game on 29 November 2026 (M14-F1), and the commands the app gives it.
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
  addon.lua('local ns = ...; ns.db.mode = "fast"');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
// A section cut in several blocks, put back together: the last whole one.
function section(addon, name) {
  const parts = addon.strips().map(decodeStrip).filter((b) => b && b.section === name);
  const last = parts.at(-1);
  if (!last) return undefined;
  const whole = parts.filter((b) => b.version === last.version);
  return JSON.parse(Array.from({ length: last.total }, (_, i) => whole.find((b) => b.part === i + 1).text).join(''));
}
// A command from the app, as the fonts bring it.
const command = (addon, value) => addon.lua(`local ns = ...; ns.receivers.guidecmd(${value})`);

// Polestar: four steps, the second hidden for this character (another class), the fourth not for now (a level to
// reach); the third current. CALLS: what the addon asked of it, in order. FIRE(msg): Polestar sends one of its messages.
const POLESTAR = `
  CALLS, HEARD = {}, {}
  local steps = {
    { title = "|cFFFFD100Northshire|r Abbey", status = "done", goals = { { t = "turnin", text = "Turn in [A Threat Within]", quest = 783, status = "done" } },
      groups = { { map = 1429, x = 48.1, y = 43, f = "e", done = true } } },
    { title = "Mage trainer", status = "upcoming", goals = {}, groups = {} },
    { title = "The Defias camp", note = "East of the Abbey.", status = "current", goals = {
        { t = "collect", text = "Collect Red Burlap Bandana", quest = 18, status = "pending", progress = { kind = "count", cur = 3, max = 12 } },
        { t = "accept", text = "Accept |T123:0|tThe Big Picture", status = "na" } },
      groups = { { map = 1429, x = 52.5, y = 49.4, f = "e" } } },
    { title = "The Big Picture", status = "na", why = "Only from level 5", goals = { { t = "accept", text = "Accept The Big Picture", quest = 91752, status = "na" } },
      groups = { { map = 1429, x = 47.05, y = 32.28 } } },
  }
  local current = 3
  local guide = { id = "forever/alliance/human/01-elwynn-forest", title = "Elwynn Forest", steps = steps }
  local listeners = {}
  Polestar = {
    version = "0.4.3.1",
    On = function(msg, fn) HEARD[#HEARD + 1] = msg; listeners[msg] = listeners[msg] or {}; table.insert(listeners[msg], fn) end,
    Engine = {
      GetGuide = function() return guide end,
      GetStepCount = function() return #steps end,
      GetStepIndex = function() return current end,
      StepNumber = function(i) if i == 2 then return 2, true end return i == 1 and 1 or i - 1, false end,
      GetStepView = function(i)
        local s = steps[i]
        return { index = i, title = s.title, note = s.note, why = s.why, status = i == current and "current" or (i < current and "done" or s.status), goals = s.goals, groups = s.groups }
      end,
      Next = function() CALLS[#CALLS + 1] = "Next" current = current + 1 end,
      Prev = function() CALLS[#CALLS + 1] = "Prev" current = current - 1 end,
      Skip = function() CALLS[#CALLS + 1] = "Skip" end,
      Unskip = function(i) CALLS[#CALLS + 1] = "Unskip " .. i end,
      Goto = function(i) CALLS[#CALLS + 1] = "Goto " .. i current = i end,
      SetGuide = function(id) CALLS[#CALLS + 1] = "SetGuide " .. id end,
    },
    Nav = {
      -- The era frame of Elwynn moved a yard: what Polestar's own conversion does, in small.
      LiveCoords = function(p) return p.map, p.x + 0.5, p.y - 0.25 end,
      API = { version = 1, minor = 1, Target = function() return { map = 1429, x = 0.525, y = 0.494, title = "Kill Defias Thug", kind = "collect", quest = 18 } end },
    },
    Guides = { List = function() return { { id = "forever/alliance/human/01-elwynn-forest", title = "Elwynn Forest", category = "Leveling", minLevel = 1, maxLevel = 10 }, { id = "forever/40-50/shendralas", title = "Shen'dralas", category = "Leveling", minLevel = 45, maxLevel = 47 } } end },
  }
  function FIRE(msg) for _, fn in ipairs(listeners[msg] or {}) do fn() end end
`;

test('without a guide addon nothing of a guide is sent', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.equal(section(addon, 'guide'), undefined);
  assert.equal(section(addon, 'guidelive'), undefined);
});

test("Polestar's guide goes out whole, as its window numbers it, with its places in the live frame", () => {
  const addon = enterWorld(POLESTAR);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Polestar', v: '0.4.3.1', id: 'forever/alliance/human/01-elwynn-forest', title: 'Elwynn Forest', group: 'Leveling',
    cmds: ['prev', 'next', 'skip', 'unskip', 'goto', 'guide'],
    steps: [
      { n: 1, title: 'Northshire Abbey', lines: [{ k: 'turnin', t: 'Turn in A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.6, y: 42.75 } },
      { n: 2, title: 'The Defias camp', note: 'East of the Abbey.', lines: [{ k: 'collect', t: 'Collect Red Burlap Bandana', q: 18, c: [3, 12] }], at: { m: 1429, x: 53, y: 49.15 } },
      { n: 3, title: 'The Big Picture', why: 'Only from level 5', lines: [], at: { m: 1429, x: 47.05, y: 32.28 } },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: 'forever/alliance/human/01-elwynn-forest', cur: 2, st: 'dcx', ln: [[2, [0, 3, 12]]],
    target: { m: 1429, x: 52.5, y: 49.4, label: 'Kill Defias Thug', k: 'collect', q: 18 },
  });
  assert.deepEqual(section(addon, 'guides').list.map((g) => g.id), ['forever/alliance/human/01-elwynn-forest', 'forever/40-50/shendralas']);
  assert.ok(addon.lua('return table.concat(HEARD, " ")').includes('STEP_CHANGED'));
});

test('a command of the app reaches Polestar at a frame after, once, and only on the guide it was given on', () => {
  const addon = enterWorld(POLESTAR);
  addon.run(12);
  const id = '"forever/alliance/human/01-elwynn-forest"';
  command(addon, `{ t = 1, c = "next", g = ${id} }`);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '', 'not in the frame it came');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'Next');
  command(addon, `{ t = 1, c = "next", g = ${id} }`); // the same again: nothing
  command(addon, '{ t = 2, c = "next", g = "another" }'); // on another guide: nothing
  command(addon, `{ t = 3, c = "next", g = ${id} }`, ''); // told again at a login: see below
  addon.lua(`local ns = ...; ns.receivers.guidecmd({ t = 4, c = "prev", g = ${id} }, "guidecmd", true)`);
  command(addon, `{ t = 5, c = "goto", g = ${id}, n = 3 }`); // the window's 3 is Polestar's 4
  command(addon, `{ t = 6, c = "guide", to = "forever/40-50/shendralas" }`);
  command(addon, `{ t = 7, c = "complete", g = ${id} }`); // a command Polestar has not
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'Next,Next,Goto 4,SetGuide forever/40-50/shendralas');
});

test('the step that moves in Polestar goes out at its message', () => {
  const addon = enterWorld(POLESTAR);
  addon.run(12);
  addon.lua('Polestar.Engine.Next(); FIRE("STEP_CHANGED")');
  addon.run(2);
  assert.equal(section(addon, 'guidelive').cur, 3);
});

test('a Polestar without a call the reader needs: the app is told which, and no guide', () => {
  const addon = enterWorld(POLESTAR + 'Polestar.Engine.StepNumber = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Polestar', v: '0.4.3.1', unread: ['Engine.StepNumber'] });
  assert.equal(section(addon, 'guidelive'), undefined);
  command(addon, '{ t = 1, c = "next", g = "forever/alliance/human/01-elwynn-forest" }');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '');
});

test('the codes of the game are taken out of a text', () => {
  const addon = enterWorld();
  assert.equal(addon.lua('local ns = ...; return ns.GuideText("|cff00ff00Kill|r |T136:0|t[Kobold]  |Hitem:1|hLaborer|h ")'), 'Kill Kobold Laborer');
});
