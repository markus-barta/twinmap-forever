// The lane of the other addons (Lane.lua), read back by the app's own code (app/src/shared/ext.ts).
const { test, before } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
let ext; // Node runs it as it is
before(async () => (ext = await import('../../app/src/shared/ext.ts')));

// In the world, the app running, with a list of n rows for each panel named; ROWS[id] is what it holds, BUILT[id] how many
// times it was built. every: Lua run before each frame's work.
function world(panels, every = '') {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.lua(`local ns = ...
    ns.AppRuns = function() return true end
    ROWS, BUILT, PANEL, N = {}, {}, {}, 0
    for id, n in ("${Object.entries(panels).map(([id, n]) => `${id}=${n}`).join(' ')}"):gmatch("(%S+)=(%d+)") do
      ROWS[id], BUILT[id] = {}, 0
      for i = 1, tonumber(n) do ROWS[id][i] = { key = "k" .. i, what = { item = 2000 + i }, count = i } end
      PANEL[id] = ns.Lane.Add(id, function()
        BUILT[id] = BUILT[id] + 1
        local rows = {}
        for i, r in ipairs(ROWS[id]) do rows[i] = { key = r.key, what = r.what, count = r.count } end
        return { { type = "stats", items = { { label = "n", value = #rows } } }, { type = "list", key = "l", title = "L", rows = rows } }
      end)
    end
    local tick = ns.Lane.Tick
    ns.Lane.Tick = function(...) N = N + 1 ${every} return tick(...) end
    function ASK(open) ns.receivers.ext({ open = open }) end`);
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(8);
  // What the app has from the strips drawn since the last look: each section put together from its blocks, as game.ts does.
  let seen = addon.strips().length;
  const parts = new Map();
  const app = { held: {}, came: {}, blocks: [], whole: {}, bytes: 0 };
  app.look = (lose = () => false) => {
    const drawn = addon.strips().slice(seen), all = drawn.map(decodeStrip).filter((b) => !b.negative);
    seen += drawn.length;
    for (const b of all) {
      app.blocks.push(b);
      if (!b.section.startsWith('ext_')) continue;
      app.bytes += b.text.length;
      if (lose(b)) continue;
      let p = parts.get(b.section);
      if (p?.version !== b.version) parts.set(b.section, (p = { version: b.version, text: [] }));
      p.text[b.part - 1] = b.text;
      if (Object.keys(p.text).length < b.total) continue;
      const message = JSON.parse(p.text.join(''));
      app.held = ext.withMessage(app.held, message, 0);
      app.came[message.id] = (app.came[message.id] ?? 0) + 1;
      if (message.w) app.whole[message.id] = (app.whole[message.id] ?? 0) + 1;
    }
    return all;
  };
  const rows = (id) => JSON.parse(`[${addon.lua(`local o = {} for i, r in ipairs(ROWS["${id}"]) do o[i] = '["' .. r.key .. '",' .. r.count .. "]" end return table.concat(o, ",")`) || ''}]`);
  const shown = (id) => app.held[id]?.blocks[1].rows.map((r) => [r.key, r.count]);
  return { addon, app, rows, shown };
}

test('a panel goes only while it is open in the app: whole at first, then the rows that changed alone', () => {
  const { addon, app, rows, shown } = world({ A: 60, B: 60 });
  addon.run(10);
  app.look();
  assert.equal(app.bytes, 0, 'a panel nobody has open went out');
  assert.equal(addon.lua('return BUILT.A + BUILT.B'), '0', 'and was built');

  addon.lua('ASK({ A = 1 })');
  addon.run(5);
  app.look();
  assert.deepEqual(shown('A'), rows('A'));
  assert.equal(app.held.A.blocks[0].items[0].value, 60);
  assert.equal(app.held.B, undefined);
  const whole = app.bytes;

  app.bytes = 0;
  addon.lua('ROWS.A[7].count = 700; (...).Lane.Changed(PANEL.A)');
  addon.run(3);
  app.look();
  assert.deepEqual(shown('A'), rows('A'));
  assert.ok(app.bytes < whole / 10, `one row changed sent ${app.bytes} bytes of ${whole}`);

  // Rows gone, new at the end, new in the middle, moved: each ends as the addon has it.
  for (const change of ['table.remove(ROWS.A, 3)', 'table.insert(ROWS.A, { key = "z", what = "Z", count = 1 })', 'table.insert(ROWS.A, 2, { key = "y", what = "Y", count = 2 })', 'ROWS.A[1], ROWS.A[9] = ROWS.A[9], ROWS.A[1]', 'ROWS.A = {}', 'ROWS.A = { { key = "a", what = "x", count = 3 } }']) {
    addon.lua(`${change}; (...).Lane.Changed(PANEL.A)`);
    addon.run(3);
    app.look();
    assert.deepEqual(shown('A'), rows('A'), change);
  }
  assert.ok(app.whole.A <= 2, 'only the first goes whole, and the last, where nothing stayed');

  addon.lua('ASK({})');
  addon.run(1);
  app.look();
  app.bytes = 0;
  addon.lua('ROWS.A[1].count = 5  BUILT.A = 0; (...).Lane.Changed(PANEL.A)');
  addon.run(15);
  app.look();
  assert.equal(app.bytes, 0, 'closed again, it went out');
  assert.equal(addon.lua('return BUILT.A'), '0');
});

