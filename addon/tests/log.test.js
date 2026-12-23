// The log of the participation programme: kept only after a yes from the app, numbers only, a
// session at a time in the saved settings, let go at a no. The app's own reader takes the sessions
// out of the file as the game writes it, and the server's own rule says they are sessions.
const { test, before } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const DUNGEON = 'GAME.instance = { name = "The Hall of Thanes", kind = "party", id = 3065 }; GAME.map, GAME.x, GAME.y = nil, nil, nil';
const IRONFORGE = 'GAME.instance = nil; GAME.map, GAME.x, GAME.y = 1455, 0.30123456, 0.62';

let sessionsIn, logFor;
before(async () => {
  ({ sessionsIn } = await import('../../app/src/main/gamelog.ts'));
  ({ logFor } = await import('../../server/src/index.ts'));
});

// A character in the world; said: the last word of the app on the log, as the inbox keeps it.
function world(said) {
  const addon = loadAddon(DIR);
  addon.lua(IRONFORGE);
  addon.fire('PLAYER_LOGIN');
  if (said !== undefined) addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { log = ${said} } }`);
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
const enter = (addon) => {
  addon.run(2);
  addon.lua(DUNGEON);
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(2);
};
const leave = (addon) => (addon.lua(IRONFORGE), addon.fire('PLAYER_ENTERING_WORLD'));
// The game saves: what the file holds of the log, and the sessions the app reads in it.
const logout = (addon) => {
  addon.fire('PLAYER_LOGOUT');
  const file = addon.saved();
  return { file, sessions: sessionsIn(file).map((s) => JSON.parse(s.text)), texts: sessionsIn(file).map((s) => s.text) };
};

test('with no yes ever heard, and after a no, nothing of the log is in the saved settings', () => {
  for (const said of [undefined, 'false']) {
    const addon = world(said);
    enter(addon);
    const { file } = logout(addon);
    assert.doesNotMatch(file, /\["log"\] = \{|door/, String(said));
  }
});

test('after a yes the door of a dungeon is written down, with the app closed, as numbers the server takes', () => {
  const addon = world('true');
  enter(addon);
  const { sessions, texts, file } = logout(addon);
  assert.equal(sessions.length, 1);
  const [{ id, v, e, log }] = sessions;
  assert.equal(log, 1);
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.equal(v, addon.meta.Version);
  assert.deepEqual(e, [['door', 0, 3065, 1455, 0.3012, 0.62]]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
  assert.doesNotMatch(file, /Catubbio|Sucameli/);
});

test('where the game tells the place in yards of the world, the door has it too', () => {
  const addon = world('true');
  addon.lua('GAME.north, GAME.west = -4921.5, -953.25');
  enter(addon);
  assert.deepEqual(logout(addon).sessions[0].e, [['door', 0, 3065, 1455, 0.3012, 0.62, 0, -4921.5, -953.25]]);
});

test('each run of the interface is a session of its own, and a run with nothing to say leaves none', () => {
  const addon = world('true');
  enter(addon);
  const first = logout(addon).sessions;
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD'); // inside, after the /reload: no door
  addon.run(3);
  assert.deepEqual(logout(addon).sessions, first);
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  leave(addon);
  enter(addon);
  const both = logout(addon).sessions;
  assert.equal(both.length, 2);
  assert.deepEqual(both[0], first[0]);
  assert.notEqual(both[1].id, first[0].id);
});

test('a no lets go of what was held and of what was saved', () => {
  const addon = world('true');
  enter(addon);
  logout(addon);
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  leave(addon);
  enter(addon);
  addon.lua('local ns = ...; ns.db.inbox.parts.log = nil; ns.receivers.log(nil)');
  const { file, sessions } = logout(addon);
  assert.equal(sessions.length, 0);
  assert.doesNotMatch(file, /\["log"\] = \{|door/);
});

test('anything that is not a number keeps an entry out', () => {
  const addon = world('true');
  addon.lua('local ns = ...; ns.Log("npc", 1, "Someone"); ns.Log("npc", 1, {}); ns.Log("npc", 0/0); ns.Log("npc", 1e12); ns.Log("npc", 7, -2.5, 1/3)');
  assert.deepEqual(logout(addon).sessions[0].e, [['npc', 0, 7, -2.5, 0.3333]]);
});

test('the oldest sessions go past ten, and past 200,000 bytes', () => {
  const addon = world('true');
  for (let i = 0; i < 12; i++) {
    addon.lua(`(...).Log("n", ${i})`);
    addon.fire('PLAYER_LOGOUT');
    addon.reload();
    addon.fire('PLAYER_LOGIN');
  }
  assert.deepEqual(logout(addon).sessions.map((s) => s.e[0][2]), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  // Sessions of 84,000 bytes: two fit, the third pushes the first out. One session alone stops short of the whole room.
  for (let i = 0; i < 3; i++) {
    addon.lua('local ns = ...; for i = 1, 4000 do ns.Log("n", 123456.7891) end');
    addon.fire('PLAYER_LOGOUT');
    addon.reload();
    addon.fire('PLAYER_LOGIN');
  }
  const { texts } = logout(addon);
  assert.equal(texts.length, 2);
  addon.lua('local ns = ...; for i = 1, 20000 do ns.Log("n", 123456.7891) end');
  const all = logout(addon).texts;
  assert.equal(all.length, 1);
  assert.ok(all[0].length <= 200000 && all[0].length > 190000, String(all[0].length));
});

// A gnome mage at Juli Stormkettle in Ironforge, honored with Gnomeregan: two lines, one learned.
const MAGE_TRAINER = `GAME.surname, GAME.level, GAME.race, GAME.class = "Sucameli", 12, "Gnome", "MAGE"
  GAME.trainer = { npc = 5145, standing = 6, lines = {
    { "Frost", "header" },
    { "Frostbolt", "available", 205, 90, 8, nil, "available" },
    { "Frost Nova", "used", 122, 9, 10, nil, "used" },
  } }`;
const atTrainer = (addon) => {
  addon.lua(MAGE_TRAINER);
  addon.run(4);
  addon.fire('TRAINER_SHOW');
  addon.run(4);
};

test('after a yes a trainer seen is written down once a session, every line of it, with the class and the standing', () => {
  const addon = world('true');
  atTrainer(addon);
  addon.fire('TRAINER_CLOSED');
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  const { sessions, texts, file } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'trainer').map((e) => e.slice(2)), [[5145, 8, 6, 122, 9, 10, 0], [5145, 8, 6, 205, 90, 8, 0]]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
  assert.doesNotMatch(file.replace(/\["TwinmapForeverSheet"\][\s\S]*$/, ''), /Juli|Frostbolt/);
  // A profession trainer: class 0.
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua('GAME.trainer = { npc = 5174, trade = true, lines = { { "Expert Engineer", "available", 4038, 4500, 20, 125, "available" } } }');
  addon.run(4);
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  assert.deepEqual(logout(addon).sessions[1].e.filter((e) => e[0] === 'trainer').map((e) => e.slice(2)), [[5174, 0, 4, 4038, 4500, 20, 125]]);
});

test('the window of Beast Training is no trainer: the NPC talked to last is not written down as one', () => {
  const addon = world('true');
  // Gryan Stoutmantle talked to, then the hunter's own spell opens the pet skills in a trainer's window.
  addon.lua(`GAME.surname, GAME.class = "Sucameli", "HUNTER"
    GAME.trainer = { npc = 234, standing = 5, lines = { { "Growl", "available", 2649, 0, 1, nil, "available" }, { "Great Stamina", "available", 4187, 5, 1, nil, "available" } } }`);
  addon.run(4);
  addon.lua('T_fire("UNIT_SPELLCAST_SENT", "player", "", "Cast-3-5250-0-11-5149-0000ABCDEF", 5149)'); // the spell's number, as the game gives it
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  addon.fire('TRAINER_CLOSED');
  // A trainer met later is read as before.
  addon.run(10);
  addon.lua(MAGE_TRAINER);
  addon.fire('TRAINER_SHOW');
  addon.run(4);
  const e = logout(addon).sessions[0].e;
  assert.deepEqual([...new Set(e.filter((x) => x[0] === 'trainer').map((x) => x[2]))], [5145]);
  assert.deepEqual(e.filter((x) => x[0] === 'opens').map((x) => x[2]), [5145]);
});

test('with no yes, a trainer seen leaves nothing of the log', () => {
  const addon = world(undefined);
  atTrainer(addon);
  assert.doesNotMatch(logout(addon).file, /\["log"\] = \{|trainer\\"/);
});

// In Ironforge: Innkeeper Firebrew targeted, then a player, a pet and a creature under the mouse; a chest looted.
const FIREBREW = 'Creature-0-5250-0-11-5111-0000ABCDEF';
test('after a yes a creature targeted or under the mouse and an object looted are written down once a session, where the character is', () => {
  const addon = world('true');
  addon.lua(`GAME.target = "${FIREBREW}"`);
  addon.fire('PLAYER_TARGET_CHANGED');
  addon.fire('PLAYER_TARGET_CHANGED');
  for (const guid of ['Player-5250-0ABCDEF1', 'Pet-0-5250-0-11-416-0100ABCDEF', 'Vehicle-0-5250-0-11-28781-0000ABCDEF', FIREBREW]) {
    addon.lua(`GAME.mouseover = "${guid}"`);
    addon.fire('UPDATE_MOUSEOVER_UNIT');
  }
  addon.lua('GAME.loot = { "GameObject-0-5250-0-11-2843-0000ABCDEF", "Creature-0-5250-0-11-1-0000ABCDEF" }');
  addon.fire('LOOT_OPENED');
  addon.lua(DUNGEON);
  addon.lua(`GAME.target = "Creature-0-5250-0-11-3586-0000ABCDEF"`);
  addon.fire('PLAYER_TARGET_CHANGED');
  const { sessions, texts } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'npc' || e[0] === 'object').map((e) => e.slice(0, 1).concat(e.slice(2))), [
    ['npc', 5111, 1455, 0.3012, 0.62],
    ['npc', 28781, 1455, 0.3012, 0.62],
    ['object', 2843, 1455, 0.3012, 0.62],
  ]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
});

test('every catch of fishing is written down with its item, the object it came from and the place', () => {
  const addon = world('true');
  const link = (item, name) => `|cffffffff|Hitem:${item}::::::::20:::::::|h[${name}]|h|r`;
  // At a school of Oily Blackmouth, twice; then in open water, the bobber the source; then a chest looted, not fishing.
  addon.lua(`GAME.fishing = true; GAME.loot = { "GameObject-0-5250-0-11-180750-0000ABCDEF" }; GAME.lootItems = { "${link(6358, 'Oily Blackmouth')}" }`);
  addon.fire('LOOT_OPENED');
  addon.fire('LOOT_OPENED');
  addon.lua(`GAME.loot = { "GameObject-0-5250-0-11-35591-0000ABCDEF", false }; GAME.lootItems = { "${link(6291, 'Raw Brilliant Smallfish')}", "${link(6291, 'Raw Brilliant Smallfish')}" }`);
  addon.fire('LOOT_OPENED');
  addon.lua(`GAME.fishing = false; GAME.loot = { "GameObject-0-5250-0-11-2843-0000ABCDEF" }; GAME.lootItems = { "${link(2589, 'Linen Cloth')}" }`);
  addon.fire('LOOT_OPENED');
  // Inside a dungeon: nothing.
  addon.lua(`GAME.fishing = true; GAME.loot = { false }; GAME.lootItems = { "${link(6358, 'Oily Blackmouth')}" }`);
  addon.lua(DUNGEON);
  addon.fire('LOOT_OPENED');
  const { sessions, texts } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'fish').map((e) => e.slice(2)), [
    [6358, 180750, 1455, 0.3012, 0.62],
    [6358, 180750, 1455, 0.3012, 0.62],
    [6291, 35591, 1455, 0.3012, 0.62],
    [6291, 0, 1455, 0.3012, 0.62],
  ]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
});

test('a catch told in yards says which way the character faces and the pool the mouse was on', () => {
  const addon = loadAddon(DIR, { before: `Enum = Enum or {}; Enum.TooltipDataType = { Object = 4 }
    TooltipDataProcessor = { AddTooltipPostCall = function(_, fn) TIP = function(name) fn(nil, { lines = { { leftText = name } } }) end end }` });
  addon.lua(IRONFORGE);
  addon.fire('PLAYER_LOGIN');
  addon.lua('TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { log = true } }; GAME.north, GAME.west, GAME.facing = -8881.4, 747.3, 5.5193');
  addon.fire('PLAYER_ENTERING_WORLD');
  const fish = (before) => {
    addon.lua(`${before}; GAME.fishing = true; GAME.loot = { "GameObject-0-5250-0-11-35591-0000ABCDEF" }; GAME.lootItems = { "|cffffffff|Hitem:6358::::::::20:::::::|h[x]|h|r" }`);
    addon.fire('LOOT_OPENED');
  };
  fish(''); // no pool seen
  fish('TIP("Oily Blackmouth School"); TIP("Fishing Bobber")'); // the bobber does not take the pool's place
  fish('GAME.west = 751'); // a few steps along the shore
  fish('GAME.west = 760'); // somewhere else
  fish('TIP("Косяк шалфокуня")'); // another language
  addon.run(46);
  fish(''); // long after
  fish('issecretvalue = function(v) return v == GAME.facing or v == "Sagefish School" end; TIP("Sagefish School")'); // what the game hides
  const { sessions, texts } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'fish').map((e) => [e.length, ...e.slice(8)]), [
    [12, -8881.4, 747.3, 5.5193, 0],
    [12, -8881.4, 747.3, 5.5193, 180682],
    [12, -8881.4, 751, 5.5193, 180682],
    [12, -8881.4, 760, 5.5193, 0],
    [12, -8881.4, 760, 5.5193, 180663],
    [12, -8881.4, 760, 5.5193, 0],
    [12, -8881.4, 760, -1, 0],
  ]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '1.12.0', build: '1.60.1.71139', locale: 'enUS' }), texts[0])));
});

test('an objective of a quest that moves on is written down where it moved, every step', () => {
  const addon = world('true');
  addon.lua(`QUESTS = { [1] = { questID = 26, isHeader = false } }; KILLED = 0
    C_QuestLog = { GetNumQuestLogEntries = function() return 1 end, GetInfo = function(i) return QUESTS[i] end,
      GetQuestObjectives = function() return { { type = "item", numFulfilled = 1, finished = true }, { type = "monster", numFulfilled = KILLED, finished = false } } end }`);
  addon.fire('QUEST_LOG_UPDATE'); // what the log held when the run began moves nothing
  addon.lua('KILLED = 1'); addon.fire('QUEST_LOG_UPDATE');
  addon.lua('GAME.x = 0.31'); addon.fire('QUEST_LOG_UPDATE'); // nothing moved
  addon.lua('KILLED = 2'); addon.fire('QUEST_LOG_UPDATE');
  assert.deepEqual(logout(addon).sessions[0].e.map((e) => e.slice(2)), [[26, 2, 1455, 0.3012, 0.62], [26, 2, 1455, 0.31, 0.62]]);
});

test('with no yes, nothing met is written down', () => {
  const addon = world(undefined);
  addon.lua(`GAME.target = "${FIREBREW}"; GAME.loot = { "GameObject-0-5250-0-11-2843-0000ABCDEF" }`);
  addon.fire('PLAYER_TARGET_CHANGED');
  addon.fire('LOOT_OPENED');
  assert.doesNotMatch(logout(addon).file, /\["log"\] = \{/);
});

test('with the strip paused a trainer seen is still written down', () => {
  const addon = world('true');
  addon.slash('/twinmap pause');
  atTrainer(addon);
  addon.fire('TRAINER_CLOSED');
  const { sessions } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'trainer').map((e) => e.slice(2)), [[5145, 8, 6, 122, 9, 10, 0], [5145, 8, 6, 205, 90, 8, 0]]);
});

test('after a yes an NPC talked to is written down once a session, where the character is; not inside, not with no yes (M15-F24)', () => {
  const addon = world('true');
  for (const event of ['GOSSIP_SHOW', 'MERCHANT_SHOW', 'QUEST_DETAIL']) {
    addon.lua(`GAME.npc = "${FIREBREW}"`);
    addon.fire(event);
  }
  addon.lua('GAME.npc = "Player-5250-0ABCDEF1"');
  addon.fire('GOSSIP_SHOW'); // a player's window is no NPC
  addon.lua(DUNGEON);
  addon.lua('GAME.npc = "Creature-0-5250-0-11-3586-0000ABCDEF"');
  addon.fire('GOSSIP_SHOW');
  const { sessions, texts } = logout(addon);
  assert.deepEqual(sessions[0].e.filter((e) => e[0] === 'talk').map((e) => e.slice(0, 1).concat(e.slice(2))), [['talk', 5111, 1455, 0.3012, 0.62]]);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
  const off = world(undefined);
  off.lua(`GAME.npc = "${FIREBREW}"`);
  off.fire('GOSSIP_SHOW');
  assert.doesNotMatch(logout(off).file, /talk/);
});

// Herald 268048, a creature QuestieDB lacks: a vendor who gives a quest and takes another. A shaman's totem and a companion beside him.
const HERALD = 'Creature-0-5250-0-11-268048-0000ABCDEF', TOTEM = 'Creature-0-5250-0-11-7464-0000ABCDEF', CAT = 'Creature-0-5250-0-11-7380-0000ABCDEF'
const CREATURES = `GAME.creatures = {
  ["${HERALD}"] = { name = "Zul'jin's Herald", level = 32, classification = "elite", reaction = 4, type = "Humanoid", faction = "Horde" },
  ["${TOTEM}"] = { name = "Magma Totem II", level = 26, classification = "normal", reaction = 5, type = "Totem", controlled = true },
  ["${CAT}"] = { name = "Siamese", level = 1, classification = "normal", reaction = 4, type = "Non-combat Pet" },
}`
test('of a creature met, all the game tells: what it is, its name, its windows, what it sells, the quests it gives and takes; none of a creature of a player (M15-F24)', () => {
  const addon = world('true');
  addon.lua(CREATURES);
  for (const guid of [TOTEM, CAT]) {
    addon.lua(`GAME.target = "${guid}"`);
    addon.fire('PLAYER_TARGET_CHANGED');
  }
  addon.lua(`GAME.npc = "${HERALD}"; GAME.gossip = { available = { 9001 }, active = { 9002 } }`);
  addon.fire('GOSSIP_SHOW');
  addon.lua('GAME.merchant = { { 159, 25, 1, -1 }, { 2320, 10, 1, 5 } }');
  addon.fire('MERCHANT_SHOW');
  addon.fire('MERCHANT_SHOW'); // once a session
  addon.lua('GAME.quest = 9001');
  addon.fire('QUEST_DETAIL');
  addon.lua(`GAME.target = "${HERALD}"`);
  addon.fire('PLAYER_TARGET_CHANGED');
  const { sessions, texts } = logout(addon);
  const e = sessions[0].e.map((x) => x.slice(0, 1).concat(x.slice(2)))
  assert.deepEqual(e.filter(([kind]) => kind !== 'talk' && kind !== 'npc'), [
    ['about', 268048, 32, 1, 4, 7, 2],
    ['name', 268048, "Zul'jin's Herald"],
    ['opens', 268048, 1],
    ['gives', 268048, 9001],
    ['takes', 268048, 9002],
    ['opens', 268048, 2],
    ['sells', 268048, 159, 25, 1, -1],
    ['sells', 268048, 2320, 10, 1, 5],
    ['opens', 268048, 3],
  ]);
  assert.deepEqual(e.filter(([kind]) => kind === 'talk' || kind === 'npc').map(([kind, id]) => `${kind} ${id}`), ['talk 268048', 'npc 268048']);
  assert.doesNotMatch(texts[0], /7464|7380|Totem|Siamese/);
  assert.ok(!('error' in logFor(new URLSearchParams({ app: '0.14.0', build: '1.60.1.70938', locale: 'enUS' }), texts[0])));
});

test('a name with a quote, a backslash or past 64 bytes is not written, and nothing else of it breaks', () => {
  const addon = world('true');
  addon.lua(`local ns = ...; ns.LogName(1, 'Say "hi"'); ns.LogName(2, "a\\\\b"); ns.LogName(3, ("x"):rep(65)); ns.LogName(4, {}); ns.LogName(5, "Gug Fatcandle")`);
  assert.deepEqual(logout(addon).sessions[0].e.map((x) => x.slice(2)), [[5, 'Gug Fatcandle']]);
});
