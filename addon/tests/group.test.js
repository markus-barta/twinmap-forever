const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const MAGE = 'GAME.party = { party1 = { name = "Staliot", second = "Falsaperla", class = "MAGE", map = 1434, x = 0.4847, y = 0.0957 } }';

function enterWorld(before) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
// The companions sent so far, oldest first.
const groups = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'group').map((b) => JSON.parse(b.text).list);
const sent = (addon) => (addon.lua('return table.concat(SENT, ";")') || '').split(';').filter(Boolean);

test('alone, nothing of the group is sent, to the app or to anyone', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.deepEqual(groups(addon), []);
  assert.deepEqual(sent(addon), []);
});

test('a companion is sent with name, class and the place the game gives, on the map they are on', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  assert.deepEqual(groups(addon), [[{ n: 'Staliot Falsaperla', c: 'MAGE', m: 1434, x: 48.47, y: 9.57 }]]);
});

test('a companion inside a dungeon is sent without a place, and with the role the group gave', () => {
  const addon = enterWorld('GAME.party = { party1 = { name = "Staliot", second = "Falsaperla", class = "MAGE", role = "DAMAGER" }, party2 = { name = "Bruna", class = "PRIEST", role = "HEALER" }, party3 = { name = "Carlo", class = "WARRIOR", role = "TANK" } }');
  addon.run(10);
  assert.deepEqual(groups(addon), [[{ n: 'Bruna', c: 'PRIEST', r: 'H' }, { n: 'Carlo', c: 'WARRIOR', r: 'T' }, { n: 'Staliot Falsaperla', c: 'MAGE', r: 'D' }]]);
});

test('the character tells the group its own place, when it changes and no more often than every 3 seconds', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  assert.equal(addon.lua('return PREFIX_KNOWN'), 'TwinmapF');
  assert.deepEqual(sent(addon), ['TwinmapF|1 1429 42.34 65.71|PARTY']);
  addon.lua('GAME.x = 0.43');
  addon.run(1);
  addon.lua('GAME.x = 0.44');
  addon.run(4);
  assert.deepEqual(sent(addon).slice(1), ['TwinmapF|1 1429 43.00 65.71|PARTY', 'TwinmapF|1 1429 44.00 65.71|PARTY']);
});

test('a place told by the companion\'s Twinmap is believed while fresh, then the game\'s again', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  addon.fire('CHAT_MSG_ADDON', 'TwinmapF', '1 1434 50.00 12.50', 'PARTY', 'Staliot Falsaperla');
  addon.run(1);
  assert.deepEqual(groups(addon).at(-1), [{ n: 'Staliot Falsaperla', c: 'MAGE', m: 1434, x: 50, y: 12.5 }]);
  addon.run(10);
  assert.deepEqual(groups(addon).at(-1), [{ n: 'Staliot Falsaperla', c: 'MAGE', m: 1434, x: 48.47, y: 9.57 }]);
});

test('a message of another addon, or one that is not a place, changes nothing', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  addon.fire('CHAT_MSG_ADDON', 'Other', '1 1434 50.00 12.50', 'PARTY', 'Staliot Falsaperla');
  addon.fire('CHAT_MSG_ADDON', 'TwinmapF', '1 1434 500 12', 'PARTY', 'Staliot Falsaperla');
  addon.fire('CHAT_MSG_ADDON', 'TwinmapF', 'hello', 'PARTY', 'Staliot Falsaperla');
  addon.run(2);
  assert.equal(groups(addon).length, 1);
});

test('leaving the group, the app is told once that no one is left', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  addon.lua('GAME.party = nil');
  addon.run(5);
  assert.deepEqual(groups(addon).at(-1), []);
  assert.equal(groups(addon).length, 2);
});

// Inside The Stockade, with a companion the game tells no place of.
const INSIDE = 'GAME.map = nil; GAME.instance = { name = "The Stockade", kind = "party", id = 34 }; GAME.party = { party1 = { name = "Staliot", second = "Falsaperla", class = "MAGE" } }';
const here = (addon, value) => addon.lua(`local ns = ...; ns.receivers.here(${value})`);

