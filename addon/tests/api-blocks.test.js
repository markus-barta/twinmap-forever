// What a panel and a feed of another addon may hold (Api.lua), rule by rule: what goes to the app and what is said.
const { test } = require('node:test');
const assert = require('node:assert');
const { load, panel } = require('./api-world');

test('every block, field and value goes through as it is written', async () => {
  const { sent, said } = await panel(`{
    { type = "heading", text = "H" },
    { type = "text", text = "two\\nlines", tone = "dim" },
    { type = "stats", items = { { label = "a", value = 1.5, note = "n", tone = "good" }, { label = "b", value = { money = 48200 } }, { label = "c", value = { percent = 87.5 } }, { label = "d", value = { seconds = 95 } } } },
    { type = "progress", what = { spell = 3320, text = "S" }, progress = { 8, 20 }, note = "n", tone = "warn" },
    { type = "list", key = "l", title = "L", empty = "E", rows = {
      { key = 5, what = { item = 2862 }, count = 3, value = { rate = { money = 100 }, per = "hour" }, progress = { 1, 2 }, note = "n", tone = "bad", done = true, place = { map = 1453, x = 0.568, y = 0.1623 }, group = "G" },
      { key = "b", what = { quest = 7 }, value = { npc = 1, text = "N" }, done = false, tone = false, note = false, count = false },
      { key = "c", what = { object = 1731, text = "O" }, value = { class = "PRIEST", text = "Pollux" } } } },
    { type = "table", key = "t", title = "T", empty = "E", columns = { { title = "1" }, { title = "2" } }, rows = { { key = 1, tone = "accent", cells = { { place = { map = 1417, x = 0.46, y = 1 }, text = "X" }, 5 } } } },
  }`);
  assert.deepEqual(said, []);
  assert.deepEqual(sent, [
    { type: 'heading', text: 'H' }, { type: 'text', text: 'two\nlines', tone: 'dim' },
    { type: 'stats', items: [{ label: 'a', value: 1.5, note: 'n', tone: 'good' }, { label: 'b', value: { money: 48200 } }, { label: 'c', value: { percent: 87.5 } }, { label: 'd', value: { seconds: 95 } }] },
    { type: 'progress', what: { spell: 3320, text: 'S' }, progress: [8, 20], note: 'n', tone: 'warn' },
    { type: 'list', key: 'l', title: 'L', empty: 'E', rows: [
      { key: '5', what: { item: 2862 }, count: 3, value: { rate: { money: 100 }, per: 'hour' }, progress: [1, 2], note: 'n', tone: 'bad', done: true, place: { map: 1453, x: 56.8, y: 16.23 }, group: 'G' },
      { key: 'b', what: { quest: 7 }, value: { npc: 1, text: 'N' } }, { key: 'c', what: { object: 1731, text: 'O' }, value: { class: 'PRIEST', text: 'Pollux' } }] },
    { type: 'table', key: 't', title: 'T', empty: 'E', columns: [{ title: '1' }, { title: '2' }], rows: [{ key: '1', tone: 'accent', cells: [{ place: { map: 1417, x: 46, y: 100 }, text: 'X' }, 5] }] },
  ]);
});

