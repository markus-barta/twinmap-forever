// The guide of Joana's Guides on the strip (M14-F9): read through a stand-in of its private table with the shapes read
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

// Joana's: a guide of five steps, the second for warlocks only (this character is a priest); the third current. Each
// task renders itself into its frame as Joana's window does; a text task writes detail lines under it too.
// CALLS: what the addon asked of it. JOANA.idx: the step it is on.
const JOANA = `
  CALLS = {}
  function hooksecurefunc(t, name, fn)
    local old = t[name]
    if type(old) ~= "function" then return end
    t[name] = function(...) local a, b = old(...) fn(...) return a, b end
  end
  local function Type(kind, render, done) return { type = kind, GetType = function(self) return self.type end,
    RenderFunc = function(self, task, c) c.text:SetText(render(task, c)) end,
    IsCompleted = function(self, task) return done and done(task) or false end } end
  local text = Type("text", function(task, c)
    for i, d in ipairs(task.details or {}) do c.taskDetailContainers[i]:SetAlpha(1) c.taskDetailContainers[i].text:SetText(d) end
    return task.text end)
  local npc = Type("npc", function(task) return "Speak to |cFFFFFF00|Hnpc:" .. task.npc .. "|h[Marshal McBride]|h|r." end)
  local accept = Type("accept", function(task) return "Accept: |cFFFFFF00[A Threat Within]|r" end, function(task) return task.accept == 783 end)
  local getitem = Type("getitem", function(task) return "Get |T134400:14:14:0:0|t Linen Cloth" end)
  local button = Type("button", function(task, c) c.button:SetText("Skip the wand") return nil end)
  local broken = Type("turnin", function(task, c) return c.text:GetWidth() + 1 end)
  local function Step(id, condition, groups, locations)
    local s = { id = id, condition = condition, locations = locations }
    for g, tasks in ipairs(groups) do s[g] = tasks end
    return s
  end
  local guide = {
    Step("01-00a", nil, { { { text = "Lets start off at the Abbey:", taskType = text, details = { "Go to the side yard." } }, { npc = 197, taskType = npc } } },
      { { map = 1429, x = 48.17, y = 42.94 } }),
    Step("01-00b", "WARLOCK", { { { text = "Get your Imp.", taskType = text } } }),
    Step("01-01", nil, { { { npc = 197, taskType = npc }, { accept = 783, taskType = accept }, { optional = true, button = "skip", taskType = button } } },
      { { map = 1429, x = 1, y = 1, condition = "WARLOCK" }, { map = 1429, x = 48.92, y = 41.6 } }),
    Step("01-02", nil, { { { getitem = 2589, questid = 18, taskType = getitem, condition = "WARLOCK" }, { getitem = 2589, questid = 18, taskType = getitem }, { turnin = 18, taskType = broken } } }),
    Step("01-03", nil, { { { text = "Hearth to Goldshire.", taskType = text } } }),
  }
  guide.id, guide.info = "A01EF_FVR", { description = "1-6 Northshire Valley", group = "Forever (1-12)", zone = 1429 }
  for i, s in ipairs(guide) do s.idx = i end
  JOANA = { idx = 3 }
  local function CheckCondition(obj) return type(obj) ~= "table" or obj.condition == nil or obj.condition == "ALLIANCE and FOREVER" end
  local env = {
    addonVersion = "4.00.14",
    CheckCondition = CheckCondition,
    CheckCompleted = function(obj) return nil end,
    MarkAllDirty = function() end,
    EvaluationService = { EvaluateStepConditions = function(step)
      step.conditionPassed = CheckCondition(step)
      for _, g in ipairs(step) do
        g.conditionPassed = step.conditionPassed
        for _, t in ipairs(g) do t.conditionPassed = step.conditionPassed and CheckCondition(t) end
      end
    end },
    LocationsService = { GetActiveLocation = function() return { map = 1429, x = 48.92, y = 41.6, npc = 197, GetTooltipLabel = function() return "|cFF00FF00Marshal McBride|r (Human Male)" end } end },
    CatalogService = {
      GetGuideInfos = function() return {
        { guideID = "A01EF_FVR", description = "1-6 Northshire Valley", group = "Forever (1-12)", levels = "1-6", condition = "ALLIANCE and FOREVER" },
        { guideID = "H01D_FVR", description = "1-6 Valley of Trials", group = "Forever (1-12)", levels = "1-6", condition = "HORDE and FOREVER" },
        { guideID = "A06EF_FVR", description = "6-10 Elwynn Forest", group = "Forever (1-12)", levels = "6-10", condition = "ALLIANCE and FOREVER" },
      } end,
      IsInstalled = function(id) return id ~= "A06EF_FVR" end,
    },
  }
  env.GuideNavigationService = {
    GetGuide = function() return guide end,
    GetStep = function() return guide[JOANA.idx] end,
    SetStep = function(id) for _, s in ipairs(guide) do if s.id == id then JOANA.idx = s.idx end end end,
    SetGuide = function(id) CALLS[#CALLS + 1] = "SetGuide " .. id end,
    SetStepToNext = function() CALLS[#CALLS + 1] = "Next" env.GuideNavigationService.SetStep(guide[JOANA.idx + 1].id) end,
    SetStepToPrevious = function() CALLS[#CALLS + 1] = "Previous" env.GuideNavigationService.SetStep(guide[JOANA.idx - 2].id) end,
    SetManualOverrideEnabled = function(on) CALLS[#CALLS + 1] = "Manual " .. tostring(on) end,
    SetSeeking = function(on) CALLS[#CALLS + 1] = "Seeking " .. tostring(on) end,
    Goto = function(id) CALLS[#CALLS + 1] = "Goto " .. id end,
  }
  local function inside() end
  JGADDON = { GetDistanceInYards = inside }
  function getfenv(f) if f == inside then return env end return _G end
  JOANA.env = env
`;

