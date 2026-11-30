// The guide of RestedXP on the strip (M14-F4), read through a stand-in of its insides with the shapes read in the game
// on 29 November 2026 (M14-F1); and which guide addon is followed when more than one is there.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

// The game's hooksecurefunc, which the stand-in client leaves out: RestedXP is heard through it.
const HOOKS = `function hooksecurefunc(t, name, fn) local old = t[name] t[name] = function(...) local a, b = old(...) fn(...) return a, b end end`;

function enterWorld(before) {
  const addon = loadAddon(DIR);
  addon.lua(HOOKS + '\n' + (before ?? ''));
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
const calls = (addon) => addon.lua('return table.concat(CALLS, ",")');

const ID = 'RestedXP Forever Guide (A)||01-06 Northshire';

// RestedXP: seven steps. 1 sticky and done (in stepSkip), 2 behind the step it is on, 3 kept out of the window, 4 a
// sticky one still active, 5 the step it is on (also active), 6 for level 10, 7 ahead. CALLS: what the addon asked of
// it. The arrow points at step 5's second place.
const RESTEDXP = `
  CALLS = {}
  local steps = {
    { sticky = true, level = 0, elements = { { tag = "destroy", rawtext = "Delete the |T134414:0|t[Hearthstone] from your bags" } } },
    { level = 0, elements = {
        { tag = "goto", textOnly = true, zone = 1429, x = 48.169891913872, y = 42.940197026918, completed = true },
        { textOnly = true, text = "|Tinterface/worldmap/chatbubble_64grey.blp:20|tTalk to |cFF00FF25Deputy Willem|r" },
        { tag = "accept", questId = 783, text = "Accept A Threat Within", completed = true },
        { tag = "target", textOnly = true } } },
    { hidewindow = true, level = 0, elements = { { text = "Hidden" } } },
    { sticky = true, level = 0, elements = {
        { tag = "goto", textOnly = true, zone = 1429, x = 47.691044363629, y = 41.416812474237 },
        { textOnly = true, text = "Talk to |cFF00FF25Godric Rothgar|r" },
        { tag = "vendor", text = "|cFFFCDC00Vendor trash|r" } } },
    { level = 0, elements = {
        { tag = "goto", textOnly = true, zone = 1429, x = 48.92, y = 41.6, completed = true },
        { tag = "goto", textOnly = true, zone = 1429, x = 47.600864289486, y = 36.720070139524 },
        { tag = "collect", text = "Refreshing Spring Water: 5/10" },
        { tag = "complete", questId = 7, text = "0/10 Kobold Vermin slain" },
        { tag = "waypoint", textOnly = true, zone = 1429, x = 47.4, y = 36.3 } } },
    { level = 10, elements = { { tag = "accept", questId = 91752, text = "Accept The Big Picture" } } },
    { level = 0, elements = { { tag = "turnin", questId = 7, text = "Turn in Kobold Camp Cleanup" }, { tag = "goto", zone = 1429, x = 48.9, y = 41.6 } } },
  }
  for i, s in ipairs(steps) do s.index = i for _, e in ipairs(s.elements) do e.step = s end end
  local guide = { key = "RestedXP Forever Guide (A)|Speedrun Guide 1-20|01-06 Northshire", group = "RestedXP Forever Guide (A)", subgroup = "Speedrun Guide 1-20", name = "01-06 Northshire", steps = steps }
  local empty = { empty = true, name = "", group = "", steps = { { hidewindow = true, text = "" } } }
  local active = { steps[4], steps[5] }
  RXPCData = { currentStep = 5, stepSkip = { [1] = true } }
  RXP = {
    release = "v4.11.40",
    currentGuide = guide,
    RXPFrame = { activeSteps = active },
    arrowFrame = { element = steps[5].elements[2] },
    hideArrow = false,
    guides = {
      ["RestedXP Forever Guide (A)||06-11 Elwynn Forest"] = { group = "RestedXP Forever Guide (A)", name = "06-11 Elwynn Forest" },
      ["RestedXP Forever Guide (A)||01-06 Northshire"] = { group = "RestedXP Forever Guide (A)", name = "01-06 Northshire" },
      ["RestedXP Endgame Guides||Internal"] = { group = "RestedXP Endgame Guides", name = "Internal", internal = true },
    },
  }
  -- As RestedXP does: the sticky steps before not done yet stay active, then the step asked.
  function RXP.SetStep(n)
    CALLS[#CALLS + 1] = "SetStep " .. n
    RXPCData.currentStep = n
    for k in pairs(active) do active[k] = nil end
    for i = 1, n - 1 do
      local s = RXP.currentGuide.steps[i]
      if s.sticky and not RXPCData.stepSkip[i] then active[#active + 1] = s end
    end
    active[#active + 1] = RXP.currentGuide.steps[n]
  end
  function RXP.NextStep() CALLS[#CALLS + 1] = "NextStep" RXP.SetStep(RXPCData.currentStep + 1) end
  function RXP.SetElementComplete(e) CALLS[#CALLS + 1] = "SetElementComplete " .. (e.text or e.tag) e.completed = true end
  function RXP.UpdateStepCompletion() end
  function RXP:LoadGuide(g) RXP.currentGuide = g or empty end
  function RXP:LoadGuideTable(group, name) CALLS[#CALLS + 1] = "LoadGuideTable " .. group .. "/" .. name end
  function CLOSE() RXP:LoadGuide(nil) end
  function OPEN() RXP:LoadGuide(guide) end
`;

test("RestedXP's guide goes out whole, numbered as its window, the first of the active steps current", () => {
  const addon = enterWorld(RESTEDXP);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'RestedXP', v: '4.11.40', id: ID, title: '01-06 Northshire', group: 'RestedXP Forever Guide (A)',
    cmds: ['next', 'skip', 'goto', 'guide'],
    steps: [
      { n: 1, title: 'Delete the Hearthstone from your bags', lines: [] },
      { n: 2, title: 'Talk to Deputy Willem', lines: [{ k: 'accept', t: 'Accept A Threat Within', q: 783, d: 1 }], at: { m: 1429, x: 48.17, y: 42.94 } },
      { n: 4, title: 'Talk to Godric Rothgar', lines: [{ k: 'vendor', t: 'Vendor trash' }], at: { m: 1429, x: 47.69, y: 41.42 } },
      { n: 5, title: 'Refreshing Spring Water', lines: [{ k: 'collect', t: 'Refreshing Spring Water', c: [5, 10] }, { k: 'kill', t: 'Kobold Vermin slain', q: 7, c: [0, 10] }], at: { m: 1429, x: 47.6, y: 36.72 } },
      { n: 6, title: 'Accept The Big Picture', lines: [] },
      { n: 7, title: 'Turn in Kobold Camp Cleanup', lines: [], at: { m: 1429, x: 48.9, y: 41.6 } },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: ID, cur: 4, st: 'ddcnxn', ln: [[4, [0]], [5, [0, 5, 10], [0, 0, 10]], [7]],
    target: { m: 1429, x: 47.6, y: 36.72, label: 'Refreshing Spring Water', k: 'go' },
  });
  assert.deepEqual(section(addon, 'guides').list.map((g) => g.id), [ID, 'RestedXP Forever Guide (A)||06-11 Elwynn Forest']);
});

