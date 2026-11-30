// The guide of Dugi Guides on the strip (M14-F8), read through a stand-in of its globals with the shapes read in the
// game on 29 November 2026 (M14-F1): parallel arrays of steps, states by "title:index", the arrow's waypoints.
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

const TITLE = '1429(1-13 Human)#1429(1-13 Human)#1429(1-13 Human)';
// Six steps of the Elwynn guide as Dugi keeps them: the first done, the second skipped, the third current (a kill
// whose name is a tag Dugi replaces), a note without a place, a run, an accept. CALLS: what the addon asked, in order.
// FIRE_ARROW(): Dugi's arrow changes.
const DUGI = `
  CALLS = {}
  local hooks = {}
  function hooksecurefunc(t, name, fn)
    local f = t[name]
    t[name] = function(...) local r = f(...) fn(...) return r end
  end
  CurrentTitle = "${TITLE}"
  local d = {
    actions = { "A", "T", "K", "N", "R", "A" },
    quests1 = { "A Threat Within", "A Threat Within", "(npc:6)", "As you go...", "Goldshire", "The Big Picture" },
    quests2 = {
      "|Hnpc:823|h|cffffe8aaDeputy Willem|r|h in Northshire Valley (48.1, 43.0)",
      "|Hnpc:197|h|cffffe8aaMarshal McBride|r|h in Northshire Valley (48.8, 41.7)",
      "Kill |Hnpc:6|h|cffffe8aaKobold Vermin|r|h until you collect |T133736:13:13:2:0|t |cnIQ1:|Hitem:247834::::|h[Nibbled-On Book]|h|r in Northshire Valley (49, 35)",
      "Collect 8 |cnIQ1:|Hitem:247839::::|h[Stolen Book]|h|r from kobolds",
      "Travel to Goldshire (44.9, 63.3)",
      "|Hnpc:247226|h|cffffe8aaKelsey Fargo|r|h in Echo Ridge Mine (47.2, 32.3)",
    },
    tags = { "|QID|783| |Z|1429| |NPC|823|", "|QID|783| |Z|1429| |NPC|197|", "|QID|91741| |W| |L|247834| |NPC|6|", "|AYG|7| |QID|91743|", "|QID|95998| |Z|1429|", "|QID|91752| |Z|1429|" },
    qid = { 783, 783, 91741, 91743, 95998, 91752 },
    gtype = { ["${TITLE}"] = "L", ["1436(13-17)#1436(13-17)#1436(13-17)"] = "L", ["The Deadmines (17-26)"] = "I" },
    TagFormat = { ReplaceSpecialTags = function(s) return (s:gsub("%(npc:6%)", "|Hnpc:6|h|cffffe8aaKobold Vermin|r|h")) end },
    Modules = { Guides = { tabs = { [2] = { text = "Current Guide" }, [5] = { text = "Leveling", guidetype = "L" }, [6] = { text = "Dungeons", guidetype = "I" } }, MoveToNextQuest = function(i) CALLS[#CALLS + 1] = "MoveToNextQuest " .. tostring(i) DugisGuideUser.CurrentQuestIndex = i end } },
  }
  d.quests1L = d.quests1
  function d:GetQuestStepText(i) return (self.quests2[i]:gsub("%(([%d.]+),%s?([%d.]+)%)%s-", "")) end
  function d:GetFormattedTitle(t)
    local names = { ["1429"] = "Elwynn Forest", ["1436"] = "Westfall" }
    local map, range = t:match("^(%d+)(%([^%)]*%))")
    return map and (names[map] .. " " .. range) or t
  end
  function d:ReturnTag(tag, i) return self.tags[i]:match("|" .. tag .. "|([^|]*)|") end
  function d:getCoords(i) local out = {} for x, y in self.quests2[i]:gmatch("%(([%d.]+),%s?([%d.]+)%)") do out[#out + 1] = { tonumber(x), tonumber(y) } end return out end
  function d:SetQuestState(i, s) DugisGuideUser.QuestState[CurrentTitle .. ":" .. i] = s end
  function d:SetChkToComplete(i, small) CALLS[#CALLS + 1] = "SetChkToComplete " .. i .. " " .. tostring(small) self:SetQuestState(i, "C") end
  function d:SkipQuest(i) CALLS[#CALLS + 1] = "SkipQuest " .. i self:SetQuestState(i, "X") end
  function d:FindNextUnchecked() for i = 1, #self.actions do if DugisGuideUser.QuestState[CurrentTitle .. ":" .. i] == "U" then return i end end end
  function d:MoveToPrevQuest() CALLS[#CALLS + 1] = "MoveToPrevQuest" end
  function d:DisplayViewTabInThread(t) CALLS[#CALLS + 1] = "DisplayViewTabInThread " .. t end
  DugisGuideViewer = d
  DugisGuideUser = { CurrentQuestIndex = 3, QuestState = {} }
  for i, s in ipairs({ "C", "X", "U", "U", "U", "U" }) do DugisGuideUser.QuestState[CurrentTitle .. ":" .. i] = s end
  DugisArrowGlobal = { waypoints = { { map = 1429, x = 49, y = 35, desc = "Kill |cffffd200'Kobold Vermin'|r", guideIndex = 3, questId = 91741 } } }
  function DugisArrowGlobal:WaypointsChanged() end
  function FIRE_ARROW() DugisArrowGlobal.waypoints = { { map = 1429, x = 44.9, y = 63.3, desc = "Travel to Goldshire", guideIndex = 5, questId = 95998, isRouteWaypoint = true } } DugisArrowGlobal:WaypointsChanged() end
`;

