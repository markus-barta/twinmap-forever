// The Guide surface of TwinmapAPI.v1 (M35-F11): an addon gives its own guide, which reaches the Guide panel the way the
// guides Twinmap reads by itself do (Guide.lua, the same sections), through the same check. The rules of docs/api.md,
// "A guide", one by one.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./api-world');

const app = import('../../app/src/shared/guide.ts');
// The stand-in of Polestar of guide.test.js: one of the guide addons Twinmap reads, with a guide open.
const POLESTAR = /const POLESTAR = `([\s\S]*?)`;/.exec(fs.readFileSync(path.join(__dirname, 'guide.test.js'), 'utf8'))[1];

// A guide of three steps. STEP: the step on; OPEN: whether the player follows it; CALLS: what the app's commands did.
const HERBS = `
  STEP, CALLS, OPEN = 2, {}, true
  STEPS = {
    { title = "Train |cff00ff00Apprentice|r Herbalism", lines = { { kind = "train", text = "Herbalism", done = true } }, place = { map = 1453, x = 0.5, y = 0.25 } },
    { title = "Peacebloom and Silverleaf", note = "Around the lake.", lines = { { kind = "collect", text = "Peacebloom", progress = { 3, 20 } }, { text = "Silverleaf" } } },
    { title = "Earthroot", level = 15, chapter = "50-100", lines = {} },
  }
  guide = me:Guide("herbs", {
    title = "Herbalism", about = "From 1 to 300.",
    guide = function() if OPEN then return { id = "herbs-1", title = "Herbalism 1-300", group = "Professions", steps = STEPS } end end,
    live = function()
      local states = {}
      for i = 1, #STEPS do states[i] = i < STEP and "done" or i == STEP and "current" or "next" end
      return { current = STEP, states = states, lines = { [2] = { {}, { done = true } } }, target = { map = 1453, x = 0.4, y = 0.6, label = "Peacebloom", kind = "collect" } }
    end,
    guides = function() return { { id = "herbs-1", title = "Herbalism 1-300", group = "Professions", levels = { 1, 60 } }, { id = "mining", title = "Mining" } } end,
    commands = {
      next = function() CALLS[#CALLS + 1] = "next" STEP = STEP + 1 guide:Changed() end,
      ["goto"] = function(n) CALLS[#CALLS + 1] = "goto " .. n STEP = n guide:Changed() end,
      guide = function(id) CALLS[#CALLS + 1] = "guide " .. id end,
    },
  })`;

const sections = (addon, seconds = 12) => (addon.run(seconds), addon.app.look().sections);
const command = (addon, value) => (addon.lua(`local ns = ...; ns.receivers.guidecmd(${value})`), addon.run(0.1));
const calls = (addon) => addon.lua('return table.concat(CALLS, ",")');

test('an addon gives its guide, and it goes to the app as the guides Twinmap reads do, under its name', async () => {
  const addon = await load(HERBS);
  const s = sections(addon);
  assert.deepEqual(s.guide, {
    src: 'The A', id: 'herbs-1', title: 'Herbalism 1-300', group: 'Professions', cmds: ['next', 'goto', 'guide'],
    steps: [
      { n: 1, title: 'Train Apprentice Herbalism', lines: [{ k: 'train', t: 'Herbalism', d: 1 }], at: { m: 1453, x: 50, y: 25 } },
      { n: 2, title: 'Peacebloom and Silverleaf', note: 'Around the lake.', lines: [{ k: 'collect', t: 'Peacebloom', c: [3, 20] }, { k: 'note', t: 'Silverleaf' }] },
      { n: 3, title: 'Earthroot', ch: '50-100', lv: 15, lines: [] },
    ],
  });
  assert.deepEqual(s.guidelive, { id: 'herbs-1', cur: 2, st: 'dcn', ln: [[2, [0], [1]]], target: { m: 1453, x: 40, y: 60, label: 'Peacebloom', k: 'collect' } });
  assert.deepEqual(s.guides, { src: 'The A', list: [{ id: 'herbs-1', title: 'Herbalism 1-300', group: 'Professions', lo: 1, hi: 60 }, { id: 'mining', title: 'Mining' }] });
  assert.deepEqual(s.ext.addons[0].all, [{ id: 'A:guide:herbs', kind: 'guide', title: 'Herbalism', about: 'From 1 to 300.' }]);

  // The app's own reading of the three sections: all of it is there.
  const g = (await app).guideFrom(s.guide, s.guidelive, s.guides);
  assert.equal(g.kind, 'guide');
  assert.equal(g.source, 'The A');
  assert.deepEqual(g.steps.map((st) => st.state), ['done', 'current', 'next']);
  assert.deepEqual(g.steps[1].lines.map((l) => l.done), [false, true]);
  assert.deepEqual(g.guides.map((c) => c.id), ['herbs-1', 'mining']);
  assert.equal(addon.lua('return tostring(guide:IsShown())'), 'true');
  assert.doesNotMatch(addon.report(), /^ {4}/m, 'nothing left out');
});

test("an addon's guide comes before the guide addons Twinmap reads, while the player follows it", async () => {
  const addon = await load(HERBS, { before: POLESTAR });
  assert.equal(sections(addon).guide.src, 'The A');
  addon.lua('OPEN = false guide:Changed("guide")');
  assert.equal(sections(addon).guide.src, 'Polestar', 'none of ours open: the one of Polestar');
  assert.equal(addon.lua('return tostring(guide:IsShown())'), 'false');
  addon.lua('OPEN = true guide:Changed("guide")');
  assert.equal(sections(addon).guide.src, 'The A');
});

