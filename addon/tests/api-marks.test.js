// The marks of other addons (TwinmapAPI.v1, me:Marks): asked for the maps the app has in sight, checked here and again by
// the app's own code (app/src/shared/ext.ts), and the position no later for 500 of them changing at every frame.
const { test } = require('node:test');
const assert = require('node:assert');
const { load } = require('./api-world');

const ext = import('../../app/src/shared/ext.ts');

// An addon with a set of marks: n on each map asked, MARKS[map] what it gives, CALLS the maps asked of it in order.
const SET = (n = 3) => `CALLS = {}
  GetFileIDFromPath = function(path) return path == "Interface\\\\Icons\\\\INV_Misc_Book_09" and 133741 or nil end
  m = me:Marks("books", { title = "Books", icon = "Interface\\\\Icons\\\\INV_Misc_Book_09", about = "Books to read", build = function(map)
    CALLS[#CALLS + 1] = map
    if MARKS and MARKS[map] ~= nil then return MARKS[map] end
    local out = {}
    for i = 1, ${n} do out[i] = { key = "b" .. i, x = i / 1000, y = 0.5, title = "Book " .. i, note = i == 1 and (N and "seen " .. N or "On the table") or nil, icon = i == 2 and 134939 or nil } end
    return out
  end })`;
const ASK = (open, maps) => `(...).receivers.ext({ open = { ${open.map((id) => `["${id}"] = 1`).join(', ')} }, maps = { ${maps.join(', ')} } })`;

test('marks: Has, what there is to choose from with the picture, and what cannot be', async () => {
  const addon = await load(SET());
  assert.equal(addon.lua('return tostring(api.Has("marks"))'), 'true');
  addon.run(6);
  const [a] = addon.app.look().sections.ext.addons;
  assert.deepEqual(a.all.find((s) => s.kind === 'marks'), { id: 'A:marks:books', kind: 'marks', title: 'Books', about: 'Books to read', icon: 133741 });
  const { offersOf } = await ext;
  assert.deepEqual(offersOf(addon.app.sections.ext)[0].marks, [{ id: 'A:marks:books', title: 'Books', about: 'Books to read', icon: 133741 }]);
  for (const [code, why] of [
    ['me:Marks("x", { title = "X", build = print })', /icon is missing/],
    ['me:Marks("x", { title = "X", icon = "Interface\\\\Nothing", build = print })', /icon is not right/],
    ['me:Marks("x", { title = "X", icon = 1 })', /build is missing/],
    ['me:Marks("books", { title = "X", icon = 1, build = print })', /marks called books already/],
    ['me:Marks("X", { title = "X", icon = 1, build = print })', /small letters/],
    ['me:Marks("x", { title = "Twinmap pins", icon = 1, build = print })', /passes for Twinmap/],
  ]) assert.match(addon.said(code).why ?? '', why, code);
});

test('marks are built for each map in sight, once a set, and only while their layer is on; the app takes them as they are', async () => {
  const addon = await load(SET());
  addon.run(10);
  assert.equal(addon.lua('return #CALLS'), '0', 'built with nothing asked');
  addon.lua(ASK(['A:marks:books'], [1453, 1429]));
  addon.run(4);
  assert.equal(addon.lua('return table.concat(CALLS, " ")'), '1453 1429');
  const { marksOf } = await ext;
  const shown = marksOf(addon.app.look().held['A:marks:books']).marks;
  assert.equal(shown.length, 6);
  assert.deepEqual(shown[0], { key: 'b1', map: 1453, x: 0.1, y: 50, title: 'Book 1', note: 'On the table' });
  assert.deepEqual(shown[1], { key: 'b2', map: 1453, x: 0.2, y: 50, title: 'Book 2', icon: 134939 });
  assert.equal(shown[3].map, 1429);

  // Other maps in sight: built again for those, and nothing of the maps gone.
  addon.lua(`CALLS = {} ${ASK(['A:marks:books'], [1437])}`);
  addon.run(4);
  assert.equal(addon.lua('return table.concat(CALLS, " ")'), '1437');
  assert.deepEqual([...new Set(marksOf(addon.app.look().held['A:marks:books']).marks.map((m) => m.map))], [1437]);

  // The layer off in the app: not built any more, whatever changes.
  addon.lua(`CALLS = {} ${ASK([], [1437])} m:Changed()`);
  addon.run(4);
  assert.equal(addon.lua('return #CALLS'), '0');
});

