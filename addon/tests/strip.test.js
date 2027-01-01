const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');

// Logs in and enters the world. before: Lua run first, to set the world up. after: Lua run once
// logged in, to change the saved settings.
function enterWorld(before, after) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  if (after) addon.lua(after);
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
// Every strip decoded, and the blocks they carry: a block and its negative count once.
const decoded = (addon) => addon.strips().map(decodeStrip);
const blocks = (addon) => decoded(addon).filter((b) => !b.negative);
const data = (block) => JSON.parse(block.text);

test('the drawn strip decodes to the position the game reports, with the protocol number', () => {
  const addon = enterWorld();
  addon.run(10);
  const strips = addon.strips();
  assert.equal(strips.length, 2, 'an unchanged position is sent once: the block and its negative');
  assert.equal(strips[0].length, 1920, 'the strip is exactly as wide as the window');

  const block = decodeStrip(strips[0]);
  assert.equal(block.protocol, Number(addon.ns('PROTOCOL')));
  assert.deepEqual({ ...block, text: data(block) }, {
    negative: false, protocol: 2, id: 1, section: 'pos', version: 1, part: 1, total: 1,
    text: { zone: 'Elwynn Forest', sub: 'Goldshire', map: 1429, x: 42.34, y: 65.71, facing: 90 },
  });
});

test('on the left or the right side the strip is a column as long as the window is high', () => {
  for (const side of ['LEFT', 'RIGHT']) {
    const addon = enterWorld(null, `local ns = ...; ns.db.position = "${side}"`);
    addon.run(10);
    const strips = addon.strips();
    assert.equal(strips.length, 2, side);
    assert.equal(strips[0].length, 1080, `${side}: a cell for each pixel down the side`);
    assert.deepEqual(data(decodeStrip(strips[0])), { zone: 'Elwynn Forest', sub: 'Goldshire', map: 1429, x: 42.34, y: 65.71, facing: 90 });
    assert.equal(addon.lua('return TwinmapForeverStrip.point'), side === 'LEFT' ? 'TOPLEFT' : 'TOPRIGHT');
  }
});

test('a side shorter than a section cuts it in more blocks, and moving the strip there cuts it again', () => {
  const zone = 'Città di Roccavento è qui '.repeat(8);
  const addon = enterWorld(`GAME.height, GAME.zone = 320, ${JSON.stringify(zone)}`);
  addon.run(10);
  const along = blocks(addon).filter((b) => b.section === 'pos');
  assert.equal(along.length, 1, 'along the top, 1920 cells wide, the position fits one block');
  addon.lua('local ns = ...; ns.db.position = "LEFT"');
  addon.run(10);
  const down = blocks(addon).filter((b) => b.section === 'pos').slice(1);
  assert.ok(down.length > 1, 'down a side 320 cells high it takes several');
  assert.ok(addon.plain().slice(-down.length).every((s) => s.length === 320));
  assert.equal(data({ text: down.map((b) => b.text).join('') }).zone, zone);
  // And back along the top: every cell where a row has it again.
  addon.lua('local ns = ...; ns.db.position = "TOP"; GAME.x = 0.5');
  addon.run(10);
  const back = addon.strips().at(-1);
  assert.equal(back.length, 1920);
  assert.equal(data(decodeStrip(back)).x, 50);
});

test('every block is followed by its negative, cell by cell', () => {
  const addon = enterWorld();
  addon.run(10);
  addon.lua('GAME.x = 0.5');
  addon.run(3);
  const strips = addon.strips();
  assert.equal(strips.length, 4);
  for (let i = 0; i < strips.length; i += 2) {
    // The cells of the block, then the even cell that fills the row: the same in both.
    const block = [...strips[i]].findIndex((c, k) => Number(strips[i + 1][k]) !== 7 - Number(c));
    assert.ok(block > 0);
    assert.match(strips[i].slice(block), /^0+$/);
    assert.equal(strips[i + 1].slice(block), strips[i].slice(block));
    assert.deepEqual(decodeStrip(strips[i + 1]), { ...decodeStrip(strips[i]), negative: true });
  }
});