test("the app's commands reach the addon's own functions once, at a frame after, with the step's number", async () => {
  const addon = await load(HERBS);
  sections(addon);
  command(addon, '{ t = 1, c = "next", g = "herbs-1" }');
  command(addon, '{ t = 1, c = "next", g = "herbs-1" }'); // the same again
  command(addon, '{ t = 2, c = "goto", g = "herbs-1", n = 1 }');
  command(addon, '{ t = 3, c = "goto", g = "herbs-1", n = 7 }'); // no such step
  command(addon, '{ t = 4, c = "skip", g = "herbs-1" }'); // a command it has not
  command(addon, '{ t = 5, c = "next", g = "another" }'); // on another guide
  command(addon, '{ t = 6, c = "guide", to = "mining" }');
  assert.equal(calls(addon), 'next,goto 1,guide mining');
  assert.equal(sections(addon, 2).guidelive.cur, 1, 'Changed() sends the step that moved');
});

test('what does not hold is left out and said in /twinmap api, the rest goes, the states with the steps that stay', async () => {
  const addon = await load(`${HERBS}
    STEPS[2] = { note = "no title", lines = {} }
    STEPS[4] = { n = 1, title = "A number twice" }
    STEPS[3].lines = { { kind = "fish", text = "Earthroot" }, { kind = "kill" }, "nonsense" }
    STEPS[3].place = { map = 1453, x = 40, y = 2 }`);
  const s = sections(addon);
  assert.deepEqual(s.guide.steps, [
    { n: 1, title: 'Train Apprentice Herbalism', lines: [{ k: 'train', t: 'Herbalism', d: 1 }], at: { m: 1453, x: 50, y: 25 } },
    { n: 3, title: 'Earthroot', ch: '50-100', lv: 15, lines: [{ k: 'note', t: 'Earthroot' }] },
  ]);
  assert.equal(s.guidelive.st, 'dn', 'the state of the step left out is left out too');
  const report = addon.report();
  for (const said of ['step 2: title is missing', 'step 4: n 1 is there twice, left out', 'step 3: lines: kind is not right, left out (1)', 'step 3: lines: text is missing', 'step 3: place is not right, left out']) {
    assert.ok(report.includes(said), `${said}\n${report}`);
  }
});

test('a guide that fails says so to the app and in /twinmap api, until it works; a command that fails stops nothing', async () => {
  const addon = await load(`${HERBS} BROKEN = true
    broken = me:Guide("broken", { title = "Broken", guide = function() if BROKEN then error("no steps") end return { id = "b", steps = { { title = "One" } } } end,
      commands = { next = function() error("no next") end } })`);
  let s = sections(addon);
  assert.equal(s.guide.src, 'The A', 'the first, which works, is followed');
  addon.lua('OPEN = false guide:Changed("guide")');
  s = sections(addon);
  const broken = () => s.ext.addons[0].all.find((g) => g.id === 'A:guide:broken');
  assert.match(broken().err, /guide failed: .*no steps/);
  assert.match(addon.report(), /guide broken, "Broken": .*guide failed/);
  addon.lua('BROKEN = false broken:Changed("guide")');
  s = sections(addon);
  assert.equal(s.guide.id, 'b');
  assert.equal(broken().err, undefined);
  command(addon, '{ t = 1, c = "next", g = "b" }');
  assert.equal(sections(addon, 2).guide.id, 'b');
});

test('turned off in the app, not available or removed: the guide is not followed, and the app is told so', async () => {
  const addon = await load(HERBS);
  assert.equal(sections(addon).guide.id, 'herbs-1');
  addon.lua('(...).receivers.ext({ open = {}, off = { "A" } })');
  assert.deepEqual(sections(addon).guide, { none: true });
  assert.match(addon.report(), /turned off in the app/);
  addon.lua('(...).receivers.ext({ open = {} })');
  assert.equal(sections(addon).guide.id, 'herbs-1');
  addon.lua('guide:SetAvailable(false, "Not a herbalist.")');
  let s = sections(addon);
  assert.deepEqual(s.guide, { none: true });
  assert.equal(s.ext.addons[0].all[0].off, 'Not a herbalist.');
  addon.lua('guide:SetAvailable(true)');
  assert.equal(sections(addon).guide.id, 'herbs-1');
  addon.lua('guide:Remove()');
  s = sections(addon);
  assert.deepEqual(s.guide, { none: true });
  assert.equal(addon.said('me:Guide("herbs", { title = "Again", guide = function() end })').ok, true, 'its key is free again');
});

test('what a guide needs: Has("guide"), a title, a guide function, four at most, a key as for a panel', async () => {
  const addon = await load(null);
  addon.lua('me = api.Register("A")');
  assert.equal(addon.lua('return tostring(api.Has("guide"))'), 'true');
  assert.match(addon.said('me:Guide("g", { title = "G" })').why, /guide g: guide is missing/);
  assert.match(addon.said('me:Guide("g", { guide = function() end })').why, /title is missing/);
  assert.match(addon.said('me:Guide("g", { title = "Twinmap guide", guide = function() end })').why, /passes for Twinmap/);
  assert.match(addon.said('me:Guide("G", { title = "G", guide = function() end })').why, /small letters/);
  assert.equal(addon.said('me:Guide("g", { title = "G", guide = function() end, commands = { next = 1 } })').ok, true, 'what does not hold is left out');
  for (const key of ['a', 'b', 'c']) assert.equal(addon.said(`me:Guide("${key}", { title = "G", guide = function() end })`).ok, true);
  assert.match(addon.said('me:Guide("e", { title = "G", guide = function() end })').why, /4 guides at most/);
  assert.match(addon.report(), /commands: next is not right, left out/);
});