// What goes out in SECONDS with the character on the move, and a long section of ours at its start.
const SECONDS = 40, LOOK = 0.25;
const ours = (panels, every) => {
  const { addon, app, rows, shown } = world(panels, every);
  addon.lua(`local ns = ...
    for id in pairs(PANEL) do OPEN = OPEN or {} OPEN[id] = 1 end
    ASK(OPEN or {})`);
  addon.run(12); // the panels shown once, and the cap's savings spent
  app.look();
  app.bytes = 0;
  for (const id of Object.keys(panels)) app.came[id] = 0;
  addon.lua('local ns = ...; local once; ns.sections[#ns.sections + 1] = { name = "long", period = 0.5, refresh = 3600, build = function() return { d = string.rep("y", 12000) } end }');
  const from = app.blocks.length, gaps = [];
  let last = 0, longAt = null, worst = 0;
  for (let i = 1; i <= SECONDS / LOOK; i++) {
    addon.lua(`GAME.x = 0.3 + ${i} * 0.0005`);
    addon.run(LOOK);
    for (const b of app.look()) {
      if (b.section === 'pos') (gaps.push(i - last), (last = i));
      if (b.section === 'long' && b.part === b.total) longAt ??= i * LOOK;
    }
    worst = Math.max(worst, i - last);
  }
  const bytes = app.bytes;
  // Frame by frame: how many from a step of the character to the strip that tells it, at most.
  let late = 0;
  for (let i = 1; i <= 24; i++) {
    addon.lua(`GAME.x = 0.6 + ${i} * 0.0005`);
    const x = Math.round((60 + i * 0.05) * 100) / 100;
    for (let frames = 1; frames <= 60; frames++) {
      addon.run(1 / 60);
      late = Math.max(late, frames);
      if (app.look().some((b) => b.section === 'pos' && JSON.parse(b.text).x === x)) break;
    }
  }
  return { addon, app, rows, shown, late, bytes, pos: app.blocks.slice(from).filter((b) => b.section === 'pos').length, worst: worst * LOOK, longAt };
};

test('five panels that change at every frame all come through, and ours are as late as without them', () => {
  const five = { A: 10, B: 30, C: 60, D: 120, E: 200 };
  const alone = ours({}, '');
  const busy = ours(five, 'if not STOP then for id, p in pairs(PANEL) do local r = ROWS[id][N % #ROWS[id] + 1] r.count = r.count + 1 ns.Lane.Changed(p) end end');
  for (const id of Object.keys(five)) {
    assert.ok(busy.app.came[id] >= 1, `${id} never came whole`);
    assert.ok(!busy.app.held[id].lost, id);
  }
  assert.ok(busy.app.came.A >= SECONDS / 3, `the short one came ${busy.app.came.A} times, held up by the long ones`);
  assert.ok(busy.bytes <= 2000 * SECONDS + 4000 + 1000, `${busy.bytes} bytes: over the cap`);
  assert.ok(busy.late <= alone.late + 3, `a step of the character showed after ${busy.late} frames, ${alone.late} with no lane`);
  assert.ok(busy.pos >= alone.pos - 3, `the position came ${busy.pos} times, ${alone.pos} with no lane`);
  assert.ok(busy.worst <= alone.worst + LOOK, `the position waited ${busy.worst} s, ${alone.worst} with no lane`);
  assert.ok(busy.longAt <= alone.longAt + 0.5, `12 KB of ours took ${busy.longAt} s, ${alone.longAt} with no lane`);
  // Once they stop changing, the app has what they hold.
  busy.addon.lua('STOP = true');
  busy.addon.run(30);
  busy.app.look();
  for (const id of Object.keys(five)) assert.deepEqual(busy.shown(id), busy.rows(id), id);
  if (process.env.SHOW) console.log({ came: busy.app.came, bytes: busy.bytes, late: [alone.late, busy.late], pos: [alone.pos, busy.pos], worst: [alone.worst, busy.worst], long: [alone.longAt, busy.longAt] });
});

