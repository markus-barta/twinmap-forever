// TwinmapAPI.v1 (Api.lua): registering, what there is to choose from, and when an addon's functions are called. What its
// blocks may hold is in api-blocks.test.js, addons that go wrong and the five real panels in api-addons.test.js.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadAddon } = require('./client');
const { DIR, load } = require('./api-world');

test('registering: the folder of an addon there is, once, under its own name; what cannot be gets nil and why', async () => {
  const addon = await load(null);
  for (const [code, why] of [
    ['api.Register("Nobody")', /folder, and there is no Nobody/], ['api.Register()', /folder/], ['api.Register(7)', /folder/], ['api.Register(SECRET)', /folder/],
    ['api.Register("TwinmapForever")', /Twinmap itself/], ['api.Register("Fake")', /passes for Twinmap's own/], ['api.Register("B", { title = "T w-i|cffffffffn|rmap" })', /passes for/],
    ['api.Register("B", "x")', /not a table/], ['api.Register("B", { title = 5 })', /title is not right/],
  ]) {
    const { ok, why: said } = addon.said(code);
    assert.equal(ok, false, code);
    assert.match(said, why, code);
  }
  assert.equal(addon.said('api.Register("A")').ok, true);
  assert.match(addon.said('api.Register("A")').why, /registered already/);
  assert.equal(addon.said('api.Register("B", { title = "Mine" })').ok, true);
  assert.equal(addon.said('api.Register("Plain")').ok, true);
  addon.run(7);
  assert.deepEqual(addon.app.look().sections.ext.addons.map((a) => [a.id, a.title]), [['A', 'The A'], ['B', 'Mine'], ['Plain', 'Plain']]);
});

test('a client with no way to ask for an addon takes any id', async () => {
  const addon = await load(null);
  addon.lua('C_AddOns.GetAddOnInfo = nil');
  assert.equal(addon.said('api.Register("Whoever")').ok, true);
});

test('version, Has, and nothing on trial', async () => {
  const addon = await load(null);
  assert.equal(addon.lua(`local out = { api.version, api.Has("panel"), api.Has("feed"), api.Has("marks"), api.Has("route"), api.Has("chart"), api.Has(), api.Has(SECRET), api.experimental == nil }
    for i, v in ipairs(out) do out[i] = tostring(v) end return table.concat(out, " ")`), '3 true true true true false false false true');
});

test('TwinmapAPI is the one new global name, whatever is done with it', () => {
  const addon = loadAddon(DIR), source = fs.readFileSync(path.join(DIR, 'Api.lua'), 'utf8');
  addon.lua('GAME.addons = { A = "A" }  TwinmapAPI = nil  BEFORE = {}  for k in pairs(_G) do BEFORE[k] = true end');
  assert.equal(addon.lua(`local ns = ...
    assert(load(${JSON.stringify(source)}))("TwinmapForever", ns)
    local me = TwinmapAPI.v1.Register("A")
    local p = me:Panel("p", { title = "P", build = function() return { { type = "list", key = 1, rows = { { key = 1, what = "|x", tone = "no" } } } } end })
    me:Feed("f", { title = "F", read = function() return { value = 1 } end })
    TwinmapAPI.v1.On("link", function() end)
    p:SetTitle("Q") p:SetAvailable(false) p:Remove()
    ns.ApiReport()
    local new = {} for k in pairs(_G) do if not BEFORE[k] then new[#new + 1] = k end end
    return table.concat(new, " ")`), 'TwinmapAPI');
});

test('IsConnected and On("link"): told when it changes, until stopped; one that fails stops nobody', async () => {
  const addon = await load(`APP = false  got = {}
    api.On("link", function() error("theirs") end)
    stop = api.On("link", function(on) got[#got + 1] = tostring(on) end)`);
  const got = () => addon.lua('return table.concat(got, " ")');
  addon.run(2);
  assert.equal(got(), '');
  addon.lua('APP = true');
  addon.run(1);
  assert.equal(got(), 'true');
  assert.equal(addon.lua('return tostring(api.IsConnected())'), 'true');
  addon.lua('APP = false');
  addon.run(1);
  assert.equal(got(), 'true false');
  addon.lua('stop() stop() APP = true');
  addon.run(1);
  assert.equal(got(), 'true false');
  assert.match(addon.report(), /On\("link"\): .*theirs/);
  assert.match(addon.said('api.On("login", print)').why, /no event is called login/);
  assert.match(addon.said('api.On("link")').why, /function/);
});

test('a panel and a feed: what they need, eight of each, and the key free again once removed', async () => {
  const addon = await load('');
  const build = 'build = function() return {} end';
  for (const [code, why] of [
    ['me:Panel("Bad Key", {})', /small letters/], ['me:Panel(5, {})', /small letters/], ['me:Panel(("k"):rep(33), {})', /32/], ['me:Panel("a")', /not a table/], ['me:Panel("a", {})', /title is missing/],
    ['me:Panel("a", { title = "x" })', /build is missing/], ['me:Panel("a", { title = "x", build = 3 })', /build is not right/], [`me:Panel("a", { title = "|cffffffff|r ", ${build} })`, /title is not right/],
    [`me:Panel("a", { title = "Twinmap: pins", ${build} })`, /passes for Twinmap's own/], ['me:Feed("a", { title = "x" })', /read is missing/],
    ['me:Panel("a", setmetatable({}, { __index = function() error("no") end }))', /cannot be read/],
  ]) {
    const { ok, why: said } = addon.said(code);
    assert.equal(ok, false, code);
    assert.match(said, why, code);
  }
  assert.match(addon.report(), /refused: panel a: it cannot be read/);
  addon.lua(`for i = 1, 8 do P = me:Panel("p" .. i, { title = "P", ${build} }) me:Feed("p" .. i, { title = "F", read = function() end }) end`);
  assert.match(addon.said(`me:Panel("p9", { title = "x", ${build} })`).why, /8 panels at most/);
  assert.match(addon.said('me:Feed("p9", { title = "x", read = print })').why, /8 feeds at most/);
  assert.match(addon.said(`me:Panel("p1", { title = "x", ${build} })`).why, /called p1 already/);
  addon.lua('P:Remove() P:Remove() P:Changed()');
  assert.equal(addon.said(`me:Panel("p8", { title = "x", ${build} })`).ok, true);
  addon.lua('P:Remove()');
  assert.match(addon.said(`me:Panel("p8", { title = "x", ${build} })`).why, /called p8 already/, 'the one removed took the new one away');
});

test('what there is to choose from is told to the app: titles, about, and why one is not for this character', async () => {
  const addon = await load(`p = me:Panel("p", { title = "P", about = "All of it.", empty = "None.", nonsense = 1, build = function() return {} end })
    f = me:Feed("f", { title = "F", read = function() return { value = 1 } end })`);
  const all = () => (addon.run(7), addon.app.look().sections.ext.addons[0].all);
  assert.deepEqual(all(), [{ id: 'A:p', kind: 'panel', title: 'P', about: 'All of it.', empty: 'None.' }, { id: 'A:feed:f', kind: 'feed', title: 'F' }]);
  assert.equal(addon.app.sections.ext.v, 3);
  assert.match(addon.report(), /nonsense is not known, left out/);
  assert.equal(addon.said('p:SetTitle("Q")').ok, true);
  assert.match(addon.said('p:SetTitle("Twinmap")').why, /passes for/);
  assert.match(addon.said('p:SetTitle()').why, /title/);
  addon.lua('p:SetAvailable(false, "Not a |cffff0000smith|r.") f:SetAvailable(nil)');
  assert.deepEqual(all().map((s) => [s.title, s.off]), [['Q', 'Not a smith.'], ['F', true]]);
  assert.equal(addon.lua('return BUILD("A:p")'), null, 'one not available was built');
  addon.lua('p:SetAvailable(true) f:Remove()');
  assert.deepEqual(all(), [{ id: 'A:p', kind: 'panel', title: 'Q', about: 'All of it.', empty: 'None.' }]);
});

test('build: {} empties the panel, nil leaves it, an error leaves it and is told to the app until it is right again', async () => {
  const addon = await load('G = function() return { { type = "heading", text = "one" } } end  p = me:Panel("p", { title = "P", build = function() return G() end })');
  const open = () => addon.app.look().held['A:p']?.blocks;
  const now = (code) => {
    addon.lua(`${code} p:Changed()`);
    addon.run(12);
    return open();
  };
  assert.equal(addon.lua('return tostring(p:IsShown())'), 'false');
  addon.lua('(...).receivers.ext({ open = { ["A:p"] = 1 } })');
  addon.run(3);
  assert.equal(addon.lua('return tostring(p:IsShown())'), 'true');
  const one = [{ type: 'heading', text: 'one' }];
  assert.deepEqual(open(), one);
  assert.deepEqual(now('G = function() return nil end'), one);
  assert.deepEqual(now('G = function() error("their mistake") end'), one);
  assert.match(addon.app.sections.ext.addons[0].all[0].err, /^build failed: .*their mistake$/);
  assert.match(addon.report(), /The A \(A\)\n {2}panel p, "P": open, \d+ bytes in 1 messages.*\n {4}build failed: .*their mistake/);
  assert.deepEqual(now('G = function() return {} end'), []);
  assert.equal(addon.app.sections.ext.addons[0].all[0].err, undefined);
  addon.lua('APP = false');
  assert.equal(addon.lua('return tostring(p:IsShown())'), 'false');
});

test('a slow build, or one that keeps failing, is called less often; a slow time alone is let go', async () => {
  const addon = await load(`MS, TOOK, N = 0, 1, 0
    function debugprofilestop() return MS end
    p = me:Panel("p", { title = "P", build = function()
      N, MS = N + 1, MS + TOOK
      if BAD then error("x") end
      return { { type = "stats", items = { { label = "n", value = N } } } }
    end })`);
  addon.lua('local ns = ...; ns.receivers.ext({ open = { ["A:p"] = 1 } }); local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) p:Changed() return tick(...) end');
  const builds = (seconds, code = '') => {
    addon.lua(`${code} N = 0`);
    addon.run(seconds);
    return Number(addon.lua('return N'));
  };
  const fine = builds(20);
  assert.ok(fine >= 10 && fine <= 21, `${fine} builds in 20 s`);
  addon.lua('TOOK = 500');
  while (Number(addon.lua('return MS')) < 500) addon.run(1 / 60);
  assert.ok(builds(5, 'TOOK = 1') >= 2, 'one slow time alone made it wait');
  builds(40, 'TOOK = 50');
  const slow = builds(40);
  assert.ok(slow >= 3 && slow <= 5, `${slow} builds in 40 s at 50 ms: one every ten seconds was due`);
  assert.match(addon.report(), /50\.0 ms the last, now every 10 s at most/);
  builds(30, 'TOOK = 1');
  assert.ok(builds(10) >= 4, 'fast again, it stays slow');
  builds(130, 'BAD = true');
  assert.ok(builds(120) <= 3, 'one that always fails is called on and on');
});

test('a workspace suggested: its columns as written, what does not hold left out and told, three at most', async () => {
  const addon = await load(`me:Panel("planner", { title = "P", build = function() return {} end })
    w = me:Workspace("questing", { title = "Questing", about = "Beside the map", columns = { { "map", width = 65 }, { { "next", height = 25 }, { "my:planner", "guide" } } } })`);
  const all = () => (addon.run(7), addon.app.look().sections.ext.addons[0].all.filter((s) => s.kind === 'workspace'));
  assert.deepEqual(all(), [{ id: 'A:workspace:questing', kind: 'workspace', title: 'Questing', about: 'Beside the map',
    cols: [{ w: 65, cells: [{ p: ['map'] }] }, { cells: [{ h: 25, p: ['next'] }, { p: ['my:planner', 'guide'] }] }] }]);
  const { offersOf } = await import('../../app/src/shared/ext.ts');
  assert.deepEqual(offersOf(addon.app.sections.ext)[0].workspaces[0].columns[1].cells[1].panels, ['ext:A:planner', 'guide'], 'as the app reads it');
  assert.match(addon.report(), /workspace questing, "Questing": suggested$/m);
  assert.doesNotMatch(addon.report(), /^ {4}/m);
  assert.equal(addon.lua('return tostring(api.Has("workspace")) .. tostring(w.Changed) .. tostring(w.IsShown)'), 'truenilnil');

  addon.lua('w:SetTitle("Quests") w:SetAvailable(false, "Not now.")');
  assert.deepEqual(all().map((s) => [s.title, s.off]), [['Quests', 'Not now.']]);
  addon.lua('w:Remove()');
  assert.deepEqual(all(), []);

  // One wrong thing of each kind: the rest goes. A panel the addon has only later is there once it has it.
  assert.equal(addon.said(`me:Workspace("odd", { title = "Odd", columns = {
    { "map", "maps", "map", SECRET, "my:later", width = 400 }, 7, { { "bags", 5, height = "tall" }, { "my:Planner" } }, { "auction" }, { "bank" } } })`).ok, true);
  assert.deepEqual(all()[0].cols, [{ cells: [{ p: ['map'] }] }, { cells: [{ p: ['bags'] }] }, { cells: [{ p: ['auction'] }] }]);
  const report = addon.report();
  for (const said of [/5 columns, the first 4 kept/, /column 1: maps is no panel, left out/, /column 1: map is there twice/, /column 1: 5 cells, the first 4 kept/, /column 1: width is a number up to 100/,
    /column 2: not a table/, /column 3: 5 is no panel/, /column 3: height is a number/, /column 3: my:Planner is no panel/]) assert.match(report, said);

  addon.lua('me:Workspace("late", { title = "Late", columns = { { "my:later" } } })');
  assert.deepEqual(all().map((s) => s.id), ['A:workspace:odd'], 'not suggested with no panel of it there');
  assert.match(addon.report(), /workspace late, "Late": not suggested, no panel of it is there\n {4}columns: this addon has no panel later, left out/);
  addon.lua('me:Panel("later", { title = "L", build = function() return {} end })');
  assert.deepEqual(all().map((s) => s.id), ['A:workspace:odd', 'A:workspace:late']);

  assert.match(addon.said('me:Workspace("none", { title = "N", columns = { { "nope" } } })').why, /nope is no panel/);
  for (const bad of ['', ', columns = 3', ', columns = {}', ', columns = SECRET']) assert.match(addon.said(`me:Workspace("none", { title = "N"${bad} })`).why, /columns/, bad);
  assert.match(addon.said('me:Workspace("none", { title = "Twinmap", columns = { { "map" } } })').why, /passes for/);
  assert.match(addon.said('me:Workspace("late", { title = "L", columns = { { "map" } } })').why, /called late already/);
  assert.equal(addon.said('me:Workspace("third", { title = "3", columns = { { "map" } } })').ok, true);
  assert.match(addon.said('me:Workspace("fourth", { title = "4", columns = { { "map" } } })').why, /3 workspaces at most/);
  const twelve = ['map', 'now', 'next', 'attention', 'pins', 'quests', 'nearby', 'experience', 'shopping', 'guide', 'character', 'bags', 'bank'].map((n) => `"${n}"`).join(', ');
  const more = await load(`me:Workspace("w", { title = "W", columns = { { { ${twelve} } } } })`);
  more.run(7);
  assert.equal(more.app.look().sections.ext.addons[0].all[0].cols[0].cells[0].p.length, 12);
  assert.match(more.report(), /12 panels at most/);
});
