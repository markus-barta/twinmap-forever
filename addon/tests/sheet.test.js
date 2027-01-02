const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const KEY = 'Catubbio Sucameli';

// A gnome warlock with some money, a backpack, one bag, the reagent bag, a keyring and two things worn.
const WORLD = `GAME.surname, GAME.level, GAME.race, GAME.class, GAME.money = "Sucameli", 24, "Gnome", "WARLOCK", 3440
  GAME.bags = { [0] = { size = 16, items = { [1] = { 6948, 1 }, [3] = { 159, 5 } } }, [1] = { size = 6, items = {} }, [5] = { size = 12, items = { [2] = { 2447, 7 } } }, [-1] = { size = 32, items = { [1] = { 5396, 1 } } } }
  GAME.worn = { [1] = { 4245, 30, 35 }, [5] = { 6097 } }`;

function enterWorld(before = WORLD) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
// Each send of the sheet, its parts put back together: a big one goes out in several blocks.
const sheets = (addon) => {
  const out = [], parts = new Map()
  for (const b of addon.plain().map(decodeStrip).filter((b) => b.section === 'sheet')) {
    const send = parts.get(b.version) ?? []
    send[b.part - 1] = b.text
    parts.set(b.version, send)
    if (send.filter((t) => t !== undefined).length === b.total) out.push(JSON.parse(send.join(''))), parts.delete(b.version)
  }
  return out
}
// The app says it holds this character's sheet up to rev, under code.
const appHolds = (addon, code, rev) => addon.lua(`local ns = ...; ns.receivers.sheet({ ["${KEY}"] = { code = "${code}", rev = ${rev} } })`);

test('the whole sheet goes out at first, with who, money, bags with the reagent bag and the keyring, and what is worn', () => {
  const addon = enterWorld();
  addon.run(10);
  const [sent] = sheets(addon);
  assert.equal(sent.key, KEY);
  assert.match(sent.code, /^[0-9a-f]{8}$/);
  assert.deepEqual(sent.p, {
    who: { name: KEY, race: 'Gnome', class: 'WARLOCK', level: 24, sex: 2 },
    money: 3440,
    bags: [{ b: 0, n: 16, s: [[1, 6948, 1], [3, 159, 5]] }, { b: 1, n: 6, s: [] }, { b: 5, n: 12, s: [[2, 2447, 7]] }, { b: -1, n: 32, s: [[1, 5396, 1]] }],
    gear: [[1, 4245, 30, 35], [5, 6097]],
    skills: [],
    spells: [],
    book: [],
    recipes: { known: [], seen: [], listed: [], cats: [] },
    trainers: [],
    flights: [],
    run: [],
    runs: [],
    travel: { stone: 0 },
    tips: [],
  });
  assert.equal(sent.p.bank, undefined, 'the bank went out before it was ever open');
});

test('what the app holds is not sent again; a purchase sends money and bags only', () => {
  const addon = enterWorld();
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.run(40);
  assert.equal(sheets(addon).length, 1, 'the sheet went out again after the app had it');

  addon.lua('GAME.money = 3415; GAME.bags[0].items[3] = { 159, 10 }');
  addon.run(4);
  const bought = sheets(addon).at(-1);
  assert.deepEqual(Object.keys(bought.p).sort(), ['bags', 'money']);
  assert.equal(bought.money, undefined);
  assert.equal(bought.p.money, 3415);
  assert.ok(bought.rev > first.rev);
});

test('a change the app has not taken goes out again every half minute, until it has', () => {
  const addon = enterWorld();
  addon.run(10);
  const first = sheets(addon).at(-1);
  addon.run(65);
  assert.equal(sheets(addon).length, 3, 'not sent again while the app did not have it');
  appHolds(addon, first.code, first.rev);
  addon.run(65);
  assert.equal(sheets(addon).length, 3);
});

