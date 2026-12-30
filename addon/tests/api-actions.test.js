// Buttons and boxes of other addons (TwinmapAPI.v1, the block "actions" and act) and their notices (me:Notice). A click goes
// the real way: the app's own code writes it into the fonts (app/src/main/signal.ts), the addon reads them in the stand-in
// client, runs act once, and says on the strip what became of it; the app reads that with its own code (shared/ext.ts).
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');
const { load } = require('./api-world');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const SIGNAL = 'TwinmapForever_Signal';
const ext = import('../../app/src/shared/ext.ts');

let signal, addons;
before(async () => {
  signal = await import('../../app/src/main/signal.ts');
  addons = fs.mkdtempSync(path.join(os.tmpdir(), 'twinmap-actions-'));
  assert.equal(await signal.installChannel(addons), true);
});
after(() => fs.rmSync(addons, { recursive: true, force: true }));

// The other addon: a panel with a button and a box. act keeps what it was given in CLICKS, with how many arguments.
const THEIRS = `
  CLICKS, ZONE = {}, true
  function CastSpellByName() T_fire("ADDON_ACTION_FORBIDDEN", "A", "CastSpellByName()") end
  me = TwinmapAPI.v1.Register("A")
  p = me:Panel("farm", { title = "Farm", build = function() return {
      { type = "text", text = ZONE and "This zone" or "Everywhere" },
      { type = "actions", items = { { key = "new", label = "New session" }, { key = "zone", label = "Only this zone", check = true, on = ZONE } } },
    } end,
    act = function(...)
      local key, on = ...
      CLICKS[#CLICKS + 1] = key .. (on == nil and "" or "=" .. tostring(on)) .. "/" .. select("#", ...)
      if key == "zone" then ZONE = on end
      if key == "new" and NO then return false, "|cffff0000Nothing|r to count yet" end
      if key == "new" and BOOM then error("boom") end
      if key == "new" and CAST then CastSpellByName("Fireball") end
    end })`;

