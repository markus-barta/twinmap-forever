// Addons that use TwinmapAPI.v1 as they are: ones that go wrong in every way, and the five real panels of panels/, all the
// way to what the app's own code (app/src/shared/ext.ts) makes of the strip.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./api-world');
const { LIBRARY, REAL } = require('./broker-world');

// Each a panel of an addon of its own: what its build does, and what it is told.
const WRONG = {
  error: ['error("boom")', /build failed: .*boom/], errorTable: ['error({})', /build failed: table/], errorNil: ['error()', /build failed/], errorSecret: ['error(SECRET)', /build failed/],
  errorMean: ['error(setmetatable({}, { __tostring = function() error("again") end }))', /an error with no words/],
  forever: ['error("script ran too long")', /script ran too long/], // how the game ends one that never would
  deep: ['local function f() return 1 + f() end return f()', /build failed: .*overflow/], yields: ['coroutine.yield() return {}', /it yields/],
  text: ['return "text"', /no list of blocks/], number: ['return 5', /no list/], func: ['return print', /no list/], secret: ['return SECRET', /no list/], oneBlock: ['return { type = "heading", text = "x" }', /no list/],
  cycle: ['local b = { type = "chart" } b.fallback = b return { b }', /not known here/], rateCycle: ['local v = { per = "hour" } v.rate = v return { { type = "stats", items = { { label = "a", value = v } } } }', /value is not right/],
  self: ['local b = { type = "list", key = "a" } b.rows = { b } b.what = b return { b }', /rows: what is not right/],
  hugeRows: ['HUGE = HUGE or (function() local r = {} for i = 1, 30000 do r[i] = { key = i, what = "x" } end return r end)() return { { type = "list", key = "l", rows = HUGE } }', /30000 rows, the first 200 shown/],
  hugeBlocks: ['HUGE2 = HUGE2 or (function() local r = {} for i = 1, 30000 do r[i] = {} end return r end)() return HUGE2', /30000 blocks/],
  hugeKeys: ['HUGE3 = HUGE3 or (function() local r = { type = "heading", text = "x" } for i = 1, 30000 do r["k" .. i] = i end return r end)() return { HUGE3 }', /is not known, left out/],
  hugeText: ['return { { type = "text", text = ("|c"):rep(200000) }, { type = "heading", text = ("|H"):rep(100000) } }', /text is not right/],
  codes: ['return { { type = "heading", text = "|cffffffff|r" }, { type = "nope|cffff0000" } }', /text is not right/],
  angry: ['return setmetatable({}, { __index = function() error("trap") end, __len = function() return 5 end })', /cannot be read: .*trap/],
  angryRow: ['return { { type = "list", key = "l", rows = { setmetatable({}, { __index = function() error("trap") end }) } } }', /cannot be read: .*trap/],
  oddKeys: ['return { { type = "heading", text = "x", [{}] = 1, [1.5] = 2, [true] = 3 } }', /a key that is no text/],
  odd: ['return { { type = {}, key = {} }, { type = "list", key = {}, rows = 5 } }', /key is not right/],
};

test('an addon that goes wrong in twenty ways stops nothing, and is told why each time', async () => {
  const addon = await load(null, { start: false });
  addon.lua(`api.Register("A"):Panel("good", { title = "Good", build = function() GOOD = (GOOD or 0) + 1 return { { type = "stats", items = { { label = "n", value = GOOD } } } } end })
    OPEN = { ["A:good"] = 1 }`);
  const ids = Object.keys(WRONG);
  assert.ok(ids.length >= 20);
  for (const id of ids) addon.lua(`GAME.addons.${id} = "${id}" api.Register("${id}"):Panel("p", { title = "P", build = function() ${WRONG[id][0]} end }) OPEN["${id}:p"] = 1`);
  // At every frame each says that it changed.
  addon.lua('local ns = ...; local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) for _, p in pairs(LANE) do ns.Lane.Changed(p) end return tick(...) end');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua('(...).receivers.ext({ open = OPEN })');
  addon.run(6);
  for (let i = 1; i <= 25; i++) {
    addon.lua(`GAME.x = 0.3 + ${i} * 0.001`);
    addon.run(1);
  }
  const app = addon.app.look(), steps = new Set(app.pos);
  assert.ok(steps.size >= 25, `${steps.size} steps of the character seen of 25`);
  assert.ok(app.held['A:good'].blocks[0].items[0].value > 3, 'the good one goes on');
  const report = addon.report();
  for (const id of ids) {
    const own = [];
    for (const line of report.slice(report.indexOf(`${id} (${id})\n`)).split('\n').slice(2)) {
      if (!line.startsWith('    ')) break;
      own.push(line);
    }
    assert.match(own.join('\n'), WRONG[id][1], id);
  }
  assert.ok(!/(^|[^|])\|([^|]|$)/m.test(report), 'a code of the chat in the report');
});