test('what changed while the app was closed reaches it when it opens, across a /reload', () => {
  const addon = enterWorld();
  addon.run(10);
  const first = sheets(addon).at(-1);
  // The app took it and closed: its word stays among the parts the addon keeps.
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { sheet = { ["${KEY}"] = { code = "${first.code}", rev = ${first.rev} } } } }`);
  addon.lua('local ns = ...; ns.receivers.sheet(TwinmapForeverDB.inbox.parts.sheet)');
  addon.run(10);
  const before = sheets(addon).length;

  addon.lua('GAME.money = 9000');
  addon.run(4);
  addon.lua('GAME.level = 25');
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua('GAME.worn[5] = nil');
  addon.run(10);
  const after = sheets(addon).slice(before);
  const last = after.at(-1);
  assert.equal(last.code, first.code, 'a /reload started the sheet over');
  assert.deepEqual(Object.keys(last.p).sort(), ['gear', 'money', 'who']);
  assert.equal(last.p.money, 9000);
  assert.equal(last.p.who.level, 25);
});

test('the bank goes out once open, and stays as it was seen after it closes', () => {
  const addon = enterWorld(WORLD + `
    GAME.bags[6] = { size = 48, items = { [2] = { 2589, 20 } } }
    GAME.bags[7] = { size = 8, items = {} }`);
  addon.run(10);
  const first = sheets(addon).at(-1);
  assert.equal(first.p.bank, undefined);
  appHolds(addon, first.code, first.rev);

  addon.fire('BANKFRAME_OPENED');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { bank: [{ b: 6, n: 48, s: [[2, 2589, 20]] }, { b: 7, n: 8, s: [] }] });
  addon.fire('BANKFRAME_CLOSED');
  appHolds(addon, first.code, sheets(addon).at(-1).rev);
  const count = sheets(addon).length;
  addon.lua('GAME.bags[6].items[2] = nil');
  addon.run(10);
  assert.equal(sheets(addon).length, count, 'the bank was read while closed');
});

test('an app that holds another sheet gets this one whole; an app ahead of it gets it whole, past its revision', () => {
  const addon = enterWorld();
  addon.run(10);
  const first = sheets(addon).at(-1);

  appHolds(addon, 'deadbeef', 50);
  addon.lua('GAME.money = 1');
  addon.run(4);
  assert.deepEqual(Object.keys(sheets(addon).at(-1).p).sort(), ['bags', 'book', 'flights', 'gear', 'money', 'recipes', 'run', 'runs', 'skills', 'spells', 'tips', 'trainers', 'travel', 'who']);

  appHolds(addon, first.code, 50);
  addon.run(4);
  const again = sheets(addon).at(-1);
  assert.equal(again.code, first.code);
  assert.ok(again.rev > 50, `revision ${again.rev}`);
  assert.deepEqual(Object.keys(again.p).sort(), ['bags', 'book', 'flights', 'gear', 'money', 'recipes', 'run', 'runs', 'skills', 'spells', 'tips', 'trainers', 'travel', 'who']);
});

test('in a fight the sheet waits', () => {
  const addon = enterWorld();
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.lua('GAME.combat, GAME.money = true, 100');
  addon.run(10);
  assert.equal(sheets(addon).length, 1);
  addon.lua('GAME.combat = false');
  addon.run(4);
  assert.equal(sheets(addon).at(-1).p.money, 100);
});

// A warlock who knows two spells, has two skills, two talents, and Engineering: one recipe of two learned.
const MORE = WORLD + `
  GAME.skills = { { 202, 168, 225 }, { 0, 0, 0, true }, { 95, 140, 145 } }
  GAME.spells = { { 686 }, { 172 }, { 6229, true }, { 20593, false, true } }
  GAME.talents = { [105874] = { 1, 412758 }, [105875] = { 3, 30288 } }
  GAME.free = 2`;

test("skills, spells and talents go out with the sheet, by the game's numbers; a spell not learned yet does not", () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  const { p } = sheets(addon).at(-1);
  assert.deepEqual(p.skills, [[95, 140, 145], [202, 168, 225]]);
  assert.deepEqual(p.spells, [172, 686, 20593]);
  // The book as the game shows it: the tab, its spells and then its passive ones, in its order.
  assert.deepEqual(p.book, [['General', 136830, [686, 172], [20593]]]);
  assert.deepEqual(p.talents, { free: 2, t: [[105874, 1, 412758], [105875, 3, 30288]] });
});

test('a spell learned sends the spells alone, and a skill gone up the skills alone', () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.lua('table.insert(GAME.spells, { 1454 })');
  addon.fire('SPELLS_CHANGED');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { book: [['General', 136830, [686, 172, 1454], [20593]]], spells: [172, 686, 1454, 20593] });
  appHolds(addon, first.code, sheets(addon).at(-1).rev);
  addon.lua('GAME.skills[1][2] = 169');
  addon.fire('CHAT_MSG_SKILL');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { skills: [[95, 140, 145], [202, 169, 225]] });
});

test("the pet's tab, last in the book: each entry as the game words it", () => {
  const addon = enterWorld(MORE + `
  GAME.pet = { { "Attack", "Pet Command", 132152 }, { "Lash of Pain", "Rank 2", 136136 }, { "Avoidance", "", 132190, true } }`);
  addon.run(10);
  const { p } = sheets(addon).at(-1);
  assert.deepEqual(p.book.at(-1), ['Pet', 0, [['Attack', 'Pet Command', 132152], ['Lash of Pain', 'Rank 2', 136136]], [['Avoidance', '', 132190]]]);
  assert.deepEqual(p.spells, [172, 686, 20593]);
});

test('the recipes come from the window of a profession, and one learned since without it', () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);

  // Two headings: the game orders Parts after Explosives.
  addon.lua('GAME.trade = { profession = 202, recipes = { [3930] = true, [3931] = false }, cats = { [3930] = 2515, [3931] = 2516 }, names = { [2515] = { "Parts", 2 }, [2516] = { "Explosives", 1 } } }');
  addon.fire('TRADE_SKILL_SHOW');
  addon.run(4);
  const cats = [[2515, 'Parts', 2], [2516, 'Explosives', 1]];
  assert.deepEqual(sheets(addon).at(-1).p, { recipes: { known: [3930], seen: [202], listed: [3930, 3931], cats } });
  appHolds(addon, first.code, sheets(addon).at(-1).rev);

  addon.lua('GAME.trade = nil; T_fire("NEW_RECIPE_LEARNED", 3931)');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { recipes: { known: [3930, 3931], seen: [202], listed: [3930, 3931], cats } });

  // Kept across a /reload: the window needs no opening again.
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua(`local ns = ...; ns.receivers.sheet({ ["${KEY}"] = { code = "${first.code}", rev = 0 } })`);
  addon.run(10);
  assert.deepEqual(sheets(addon).at(-1).p.recipes, { known: [3930, 3931], seen: [202], listed: [3930, 3931], cats });
});

test("a recipe the window has not loaded yet, or a window of someone else's recipes, changes nothing", () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.lua('GAME.trade = { profession = 202, recipes = { [3930] = true } }');
  addon.lua('local info = C_TradeSkillUI.GetRecipeInfo; C_TradeSkillUI.GetRecipeInfo = function(id) return {} end; LOADING = info');
  addon.fire('TRADE_SKILL_SHOW');
  addon.run(4);
  assert.equal(sheets(addon).length, 1, 'a window still loading was taken');
  addon.lua('C_TradeSkillUI.GetRecipeInfo = LOADING; GAME.trade.linked = true');
  addon.fire('TRADE_SKILL_SHOW');
  addon.run(4);
  assert.equal(sheets(addon).length, 1, 'a linked window was taken');
  addon.lua('GAME.trade.linked = false');
  addon.fire('TRADE_SKILL_LIST_UPDATE');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { recipes: { known: [3930], seen: [202], listed: [3930], cats: [] } });
});

// Springspindle Fizzlegear: a rank, two recipes learned already or not yet within reach (hidden by the window), a header.
const SPRINGSPINDLE = `GAME.trainer = { npc = 5174, trade = true, lines = {
  { "Engineering", "header" },
  { "Expert Engineer", "available", 4038, 4500, 20, 125, "available" },
  { "Iron Strut", "unavailable", 3958, 1800, 0, 160, "unavailable" },
  { "Rough Copper Bomb", "used", 3923, 130, 0, 30, "used" },
} }`;

test('a trainer seen goes out with all it teaches, learned or not, and the window keeps the filters it had', () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.lua(SPRINGSPINDLE);
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p, { trainers: [{ n: 5174, s: [[3923, 130, 0, 30], [3958, 1800, 0, 160], [4038, 4500, 20, 125]] }] });
  assert.equal(addon.lua('return tostring(GAME.filters.available) .. tostring(GAME.filters.unavailable) .. tostring(GAME.filters.used)'), 'truenilnil');
  appHolds(addon, first.code, sheets(addon).at(-1).rev);

  // Learning there changes the window, not what was read: the spells go out, the trainers do not.
  addon.lua('GAME.trainer.lines[2][7] = "used"; table.insert(GAME.spells, { 4038 })');
  addon.fire('SPELLS_CHANGED');
  addon.run(4);
  assert.deepEqual(Object.keys(sheets(addon).at(-1).p), ['book', 'spells']);
});

test('a class trainer goes out with the class, and is kept with the others across a /reload', () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  addon.lua(SPRINGSPINDLE);
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  addon.fire('TRAINER_CLOSED');
  addon.lua('GAME.trainer = { npc = 5172, lines = { { "Shadow Bolt", "available", 1106, 1800, 28, nil, "available" } } }');
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  const sent = sheets(addon).at(-1);
  assert.deepEqual(sent.p.trainers.map((t) => [t.n, t.c]), [[5172, 'WARLOCK'], [5174, undefined]]);
  assert.deepEqual(sent.p.trainers[0].s, [[1106, 1800, 28, 0]]);

  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua(`local ns = ...; ns.receivers.sheet({ ["${KEY}"] = { code = "${sent.code}", rev = 0 } })`);
  addon.run(10);
  assert.deepEqual(sheets(addon).at(-1).p.trainers.map((t) => t.n), [5172, 5174]);
});

test('a window still empty when it opens is read once it is not', () => {
  const addon = enterWorld(MORE);
  addon.run(10);
  addon.lua('GAME.trainer = { npc = 5174, trade = true, lines = {} }');
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p.trainers, []);
  addon.lua('GAME.trainer.lines = { { "Expert Engineer", "available", 4038, 4500, 20, 125, "available" } }');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p.trainers, [{ n: 5174, s: [[4038, 4500, 20, 125]] }]);
});

// Tooltips: a staff of the Eagle worn, potions in the backpack, the game's lines of each.
const TIPS = `GAME.tips = {
    [159] = { { "Refreshing Spring Water" }, { "Use: Restores 151 mana over 18 sec.", "00ff00" } },
    [4245] = { { "Small Silk Pack", "1eff00" }, { "Bag", "", "8 Slot" } },
    [6948] = { { "Hearthstone" }, { "Soulbound" } },
    [1155] = { { "Rod of the Sleepwalker of the Eagle", "1eff00" }, { "Two-Hand", "", "Staff" }, { "Durability 90 / 100" } },
  }
  GAME.worn[16] = { 1155, 90, 100, "|cff1eff00|Hitem:1155::::::853:1234567:24:::::|h[Rod of the Sleepwalker of the Eagle]|h|r" }`;

test("the game's tooltip of each item goes out once, with its colours; an item with a suffix carries its key", () => {
  const addon = enterWorld(WORLD + String.fromCharCode(10) + TIPS);
  addon.run(10);
  const [sent] = sheets(addon);
  const key = 'item:1155::::::853:1234567';
  assert.deepEqual(sent.p.tips, {
    'item:159': [['Refreshing Spring Water', ''], ['Use: Restores 151 mana over 18 sec.', '00ff00']],
    'item:4245': [['Small Silk Pack', '1eff00'], ['Bag', '', '8 Slot', '']],
    'item:6948': [['Hearthstone', ''], ['Soulbound', '']],
    [key]: [['Rod of the Sleepwalker of the Eagle', '1eff00'], ['Two-Hand', '', 'Staff', ''], ['Durability 90 / 100', '']],
  });
  assert.deepEqual(sent.p.gear, [[1, 4245, 30, 35], [5, 6097], [16, 1155, 90, 100, key]]);
  assert.deepEqual(sent.p.bags[0].s, [[1, 6948, 1], [3, 159, 5]], 'a plain item carries no key');
});

test('once the app holds the tooltips they go no more, and are not read again; a new item sends its own alone', () => {
  const addon = enterWorld(WORLD + String.fromCharCode(10) + TIPS);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.run(4);
  const emptied = sheets(addon).at(-1);
  assert.deepEqual(emptied.p, { tips: [] }, 'the piece is emptied once, and that is all');
  appHolds(addon, emptied.code, emptied.rev);
  const reads = Number(addon.lua('return GAME.tipReads'));
  addon.lua('GAME.level = 25; GAME.tips[2449] = { { "Earthroot" } }; GAME.bags[0].items[5] = { 2449, 2 }');
  addon.run(40);
  assert.equal(Number(addon.lua('return GAME.tipReads')), reads + 1, 'a level up read the tooltips again, or the new item was not read');
  const news = sheets(addon).filter((b) => b.p.tips && Object.keys(b.p.tips).length).at(-1);
  assert.deepEqual(Object.keys(news.p.tips), ['item:2449']);
});

test('an app that holds another sheet gets every tooltip again', () => {
  const addon = enterWorld(WORLD + String.fromCharCode(10) + TIPS);
  addon.run(10);
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);
  addon.run(4);
  appHolds(addon, 'deadbeef', 99);
  addon.run(4);
  assert.equal(Object.keys(sheets(addon).at(-1).p.tips).length, 4);
});

// The game's own list of statistics and the functions that write each line, as Forever has them (read in the game, 18 November 2026).
const PAPERDOLL = `
  local function Line(label, text, number) return { updateFunc = function(row, unit) row.Label:SetText(label .. ":"); row.Value:SetText(text); row.numericValue = number; row:Show() end } end
  PAPERDOLL_STATINFO = {
    HEALTH = Line("Health", "1,099", 1099),
    STAMINA = { updateFunc = function(row) row.Label:SetText("Stamina:"); row.Value:SetText("|cff19ff19" .. GAME.stamina .. "|r"); row.numericValue = GAME.stamina; wipe(row.lines); row.Bar:SetValue(3) end },
    OFFHAND_DAMAGE = { updateFunc = function(row) row:Hide() end },
    EXPERTISE = Line("Expertise", "0.0%", "0.0%"),
    HASTE = Line("Haste", "15.0%", "15.0%"),
    BLOCK = Line("Block", "12%", 12),
    BROKEN = { updateFunc = function() error("no") end },
  }
  PAPERDOLL_STATCATEGORIES = {
    { categoryName = "General", unit = "player", stats = { { stat = "HEALTH" }, { stat = "STAMINA" }, { stat = "BROKEN" } } },
    { categoryName = "Weapons", unit = "player", stats = { { stat = "OFFHAND_DAMAGE", hideAt = 0 } } },
    { categoryName = "Modifiers", unit = "player", stats = { { stat = "EXPERTISE", hideAt = 0 }, { stat = "HASTE", hideAt = 0 }, { stat = "BLOCK", hideAt = 0, showFunc = function() return false end } } },
    { categoryName = "General", unit = "pet", stats = { { stat = "HEALTH" } } },
  }
  function wipe(t) for k in pairs(t) do t[k] = nil end end
  function UnitResistance(unit, school) return 0, school == 2 and 7 or 0, 0, 0 end
  GAME.stamina = 60`;

test('the statistics are the game\'s own lines, in its order, without those it hides; changing them sends them again', () => {
  const addon = enterWorld(WORLD + PAPERDOLL);
  addon.run(10);
  const [sent] = sheets(addon);
  assert.deepEqual(sent.p.stats, [
    ['General', [['Health', '1,099'], ['Stamina', '60', '19ff19']]], // the colour of a value raised; the line that fails is left out
    ['Modifiers', [['Haste', '15.0%']]], // Expertise is at the value it hides at, Block's own check says no, the off hand writes nothing
    ['Resistances', [['Arcane', '0'], ['Fire', '7'], ['Frost', '0'], ['Nature', '0'], ['Shadow', '0']]],
  ]);
  appHolds(addon, sent.code, sent.rev);
  addon.run(5);
  addon.lua('GAME.stamina = 64');
  addon.fire('PLAYER_EQUIPMENT_CHANGED');
  addon.run(5);
  const news = sheets(addon).at(-1);
  assert.deepEqual(news.p.stats[0], ['General', [['Health', '1,099'], ['Stamina', '64', '19ff19']]]);
});

test("the flight points a flight master's map shows known go out, read at once, kept from one continent to the next and across a /reload", () => {
  const addon = enterWorld();
  addon.run(10);
  // Stormwind: itself, Ironforge reachable, Sentinel Hill not learned, Southshore learned but out of reach (as DISTANT).
  addon.lua('GAME.taxi = { map = 1415, nodes = { { 2, 3, "CURRENT" }, { 6, 7, "REACHABLE" }, { 4, 5, "DISTANT" }, { 14, 9, "DISTANT" } } }');
  addon.fire('TAXIMAP_OPENED');
  // A flight picked at once: the map is gone before the sheet reads.
  addon.lua('GAME.taxi = nil');
  addon.fire('TAXIMAP_CLOSED');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p.flights, [2, 6]);

  // Kalimdor, a point learned while the map is open.
  addon.lua('GAME.taxi = { map = 1414, nodes = { { 26, 1, "CURRENT" }, { 27, 2, "DISTANT" } } }');
  addon.fire('TAXIMAP_OPENED');
  addon.lua('GAME.taxi.nodes[2][3] = "REACHABLE"');
  addon.fire('TAXI_NODE_STATUS_CHANGED');
  addon.fire('TAXIMAP_CLOSED');
  addon.lua('GAME.taxi = nil');
  addon.run(4);
  const sent = sheets(addon).at(-1);
  assert.deepEqual(sent.p.flights, [2, 6, 26, 27]);

  // A status change away from a flight master tells nothing.
  addon.lua('GAME.taxi = { map = 1415, nodes = { { 4, 5, "REACHABLE" } } }');
  addon.fire('TAXI_NODE_STATUS_CHANGED');
  addon.lua('GAME.taxi = nil');
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua(`local ns = ...; ns.receivers.sheet({ ["${KEY}"] = { code = "${sent.code}", rev = 0 } })`);
  addon.run(10);
  assert.deepEqual(sheets(addon).at(-1).p.flights, [2, 6, 26, 27]);
});

test("the character's auctions go out as the game lists them at the auction house, each house kept beside the others", () => {
  const addon = enterWorld(`${WORLD}; GAME.region, GAME.faction = "EU", "Alliance"`);
  addon.lua(`C_AuctionHouse = { GetOwnedAuctions = function() return GAME.owned end, QueryOwnedAuctions = function() GAME.asked = (GAME.asked or 0) + 1 end }
    GAME.owned = {
      { auctionID = 418647041, itemKey = { itemID = 19933, itemLevel = 1 }, quantity = 2, status = 0, timeLeftSeconds = 1062, buyoutAmount = 2293 },
      { auctionID = 5, itemKey = { itemID = 6567 }, quantity = 1, status = 0, timeLeftSeconds = 40000, buyoutAmount = 5000, itemLink = "|cff1eff00|Hitem:6567:::::::::::1:1:12718:1:28:5242|h[Axe]|h|r" },
      { auctionID = 6, itemKey = { itemID = 7910 }, quantity = 1, status = 1, timeLeftSeconds = 0, buyoutAmount = 6098 }, -- sold: waits in the mail
    }`);
  addon.run(10);
  assert.equal(sheets(addon).at(-1).p.auctions, undefined, 'read before the auction house was open');
  addon.fire('AUCTION_HOUSE_SHOW');
  addon.fire('OWNED_AUCTIONS_UPDATED');
  addon.run(4);
  const sent = sheets(addon).at(-1);
  assert.deepEqual(Object.keys(sent.p.auctions), ['A']);
  const read = sent.p.auctions.A;
  assert.equal(typeof read.at, 'number');
  assert.deepEqual(read.h, { region: 'EU', side: 'A' });
  assert.deepEqual(read.a, [[418647041, 19933, 2, 2293, 1062], [5, 6567, 1, 5000, 40000, 'item:6567:::::::::::1:1:12718:1:28:5242']]);
  addon.run(5);
  assert.equal(addon.lua('return GAME.asked'), undefined, 'asked for when the game had told them');
  addon.fire('AUCTION_HOUSE_SHOW'); // and nothing told this time: asked once, 3 seconds after
  addon.run(2);
  assert.equal(addon.lua('return GAME.asked'), undefined);
  addon.run(2);
  assert.equal(addon.lua('return GAME.asked'), 1);

  // At Booty Bay, with none left: the neutral house beside the Alliance's.
  addon.lua('GAME.sub, GAME.areas, GAME.owned = "Booty Bay", { [35] = "Booty Bay" }, {}');
  addon.fire('OWNED_AUCTIONS_UPDATED');
  addon.run(4);
  const both = sheets(addon).at(-1).p.auctions;
  assert.deepEqual(Object.keys(both).sort(), ['A', 'N']);
  assert.deepEqual(both.N.a, []);
  assert.equal(both.N.h.nh, true);
  assert.equal(both.A.a.length, 2);
});

test('the hearthstone: where it is bound and the second of the server it is ready at; the faster flights', () => {
  const addon = enterWorld(`${WORLD}; GAME.bind = "Southshore"`);
  addon.run(10);
  assert.deepEqual(sheets(addon).at(-1).p.travel, { bind: 'Southshore', stone: 0 });

  // Used now: ready in half an hour, on the server's clock. The global cooldown is not the stone's.
  addon.lua('GAME.cooldowns = { [6948] = { 1, 1.5 } }');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p.travel, { bind: 'Southshore', stone: 0 });
  addon.lua('GAME.cooldowns = { [6948] = { GetTime(), 1800 } }; GAME.readyAt = GetServerTime() + 1800');
  addon.run(4);
  const ready = addon.lua('return GAME.readyAt');
  assert.ok(Math.abs(sheets(addon).at(-1).p.travel.stone - ready) <= 1);
  const count = sheets(addon).length;
  addon.run(60);
  const later = sheets(addon).slice(count).map((s) => s.p.travel).filter(Boolean);
  assert.ok(later.every((t) => t.stone === sheets(addon)[count - 1].p.travel.stone), 'the second it is ready at wobbled');

  addon.lua('GAME.known = { [1225490] = true }; GAME.bags[0].items[1] = nil; GAME.bind = "Ironforge"');
  addon.run(4);
  assert.deepEqual(sheets(addon).at(-1).p.travel, { bind: 'Ironforge', fast: true });
});

// Counts what the sheet costs: each JSON written by Sheet.lua (ns.Json) and each sheet given to the strip, which writes
// it whole to compare and to send.
const countWrites = (addon) => addon.lua(`local ns = ...
  local json = ns.Json
  JSONS, BUILT = 0, 0
  ns.Json = function(v) JSONS = JSONS + 1 return json(v) end
  for _, s in ipairs(ns.sections) do if s.name == "sheet" then
    local build = s.build
    s.build = function() local v = build() if v ~= nil then BUILT = BUILT + 1 end return v end
  end end`);
const writes = (addon) => ({ json: Number(addon.lua('return JSONS')), built: Number(addon.lua('return BUILT')) });

test('a character standing still for five minutes, the app holding its sheet: no JSON of it is written', () => {
  const addon = enterWorld(`${WORLD}; GAME.tips = { [6948] = { { "Hearthstone" } } }; GAME.skills = { { 164, 50, 75 } }`);
  countWrites(addon);
  // The app tells back each sheet it took, as it does off the strip.
  const take = () => { const s = sheets(addon).at(-1); if (s) appHolds(addon, s.code, s.rev); };
  for (let i = 0; i < 10; i++) (addon.run(3), take());
  addon.lua('JSONS, BUILT = 0, 0');
  for (let i = 0; i < 100; i++) (addon.run(3), take());
  assert.deepEqual(writes(addon), { json: 0, built: 0 });
});

test('with no app open the sheet goes out every five minutes, not every half minute, while the way back reads', async () => {
  const app = await import('../../app/src/main/signal.ts');
  const addons = fs.mkdtempSync(path.join(os.tmpdir(), 'twinmap-sheet-'));
  try {
    assert.equal(await app.installChannel(addons), true);
    const addon = loadAddon(DIR, { addons });
    addon.lua(WORLD);
    addon.fire('PLAYER_LOGIN');
    addon.fire('PLAYER_ENTERING_WORLD');
    addon.run(20);
    assert.equal(addon.ns('signal'), 'reading');
    countWrites(addon);
    addon.run(300);
    assert.ok(writes(addon).built <= 1, `given to the strip ${writes(addon).built} times`);
    assert.equal(writes(addon).json, 0);
    // The app opens: it asks for everything, and has it at once. Its word says it holds nothing yet (a block was
    // missed): from then on the sheet goes again every half minute, until it holds it.
    const count = sheets(addon).length;
    addon.lua('local ns = ...; ns.receivers.sync("opened"); ns.receivers.sheet({})');
    addon.run(4);
    assert.equal(sheets(addon).length, count + 1);
    addon.run(30);
    assert.equal(sheets(addon).length, count + 2);
  } finally {
    fs.rmSync(addons, { recursive: true, force: true });
  }
});

test('the tooltips of items no longer carried leave the saved sheet once the app holds them; spells and what is carried stay', () => {
  const addon = enterWorld(`${WORLD}; GAME.tips = { [6948] = { { "Hearthstone" } }, [159] = { { "Refreshing Spring Water" } } }
    GAME.spells = { { 709 } }; GAME.spellTips = { [709] = { { "Drain Life" } } }`);
  addon.run(10);
  addon.lua('GAME.bags[0].items[3] = nil'); // the water drunk
  addon.run(4);
  const last = sheets(addon).at(-1);
  appHolds(addon, last.code, last.rev);
  addon.run(4);
  const kept = addon.lua('local out = {} for key in pairs(TwinmapForeverSheet.tips) do out[#out + 1] = key end table.sort(out) return table.concat(out, " ")');
  assert.equal(kept, 'item:6948 spell:709');
});

test('the explored pieces of each zone go out with the sheet; one explored later comes at once, and a login that tells them late is waited for', () => {
  const addon = enterWorld(`${WORLD}; GAME.explored = { [1429] = { { 458, 208 }, { 12, 300, true }, { 100, 40 } }, [1436] = { { 7, 9 } } }`);
  addon.run(10);
  assert.deepEqual(sheets(addon).at(-1).p.explored, { 1429: ['100:40', '458:208'], 1436: ['7:9'] }, 'a piece shown only under the mouse went out, or a zone with nothing explored');
  const first = sheets(addon).at(-1);
  appHolds(addon, first.code, first.rev);

  addon.lua('table.insert(GAME.explored[1436], { 300, 1 })');
  addon.fire('MAP_EXPLORATION_UPDATED');
  addon.run(3);
  const later = sheets(addon).at(-1);
  assert.deepEqual(later.p, { explored: { 1429: ['100:40', '458:208'], 1436: ['300:1', '7:9'] } });

  // At login the game tells nothing yet: the pieces come with a read a little later, with no word from the game.
  const late = enterWorld();
  late.run(10);
  assert.equal(sheets(late).at(-1).p.explored, undefined);
  late.lua('GAME.explored = { [1411] = { { 5, 5 } } }');
  late.run(31);
  assert.deepEqual(sheets(late).at(-1).p.explored, { 1411: ['5:5'] });
});

test('the library books handed in go out by their quests: at once when one is handed in, never taken back, nothing while there is none', () => {
  const addon = enterWorld(`${WORLD}; DONE = {}; C_QuestLog = { IsQuestFlaggedCompleted = function(id) return DONE[id] == true end }`);
  addon.run(10);
  const first = sheets(addon).at(-1);
  assert.equal(first.p.library, undefined);
  appHolds(addon, first.code, first.rev);
  addon.lua('DONE[79091], DONE[1] = true, true'); // a book, and a quest that is no book
  addon.fire('QUEST_TURNED_IN');
  addon.run(4);
  const one = sheets(addon).at(-1);
  assert.deepEqual(one.p, { library: [79091] });
  appHolds(addon, one.code, one.rev);
  // The next login tells the quests late: what was handed in stays, and another one is added to it.
  addon.lua('DONE = { [84402] = true }');
  addon.run(61);
  assert.deepEqual(sheets(addon).at(-1).p, { library: [79091, 84402] });
});