test('the step that moves in RestedXP goes out, heard through its SetStep; a hidden arrow is no target', () => {
  const addon = enterWorld(RESTEDXP);
  addon.run(12);
  addon.lua('RXP.hideArrow = true; RXPCData.stepSkip[4] = true; RXP.SetStep(7)');
  addon.run(2);
  const live = section(addon, 'guidelive');
  assert.equal(live.cur, 7);
  assert.equal(live.st, 'dddddc');
  assert.equal(live.target, undefined);
});

test('the commands of the app reach RestedXP: next, skip, goto by the window number, guide only to one it has', () => {
  const addon = enterWorld(RESTEDXP);
  addon.run(12);
  const id = JSON.stringify(ID);
  command(addon, `{ t = 1, c = "skip", g = ${id} }`); // the step on is 4: its first thing not done
  command(addon, `{ t = 2, c = "goto", g = ${id}, n = 2 }`);
  command(addon, `{ t = 3, c = "goto", g = ${id}, n = 3 }`); // kept out of the window: nothing
  command(addon, `{ t = 4, c = "prev", g = ${id} }`); // RestedXP has no back
  command(addon, `{ t = 5, c = "guide", to = "RestedXP Forever Guide (A)||06-11 Elwynn Forest" }`);
  command(addon, '{ t = 6, c = "guide", to = "RestedXP Forever Guide (A)||No such guide" }');
  assert.equal(calls(addon), '', 'not in the frame it came');
  addon.run(0.1);
  assert.equal(calls(addon), 'SetElementComplete |cFFFCDC00Vendor trash|r,SetStep 2,LoadGuideTable RestedXP Forever Guide (A)/06-11 Elwynn Forest');
  command(addon, `{ t = 7, c = "next", g = ${id} }`);
  addon.run(0.1);
  assert.equal(calls(addon).split(',').slice(-2).join(','), 'NextStep,SetStep 3');
});