// Their id, and how many rows they have in all.
const FIVE = { 'bank.lua': ['MyBank:stock', 122], 'farming.lua': ['MyFarm:session', 42], 'profession.lua': ['MyProfession:blacksmithing', 6], 'queue.lua': ['MyCrafter:queue', 6], 'rares.lua': ['MyRares:zone', 3] };
const IDS = Object.values(FIVE).map(([id]) => id);
async function five() {
  const addon = await load(null, { start: false });
  addon.lua('CHANGE = {}');
  for (const [file, [id]] of Object.entries(FIVE)) {
    const folder = id.split(':')[0];
    addon.lua(`GAME.addons["${folder}"] = "${folder}"`);
    addon.lua(fs.readFileSync(path.join(__dirname, 'panels', file), 'utf8'));
    addon.lua('CHANGE[#CHANGE + 1] = CRAFTED'); // each has a function of this name, for something that happens to it
  }
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.lua(`(...).receivers.ext({ open = { ${[...IDS, 'MyFarm:feed:hourly'].map((id) => `["${id}"] = 1`).join(', ')} } })`);
  return addon;
}

test('the five panels of the contract reach the app as they are, with nothing to say about them, and follow a change', async () => {
  const addon = await five();
  addon.run(25);
  const app = addon.app.look();
  for (const [id, rows] of Object.values(FIVE)) {
    const { blocks, lost } = app.held[id];
    assert.ok(!lost, id);
    assert.equal(blocks.reduce((n, b) => n + (b.rows?.length ?? 0), 0), rows, id);
    if (id !== 'MyFarm:session') assert.deepEqual(blocks, addon.build(id), id);
  }
  assert.match(addon.report(), /panel session, "Farming": open/);
  assert.ok(!/^ {4}/m.test(addon.report()), addon.report());
  assert.deepEqual(app.sections.ext.addons.map((a) => a.title), ['MyBank', 'My Farm', 'MyProfession', 'MyCrafter', 'MyRares']);
  assert.equal(app.held['MyFarm:feed:hourly'].blocks[0].value.per, 'hour');
  assert.equal(app.held['MyProfession:blacksmithing'].blocks[4].rows[0].place.x, 56.8);

  addon.lua('for _, change in ipairs(CHANGE) do change() end');
  addon.run(12);
  app.look();
  // Gold an hour moves with the clock too: of the farm, the row that changed.
  for (const id of IDS) if (id !== 'MyFarm:session') assert.deepEqual(app.held[id].blocks, addon.build(id), `${id} after a change`);
  assert.equal(app.held['MyFarm:session'].blocks[1].rows[2].count, 39);
});

test('with the five panels, or ten feeds of LibDataBroker, changing at every frame the position is no later than with none', async () => {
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
  const alone = late(none, ''), busy = late(await five(), 'for _, change in ipairs(CHANGE) do change() end');
  // Those of broker-world.js and five more, each with a tooltip of thirty lines.
  const bars = await load(null, { start: false });
  bars.lua(`${LIBRARY}\n${REAL}
    ALL = { BOOKS, COORDS, BAGNON, GOLD, QUESTIE }  N = 0
    for i = 1, 5 do ALL[#ALL + 1] = LDB:NewDataObject("Bar " .. i, { text = i, OnTooltipShow = function(tt) for j = 1, 30 do tt:AddDoubleLine("line " .. j, N) end end }) end`);
  bars.fire('PLAYER_ENTERING_WORLD');
  bars.lua('for _, o in ipairs(ALL) do o.text = "0/1" end');
  bars.run(8);
  const ids = bars.app.look().sections.ext.addons.flatMap((a) => a.all.map((s) => s.id));
  assert.equal(ids.length, 10);
  bars.lua(`(...).receivers.ext({ open = { ${ids.map((id) => `["${id}"] = 1`).join(', ')} } })`);
  const feeds = late(bars, 'N = N + 1 for _, o in ipairs(ALL) do o.text = N .. "/99" end');
  for (const id of ids) assert.ok(Number.parseInt(bars.app.held[id].blocks[0].value) > 100, id);
  if (process.env.SHOW) console.log({ alone, busy, feeds });
  assert.ok(busy <= alone + 3, `${busy} frames with the panels, ${alone} without`);
  assert.ok(feeds <= alone + 3, `${feeds} frames with the feeds, ${alone} without`);
});