test("Dugi's guide goes out whole, as its window shows it, with its name rebuilt from the code of its title", () => {
  const addon = enterWorld(DUGI);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'Dugi', id: TITLE, title: 'Elwynn Forest (1-13 Human)', group: 'Leveling', cmds: ['skip', 'complete', 'guide'],
    steps: [
      { n: 1, title: 'A Threat Within', lines: [{ k: 'accept', t: 'Deputy Willem in Northshire Valley', q: 783 }], at: { m: 1429, x: 48.1, y: 43 } },
      { n: 2, title: 'A Threat Within', lines: [{ k: 'turnin', t: 'Marshal McBride in Northshire Valley', q: 783 }], at: { m: 1429, x: 48.8, y: 41.7 } },
      { n: 3, title: 'Kobold Vermin', lines: [{ k: 'kill', t: 'Kill Kobold Vermin until you collect Nibbled-On Book in Northshire Valley', q: 91741 }], at: { m: 1429, x: 49, y: 35 } },
      { n: 4, title: 'As you go...', lines: [{ k: 'note', t: 'Collect 8 Stolen Book from kobolds', q: 91743 }] },
      { n: 5, title: 'Goldshire', lines: [{ k: 'go', t: 'Travel to Goldshire', q: 95998 }], at: { m: 1429, x: 44.9, y: 63.3 } },
      { n: 6, title: 'The Big Picture', lines: [{ k: 'accept', t: 'Kelsey Fargo in Echo Ridge Mine', q: 91752 }], at: { m: 1429, x: 47.2, y: 32.3 } },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: TITLE, cur: 3, st: 'dscnnn', ln: [[3, [0]], [4, [0]], [5, [0]], [6, [0]]],
    target: { m: 1429, x: 49, y: 35, label: "Kill 'Kobold Vermin'", k: 'kill', q: 91741 },
  });
  assert.deepEqual(section(addon, 'guides').list, [
    { id: TITLE, title: 'Elwynn Forest (1-13 Human)', group: 'Leveling' },
    { id: '1436(13-17)#1436(13-17)#1436(13-17)', title: 'Westfall (13-17)', group: 'Leveling' },
    { id: 'The Deadmines (17-26)', title: 'The Deadmines (17-26)', group: 'Dungeons' },
  ]);
});

test('the step and the arrow that move in Dugi go out, by its hook and by the look twice a second', () => {
  const addon = enterWorld(DUGI);
  addon.run(12);
  addon.lua('FIRE_ARROW()');
  addon.run(1);
  assert.deepEqual(section(addon, 'guidelive').target, { m: 1429, x: 44.9, y: 63.3, label: 'Travel to Goldshire', k: 'go', q: 95998 });
  addon.lua('DugisGuideUser.CurrentQuestIndex = 4');
  addon.run(1);
  assert.equal(section(addon, 'guidelive').cur, 4);
  assert.equal(section(addon, 'guidelive').st, 'dsncnn');
});

test('done and skip mark the current step as Dugi does and move on to the next one not done; back is not offered', () => {
  const addon = enterWorld(DUGI);
  addon.run(12);
  command(addon, `{ t = 1, c = "complete", g = "${TITLE}" }`);
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'SetChkToComplete 3 true,MoveToNextQuest 4');
  command(addon, `{ t = 2, c = "skip", g = "${TITLE}" }`);
  command(addon, `{ t = 3, c = "prev", g = "${TITLE}" }`); // Dugi's back goes forward: not given
  command(addon, `{ t = 4, c = "goto", g = "${TITLE}", n = 2 }`);
  command(addon, '{ t = 5, c = "guide", to = "1436(13-17)#1436(13-17)#1436(13-17)" }');
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'SetChkToComplete 3 true,MoveToNextQuest 4,SkipQuest 4,MoveToNextQuest 5,DisplayViewTabInThread 1436(13-17)#1436(13-17)#1436(13-17)');
  addon.run(1);
  assert.equal(section(addon, 'guidelive').st, 'dsdscn');
});

test('a Dugi without a field the reader needs: the app is told which, and no guide', () => {
  const addon = enterWorld(DUGI + 'DugisGuideViewer.getCoords = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Dugi', unread: ['getCoords'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('Dugi with no guide open: none', () => {
  const addon = enterWorld(DUGI + 'CurrentTitle = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'Dugi', none: true });
});