test('a message missed marks the panel lost, and it comes whole when the app asks', () => {
  const { addon, app, rows, shown } = world({ A: 20 });
  const ask = ext.extAsks();
  const tell = (now) => {
    const part = ask(['A'], app.held, now);
    if (part) addon.lua(`ASK({ A = ${part.open.A} })`);
    return part;
  };
  assert.deepEqual(tell(0), { open: { A: 1 }, row: true });
  addon.run(3);
  app.look();
  addon.lua('ROWS.A[1].count = 50; (...).Lane.Changed(PANEL.A)');
  addon.run(2);
  app.look(() => true); // nobody saw it
  addon.lua('ROWS.A[2].count = 60; (...).Lane.Changed(PANEL.A)');
  addon.run(2);
  app.look();
  assert.equal(app.held.A.lost, true);
  assert.deepEqual(shown('A')[1], ['k2', 2], 'it stays as it was meanwhile');
  assert.deepEqual(tell(30_000), { open: { A: 2 }, row: true });
  assert.equal(tell(31_000), null, 'asked once');
  addon.run(3);
  app.look();
  assert.deepEqual(shown('A'), rows('A'));
  assert.equal(app.held.A.lost, undefined);
});

test('the last message is said once more after a while, and then nothing', () => {
  const { addon, app, rows, shown } = world({ A: 5 });
  addon.lua('ASK({ A = 1 })');
  addon.run(3);
  app.look();
  addon.lua('ROWS.A[1].count = 9; (...).Lane.Changed(PANEL.A)');
  addon.run(2);
  app.look(() => true);
  assert.deepEqual(shown('A')[0], ['k1', 1]);
  addon.run(12);
  app.look();
  assert.deepEqual(shown('A'), rows('A'), 'the one missed came the second time');
  app.bytes = 0;
  addon.run(60);
  app.look();
  assert.equal(app.bytes, 0);
});

test('in a fight nothing of the lane goes out, and the position says which panels wait', () => {
  const { addon, app, rows, shown } = world({ A: 5, B: 5 });
  addon.lua('ASK({ A = 1, B = 1 })');
  addon.run(3);
  app.look();
  app.bytes = 0;
  const held = () => JSON.parse(app.look().filter((b) => b.section === 'pos').at(-1).text).held;
  addon.lua('GAME.combat = true');
  addon.run(2);
  assert.equal(held(), undefined, 'nothing new, nothing waits');
  addon.lua('ROWS.B[1].count = 9; (...).Lane.Changed(PANEL.B)');
  addon.run(5);
  assert.deepEqual(held(), ['ext_b']);
  assert.equal(app.bytes, 0);
  addon.lua('GAME.combat = false');
  addon.run(3);
  app.look();
  assert.deepEqual(shown('B'), rows('B'));
});

test('a panel whose build fails leaves the others alone, and one taken away goes out no more', () => {
  const { addon, app, rows, shown } = world({ A: 5, B: 5 });
  addon.lua('PANEL.A.build = function() error("theirs") end  ASK({ A = 1, B = 1 })');
  addon.run(5);
  app.look();
  assert.equal(app.held.A, undefined);
  assert.deepEqual(shown('B'), rows('B'));
  addon.lua('(...).Lane.Remove("B")');
  addon.run(1);
  app.look();
  app.bytes = 0;
  addon.lua('(...).Lane.Changed(PANEL.B)');
  addon.run(15);
  app.look();
  assert.equal(app.bytes, 0);
});

test('a window of another size, a pause and an app just opened each get the panels whole again', () => {
  const { addon, app, rows, shown } = world({ A: 80 });
  addon.lua('ASK({ A = 1 })');
  addon.run(4);
  for (const again of ['GAME.width, GAME.height = 1280, 720  T_fire("DISPLAY_SIZE_CHANGED")', '(...).db.paused = true', '(...).ResendAll()']) {
    app.look();
    const before = app.whole.A;
    addon.lua(again);
    if (again.includes('paused')) (addon.run(1), addon.lua('(...).db.paused = false'));
    app.held = {};
    addon.run(6);
    app.look();
    assert.equal(app.whole.A, before + 1, again);
    assert.deepEqual(shown('A'), rows('A'), again);
  }
});
