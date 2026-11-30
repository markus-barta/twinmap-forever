// The guide of WoW-Pro on the strip (M14-F10), read through a stand-in of its globals with the shapes read in the game
// on 29 November 2026 (M14-F1): parallel arrays of steps, done and skipped by guide in WoWProCharDB, the step on in
// WoWPro.ActiveStep, the arrow only TomTom's (from = "WoWPro").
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

const GID = 'ClassicElwynn0112';
// Seven steps of "Elwynn Forest 1-12" as WoW-Pro keeps them: a level step done, an accept done, a sticky collect
// passed over, an accept skipped, the step on (a kill), a hearth to the player's place, a turn-in on a zone by name.
// TomTom as 4.4.1 is (guide-waypoint.test.js), with WoW-Pro's arrow on the step on. CALLS: what the addon asked.
const WOWPRO = `
  CALLS = {}
  function hooksecurefunc(t, name, fn)
    local f = t[name]
    t[name] = function(...) local r = f(...) fn(...) return r end
  end
  local loaded = C_AddOns.IsAddOnLoaded
  C_AddOns.IsAddOnLoaded = function(name) if name == "TomTom" then return true end return loaded(name) end
  local handlers, active = {}, nil
  local function Fire(event, ...) for _, fn in pairs(handlers[event] or {}) do fn(event, ...) end end
  TomTom = { waypoints = {}, private = {}, callbacks = {} }
  function TomTom.RegisterCallback(owner, event, fn) handlers[event] = handlers[event] or {} handlers[event][owner] = fn end
  function TomTom.private.GetCrazyArrowTarget() return active end
  function TOMTOM(m, x, y, title, from) active = { m, x, y, title = title, from = from } Fire("ArrowTargetChanged", active) end
  WoWPro = {
    Version = "2026.11.21.A", GuideLoaded = true, stepcount = 7, ActiveStep = 5,
    Guides = { ["${GID}"] = { name = "Elwynn Forest 1-12", guidetype = "Leveling", zone = "Elwynn Forest" }, ClassicEasternKingdom1220 = { name = "Eastern Kingdom 12-20" } },
    action = { "L", "A", "l", "A", "C", "H", "T" },
    step = { "Level 1", "A Threat Within", "Nibbled-On Book", "Milly Osworth", "Brotherhood of Thieves", "Northshire Valley", "Milly's Harvest" },
    note = { "You need to be level 1 to start this guide.", "From Deputy Willem.", "Looted from Kobold Vermin, Workers, and Laborers.", "From Deputy Willem.", "Defias Thugs.\\\\n[color=FF0000]NOTE: [/color]Kill them all.", "Hearth back to the Abby.", "To Milly Osworth." },
    QID = { nil, "783", nil, "3903", "18", nil, "3904^3905" },
    map = { nil, "48.15,42.95", "48.33,36.44", "48.15,42.95", "54.60,41.90;55,42", "PLAYER", "50.69,39.35" },
    zone = { nil, "1429", "1429", "1429", "1429", "1429", "Elwynn Forest" },
    sticky = { [3] = true },
  }
  function WoWPro:ValidZone(zone) if zone == "Elwynn Forest" then return zone, 1429 end end
  function WoWPro.ExpandMarkup(s) return (s:gsub("%[color=(%x+)%]", "|cFF%1"):gsub("%[/color%]", "|r")) end
  function WoWPro.CompleteStep(i, why) WoWProCharDB.Guide["${GID}"].completion[i] = why end
  function WoWPro:MapPoint() end
  function WoWPro.SkipStep(i) CALLS[#CALLS + 1] = "SkipStep " .. i WoWProCharDB.Guide["${GID}"].skipped[i] = true WoWPro.ActiveStep = i + 1 end
  WoWProDB = { char = { currentguide = "${GID}" } }
  WoWProCharDB = { Guide = { ["${GID}"] = { completion = { "Player level exceeds step limit", 783 }, skipped = { [4] = true } } } }
  TOMTOM(1429, 0.546, 0.419, "Brotherhood of Thieves", "WoWPro")
`;

