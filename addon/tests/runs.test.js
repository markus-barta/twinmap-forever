const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const IN = 'GAME.instance = { name = "The Stockade", kind = "party", id = 34 }', OUT = 'GAME.instance = nil';

function enter(before = IN) {
  const addon = loadAddon(DIR);
  addon.lua('GAME.surname, GAME.money = "Sucameli", 1000; INSTANCE_RESET_SUCCESS = "%s has been reset."');
  addon.lua(before);
  login(addon);
  return addon;
}
function login(addon) {
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(3);
}
// Time passes on the PC's clock, the one the log reads: no need to draw every frame of half an hour.
const wait = (addon, seconds) => (addon.lua(`GAME.clockOffset = (GAME.clockOffset or 1700000000) + ${seconds}`), addon.run(3));
const go = (addon, where, seconds = 0) => (addon.lua(where), addon.fire('PLAYER_ENTERING_WORLD'), addon.run(1), seconds && wait(addon, seconds));
const fire = (addon, ...args) => addon.lua(`T_fire(${args.map((a) => JSON.stringify(a)).join(', ')})`);
const kill = (addon, name) => (fire(addon, 'ENCOUNTER_END', 1, name, 1, 5, 1), fire(addon, 'BOSS_KILL', 1, name));
const earn = (addon, copper) => (addon.lua(`GAME.money = GAME.money + ${copper}`), fire(addon, 'PLAYER_MONEY'));
const see = (addon, copy) => (addon.lua(`GAME.target = "Creature-0-5250-34-${copy}-1666-0000ABCD"`), fire(addon, 'PLAYER_TARGET_CHANGED'));
// The two pieces as the sheet has them, the times told in seconds from the start of the first run.
const pieces = (addon) => { // the strip, and the sheet with it, waits 5 seconds after a loading screen
  addon.run(8);
  return JSON.parse(addon.lua('local ns = ...; local p = TwinmapForeverSheet.pieces; return ns.Json({ run = p.run.data, runs = p.runs.data })'));
};
const short = (r) => ({ d: r.d, c: r.c, b: r.b.map((x) => x[0]) });

test('in the open world there is no run', () => {
  assert.deepEqual(pieces(enter(OUT)), { run: [], runs: [] });
});

test('a death, a way back in and a /reload are one run, with its bosses, its deaths and what was looted', () => {
  const addon = enter();
  see(addon, 9911);
  earn(addon, 50);
  kill(addon, 'Targorr the Dread');
  fire(addon, 'PLAYER_DEAD');
  go(addon, OUT, 300);
  assert.ok(pieces(addon).run.left, 'out, and not over yet');
  go(addon, IN);
  see(addon, 9911);
  addon.reload();
  addon.lua('GAME.target = nil');
  login(addon);
  kill(addon, 'Hamhock');
  // A vendor met inside, the repairs, a trade: none of it is loot.
  fire(addon, 'MERCHANT_SHOW');
  earn(addon, 700);
  earn(addon, -300);
  fire(addon, 'MERCHANT_CLOSED');
  earn(addon, 20);
  addon.run(3);
  earn(addon, 7);
  const { run, runs } = pieces(addon);
  assert.deepEqual(short(run), { d: 1, c: 57, b: ['Targorr the Dread', 'Hamhock'] });
  assert.deepEqual([run.m, run.n, run.left], [34, 'The Stockade', undefined]);
  assert.deepEqual(runs, []);
});

test('half an hour out ends it where the character went out', () => {
  const addon = enter();
  wait(addon, 600);
  go(addon, OUT, 29 * 60);
  assert.equal(pieces(addon).runs.length, 0);
  wait(addon, 120);
  const { run, runs } = pieces(addon);
  assert.deepEqual(run, []);
  assert.equal(runs.length, 1);
  assert.ok(Math.abs(runs[0].left - runs[0].at - 606) <= 6, `${runs[0].left - runs[0].at} s`);
});

test('two runs after a reset are two, and so on entering another dungeon', () => {
  const addon = enter();
  kill(addon, 'Hamhock');
  go(addon, OUT);
  fire(addon, 'CHAT_MSG_SYSTEM', 'The Stockade has been reset.');
  go(addon, IN);
  kill(addon, 'Kam Deepfury');
  go(addon, OUT);
  go(addon, 'GAME.instance = { name = "Deadmines", kind = "party", id = 36 }');
  const { run, runs } = pieces(addon);
  assert.deepEqual(runs.map((r) => [r.n, ...short(r).b]), [['The Stockade', 'Hamhock'], ['The Stockade', 'Kam Deepfury']]);
  assert.equal(run.n, 'Deadmines');
});

test('a reset nobody told: another copy of the dungeon, by its creatures or by a boss killed again, is another run', () => {
  for (const told of ['creature', 'boss']) {
    const addon = enter();
    see(addon, 9911);
    kill(addon, 'Hamhock');
    earn(addon, 5);
    go(addon, OUT, 60);
    go(addon, IN);
    fire(addon, 'PLAYER_DEAD');
    earn(addon, 9);
    if (told === 'creature') see(addon, 9912);
    kill(addon, 'Hamhock');
    const { run, runs } = pieces(addon);
    assert.deepEqual(runs.map(short), [{ d: 0, c: 5, b: ['Hamhock'] }], told);
    assert.deepEqual(short(run), { d: 1, c: 9, b: ['Hamhock'] }, told);
    assert.ok(run.at >= runs[0].left + 55, told);
  }
});

test('a look inside is not written; a short run with a death is; battlegrounds never', () => {
  const addon = enter();
  go(addon, OUT, 31 * 60);
  assert.deepEqual(pieces(addon).runs, []);
  go(addon, IN);
  fire(addon, 'PLAYER_DEAD');
  go(addon, OUT, 31 * 60);
  assert.equal(pieces(addon).runs.length, 1);
  go(addon, 'GAME.instance = { name = "Warsong Gulch", kind = "pvp", id = 489 }', 600);
  assert.deepEqual(pieces(addon).run, []);
});

test('the log keeps the last 60, and a hidden GUID stops nothing', () => {
  const addon = enter();
  addon.lua('GAME.target = nil; local was = UnitGUID; function UnitGUID(u) if HIDE and u == "target" then return SECRET end return was(u) end; HIDE = true');
  for (let i = 0; i < 63; i++) {
    kill(addon, `Boss ${i}`);
    fire(addon, 'PLAYER_TARGET_CHANGED');
    addon.lua(OUT); addon.fire('PLAYER_ENTERING_WORLD');
    fire(addon, 'CHAT_MSG_SYSTEM', 'The Stockade has been reset.');
    addon.lua(IN); addon.fire('PLAYER_ENTERING_WORLD');
  }
  const { runs } = pieces(addon);
  assert.equal(runs.length, 60);
  assert.deepEqual([runs[0].b[0][0], runs[59].b[0][0]], ['Boss 3', 'Boss 62']);
});