test('a RestedXP without a field the reader uses: the app is told which, and no guide', () => {
  const addon = enterWorld(RESTEDXP + 'RXP.RXPFrame = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'RestedXP', v: '4.11.40', unread: ['RXP.RXPFrame.activeSteps'] });
  assert.equal(section(addon, 'guidelive'), undefined);
  command(addon, `{ t = 1, c = "next", g = ${JSON.stringify(ID)} }`);
  addon.run(0.1);
  assert.equal(calls(addon), '');
});

test('RestedXP with no guide open: none, and nothing live', () => {
  const addon = enterWorld(RESTEDXP + 'CLOSE()');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'RestedXP', v: '4.11.40', none: true });
});

// A Polestar of one step, with its guide open or not (OPEN_P); FIRE_P(msg) sends one of its messages.
const POLESTAR = `
  local listeners, open = {}, true
  Polestar = {
    version = "0.4.3.1",
    On = function(msg, fn) listeners[msg] = listeners[msg] or {} table.insert(listeners[msg], fn) end,
    Engine = {
      GetGuide = function() return open and { id = "forever/elwynn", title = "Elwynn Forest" } or nil end,
      GetStepCount = function() return 1 end,
      GetStepIndex = function() return 1 end,
      StepNumber = function() return 1, false end,
      GetStepView = function() return { title = "Northshire Abbey", status = "current", goals = {}, groups = {} } end,
    },
  }
  function OPEN_P(v) open = v for _, fn in ipairs(listeners.GUIDE_CHANGED or {}) do fn() end end
`;
const followed = (addon) => section(addon, 'guide').src;

test('with more than one guide addon, the one with a guide open is followed, the first registered of those', () => {
  // Polestar first and open: Polestar, as before RestedXP was read.
  let addon = enterWorld(POLESTAR + RESTEDXP);
  addon.run(12);
  assert.equal(followed(addon), 'Polestar');

  // Polestar with no guide, RestedXP with one: RestedXP.
  addon = enterWorld(POLESTAR + 'OPEN_P(false)' + RESTEDXP);
  addon.run(12);
  assert.equal(followed(addon), 'RestedXP');
  assert.equal(section(addon, 'guidelive').cur, 4);

  // Its guide closed: none open anywhere, the first there is followed again.
  addon.lua('CLOSE()');
  addon.run(3);
  assert.deepEqual(section(addon, 'guide'), { src: 'Polestar', v: '0.4.3.1', none: true });

  // A guide opened in RestedXP: followed at once.
  addon.lua('OPEN()');
  addon.run(3);
  assert.equal(followed(addon), 'RestedXP');

  // Polestar opens one too: the first registered wins; its commands go to it, not to RestedXP.
  addon.lua('OPEN_P(true)');
  addon.run(3);
  assert.equal(followed(addon), 'Polestar');
  command(addon, `{ t = 1, c = "next", g = ${JSON.stringify(ID)} }`);
  addon.run(0.1);
  assert.equal(calls(addon), '');
});