test('inside a dungeon the place the app found goes to the group, when it changes, and again while standing still', () => {
  const addon = enterWorld(INSIDE);
  addon.run(10);
  assert.deepEqual(sent(addon), []); // the app has told nothing yet
  here(addon, '{ i = 34, x = 120, y = -45, l = 1 }');
  addon.run(2);
  assert.deepEqual(sent(addon), ['TwinmapF|2 34 120.0 -45.0 1|PARTY']);
  here(addon, '{ i = 34, x = 121, y = -45, l = 1 }');
  addon.run(2);
  assert.deepEqual(sent(addon).slice(1), ['TwinmapF|2 34 121.0 -45.0 1|PARTY']);
  addon.run(6);
  assert.deepEqual(sent(addon).slice(2), ['TwinmapF|2 34 121.0 -45.0 1|PARTY']);
});

test('a place of another instance, or one the app took back, is not told', () => {
  const addon = enterWorld(INSIDE);
  here(addon, '{ i = 36, x = 120, y = -45, l = 0 }');
  addon.run(10);
  here(addon, '{ i = 34, x = 120, y = -45, l = 0 }');
  here(addon, 'nil');
  addon.run(10);
  assert.deepEqual(sent(addon), []);
});

test('a companion inside is sent where their Twinmap says, while that is fresh', () => {
  const addon = enterWorld(INSIDE);
  addon.run(10);
  addon.fire('CHAT_MSG_ADDON', 'TwinmapF', '2 34 120.0 -45.5 1', 'PARTY', 'Staliot Falsaperla');
  addon.run(1);
  assert.deepEqual(groups(addon).at(-1), [{ n: 'Staliot Falsaperla', c: 'MAGE', i: 34, wx: 120, wy: -45.5, l: 1 }]);
  addon.run(10);
  assert.deepEqual(groups(addon).at(-1), [{ n: 'Staliot Falsaperla', c: 'MAGE' }]);
});

test('with the strip paused the group still hears where the character is', () => {
  const addon = enterWorld(MAGE);
  addon.run(10);
  addon.slash('/twinmap pause');
  addon.run(1);
  const drawn = addon.plain().length;
  addon.lua('GAME.x = 0.45');
  addon.run(4);
  assert.deepEqual(sent(addon).slice(1), ['TwinmapF|1 1429 45.00 65.71|PARTY']);
  assert.equal(addon.plain().length, drawn, 'the strip drew while paused');
});

// The section of what changes seldom, as last sent.
const mates = (addon) => {
  const last = addon.plain().map(decodeStrip).filter((b) => b.section === 'mates').at(-1);
  return last && JSON.parse(last.text);
};

test('level and state of a companion go apart, in a fight too, and a companion that feigns death is alive', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.equal(mates(addon), undefined, 'alone, nothing');
  addon.lua('GAME.party = { party1 = { name = "Anna", class = "MAGE", level = 27 }, party2 = { name = "Bruno", class = "HUNTER", level = 28, dead = true, feign = true } }');
  addon.run(3);
  assert.deepEqual(mates(addon), { Anna: { v: 27 }, Bruno: { v: 28 } });
  addon.lua('GAME.combat = true; GAME.party.party1.dead = true; GAME.party.party2.offline = true');
  addon.run(3);
  assert.deepEqual(mates(addon), { Anna: { v: 27, s: 'D' }, Bruno: { v: 28, s: 'O' } });
  addon.lua('GAME.party.party1.ghost = true');
  addon.run(3);
  assert.equal(mates(addon).Anna.s, 'G');
});

test('a raid of forty: each in its group, whole within two seconds of a change', () => {
  const addon = enterWorld('GAME.raid, GAME.party = true, {}; for i = 2, 40 do GAME.party["raid" .. i] = { name = "Mate" .. i, second = "Longname", class = "WARLOCK", level = 60, sub = math.ceil(i / 5), map = 1434, x = i / 50, y = 0.5 } end');
  addon.run(12);
  const whole = () => {
    const parts = addon.plain().map(decodeStrip).filter((b) => b.section === 'mates'), last = parts.at(-1), now = parts.filter((b) => b.version === last.version);
    const texts = Array.from({ length: last.total }, (_, i) => now.find((b) => b.part === i + 1)?.text);
    return texts.every((t) => t !== undefined) ? JSON.parse(texts.join('')) : null;
  };
  assert.equal(Object.keys(whole()).length, 39);
  assert.deepEqual([whole()['Mate2 Longname'], whole()['Mate40 Longname']], [{ v: 60, g: 1 }, { v: 60, g: 8 }]);
  addon.lua('GAME.party.raid7 = nil');
  addon.run(2);
  assert.equal(whole()?.['Mate7 Longname'], undefined);
  assert.equal(Object.keys(whole() ?? {}).length, 38);
});