test('marks that do not hold are left out and said, the rest goes; over 500 on a map the first 500', async () => {
  const addon = await load(`${SET()}
    MARKS = { [1] = { { key = "a", x = 0.5, y = 0.5 }, { key = "b", x = 2, y = 0.5 }, { x = 0.1, y = 0.1 }, { key = "a", x = 0.2, y = 0.2 },
      { key = "c", x = 0.3, y = 0.3, title = "|cffff0000Red|r", icon = "nowhere", colour = "red" } }, [2] = {}, [3] = "no" }
    MARKS[4] = {} for i = 1, 520 do MARKS[4][i] = { key = i, x = 0.5, y = i / 1000 } end`);
  addon.lua(ASK(['A:marks:books'], [1, 2, 3, 4]));
  addon.run(30);
  const { marksOf } = await ext;
  const marks = marksOf(addon.app.look().held['A:marks:books']).marks;
  assert.deepEqual(marks.filter((m) => m.map === 1).map((m) => [m.key, m.title]), [['a', undefined], ['c', 'Red']]);
  assert.equal(marks.filter((m) => m.map === 4).length, 500);
  const said = addon.report();
  for (const why of [/map 1: marks: x is missing|map 1: marks: x is not right/, /key is missing/, /the key "a" is there twice/, /icon is not right, left out/, /colour is not known/, /map 3: build gave no list of marks/, /520 marks, the first 500 shown/]) assert.match(said, why);
});

test('a build that fails says why and the other sets go on; a set taken away goes out no more', async () => {
  const addon = await load(`${SET()}
    bad = me:Marks("bad", { title = "Bad", icon = 1, build = function(map) error("no map " .. map) end })`);
  addon.lua(ASK(['A:marks:books', 'A:marks:bad'], [1453]));
  addon.run(6);
  assert.equal(addon.app.look().held['A:marks:books'].blocks[0].rows.length, 3);
  assert.match(addon.report(), /build failed: .*no map 1453/);
  addon.lua('m:Remove() CALLS = {}');
  addon.run(4);
  assert.equal(addon.lua('return #CALLS'), '0');
});

test('500 marks changing at every frame: they all come, under the cap, and the position is no later than with none', async () => {
  const late = (addon, every) => {
    addon.lua(`local ns = ...; local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) ${every} return tick(...) end`);
    addon.run(20);
    addon.app.look();
    let worst = 0;
    for (let i = 1; i <= 60; i++) {
      addon.lua(`GAME.x = 0.6 + ${i} * 0.0005`);
      const x = Math.round((60 + i * 0.05) * 100) / 100;
      for (let frames = 1; frames <= 60; frames++) {
        addon.run(1 / 60);
        worst = Math.max(worst, frames);
        addon.app.pos = [];
        if (addon.app.look().pos.includes(x)) break;
      }
    }
    return worst;
  };
  const none = await load(null, { start: false });
  none.fire('PLAYER_ENTERING_WORLD');
  const alone = late(none, '');
  const busy = await load(`${SET(250)} N = 0`, { start: false });
  busy.fire('PLAYER_ENTERING_WORLD');
  busy.lua(ASK(['A:marks:books'], [1453, 1429]));
  const sent = () => Number(busy.lua('local n = 0 for id, p in pairs(LANE) do n = n + (p.bytes or 0) end return n'));
  const before = sent();
  const many = late(busy, 'N = N + 1 m:Changed()');
  const { marksOf } = await ext;
  const marks = marksOf(busy.app.look().held['A:marks:books']).marks;
  assert.equal(marks.length, 500);
  const bytes = sent() - before, seconds = 20 + 60 * 0.6; // at most: the run before and the frames of the 60 steps
  if (process.env.SHOW) console.log({ alone, many, bytes });
  assert.ok(bytes <= 2000 * seconds + 4000, `${bytes} bytes: over the cap`);
  assert.ok(many <= alone + 3, `${many} frames with 500 marks, ${alone} without`);
});
