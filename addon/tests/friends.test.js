const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
// The friends of the game (GAME.friends) and of Battle.net (GAME.bnet), as the game's documentation has them.
const WORLD = `
  BNET_CLIENT_WOW, WOW_PROJECT_ID = "WoW", 20
  LOCALIZED_CLASS_NAMES_MALE, LOCALIZED_CLASS_NAMES_FEMALE = { HUNTER = "Jäger", MAGE = "Magier" }, { HUNTER = "Jägerin", MAGE = "Magierin" }
  GAME.friends, GAME.bnet, ASKED = {}, {}, 0
  C_FriendList = {
    ShowFriends = function() ASKED = ASKED + 1 end,
    GetNumFriends = function() return #GAME.friends end,
    GetNumOnlineFriends = function() local n = 0 for _, f in ipairs(GAME.friends) do if f.connected then n = n + 1 end end return n end,
    GetFriendInfoByIndex = function(i) return GAME.friends[i] end }
  function BNGetNumFriends() return #GAME.bnet, 0 end
  C_BattleNet = { GetFriendAccountInfo = function(i) READ = (READ or 0) + 1 return GAME.bnet[i] end }
  function BNET(name, more) local g = { isOnline = true, clientProgram = "WoW", wowProjectID = 20, characterName = name, classFilename = "MAGE", characterLevel = 30, areaName = "Duskwood" }
    for k, v in pairs(more or {}) do g[k] = v end return { accountName = "Realname Hidden", battleTag = "Secret#1234", note = "Hiddennote", isAFK = false, isDND = false, gameAccountInfo = g } end`;

function enter(more = '') {
  const addon = loadAddon(DIR);
  addon.lua(WORLD + '\n' + more);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
const want = (addon, on = true) => addon.lua(`local ns = ...; ns.receivers.friends(${on})`);
const blocks = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'friends');
// The section as last told, whole, or undefined when it never was.
const friends = (addon) => {
  const all = blocks(addon), last = all.at(-1);
  if (!last) return undefined;
  const parts = Array.from({ length: last.total }, (_, i) => all.find((b) => b.version === last.version && b.part === i + 1)?.text);
  return parts.includes(undefined) ? null : JSON.parse(parts.join('')).list;
};

test('nothing is read nor sent until the app has the panel, and nothing more once it has not', () => {
  const addon = enter('GAME.bnet = { BNET("Maelis Dawnbrook") }');
  addon.run(12);
  assert.equal(friends(addon), undefined);
  assert.equal(addon.lua('return tostring(READ) .. ASKED'), 'nil0');
  want(addon);
  addon.run(4);
  assert.equal(friends(addon).length, 1);
  want(addon, false);
  const n = blocks(addon).length;
  addon.run(40);
  assert.equal(blocks(addon).length, n);
});

test('who plays Forever, of the game and of Battle.net, each once; never who they are, nor who is elsewhere', () => {
  const addon = enter(`
    GAME.bnet = { BNET("Maelis Dawnbrook", { isGameAFK = true }), BNET("Other Game", { clientProgram = "Pro" }), BNET("Retail Player", { wowProjectID = 1 }), BNET("Gone Away", { isOnline = false }), BNET("Orrin-Stagg", { classFilename = "HUNTER" }) }
    GAME.friends = { { connected = true, name = "Orrin Stagg", className = "Jägerin", level = 31, area = "Redridge Mountains", dnd = true, notes = "Hiddennote" }, { connected = false, name = "Off Line", level = 3 } }`);
  want(addon);
  addon.run(12);
  assert.deepEqual(friends(addon), [{ n: 'Maelis Dawnbrook', c: 'MAGE', v: 30, z: 'Duskwood', s: 'A' }, { n: 'Orrin Stagg', c: 'HUNTER', v: 31, z: 'Redridge Mountains', s: 'B' }]);
  assert.doesNotMatch(blocks(addon).map((b) => b.text).join(''), /Realname|Secret#|Hiddennote|Other|Retail|Gone|Off/);
});

test('one who comes and one who goes change it at the game\'s word; the lists are not read again without one', () => {
  const addon = enter();
  want(addon);
  addon.run(12);
  assert.deepEqual(friends(addon), []);
  addon.lua('GAME.bnet = { BNET("Maelis Dawnbrook") }');
  addon.fire('BN_FRIEND_INFO_CHANGED');
  addon.run(3);
  assert.equal(friends(addon).length, 1);
  addon.lua('READ = 0');
  addon.run(20);
  assert.ok(Number(addon.lua('return READ')) <= 1, 'not at every look');
  // In a fight it waits.
  addon.lua('GAME.combat = true; GAME.bnet = {}');
  addon.fire('BN_FRIEND_INFO_CHANGED');
  addon.run(5);
  assert.equal(friends(addon).length, 1);
  addon.lua('GAME.combat = false');
  addon.run(4);
  assert.deepEqual(friends(addon), []);
});

test('two hundred online arrive whole, and the place of the character is not late for them', () => {
  const places = (on) => {
    const addon = enter('for i = 1, 200 do GAME.bnet[i] = BNET("Friend" .. i .. " Longername") end');
    addon.run(12);
    if (on) want(addon);
    const n = addon.plain().length;
    for (let i = 0; i < 40; i++) (addon.lua(`GAME.x = ${0.3 + i * 0.001}`), addon.run(0.25));
    return { addon, pos: addon.plain().slice(n).map(decodeStrip).filter((b) => b.section === 'pos').length };
  };
  const { addon, pos } = places(true);
  assert.equal(friends(addon)?.length, 200);
  assert.ok(pos >= places(false).pos * 0.9, `${pos} places`);
});

test('a game with none of these calls stops nothing', () => {
  const addon = enter('C_FriendList, C_BattleNet, BNGetNumFriends, LOCALIZED_CLASS_NAMES_MALE = nil, nil, nil, nil');
  want(addon);
  addon.run(12);
  assert.deepEqual(friends(addon), []);
});