test('a time of GetTime() is the clock of the PC, the same at every build', async () => {
  const { addon, sent } = await panel('{ { type = "progress", what = { ends = T + 95 }, progress = { from = T - 1, ends = T + 2 } }, { type = "stats", items = { { label = "a", value = { since = T } } } } }', 'T = GetTime()');
  const at = Number(addon.lua('return T')) + 1700000000; // time() in the client is GetTime() and so much, in whole seconds
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a}, not ${b}`);
  near(sent[0].what.ends, at + 95);
  near(sent[0].progress.from, at - 1);
  near(sent[0].progress.ends, at + 2);
  near(sent[1].items[0].value.since, at);
  addon.run(3.3);
  assert.deepEqual(addon.build('A:p'), sent);
});

test('what does not hold is left out and said once, and the rest goes', async () => {
  const { sent, said } = await panel(`{
    { type = "stats", items = { { label = "A", value = 0/0 }, { label = "B", value = 2 }, { label = "C", value = 1/0 }, { value = 1 } } },
    { type = "list", key = "x", rows = { { key = "a", what = "<b>x</b>", colour = "red", tone = "pink", place = { map = 1, x = 2, y = 0 } }, 7, { key = "a", what = "again" }, { what = "no key" }, { key = "e", what = {} } } },
    "text", { type = "progress", what = "x", progress = { 1, 0 } }, { text = "no type" }, { type = "list", key = "x", rows = {} }, { type = "list", key = "y", rows = { a = 1 } },
    { type = "table", key = "t", columns = { { title = "1" } }, rows = { { key = 1, cells = { {}, "b" } } } },
    { type = "stats", items = { { label = "r", value = { rate = 5, per = "week" } }, { label = "i", value = { item = 2.5 } }, { label = "t", value = { currency = 241, text = "Seals" } } } },
  }`);
  assert.deepEqual(sent, [
    { type: 'stats', items: [{ label: 'B', value: 2 }] }, { type: 'list', key: 'x', rows: [{ key: 'a', what: '<b>x</b>' }] },
    { type: 'table', key: 't', columns: [{ title: '1' }], rows: [{ key: '1', cells: ['', 'b'] }] }, { type: 'stats', items: [{ label: 't', value: 'Seals' }] },
    { type: 'cut', shown: 4, of: 9, skipped: 2 },
  ]);
  for (const line of ['block 1 (stats): items: value is not right (1, 3)', 'block 1 (stats): items: label is missing (4)', 'block 2 (list): rows: tone is not right, left out (1)', 'block 2 (list): rows: place is not right, left out (1)',
    'block 2 (list): rows: colour is not known, left out (1)', 'block 2 (list): rows: not a table (2)', 'block 2 (list): rows: the key "a" is there twice (3)', 'block 2 (list): rows: key is missing (4)', 'block 2 (list): rows: what is not right (5)',
    'block 3 (?): this type is not known here, left out', 'block 4 (progress): progress is not right', 'block 6 (list): the key "x" is there twice', 'block 7 (list): rows is not right', 'block 9 (stats): items: value is not right (1, 2)'])
    assert.ok(said.includes(line), `${line}\n${said.join('\n')}`);
  const many = await panel('{ { type = "list", key = 1, rows = R } }', 'R = {} for i = 1, 50 do R[i] = { key = i, what = "x", tone = "pink" } end');
  assert.deepEqual(many.said, ['block 1 (list): rows: tone is not right, left out (1, 2, 3 and 47 more)']);
});

test('texts are plain: no colours, pictures or links, whole characters, and no longer than they may be', async () => {
  const text = async (lua) => (await panel(`{ { type = "text", text = ${lua} } }`)).sent[0]?.text;
  assert.equal(await text('"|cffff0000Red|r |cnGREEN_FONT_COLOR:g|r|TInterface\\\\Icons\\\\x:16|t|A:atlas:1:1|a |Hitem:2862::|h[Stone]|h|Kq1|k end"'), 'Red g [Stone] end');
  assert.equal(await text('"a||b|nc\\td\\0e"'), 'a|b\nc d e');
  assert.equal(await text('"cut |Hitem:1|h[x"'), 'cut item:1[x');
  assert.equal(await text('"citt\\195\\160 \\255\\128\\128\\230\\151\\165 \\230"'), 'città 日');
  assert.equal(await text('("\\128"):rep(600)'), undefined, 'bytes that are no text');
  assert.equal(await text('("\\195\\160"):rep(700)'), 'à'.repeat(600));
  assert.equal((await text('("x"):rep(5000000)')).length, 600);
  const { sent } = await panel('{ { type = "heading", text = L }, { type = "list", key = L, title = L, empty = L, rows = { { key = L, what = L, note = L, group = L, value = { item = 1, text = L } } } } }', 'L = ("x"):rep(700)');
  assert.deepEqual([sent[0].text, sent[1].key, sent[1].title, sent[1].empty].map((t) => t.length), [60, 40, 60, 200]);
  const [row] = sent[1].rows;
  assert.deepEqual([row.key, row.what, row.note, row.group, row.value.text].map((t) => t.length), [40, 200, 200, 60, 60]);
});

test('over a limit a panel is cut and tells of how many', async () => {
  const rows = (n, extra = '') => `(function() local r = {} for i = 1, ${n} do r[i] = { key = i, what = "x"${extra} } end return r end)()`;
  const long = await panel(`{ { type = "list", key = "l", rows = ${rows(312)} }, { type = "stats", items = (function() local r = {} for i = 1, 15 do r[i] = { label = "a", value = i } end return r end)() } }`);
  assert.equal(long.sent.length, 2);
  assert.deepEqual([long.sent[0].rows.length, long.sent[0].of, long.sent[1].items.length, long.sent[1].of], [200, 312, 12, 15]);
  assert.deepEqual(long.said, ['block 1 (list): 312 rows, the first 200 shown', 'block 2 (stats): 15 items, the first 12 shown']);

  const many = await panel('(function() local b = {} for i = 1, 45 do b[i] = { type = "heading", text = "h" } end return b end)()');
  assert.equal(many.sent.length, 31);
  assert.deepEqual(many.sent[30], { type: 'cut', shown: 30, of: 45 });
  assert.deepEqual(many.said, ['45 blocks, the first 30 shown']);

  const wide = await panel('(function() local c, x = {}, {} for i = 1, 11 do c[i], x[i] = { title = "c" }, i end return { { type = "table", key = 1, columns = c, rows = { { key = 1, cells = x } } } } end)()');
  assert.deepEqual([wide.sent[0].columns.length, wide.sent[0].ofColumns, wide.sent[0].rows[0].cells.length, wide.sent[0].of], [8, 11, 8, undefined]);

  const heavy = await panel(`{ { type = "list", key = "l", rows = ${rows(200, ', note = ("n"):rep(200)')} }, { type = "heading", text = "after" } }`);
  assert.ok(JSON.stringify(heavy.sent).length <= 24000 + 150, `${JSON.stringify(heavy.sent).length} bytes`);
  assert.ok(heavy.sent[0].rows.length > 80);
  assert.equal(heavy.sent[0].of, 200);
  assert.deepEqual(heavy.sent[1], { type: 'cut', shown: 1, of: 2 });
  assert.match(heavy.said[0], /over 24 KB/);
});

test('a block this Twinmap does not know, or the app is too old for, gives its fallback', async () => {
  const { addon, sent } = await panel(`{ { type = "chart", key = "c", points = { 1, 2 }, fallback = { type = "pie", fallback = { type = "text", text = "Best hour: 22g" } } }, { type = "chart", fallback = 5 },
    { type = "heading", text = "H", fallback = { type = "text", text = "T" } } }`);
  assert.deepEqual(sent, [{ type: 'text', text: 'Best hour: 22g' }, { type: 'heading', text: 'H' }, { type: 'cut', shown: 2, of: 3, skipped: 1 }]);
  const headed = (app) => addon.lua(`local ns = ...; ns.ApiTypes.heading.since = "1.12.0"; ns.db.inbox.parts.latest = ${app} return BUILD("A:p")`).includes('"H"');
  assert.deepEqual(['"1.12.0"', '"2.0.0"', '"1.9.1"', 'nil'].map(headed), [true, true, false, false]);
});

test('values the game hides are left out, wherever they are', async () => {
  const { sent, said } = await panel(`{ { type = "list", key = "l", rows = { { key = 1, what = "x", value = SECRET, note = "n" }, { key = 2, what = { money = SECRET } }, { key = SECRET, what = "y" }, { key = 4, what = "z", value = { rate = SECRET, per = "hour" }, progress = { SECRET, 2 } }, SECRET } },
    { type = "heading", text = SECRET }, SECRET }`);
  assert.deepEqual(sent[0], { type: 'list', key: 'l', rows: [{ key: '1', what: 'x', note: 'n' }, { key: '4', what: 'z' }] });
  assert.ok(said.includes('block 1 (list): rows: value is hidden from addons by the game now, left out (1)'), said.join('\n'));
  assert.ok(said.includes('block 2 (heading): text is hidden from addons by the game now'), said.join('\n'));
  assert.equal((await panel('SECRET')).sent, null);
});

test('a feed is one line, with up to twelve more', async () => {
  const addon = await load('V = { value = { money = 5 }, note = "n", tone = "good", lines = { "a", { seconds = 5 }, {} } }  f = me:Feed("f", { title = "F", read = function() return V end })');
  assert.deepEqual(addon.build('A:feed:f'), [{ type: 'feed', value: { money: 5 }, note: 'n', tone: 'good' }, { type: 'lines', lines: ['a', { seconds: 5 }] }]);
  assert.match(addon.report(), /line 3 is not right, left out/);
  addon.lua('V = { value = 1, lines = {} } for i = 1, 20 do V.lines[i] = i end');
  assert.equal(addon.build('A:feed:f')[1].lines.length, 12);
  addon.lua('V = {}');
  assert.equal(addon.lua('return BUILD("A:feed:f")'), null);
  assert.match(addon.report(), /value is missing/);
  addon.lua('V = nil');
  assert.equal(addon.lua('return BUILD("A:feed:f")'), null);
});
