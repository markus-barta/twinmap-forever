// The guide of Azeroth Pilot Reloaded on the strip (M14-F11), read through a stand-in of its insides with the shapes
// read in the game on 29 November 2026 (M14-F1): raw steps, the step on in APRData, places in world yards.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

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

const ROUTE = 'Forever-Starting-Zone-Human';

// APR: six steps. 1 a quest to pick up, 2 for warriors only (hidden), 3 part of a quest (the step on), 4 a waypoint,
// 5 a turn-in, 6 for level 10 (hidden). Places in world yards { x = west, y = north }: the stand-in client puts west
// -100 and north -200 of map 1429 at 55%, 60%.
const APRSTUB = `
  CALLS = {}
  local steps = {
    { PickUp = { 783 }, Zone = 1429, Coord = { x = -100, y = -200 }, _index = 1 },
    { Class = "WARRIOR", hide = true, Zone = 1429, Coord = { x = 0, y = 0 }, _index = 2 },
    { Qpart = { [7] = { 1 } }, Zone = 1429, Coord = { x = 100, y = 200 }, _index = 3 },
    { Waypoint = 7, Zone = 1429, Coord = { x = 0, y = 400 }, _index = 4 },
    { Done = { 7 }, Zone = 1429, _index = 5 },
    { MinLevel = 10, hide = true, PickUp = { 91752 }, _index = 6 },
  }
  local names = { [783] = "A Threat Within", [7] = "Kobold Camp Cleanup" }
  APRData = { ["Me-Realm"] = { ["${ROUTE}"] = 3 } }
  APR = {
    version = "v7.8.1", PlayerID = "Me-Realm", ActiveRoute = "${ROUTE}",
    RouteQuestStepList = { ["${ROUTE}"] = { label = "Forever - Starting Zone - Human", steps = steps } },
  }
  function APR:GetRouteSteps(key) return self.RouteQuestStepList[key].steps end
  function APR:StepFilterQoL(s) return not s.hide end
  function APR:GetStepCoord(s) return s.Coord, s.Zone end
  function APR:GetQuestTitle(q) return names[q] end
  function APR:GetStepString(s)
    if s.PickUp then return "Pick up the quest(s):" elseif s.Done then return "Turn-in the quest(s):"
    elseif s.Qpart then return "Do part of the quest" elseif s.Waypoint then return "Run to the waypoint" end
    return ""
  end
  function APR:SetRouteProgress(route, i) APRData[self.PlayerID][route] = i end
  function APR:SkipQuestStep() CALLS[#CALLS + 1] = "SkipQuestStep" self:SetRouteProgress(self.ActiveRoute, 4) end
  function APR:PreviousQuestStep() CALLS[#CALLS + 1] = "PreviousQuestStep" self:SetRouteProgress(self.ActiveRoute, 1) end
  function APR:ActivateRoute(route) self.ActiveRoute = route end
  C_QuestLog = {
    IsOnQuest = function(q) return q == 783 end,
    GetQuestObjectives = function(q) if q == 7 then return { { numFulfilled = 3, numRequired = 10, finished = false } } end end,
  }
`;

test("APR's route goes out whole, numbered as its window, with the quests' names and the places in percent", () => {
  const addon = enterWorld(APRSTUB);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'APR', v: '7.8.1', id: ROUTE, title: 'Forever - Starting Zone - Human', cmds: ['prev', 'skip'],
    steps: [
      { n: 1, title: 'Pick up the quest(s)', lines: [{ k: 'accept', t: 'A Threat Within', q: 783 }], at: { m: 1429, x: 55, y: 60 } },
      { n: 2, title: 'Do part of the quest', lines: [{ k: 'kill', t: 'Kobold Camp Cleanup', q: 7 }], at: { m: 1429, x: 45, y: 40 } },
      { n: 3, title: 'Run to the waypoint', lines: [], at: { m: 1429, x: 50, y: 30 } },
      { n: 4, title: 'Turn-in the quest(s)', lines: [{ k: 'turnin', t: 'Kobold Camp Cleanup', q: 7 }] },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: ROUTE, cur: 2, st: 'dcnn', ln: [[2, [0, 3, 10]], [3], [4, [0]]],
    target: { m: 1429, x: 45, y: 40, label: 'Do part of the quest', k: 'kill', q: 7 },
  });
  assert.equal(section(addon, 'guides'), undefined);
});

test('the step that moves in APR goes out, heard through its SetRouteProgress', () => {
  const addon = enterWorld(APRSTUB);
  addon.run(12);
  addon.lua(`APR:SetRouteProgress("${ROUTE}", 5)`);
  addon.run(2);
  const live = section(addon, 'guidelive');
  assert.equal(live.cur, 4);
  assert.equal(live.st, 'dddc');
  assert.equal(live.target, undefined);
});

test('the commands of the app reach APR: back and skip, nothing else', () => {
  const addon = enterWorld(APRSTUB);
  addon.run(12);
  command(addon, `{ t = 1, c = "skip", g = "${ROUTE}" }`);
  command(addon, `{ t = 2, c = "next", g = "${ROUTE}" }`);
  command(addon, `{ t = 3, c = "goto", g = "${ROUTE}", n = 1 }`);
  command(addon, `{ t = 4, c = "prev", g = "Another-Route" }`);
  assert.equal(calls(addon), '', 'not in the frame it came');
  addon.run(0.1);
  assert.equal(calls(addon), 'SkipQuestStep');
  command(addon, `{ t = 5, c = "prev", g = "${ROUTE}" }`);
  addon.run(2);
  assert.equal(calls(addon), 'SkipQuestStep,PreviousQuestStep');
  assert.equal(section(addon, 'guidelive').cur, 1);
});

test('an APR without a field the reader uses: the app is told which, and no guide', () => {
  const addon = enterWorld(APRSTUB + 'APR.GetRouteSteps = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'APR', v: '7.8.1', unread: ['APR.GetRouteSteps'] });
  command(addon, `{ t = 1, c = "skip", g = "${ROUTE}" }`);
  addon.run(0.1);
  assert.equal(calls(addon), '');
});

test('APR with no route open: none; a route opened is read at once', () => {
  const addon = enterWorld(APRSTUB + 'APR.ActiveRoute = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'APR', v: '7.8.1', none: true });
  addon.lua(`APR:ActivateRoute("${ROUTE}")`);
  addon.run(3);
  assert.equal(section(addon, 'guide').steps.length, 4);
});