test('a block paints its own cells only, and of those only the ones that changed', () => {
  const addon = enterWorld();
  addon.run(10);
  const row = addon.strips()[0].length;
  addon.lua('PAINTS = 0; GAME.x = 0.5');
  addon.run(3);
  // One block and its negative: the whole row twice over would be 2 * row.
  const paints = addon.lua('return PAINTS');
  assert.ok(paints > 0 && paints < row / 2, `${paints} cells painted on a row of ${row}`);
});

test('between blocks the line stays one even grey, halfway between the two levels of the cells', () => {
  const addon = enterWorld();
  addon.lua('LEVELS = {}');
  addon.run(10);
  const strips = addon.strips({ rests: true });
  assert.equal(strips.length, 3, 'the block, its negative, the even line');
  assert.equal(strips[2].length, 1, 'one even cell, not a row of them');
  assert.equal(addon.lua('local n = {} for v in pairs(LEVELS) do n[#n + 1] = math.floor(v * 255 + 0.5) end table.sort(n) return table.concat(n, " ")'), '0 25 50');
});

test('the choices of the camouflage trials an older addon saved are dropped at login, and the strip is drawn as for a new install', () => {
  const fresh = enterWorld();
  fresh.run(10);
  const addon = enterWorld('TwinmapForeverDB = { mode = "fast", on = 0, neg = 120, gap = 200, cycles = 5, base = 10, amp = 180, idle = "repeat", defaults = 2, position = "TOP" }');
  assert.equal(addon.lua('for _, k in ipairs({ "mode", "on", "neg", "gap", "cycles", "base", "amp", "idle", "defaults" }) do if TwinmapForeverDB[k] ~= nil then return k end end'), undefined);
  addon.run(10);
  assert.deepEqual(addon.strips({ rests: true }), fresh.strips({ rests: true }));
});

test('nothing is drawn before the world is entered', () => {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.run(10);
  assert.equal(addon.strips().length, 0);
});

test('a move sends a new block, and an unchanged position is sent again after ten seconds, as a heartbeat', () => {
  const addon = enterWorld();
  addon.run(10);
  addon.lua('GAME.x, GAME.sub, GAME.facing = 0.5, "", 6.27');
  addon.run(2);
  let all = blocks(addon);
  assert.equal(all.length, 2);
  assert.deepEqual([all[1].id, all[1].version], [2, 2]);
  assert.deepEqual(data(all[1]), { zone: 'Elwynn Forest', sub: '', map: 1429, x: 50, y: 65.71, facing: 0 });

  addon.run(7);
  assert.equal(blocks(addon).length, 2, 'not yet');
  addon.run(5);
  all = blocks(addon);
  assert.equal(all.length, 3);
  assert.equal(all[2].text, all[1].text);
});

test('a character on the move is read four times a second, to a hundredth of the zone', () => {
  const addon = enterWorld();
  addon.run(10);
  for (const x of [0.5001, 0.5002, 0.5003, 0.5004]) {
    addon.lua(`GAME.x = ${x}`);
    addon.run(0.3);
  }
  assert.deepEqual(blocks(addon).slice(1).map((b) => data(b).x), [50.01, 50.02, 50.03, 50.04]);
});

test('a place with no map sends zone and facing only', () => {
  const addon = enterWorld('GAME.map, GAME.zone, GAME.sub = nil, "The Deadmines", ""');
  addon.run(10);
  assert.deepEqual(data(blocks(addon)[0]), { zone: 'The Deadmines', sub: '', facing: 90 });
});

test('in a narrow window the data is split into blocks that join back, never cutting a character', () => {
  const zone = 'Città di Roccavento è qui '.repeat(4);
  const addon = enterWorld(`GAME.width, GAME.zone = 320, ${JSON.stringify(zone)}`);
  addon.run(10);
  const strips = addon.plain();
  assert.ok(strips.every((s) => s.length === 320));
  const all = strips.map(decodeStrip);
  assert.ok(all.length > 1 && all.every(Boolean), 'every block is intact');
  assert.deepEqual(all.map((b) => b.part), all.map((_, i) => i + 1));
  assert.ok(all.every((b) => b.total === all.length && !b.text.includes('�')));
  assert.equal(JSON.parse(all.map((b) => b.text).join('')).zone, zone);
});