// A run of the game on the channel's folder, the addon above loaded with ours, and the app listening as it does off the
// strip. send(clicks): what the app sends, its part "act" made by its own code.
async function game() {
  const { extClicks, withMessage, shownOf, actsOf } = await ext;
  const outbox = path.join(addons, SIGNAL, 'outbox.json');
  const was = fs.existsSync(outbox) ? JSON.parse(fs.readFileSync(outbox, 'utf8')) : { seq: 0 };
  fs.writeFileSync(outbox, JSON.stringify({ seq: was.seq, parts: {}, id: 'test', mark: was.mark ?? was.seq, floor: was.seq, at: {}, gone: {} }));
  const addon = loadAddon(DIR, { addons });
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = ${was.seq}, parts = {} }`);
  const start = () => {
    addon.lua(`local ns = ...; GAME.addons = { A = "The A" }; ns.AppRuns = function() return true end ${THEIRS}`);
    addon.fire('PLAYER_LOGIN');
    addon.fire('PLAYER_ENTERING_WORLD');
  };
  start();
  // What the app read last of each section, and the panel put together.
  let seen = 0;
  const parts = new Map(), app = { sections: {}, held: {} };
  const look = () => {
    const all = addon.plain(), blocks = all.slice(seen).map(decodeStrip);
    seen = all.length;
    for (const b of blocks) {
      let p = parts.get(b.section);
      if (p?.version !== b.version) parts.set(b.section, (p = { version: b.version, text: [] }));
      p.text[b.part - 1] = b.text;
      if (Object.keys(p.text).length < b.total) continue;
      const data = JSON.parse(p.text.join(''));
      if (b.section.startsWith('ext_')) app.held = withMessage(app.held, data, 0);
      else app.sections[b.section] = data;
    }
  };
  const hear = () => {
    const [id, seq] = (addon.lua('local i = (...).db.inbox; return (i.id or "") .. " " .. i.seq') || '').split(' ');
    if (id) signal.hear(addons, { id, seq: Number(seq) });
  };
  const run = (seconds) => {
    for (let left = seconds; left > 0; left -= 0.25) (addon.run(Math.min(left, 0.25)), hear(), look());
  };
  const clicks = extClicks();
  let t = 1_000_000
  const send = (parts) => (hear(), signal.send(addons, parts));
  const click = (k, on, r) => send({ act: clicks({ t: ++t, id: 'A:farm', k, ...(on !== undefined && { on }), ...(r !== undefined && { r }) }, t) });
  const got = () => JSON.parse(addon.lua('return (...).Json(CLICKS)'));
  const result = (n = t) => actsOf(app.sections.acts)[n];
  const panel = () => app.held['A:farm'] && shownOf(app.held['A:farm']);
  return { addon, start, run, send, click, got, result, panel, app, last: () => t };
}

test('a click runs act once, with its key and the new state of a box, and the app hears it done', async () => {
  const g = await game();
  g.run(8);
  g.send({ ext: { open: { 'A:farm': 1 } } });
  g.run(8);
  assert.deepEqual(g.panel().blocks[1], { type: 'actions', items: [{ key: 'new', label: 'New session' }, { key: 'zone', label: 'Only this zone', check: true, on: true }] });
  g.click('new');
  g.run(0.5);
  assert.deepEqual(g.got(), [], 'run before the game read the fonts');
  g.run(7);
  assert.deepEqual(g.got(), ['new/2'], 'act gets the key and nothing more but the state');
  assert.deepEqual(g.result(), { s: 'd' });
  g.click('zone', false);
  g.run(8);
  assert.deepEqual(g.got(), ['new/2', 'zone=false/2']);
  assert.deepEqual(g.result(), { s: 'd' });
  assert.equal(g.panel().blocks[0].text, 'Everywhere', 'the panel built again after the click, without the addon asking');
  g.run(30);
  assert.equal(g.got().length, 2, 'run again');
});

test('two clicks within one read both come, each once', async () => {
  const g = await game();
  g.run(8);
  g.send({ ext: { open: { 'A:farm': 1 } } });
  g.run(8);
  g.click('new');
  g.click('zone', false);
  g.run(10);
  assert.deepEqual(g.got(), ['new/2', 'zone=false/2']);
});

test('a click comes once with a /reload between, and one taken before a login is never run after it', async () => {
  const g = await game();
  g.run(8);
  g.send({ ext: { open: { 'A:farm': 1 } } });
  g.run(8);
  g.click('new');
  g.run(8);
  assert.deepEqual(g.got(), ['new/2']);
  g.addon.reload();
  g.start();
  g.run(20);
  assert.deepEqual(g.got(), [], 'run again after the /reload');
  // The app opens the panel again and clicks again: the part has the old click and the new one.
  g.send({ ext: { open: { 'A:farm': 2 } } });
  g.run(8);
  g.click('zone', false);
  g.run(8);
  assert.deepEqual(g.got(), ['zone=false/2'], 'only the new click');
  // The same part told whole again (another history of sends): nothing runs twice.
  g.addon.lua('local ns = ...; ns.receivers.act(ns.db.inbox.parts.act)');
  g.run(2);
  assert.deepEqual(g.got(), ['zone=false/2']);
  // A click read just after a /reload, before the panel is built again: it waits for what the panel offers, and runs once.
  g.addon.reload();
  g.start();
  g.click('new');
  g.run(10);
  assert.deepEqual(g.got(), ['new/2'], 'once (the addon of the test starts its list again at the /reload)');
  assert.deepEqual(g.result(), { s: 'd' });
});

test('in a fight a click waits for its end, and the app hears that it waits; held too long it is not done', async () => {
  const g = await game();
  g.run(8);
  g.send({ ext: { open: { 'A:farm': 1 } } });
  g.run(8);
  g.addon.lua('GAME.combat = true');
  g.click('new');
  g.run(10);
  assert.deepEqual(g.got(), []);
  assert.deepEqual(g.result(), { s: 'f' }, 'the button says it waits for the fight');
  g.addon.lua('GAME.combat = false');
  g.run(1);
  assert.deepEqual(g.got(), ['new/2']);
  assert.deepEqual(g.result(), { s: 'd' });
  g.addon.lua('GAME.combat = true');
  g.click('new');
  g.run(70);
  g.addon.lua('GAME.combat = false');
  g.run(2);
  assert.deepEqual(g.got(), ['new/2'], 'run after a fight of over a minute');
  assert.deepEqual(g.result(), { s: 'x', why: 'fight' });
});

test('no, an error, a protected function, a key not offered: not done, said why; the addon\'s words as plain text', async () => {
  const g = await game();
  g.run(8);
  g.send({ ext: { open: { 'A:farm': 1 } } });
  g.run(8);
  g.addon.lua('NO = true');
  g.click('new');
  g.run(8);
  assert.deepEqual(g.result(), { s: 'x', why: 'no', say: 'Nothing to count yet' });
  g.addon.lua('NO, BOOM = nil, true');
  g.click('new');
  g.run(8);
  assert.deepEqual(g.result(), { s: 'x', why: 'error' });
  assert.match(g.addon.report?.() ?? g.addon.lua('local ns = ...; local out = {} local p = print print = function(s) out[#out + 1] = s end ns.ApiReport() print = p return table.concat(out, "\\n")'), /act failed: .*boom/);
  g.addon.lua('BOOM, CAST = nil, true');
  g.click('new');
  g.run(8);
  assert.deepEqual(g.result(), { s: 'x', why: 'protected' }, 'the game blocked it: not done, never done');
  g.addon.lua('CAST = nil');
  for (const [k, on] of [['gone', undefined], ['new', true], ['zone', undefined]]) {
    const before = g.got().length;
    g.click(k, on);
    g.run(8);
    assert.deepEqual(g.result(), { s: 'x', why: 'gone' }, `${k} ${on}`);
    assert.equal(g.got().length, before, `${k} ${on} ran`);
  }
  // A panel not open: its buttons are nowhere to be clicked.
  g.send({ ext: { open: {} } });
  g.run(8);
  const before = g.got().length;
  g.click('new');
  g.run(8);
  assert.deepEqual(g.result(), { s: 'x', why: 'gone' });
  assert.equal(g.got().length, before);
});

test('no way from a click to a function of the game: Twinmap calls none, act gets plain values', () => {
  const api = fs.readFileSync(path.join(DIR, 'Api.lua'), 'utf8');
  const from = api.indexOf('-- Actions: a button or a box'), to = api.indexOf('-- Notices: a line of an addon');
  assert.ok(from > 0 && to > from);
  const code = api.slice(from, to).replace(/--[^\n]*/g, '');
  // Of the game only a frame of our own, the clock and whether in a fight; the rest is ours (Api.lua, Lane.lua, a frame's own).
  const called = [...new Set([...code.matchAll(/\b([A-Z][A-Za-z]+)\s*\(/g)].map((m) => m[1]))].sort();
  const OURS = ['Changed', 'IsOpen', 'IsSecret', 'Note', 'Num', 'PanelOf', 'Plain', 'RegisterEvent', 'Result', 'SetScript', 'Taken', 'Try'];
  assert.deepEqual(called, [...OURS, 'CreateFrame', 'GetTime'].sort());
  assert.deepEqual([...new Set([...code.matchAll(/\bTry\((\w+)/g)].map((m) => m[1]))].sort(), ['InCombatLockdown', 'tostring']);
  assert.match(code, /coroutine\.resume\(co, job\.key, job\.on\)/);
  assert.doesNotMatch(code, /SecureHandler|SetAttribute|RegisterForClicks|SetScript\("OnClick"/);
});

test('actions: what may be in the block, and a panel with no act has none', async () => {
  const { shownOf } = await ext;
  const addon = await load(`p = me:Panel("p", { title = "P", act = print, build = function() return {
      { type = "actions", items = { { key = "a", label = "A" }, { key = "a", label = "Again" }, { key = "b" }, { key = "c", label = "|cffff0000C|r", check = true, on = false, colour = 1 } } },
      { type = "actions", items = { { key = "c", label = "C again" }, { key = "d", label = "D", check = true, on = true } } },
    } end })
    q = me:Panel("q", { title = "Q", build = function() return { { type = "actions", items = { { key = "a", label = "A" } } }, { type = "text", text = "T" } } end })`);
  const p = addon.build('A:p');
  assert.deepEqual(shownOf({ rev: 1, at: 0, blocks: p }).blocks, [
    { type: 'actions', items: [{ key: 'a', label: 'A' }, { key: 'c', label: 'C', check: true }] },
    { type: 'actions', items: [{ key: 'd', label: 'D', check: true, on: true }] },
  ]);
  assert.deepEqual(addon.build('A:q'), [{ type: 'text', text: 'T' }]);
  const said = addon.report();
  for (const why of [/the key "a" is there twice/, /label is missing/, /colour is not known/, /the key "c" is there twice/, /the panel has no act function, left out/]) assert.match(said, why);
  assert.equal(addon.lua('return tostring(api.Has("actions")) .. tostring(api.Has("notices"))'), 'truetrue');
});

test('a button that is lit, and buttons that are one choice', async () => {
  const { shownOf } = await ext;
  const addon = await load(`p = me:Panel("p", { title = "P", act = print, build = function() return {
      { type = "actions", items = { { key = "a", label = "A", on = true }, { key = "b", label = "B", on = false } } },
      { type = "actions", pick = true, items = { { key = "zone", label = "Zone", on = true }, { key = "all", label = "Global" } } },
      { type = "actions", pick = "yes", items = { { key = "c", label = "C" } } },
    } end })`);
  assert.deepEqual(shownOf({ rev: 1, at: 0, blocks: addon.build('A:p') }).blocks, [
    { type: 'actions', items: [{ key: 'a', label: 'A', on: true }, { key: 'b', label: 'B' }] },
    { type: 'actions', pick: true, items: [{ key: 'zone', label: 'Zone', on: true }, { key: 'all', label: 'Global' }] },
    { type: 'actions', items: [{ key: 'c', label: 'C' }] },
  ]);
  assert.match(addon.report(), /pick is not right, left out/);
  assert.equal(addon.lua('return tostring(api.Has("pick")) .. api.version'), 'true3');
});

test('notices: up, changed, taken away; three at once and six a minute at most; none of an addon turned off', async () => {
  const { noticesOf } = await ext;
  const addon = await load('');
  const notices = () => (addon.run(2), noticesOf(addon.app.look().sections.notices));
  assert.deepEqual(addon.said('me:Notice("done", { text = "Crafting |cff00ff00queue|r finished", tone = "good" })'), { ok: true });
  assert.deepEqual(addon.said('me:Notice("rare", { text = "Rigger is up", place = { map = 1436, x = 0.5, y = 0.25 }, link = 1 })'), { ok: true });
  assert.deepEqual(notices(), [
    { id: 'A:done', text: 'Crafting queue finished', tone: 'good' },
    { id: 'A:rare', text: 'Rigger is up', place: { map: 1436, x: 50, y: 25 } },
  ]);
  assert.deepEqual(addon.said('me:Notice("done", { text = "Crafting queue finished", tone = "good" })'), { ok: true }, 'the same again costs nothing');
  assert.deepEqual(addon.said('me:Notice("bags", { text = "Bags full" })'), { ok: true });
  assert.match(addon.said('me:Notice("four", { text = "Four" })').why, /3 notices at most/);
  assert.match(addon.said('me:Notice("x", { tone = "good" })').why, /text is missing/);
  assert.match(addon.said('me:Notice("X Y", { text = "x" })').why, /small letters/);
  assert.deepEqual(addon.said('me:Notice("bags")'), { ok: true });
  assert.deepEqual(notices().map((n) => n.id), ['A:done', 'A:rare']);
  // Changed over and over: six new or changed a minute, then refused until the minute is over.
  const tries = [1, 2, 3, 4, 5].map((i) => addon.said(`me:Notice("rare", { text = "Rigger, ${i}" })`).ok);
  assert.deepEqual(tries, [true, true, true, false, false], 'three up so far, then three changes');
  assert.match(addon.report(), /6 new or changed notices a minute at most/);
  assert.match(addon.report(), /notice rare: "Rigger, 3"/);
  addon.run(61);
  assert.equal(addon.said('me:Notice("rare", { text = "Rigger, 6" })').ok, true);
  // Turned off in the app: not sent; taken away all: an empty list, so the app drops what it had.
  addon.lua('(...).receivers.ext({ open = {}, off = { "A" } })');
  assert.deepEqual(notices(), []);
  addon.lua('(...).receivers.ext({ open = {} }) me:Notice("done") me:Notice("rare")');
  assert.deepEqual(notices(), []);
});

// Rows to select (M39-F2): a list, buttons for its row and one of the whole panel.
const ROWS = THEIRS.replace('{ type = "text", text = ZONE and "This zone" or "Everywhere" },', `{ type = "list", key = "alts", rows = ALTS, select = true },
      { type = "actions", row = "alts", items = { { key = "bags", label = "Bags" } }, fallback = { type = "text", text = "Old app" } },`)
  .replace('local key, on = ...', 'local key, on, row = ... if row then key = key .. ":" .. type(row) .. ":" .. row end')
  .replace('CLICKS, ZONE = {}, true', 'CLICKS, ZONE = {}, true ALTS = { { key = "Ysolde", what = "Ysolde" }, { key = 12, what = "Twelve" } }');

test('a button for a row: act gets the key of the row, and is never called without one that is there', async () => {
  const { shownOf, actsOf } = await ext;
  const addon = await load(ROWS.replace('me = TwinmapAPI.v1.Register("A")', ''));
  const blocks = () => shownOf(addon.app.look().held['A:farm']).blocks;
  const got = () => JSON.parse(addon.lua('return (...).Json(CLICKS)'));
  let t = 0;
  const act = (more) => (addon.lua(`(...).receivers.act({ { t = ${++t}, id = "A:farm", ${more} } })`), addon.run(3), actsOf(addon.app.look().sections.acts)[t]);
  // An app of before says nothing of rows: no such buttons, what the addon gave in their place, the rest as always.
  addon.lua('(...).receivers.ext({ open = { ["A:farm"] = 1 } })');
  addon.run(8);
  assert.deepEqual(blocks().map((b) => b.type), ['list', 'text', 'actions']);
  assert.deepEqual(act('k = "bags"'), { s: 'x', why: 'gone' });
  // The same panel once the app does: built again without the addon asking.
  addon.lua('(...).receivers.ext({ open = { ["A:farm"] = 1 }, row = true })');
  addon.run(8);
  assert.deepEqual(blocks().slice(0, 2), [
    { type: 'list', key: 'alts', select: true, rows: [{ key: 'Ysolde', what: 'Ysolde' }, { key: '12', what: 'Twelve' }] },
    { type: 'actions', row: 'alts', items: [{ key: 'bags', label: 'Bags' }] },
  ]);
  for (const wrong of ['k = "bags"', 'k = "bags", r = "Nobody"', 'k = "bags", r = 12', 'k = "bags", r = "Ysolde", on = true', 'k = "new", r = "Ysolde"'])
    assert.deepEqual(act(wrong), { s: 'x', why: 'gone' }, wrong);
  assert.deepEqual(got(), []);
  assert.deepEqual(act('k = "bags", r = "Ysolde"'), { s: 'd' });
  assert.deepEqual(act('k = "bags", r = "12"'), { s: 'd' });
  assert.deepEqual(act('k = "new"'), { s: 'd' });
  assert.deepEqual(got(), ['bags:string:Ysolde/3', 'bags:string:12/3', 'new/2'], 'the row as a text; with no row nothing more than before');
  // Read in a fight, and the row gone by its end: not done.
  addon.lua('GAME.combat = true');
  assert.deepEqual(act('k = "bags", r = "12"'), { s: 'f' });
  addon.lua('GAME.combat = false table.remove(ALTS) p:Changed()');
  addon.run(5);
  assert.deepEqual(actsOf(addon.app.look().sections.acts)[t], { s: 'x', why: 'gone' });
  assert.equal(got().length, 3);
  // Data that never stops moving does not hold a click back.
  addon.lua('local ns = ...; local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) p:Changed() return tick(...) end');
  assert.deepEqual(act('k = "bags", r = "Ysolde"'), { s: 'd' });
});

test('buttons for a row that cannot be are left out and said: no such list, a box, pick', async () => {
  const addon = await load(`p = me:Panel("farm", { title = "Farm", act = function() end, build = function() return {
    { type = "list", key = "plain", rows = { { key = 1, what = "One" } } },
    { type = "actions", row = "plain", items = { { key = "a", label = "A" } } },
    { type = "actions", row = {}, items = { { key = "b", label = "B" } } },
    { type = "actions", row = "after", pick = true, items = { { key = "c", label = "C" }, { key = "d", label = "D", check = true } } },
    { type = "table", key = "after", select = true, columns = { { title = "Zone" } }, rows = { { key = 1, cells = { "Felwood" } } } },
  } end })`);
  addon.lua('(...).receivers.ext({ open = { ["A:farm"] = 1 }, row = true })');
  addon.run(8);
  const { shownOf } = await ext, { blocks, missing } = shownOf(addon.app.look().held['A:farm']);
  assert.deepEqual(blocks.map((b) => [b.type, b.items?.map((i) => i.key)]), [['list', undefined], ['actions', ['c']], ['table', undefined]]);
  assert.deepEqual([blocks[1].pick, missing], [undefined, undefined]);
  const report = addon.report();
  for (const said of [/buttons for a row of "plain", left out: no list or table has that key and select/, /row is not right/, /pick is not for the buttons of a row/, /the box "d" is left out/]) assert.match(report, said);
});

test('a heading that folds goes with its key; without one it stays a heading, and it is said', async () => {
  const addon = await load(`p = me:Panel("farm", { title = "Farm", build = function() return {
    { type = "heading", key = "now", text = "Now", fold = true }, { type = "text", text = "One" }, { type = "heading", text = "Past", fold = true },
  } end })`);
  addon.lua('(...).receivers.ext({ open = { ["A:farm"] = 1 } })');
  addon.run(8);
  const { shownOf } = await ext;
  assert.deepEqual(shownOf(addon.app.look().held['A:farm']).blocks, [{ type: 'heading', key: 'now', text: 'Now', fold: true }, { type: 'text', text: 'One' }, { type: 'heading', text: 'Past' }]);
  assert.match(addon.report(), /a heading that folds needs a key/);
  assert.equal(addon.lua('return tostring(api.Has("fold"))'), 'true');
});

test('a panel with buttons clicked over and over, and notices changing: the position is no later than with none', async () => {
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
  const busy = await load(`${THEIRS.replace('me = TwinmapAPI.v1.Register("A")', '')} N = 0`, { start: false });
  busy.fire('PLAYER_ENTERING_WORLD');
  busy.lua('(...).receivers.ext({ open = { ["A:farm"] = 1 } })');
  // A click every 10 frames, a notice changed at every frame (most refused by the brake).
  const many = late(busy, `N = N + 1 if N % 10 == 0 then ns.receivers.act({ { t = N, id = "A:farm", k = "new" } }) end me:Notice("n", { text = "N " .. N })`);
  if (process.env.SHOW) console.log({ alone, many, clicks: busy.lua('return #CLICKS') });
  assert.ok(Number(busy.lua('return #CLICKS')) > 100, 'the clicks ran');
  assert.ok(many <= alone + 3, `${many} frames with clicks and notices, ${alone} without`);
});