test("Joana's guide goes out whole: the steps for this character, numbered in order, with the texts its window writes", () => {
  const addon = enterWorld(JOANA);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: "Joana's Guides", v: '4.00.14', id: 'A01EF_FVR', title: '1-6 Northshire Valley', group: 'Forever (1-12)',
    cmds: ['prev', 'next', 'guide'],
    steps: [
      { n: 1, title: 'Lets start off at the Abbey:', lines: [{ k: 'note', t: 'Go to the side yard.' }, { k: 'talk', t: 'Speak to Marshal McBride.' }], at: { m: 1429, x: 48.17, y: 42.94 } },
      { n: 2, title: 'Speak to Marshal McBride.', lines: [{ k: 'accept', t: 'Accept: A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.92, y: 41.6 } },
      { n: 3, title: 'Get Linen Cloth', lines: [] },
      { n: 4, title: 'Hearth to Goldshire.', lines: [] },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: 'A01EF_FVR', cur: 2, st: 'dcnn', ln: [[2, [1]], [3], [4]],
    target: { m: 1429, x: 48.92, y: 41.6, label: 'Marshal McBride (Human Male)', k: 'talk' },
  });
  assert.deepEqual(section(addon, 'guides').list, [
    { id: 'A01EF_FVR', title: '1-6 Northshire Valley', group: 'Forever (1-12)', lo: 1, hi: 6 },
  ]);
});

test("a command of the app reaches Joana's as a click on its window does, at a frame after, on the guide open", () => {
  const addon = enterWorld(JOANA);
  addon.run(12);
  command(addon, '{ t = 1, c = "next", g = "A01EF_FVR" }');
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '', 'not in the frame it came');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'Manual true,Next');
  command(addon, '{ t = 2, c = "prev", g = "another" }'); // on another guide: nothing
  command(addon, '{ t = 3, c = "skip", g = "A01EF_FVR" }'); // a command Joana's has not
  command(addon, '{ t = 4, c = "goto", g = "A01EF_FVR", n = 1 }'); // neither
  command(addon, '{ t = 5, c = "prev", g = "A01EF_FVR" }');
  command(addon, '{ t = 6, c = "guide", to = "A06EF_FVR" }');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'Manual true,Next,Manual true,Previous,Seeking true,Goto A06EF_FVR');
});

test("the step that moves in Joana's goes out at its SetStep", () => {
  const addon = enterWorld(JOANA);
  addon.run(12);
  addon.lua('JOANA.env.GuideNavigationService.SetStep("01-03")');
  addon.run(2);
  assert.equal(section(addon, 'guidelive').cur, 4);
  assert.equal(section(addon, 'guidelive').st, 'dddc');
});

test("a step that comes to be for this character sends the guide again", () => {
  const addon = enterWorld(JOANA);
  addon.run(12);
  addon.lua('JOANA.env.GuideNavigationService.GetGuide()[2].condition = nil; JOANA.env.MarkAllDirty()');
  addon.run(4);
  assert.deepEqual(section(addon, 'guide').steps.map((s) => s.title), ['Lets start off at the Abbey:', 'Get your Imp.', 'Speak to Marshal McBride.', 'Get Linen Cloth', 'Hearth to Goldshire.']);
});

test("a Joana's without a call the reader needs: the app is told which, and no guide", () => {
  const addon = enterWorld(JOANA + 'env.EvaluationService.EvaluateStepConditions = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: "Joana's Guides", v: '4.00.14', unread: ['EvaluationService.EvaluateStepConditions'] });
  command(addon, '{ t = 1, c = "next", g = "A01EF_FVR" }');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), '');
});

test("a Joana's whose private table is not found: no guide", () => {
  const addon = enterWorld(JOANA + 'getfenv = function() return _G end');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: "Joana's Guides", unread: ['JGADDON private table'] });
});

test("a Joana's without a whole service the reader needs: the app is told which, and no guide", () => {
  const addon = enterWorld(JOANA + 'env.EvaluationService = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: "Joana's Guides", v: '4.00.14', unread: ['EvaluationService.EvaluateStepConditions'] });
});