test('when the window changes size the strip follows at once: new width, new pixel scale, position sent again', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.equal(addon.lua('return 768 / TwinmapForeverStrip.scale'), '1080.0');

  addon.lua('GAME.width, GAME.height = 1280, 720');
  addon.fire('DISPLAY_SIZE_CHANGED');
  addon.run(3);
  const strips = addon.strips();
  assert.equal(strips.length, 4, 'the unchanged position goes out again');
  assert.ok(strips.slice(2).every((s) => s.length === 1280), 'as wide as the new window');
  assert.equal(decodeStrip(strips[2]).text, decodeStrip(strips[0]).text);
  assert.equal(addon.lua('return 768 / TwinmapForeverStrip.scale'), '720.0');
});

test('on a Mac the strip goes two pixels in from its edge, past the line macOS draws over the first; elsewhere one', () => {
  const sizes = (addon) => addon.lua('return TwinmapForeverStrip.w .. "x" .. TwinmapForeverStrip.h .. " " .. CELL_W .. "x" .. CELL_H');
  // Notes the size of the strip and of the last cell sized.
  const enter = (mac, side) => {
    const addon = loadAddon(DIR, { before: `function IsMacClient() return ${mac} end
      local create = CreateFrame
      function CreateFrame(...)
        local f = create(...)
        function f:SetSize(w, h) self.w, self.h = w, h end
        local texture = f.CreateTexture
        function f:CreateTexture(...) local t = texture(self, ...) function t:SetSize(w, h) CELL_W, CELL_H = w, h end return t end
        return f
      end` });
    addon.fire('PLAYER_LOGIN');
    addon.lua(`local ns = ...; ns.db.position = "${side}"`);
    addon.fire('PLAYER_ENTERING_WORLD');
    addon.run(10);
    assert.equal(data(decodeStrip(addon.strips()[0])).zone, 'Elwynn Forest', 'the same cells');
    return addon;
  };
  assert.equal(sizes(enter(false, 'TOP')), '1920x1 1x1');
  assert.equal(sizes(enter(true, 'TOP')), '1920x2 1x2');
  const moved = enter(true, 'LEFT');
  assert.equal(sizes(moved), '2x1080 2x1');
  moved.lua('local ns = ...; ns.db.position = "BOTTOM"');
  moved.run(10);
  assert.equal(sizes(moved), '1920x2 1x2', 'the cells turn with the strip');
});

test('a strip with one wrong cell is refused', () => {
  const addon = enterWorld();
  addon.run(10);
  const [strip] = addon.strips();
  const broken = strip.slice(0, 40) + ((Number(strip[40]) + 1) % 8) + strip.slice(41);
  assert.equal(decodeStrip(broken), null);
});

test('paused, nothing is drawn; back on, the position is sent again even if unchanged', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.equal(blocks(addon).length, 1);

  addon.slash('/twinmap pause');
  addon.lua('GAME.x = 0.5');
  addon.run(30);
  assert.equal(blocks(addon).length, 1, 'drew while paused');
  addon.lua('GAME.x = 0.4234');

  addon.slash('/twinmap pause');
  addon.run(3);
  const all = blocks(addon).filter((b) => b.section === 'pos'); // the inbox has its say too by now
  assert.equal(all.length, 2);
  assert.equal(all[1].text, all[0].text);
  assert.equal(addon.printed(), 'Twinmap Forever: strip paused.\nTwinmap Forever: strip on.');
});

test('the pause survives a login: a paused addon stays silent', () => {
  const addon = enterWorld('TwinmapForeverDB.paused = true');
  addon.run(30);
  assert.equal(addon.strips().length, 0);
});