test("WoW-Pro's guide goes out whole, every step by its index, with the place of its map column", () => {
  const addon = enterWorld(WOWPRO);
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), {
    src: 'WoW-Pro', v: '2026.11.21.A', id: GID, title: 'Elwynn Forest 1-12', group: 'Leveling', cmds: ['skip'],
    steps: [
      { n: 1, title: 'Level 1', lines: [{ k: 'note', t: 'You need to be level 1 to start this guide.' }] },
      { n: 2, title: 'A Threat Within', lines: [{ k: 'accept', t: 'From Deputy Willem.', q: 783 }], at: { m: 1429, x: 48.15, y: 42.95 } },
      { n: 3, title: 'Nibbled-On Book', lines: [{ k: 'collect', t: 'Looted from Kobold Vermin, Workers, and Laborers.' }], at: { m: 1429, x: 48.33, y: 36.44 } },
      { n: 4, title: 'Milly Osworth', lines: [{ k: 'accept', t: 'From Deputy Willem.', q: 3903 }], at: { m: 1429, x: 48.15, y: 42.95 } },
      { n: 5, title: 'Brotherhood of Thieves', lines: [{ k: 'kill', t: 'Defias Thugs. NOTE: Kill them all.', q: 18 }], at: { m: 1429, x: 54.6, y: 41.9 } },
      { n: 6, title: 'Northshire Valley', lines: [{ k: 'hearth', t: 'Hearth back to the Abby.' }] },
      { n: 7, title: "Milly's Harvest", lines: [{ k: 'turnin', t: 'To Milly Osworth.', q: 3904 }], at: { m: 1429, x: 50.69, y: 39.35 } },
    ],
  });
  assert.deepEqual(section(addon, 'guidelive'), {
    id: GID, cur: 5, st: 'ddnscnn', ln: [[5, [0]], [6, [0]], [7, [0]]],
    target: { m: 1429, x: 54.6, y: 41.9, label: 'Brotherhood of Thieves', from: 'WoWPro' },
  });
  assert.equal(section(addon, 'guides'), undefined); // no choice of the guide from outside (M14-F1)
});

test("the step that moves in WoW-Pro and TomTom's arrow it moves go out; another addon's arrow is not WoW-Pro's", () => {
  const addon = enterWorld(WOWPRO);
  addon.run(12);
  addon.lua('WoWPro.CompleteStep(5, "Quest in QuestLog") WoWPro.ActiveStep = 6 TOMTOM(1429, 0.4815, 0.4295, "Milly Osworth", "WoWPro")');
  addon.run(1);
  assert.deepEqual(section(addon, 'guidelive'), {
    id: GID, cur: 6, st: 'ddnsdcn', ln: [[6, [0]], [7, [0]]],
    target: { m: 1429, x: 48.15, y: 42.95, label: 'Milly Osworth', from: 'WoWPro' },
  });
  addon.lua('TOMTOM(1429, 0.5, 0.5, "Somewhere", "Questie")');
  addon.run(1);
  assert.equal(section(addon, 'guidelive').target, undefined);
});

test("a step not done before the step on is not for now, unless it is sticky", () => {
  const addon = enterWorld(WOWPRO + 'WoWPro.ActiveStep = 7');
  addon.run(12);
  assert.equal(section(addon, 'guidelive').st, 'ddnsxxc');
});

test('the step WoW-Pro says is on is current, even already marked done', () => {
  const addon = enterWorld(WOWPRO + 'WoWPro.CompleteStep(5, "Quest in QuestLog")');
  addon.run(12);
  assert.equal(section(addon, 'guidelive').cur, 5);
  assert.equal(section(addon, 'guidelive').st, 'ddnscnn');
});

test('skip from the app skips the step on, at the next frame; nothing else is given', () => {
  const addon = enterWorld(WOWPRO);
  addon.run(12);
  command(addon, `{ t = 1, c = "skip", g = "${GID}" }`);
  command(addon, `{ t = 2, c = "next", g = "${GID}" }`);
  command(addon, `{ t = 3, c = "goto", g = "${GID}", n = 2 }`);
  command(addon, '{ t = 4, c = "guide", to = "ClassicEasternKingdom1220" }');
  command(addon, '{ t = 5, c = "skip", g = "ClassicEasternKingdom1220" }'); // another guide than the one open
  assert.equal(addon.lua('return #CALLS'), 0);
  addon.run(0.1);
  assert.equal(addon.lua('return table.concat(CALLS, ",")'), 'SkipStep 5');
  addon.run(1);
  assert.equal(section(addon, 'guidelive').st, 'ddnsscn');
});

test('a WoW-Pro without a field the reader needs: the app is told which, and no guide', () => {
  const addon = enterWorld(WOWPRO + 'WoWPro.QID = nil');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'WoW-Pro', v: '2026.11.21.A', unread: ['QID'] });
  assert.equal(section(addon, 'guidelive'), undefined);
});

test('WoW-Pro with no guide loaded: none, and a guide that loads later goes out', () => {
  const addon = enterWorld(WOWPRO + 'WoWPro.GuideLoaded = false');
  addon.run(12);
  assert.deepEqual(section(addon, 'guide'), { src: 'WoW-Pro', v: '2026.11.21.A', none: true });
  addon.lua('WoWPro.GuideLoaded = true');
  addon.run(3);
  assert.equal(section(addon, 'guide').steps.length, 7);
});
