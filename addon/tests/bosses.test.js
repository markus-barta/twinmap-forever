const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const STOCKADE = 'GAME.instance = { name = "The Stockade", kind = "party", id = 34 }';

function enterWorld(before) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.lua('local ns = ...; ns.db.mode = "fast"');
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
// What the section of the kills said last, or undefined when it never spoke.
const kills = (addon) => {
  const last = addon.strips().map(decodeStrip).filter((b) => b.section === 'kills').at(-1);
  return last && JSON.parse(last.text);
};

test('in the open world nothing is said of bosses', () => {
  const addon = enterWorld();
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 1, 'Hogger']).slice(1, -1)})`);
  addon.run(12);
  assert.equal(kills(addon), undefined);
});

test('a boss killed in a dungeon is told once, however the game tells it, and a fight lost is not', () => {
  const addon = enterWorld(STOCKADE);
  addon.run(12);
  assert.deepEqual(kills(addon), { map: 34, list: [], ids: [], rares: [], slain: [] });
  addon.lua(`T_fire(${JSON.stringify(['ENCOUNTER_END', 2757, 'Kam Deepfury', 1, 5, 0]).slice(1, -1)})`); // a wipe
  addon.lua(`T_fire(${JSON.stringify(['ENCOUNTER_END', 2756, 'Targorr the Dread', 1, 5, 1]).slice(1, -1)})`);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2756, 'Targorr the Dread']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 34, list: ['Targorr the Dread'], ids: [2756], rares: [], slain: [] });
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2758, 'Hamhock']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 34, list: ['Hamhock', 'Targorr the Dread'], ids: [2756, 2758], rares: [], slain: [] });
});

test('the kills outlive a reload, and start again in another dungeon, on a reset, on a second kill, with time', () => {
  const addon = enterWorld(STOCKADE);
  addon.run(12);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2756, 'Targorr the Dread']).slice(1, -1)})`);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2758, 'Hamhock']).slice(1, -1)})`);
  addon.run(3);
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.lua('local ns = ...; ns.db.mode = "fast"');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(12);
  assert.deepEqual(kills(addon).list, ['Hamhock', 'Targorr the Dread'], 'after a reload');

  // The same boss again, minutes later: another run has begun.
  addon.run(300);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2756, 'Targorr the Dread']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon).list, ['Targorr the Dread'], 'killed again');

  addon.lua('INSTANCE_RESET_SUCCESS = "%s has been reset."');
  addon.lua(`T_fire(${JSON.stringify(['CHAT_MSG_SYSTEM', 'The Stockade has been reset.']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon).list, [], 'reset by the group');

  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2758, 'Hamhock']).slice(1, -1)})`);
  addon.lua('GAME.instance = { name = "Deadmines", kind = "party", id = 36 }');
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 36, list: [], ids: [], rares: [], slain: [] }, 'another dungeon');

  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 644, 'Rhahk\'Zor']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon).list, ['Rhahk\'Zor']);
  addon.lua('local ns = ...; ns.db.kills.at = ns.db.kills.at - 2 * 60 * 60 - 5');
  addon.run(3);
  assert.deepEqual(kills(addon).list, [], 'two hours on');
});

test('a game in another language tells the same numbers: they go with its names', () => {
  const addon = enterWorld('GAME.instance = { name = "Die Todesminen", kind = "party", id = 36 }');
  addon.run(12);
  addon.lua(`T_fire(${JSON.stringify(['ENCOUNTER_END', 2742, 'Schnitter', 1, 5, 1]).slice(1, -1)})`);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2742, 'Schnitter']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 36, list: ['Schnitter'], ids: [2742], rares: [], slain: [] });
});

test('kills kept by an addon before the numbers are still told, with no numbers', () => {
  const addon = enterWorld(STOCKADE);
  addon.lua('local ns = ...; ns.db.kills = { map = 34, list = { "Hamhock" }, at = GetTime() }');
  addon.run(12);
  assert.deepEqual(kills(addon), { map: 34, list: ['Hamhock'], ids: [], rares: [], slain: [] });
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2756, 'Targorr the Dread']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 34, list: ['Hamhock', 'Targorr the Dread'], ids: [2756], rares: [], slain: [] });
});

test('a rare targeted in a dungeon is kept with the kills, once; a creature that is not rare, or one in the open world, is not', () => {
  const addon = enterWorld();
  addon.lua('GAME.target, GAME.classification = "Creature-0-5250-0-11-3586-0000ABCDEF", "rareelite"');
  addon.fire('PLAYER_TARGET_CHANGED');
  addon.lua(STOCKADE);
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(12);
  for (const [guid, kind] of [['Creature-0-5250-0-11-1716-0000ABCDEF', 'elite'], ['Creature-0-5250-0-11-3586-0000ABCDEF', 'rareelite'], ['Creature-0-5250-0-11-3586-0000ABCDEF', 'rareelite'], ['Creature-0-5250-0-11-947-0000ABCDEF', 'rare']]) {
    addon.lua(`GAME.target, GAME.classification = "${guid}", "${kind}"`);
    addon.fire('PLAYER_TARGET_CHANGED');
  }
  addon.lua('GAME.dead = true; T_fire("UNIT_HEALTH", "player")'); // another unit: nothing
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 34, list: [], ids: [], rares: [947, 3586], slain: [] });
  addon.lua('T_fire("UNIT_HEALTH", "target")'); // Rak (947), in the target, dies
  addon.run(3);
  assert.deepEqual(kills(addon), { map: 34, list: [], ids: [], rares: [947, 3586], slain: [947] });
});

test("only the game's system line tells a reset: another event with the same words does not", () => {
  const addon = enterWorld(STOCKADE + '; INSTANCE_RESET_SUCCESS = "%s has been reset."');
  addon.run(12);
  addon.lua(`T_fire(${JSON.stringify(['BOSS_KILL', 2756, 'Targorr the Dread']).slice(1, -1)})`);
  addon.lua(`T_fire(${JSON.stringify(['UNIT_HEALTH', 'The Stockade has been reset.']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon).list, ['Targorr the Dread']);
  addon.lua(`T_fire(${JSON.stringify(['CHAT_MSG_SYSTEM', 'The Stockade has been reset.']).slice(1, -1)})`);
  addon.run(3);
  assert.deepEqual(kills(addon).list, []);
});