test('in combat only the position goes out; the rest follows when the fight ends', () => {
  const addon = enterWorld(null, `
    local ns = ...
    table.insert(ns.sections, { name = "bags", period = 1, build = function() return { n = GAME.n } end })
    GAME.n = 1`);
  addon.run(10);
  assert.deepEqual(blocks(addon).map((b) => b.section).sort(), ['bags', 'pos']);

  addon.lua('GAME.combat, GAME.n, GAME.x = true, 2, 0.5');
  addon.run(10);
  addon.lua('GAME.x = 0.6');
  addon.run(10);
  assert.deepEqual(blocks(addon).slice(2).map((b) => [b.section, data(b).x]), [['pos', 50], ['pos', 60]]);

  addon.lua('GAME.combat = false');
  addon.run(3);
  const bags = blocks(addon).filter((b) => b.section === 'bags').at(-1);
  assert.deepEqual(data(bags), { n: 2 });
});

test('a block queued before the fight waits for its end', () => {
  const addon = enterWorld(null, `
    local ns = ...
    table.insert(ns.sections, { name = "bags", period = 1, build = function() return { n = GAME.n } end })
    GAME.n, GAME.width = string.rep("x", 600), 320`);
  addon.run(6.2); // the first blocks are out, more parts of bags are still queued
  const before = blocks(addon).length;
  addon.lua('GAME.combat = true');
  addon.run(10);
  assert.ok(blocks(addon).slice(before).every((b) => b.section === 'pos'), 'a bags block went out in combat');
  addon.lua('GAME.combat = false');
  addon.run(5);
  const bags = blocks(addon).filter((b) => b.section === 'bags');
  assert.equal(bags.length, bags[0].total, 'every part of bags arrived');
});

test('the strip sits on the edge the player chose, and moves when the choice changes', () => {
  const addon = enterWorld();
  addon.run(10);
  assert.equal(addon.lua('return TwinmapForeverStrip.point'), 'TOPLEFT');
  addon.lua('local ns = ...; ns.db.position = "BOTTOM"; GAME.x = 0.5');
  addon.run(2);
  assert.equal(addon.lua('return TwinmapForeverStrip.point'), 'BOTTOMLEFT');
});

test('a section with a long build makes it a piece a frame, and its data goes out all the same', () => {
  const addon = enterWorld(null, `
    local ns = ...
    FRAMES, AT = 0, {}
    CreateFrame("Frame"):SetScript("OnUpdate", function() FRAMES = FRAMES + 1 end)
    table.insert(ns.sections, { name = "slow", period = 5, spread = true, build = function()
      AT[#AT + 1] = FRAMES
      coroutine.yield()
      AT[#AT + 1] = FRAMES
      return { n = GAME.n }
    end })
    GAME.n = 1`);
  addon.run(10);
  assert.equal(addon.lua('return AT[2] - AT[1]'), '1', 'the second piece ran in the frame after the first');
  assert.deepEqual(data(blocks(addon).filter((b) => b.section === 'slow')[0]), { n: 1 });
  addon.lua('GAME.n = 2');
  addon.run(6);
  assert.deepEqual(data(blocks(addon).filter((b) => b.section === 'slow').at(-1)), { n: 2 });
});

test('no frame both paints a long block and shows it', () => {
  const zone = 'Stormwind City is here '.repeat(4);
  const addon = enterWorld(`GAME.zone = ${JSON.stringify(zone)}`);
  addon.lua('PAINTS = 0');
  let paints = 0, strips = 0, shows = 0;
  for (let i = 0; i < 900; i++) {
    addon.lua(`GAME.x = ${0.3 + (i % 200) / 1000}`);
    addon.run(1 / 60);
    const p = Number(addon.lua('return PAINTS')), n = addon.strips().length;
    if (n > strips) {
      shows++;
      assert.ok(p - paints <= 2, `a frame painted ${p - paints} cells and showed a block`);
    }
    paints = p;
    strips = n;
  }
  assert.ok(shows > 20 && decoded(addon).every(Boolean));
});

test('in a window too narrow for any data nothing is cut, and the game goes on', () => {
  const addon = enterWorld('GAME.width = 100');
  addon.run(10); // past the start, sections due
  assert.ok(addon.strips().every((s) => s.length === 100));
  addon.lua('GAME.width = 1920');
  addon.fire('DISPLAY_SIZE_CHANGED');
  addon.run(3);
  assert.equal(data(blocks(addon).at(-1)).zone, 'Elwynn Forest', 'sent once the window is wide again');
});

test('a filter found by the app puts a still line beside the strip and says so once, after a fight', () => {
  const popups = 'POPUPS = {}; StaticPopupDialogs = {}; function StaticPopup_Show(which) POPUPS[#POPUPS + 1] = StaticPopupDialogs[which].text end';
  const addon = enterWorld(popups);
  const found = () => addon.lua('local ns = ...; ns.receivers.filter(true, "filter")');
  const shield = () => addon.lua('return tostring(TwinmapForeverShield and rawget(TwinmapForeverShield, "shown")) .. " " .. tostring(TwinmapForeverShield and TwinmapForeverShield.point)');
  addon.run(10);
  assert.equal(shield(), 'nil nil', 'one pixel for who has no filter');

  addon.lua('GAME.combat = true');
  found();
  addon.run(1);
  assert.equal(shield(), 'true TOPLEFT');
  assert.equal(addon.lua('return #POPUPS'), '0', 'no window in a fight');
  addon.lua('GAME.combat = false');
  addon.fire('PLAYER_REGEN_ENABLED');
  assert.match(addon.lua('return POPUPS[1]'), /^Twinmap Forever\n\nA filter on the game's picture/);
  found();
  assert.equal(addon.lua('return #POPUPS'), '1');

  // It follows the strip to another edge, and the strip reads as before.
  addon.lua('local ns = ...; ns.db.position = "RIGHT"');
  addon.run(10);
  assert.equal(shield(), 'true TOPRIGHT');
  assert.equal(decodeStrip(addon.strips().at(-1)).section !== undefined, true);

  // Turned off by the player, it stays off whatever the app finds.
  addon.lua('local ns = ...; ns.db.shield = false');
  found();
  addon.run(1);
  assert.equal(shield(), 'false TOPRIGHT');
  assert.equal(addon.lua('return #POPUPS'), '1');

  // Turned off in the moment the window changes size.
  addon.lua('local ns = ...; ns.db.shield = true');
  addon.run(1);
  assert.equal(shield(), 'true TOPRIGHT');
  addon.lua('local ns = ...; ns.db.shield = false; GAME.height = 900');
  addon.fire('DISPLAY_SIZE_CHANGED');
  addon.run(1);
  assert.equal(shield(), 'false TOPRIGHT');
});

test('part of the strip covered: the app says how long a block may be, and everything goes out again in blocks that end before', () => {
  const addon = enterWorld('GAME.zone = string.rep("Elwynn Forest ", 60)');
  addon.run(10);
  // The cells of a block: 7 bytes before its text and 2 after, in cells of 3 bits.
  const long = (b) => Math.ceil((Buffer.byteLength([b.section, b.version, b.part, b.total, b.text].join('\x1f')) + 9) * 8 / 3);
  const whole = (list) => data({ text: list.map((b) => b.text).join('') }).zone;
  const before = blocks(addon);
  assert.ok(before.some((b) => long(b) > 700));

  addon.lua('local ns = ...; ns.receivers.cells(700, "cells")');
  addon.run(5);
  const short = blocks(addon).slice(before.length);
  assert.ok(short.length > before.length && short.every((b) => long(b) <= 700), 'a block is longer than the app asked');
  assert.equal(whole(short), whole(before));

  // The same told again changes nothing; taken away (nil), a block takes the whole edge again.
  addon.lua('local ns = ...; ns.receivers.cells(700, "cells", true)');
  addon.run(3);
  assert.equal(blocks(addon).length, before.length + short.length);
  addon.lua('local ns = ...; ns.receivers.cells(nil, "cells")');
  addon.run(5);
  assert.equal(blocks(addon).slice(before.length + short.length).length, before.length);
});
