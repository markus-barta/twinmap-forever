// The examples of docs/api/examples/ and the example addon (docs/api/TwinmapForever_Example) as an author would run them:
// through the addon and the strip to what the app's own check (app/src/shared/ext.ts) makes of them. An example of a
// version that is out is never changed: when one fails here, Twinmap broke its promise to the addons written against it.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./api-world');

const DOCS = path.join(__dirname, '..', '..', 'docs', 'api');
const EXAMPLES = path.join(DOCS, 'examples');
const EXAMPLE = path.join(DOCS, 'TwinmapForever_Example');
const ext = import('../../app/src/shared/ext.ts');
const guide = import('../../app/src/shared/guide.ts');

// An addon's files run as the game runs them, with its folder and a table of its own as ... .
function addonCode(folder, title, files) {
  const lua = [`GAME.addons[${JSON.stringify(folder)}] = ${JSON.stringify(title)}`, 'local own = {}'];
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    assert.ok(!source.includes(']==]'), file);
    lua.push(`assert(load([==[${source}]==], "@${path.basename(file)}"))(${JSON.stringify(folder)}, own)`);
  }
  return lua.join('\n');
}

// Every surface the addon offers, opened, built, through the strip and the app's check, twice: as it comes and after a
// change, the maps of MAPS in sight for the marks. Nothing may be refused or left out on the way. Gives the addon and what
// the app shows of each. A guide is not opened: it goes on the sections of the Guide panel, and the app reads it as it
// reads those of the guide addons.
const MAPS = [1429, 1453];
async function throughTheApp(code, game = '') {
  const { shownOf, feedOf, isFeed, isMarks, marksOf } = await ext;
  const { guideFrom } = await guide;
  const addon = await load(null, { start: false, before: `${game}\n${code}` });
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(6);
  const offered = addon.app.look().sections.ext.addons.flatMap((a) => a.all);
  const guides = offered.filter((s) => s.kind === 'guide' && !s.off).map((s) => s.id);
  const open = offered.filter((s) => !s.off && s.kind !== 'guide' && s.kind !== 'workspace').map((s) => s.id);
  assert.ok(open.length + guides.length > 0, 'something is offered');
  addon.lua(`(...).receivers.ext({ open = { ${open.map((id) => `[${JSON.stringify(id)}] = 1`).join(', ')} }, row = true, maps = { ${MAPS.join(', ')} } })`);
  const shown = {};
  for (const round of ['first', 'after a change']) {
    if (round !== 'first') addon.lua('local ns = ... for _, id in ipairs({ ' + open.map((id) => JSON.stringify(id)).join(', ') + ' }) do ns.Lane.Changed(LANE[id]) end');
    addon.run(30);
    const app = addon.app.look();
    for (const id of open) {
      const held = app.held[id];
      assert.ok(held && !held.lost, `${id} came whole (${round})`);
      if (isMarks(id)) {
        const { marks } = marksOf(held), sent = held.blocks.flatMap((b) => b.rows.map((r) => ({ ...r, map: b.key })));
        assert.equal(marks.length, sent.length, `${id}: the app shows every mark (${round})`);
        shown[id] = marks;
      } else if (isFeed(id)) {
        const { feed } = feedOf(held), [{ type, ...sent }, more] = held.blocks;
        assert.deepEqual(feed, { ...sent, ...(more && { lines: more.lines }) }, `${id}: the app shows all of it (${round})`);
        shown[id] = feed;
      } else {
        const { blocks, missing, cut } = shownOf(held);
        assert.equal(missing, undefined, `${id}: a block not known (${round})`);
        assert.equal(cut, undefined, `${id}: cut (${round})`);
        assert.deepEqual(blocks, held.blocks, `${id}: the app shows all of it (${round})`);
        shown[id] = blocks;
      }
    }
    if (guides.length) {
      const { guide: sent, guidelive: live, guides: list } = app.sections;
      const read = guideFrom(sent, live, list);
      assert.equal(read?.kind, 'guide', `the guide is there (${round})`);
      assert.equal(read.steps.length, sent.steps.length, `the app shows every step (${round})`);
      if (live?.st) assert.equal(live.st.length, read.steps.length, `a state for every step (${round})`);
      shown.guide = read;
    }
  }
  const report = addon.report();
  assert.doesNotMatch(report, /refused|^ {4}/m, report);
  return { addon, offered, shown };
}

const VERSIONS = fs.readdirSync(EXAMPLES);
test('there are examples of v1', () => assert.ok(VERSIONS.includes('v1')));

for (const version of VERSIONS) {
  for (const name of fs.readdirSync(path.join(EXAMPLES, version)).filter((f) => f.endsWith('.lua'))) {
    test(`the example ${version}/${name} works as it did`, async () => {
      const file = path.join(EXAMPLES, version, name);
      const folder = /Register\("([^"]+)"/.exec(fs.readFileSync(file, 'utf8'))[1];
      await throughTheApp(addonCode(folder, folder, [file]));
    });
  }
}

test('the example of the six blocks draws the fallback in place of a type it does not have', async () => {
  const { shown } = await throughTheApp(addonCode('MyBlocks', 'MyBlocks', [path.join(EXAMPLES, 'v1', 'blocks.lua')]));
  const blocks = shown['MyBlocks:all'];
  assert.deepEqual(blocks.map((b) => b.type), ['heading', 'text', 'stats', 'progress', 'progress', 'list', 'list', 'table', 'text']);
  assert.equal(blocks.at(-1).text, 'Drawn instead of a block of a later version.');
});

test('the example of marks: those of each map in sight, as they are', async () => {
  const { shown } = await throughTheApp(addonCode('MyMarks', 'MyMarks', [path.join(EXAMPLES, 'v1', 'marks.lua')]));
  assert.deepEqual(shown['MyMarks:marks:chests'], [
    { key: '1', map: 1429, x: 39.5, y: 80.2, title: 'Old chest', note: 'Behind the farm' },
    { key: '3', map: 1453, x: 70.2, y: 45.1, title: 'Lost crate', icon: 136207 },
  ]);
});

test('the example addon offers two panels, a feed, a guide and marks, and its slash command moves them', async () => {
  const toc = fs.readFileSync(path.join(EXAMPLE, 'TwinmapForever_Example.toc'), 'utf8');
  const title = /^## Title: (.*)$/m.exec(toc)[1].trim();
  const files = toc.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((f) => path.join(EXAMPLE, f.trim()));
  // The game turns the path of a picture into the number of its file.
  const code = `GetFileIDFromPath = function(p) return p == "Interface\\\\Icons\\\\INV_Misc_Bone_HumanSkull_01" and 133730 or nil end\n${addonCode('TwinmapForever_Example', title, files)}`;

  // A mage: the panel of rogues is offered, and says why it is not for this one.
  const mage = await throughTheApp(code, 'GAME.class, GAME.money = "MAGE", 4000');
  assert.deepEqual(mage.offered.map((s) => [s.id, s.off]), [
    ['TwinmapForever_Example:session', undefined],
    ['TwinmapForever_Example:pockets', 'Only rogues pick pockets.'],
    ['TwinmapForever_Example:feed:gold-hour', undefined],
    ['TwinmapForever_Example:guide:first-aid', undefined],
    ['TwinmapForever_Example:marks:spots', undefined],
  ]);
  assert.equal(mage.shown.guide.title, 'First Aid 1-115');
  assert.equal(mage.shown.guide.current, 1);
  assert.deepEqual(mage.shown['TwinmapForever_Example:session'], [], 'empty until something happens');

  const rogue = await throughTheApp(code, 'GAME.class, GAME.money = "ROGUE", 4000');
  assert.ok(rogue.offered.every((s) => !s.off));
  const { addon } = rogue;
  for (const what of ['loot', 'loot', 'loot', 'kill', 'kill', 'pick', 'step']) addon.slash(`/twexample ${what}`);
  addon.lua('GAME.money = 9000');
  addon.fire('PLAYER_MONEY');
  addon.run(30);
  const { shownOf, feedOf, marksOf } = await ext, app = addon.app.look();
  const session = shownOf(app.held['TwinmapForever_Example:session']).blocks;
  assert.deepEqual(session.map((b) => b.type), ['heading', 'text', 'stats', 'progress', 'actions', 'list', 'table']);
  assert.equal(session[5].rows.reduce((n, r) => n + r.count, 0), 3, "three things looted");
  assert.equal(session[6].rows.length, 2);
  assert.equal(shownOf(app.held['TwinmapForever_Example:pockets']).blocks[1].rows.length, 1);
  assert.equal(feedOf(app.held['TwinmapForever_Example:feed:gold-hour']).feed.value.per, 'hour');
  const { guideFrom } = await guide, aid = guideFrom(app.sections.guide, app.sections.guidelive, app.sections.guides);
  assert.deepEqual([aid.current, aid.done, aid.steps[1].lines[0].count?.[1]], [2, 1, 40], 'on the second step, the cloth counted');
  addon.lua('(...).receivers.guidecmd({ t = 1, c = "goto", g = "first-aid-1-115", n = 4 })');
  addon.run(3);
  assert.equal(guideFrom(addon.app.look().sections.guide, addon.app.sections.guidelive).current, 4, "the Guide panel's click on a step");
  const spots = marksOf(app.held['TwinmapForever_Example:marks:spots']).marks;
  assert.deepEqual(spots.map((m) => [m.map, m.title]), [[1429, 'Kobold Vermin'], [1429, 'Defias Thug'], [1429, 'Young Wolf']]);
  assert.ok(spots.some((m) => / of the last kills$/.test(m.note ?? '')), 'the kills say on the marks');
  assert.doesNotMatch(addon.report(), /refused|^ {4}/m);
});

test('the example of buttons: a click on the box and on the button as the app sends them, and its lines in Attention', async () => {
  const { shownOf, noticesOf, actsOf } = await ext;
  const { addon } = await throughTheApp(addonCode('MyQueue', 'MyQueue', [path.join(EXAMPLES, 'v1', 'actions.lua')]));
  const look = () => addon.app.look();
  assert.deepEqual(noticesOf(look().sections.notices), [{ id: 'MyQueue:ready', text: 'Rough Sharpening Stone x5 is ready', tone: 'good' }]);
  const rows = () => shownOf(look().held['MyQueue:queue']).blocks[0].rows.map((r) => r.key);
  assert.deepEqual(rows(), ['2862', '2851']);
  addon.lua('(...).receivers.act({ { t = 1, id = "MyQueue:queue", k = "hide", on = true } })');
  addon.run(5);
  assert.deepEqual(rows(), ['2851'], 'what is done hidden');
  assert.deepEqual(shownOf(look().held['MyQueue:queue']).blocks[1].items[1], { key: 'hide', label: 'Hide what is done', check: true, on: true });
  addon.lua('(...).receivers.act({ { t = 2, id = "MyQueue:queue", k = "clear" } })');
  addon.run(5);
  addon.lua('(...).receivers.act({ { t = 3, id = "MyQueue:queue", k = "clear" } })');
  addon.run(5);
  assert.deepEqual(actsOf(look().sections.acts), { 1: { s: 'd' }, 2: { s: 'd' }, 3: { s: 'x', why: 'no', say: 'Nothing is done yet' } });
});

test('the example of rows to select: the button comes with the row, and is not done for one that is gone', async () => {
  const { shownOf, actsOf } = await ext;
  const { addon } = await throughTheApp(addonCode('MyAlts', 'MyAlts', [path.join(EXAMPLES, 'v1', 'select.lua')]));
  const blocks = () => shownOf(addon.app.look().held['MyAlts:alts']).blocks;
  const act = (t, k, r) => (addon.lua(`(...).receivers.act({ { t = ${t}, id = "MyAlts:alts", k = "${k}", r = "${r}" } })`), addon.run(5));
  assert.equal(blocks()[0].select, true);
  act(1, 'bags', 'Ysolde');
  assert.deepEqual([blocks()[2].title, blocks()[2].rows.map((r) => r.key)], ['Bags of Ysolde', ['2592', '2772']]);
  act(2, 'forget', 'Ysolde');
  assert.deepEqual(blocks()[0].rows.map((r) => r.key), ['Brannoc']);
  act(3, 'bags', 'Ysolde');
  assert.deepEqual(actsOf(addon.app.look().sections.acts), { 1: { s: 'd' }, 2: { s: 'd' }, 3: { s: 'x', why: 'gone' } });
});

test('the example addon: its button, its box and its line in Attention when the bags are full', async () => {
  const toc = fs.readFileSync(path.join(EXAMPLE, 'TwinmapForever_Example.toc'), 'utf8');
  const title = /^## Title: (.*)$/m.exec(toc)[1].trim();
  const files = toc.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((f) => path.join(EXAMPLE, f.trim()));
  const code = `GetFileIDFromPath = function() return 133730 end\n${addonCode('TwinmapForever_Example', title, files)}`;
  const { addon } = await throughTheApp(code, 'GAME.class, GAME.money = "ROGUE", 4000');
  const { shownOf, noticesOf, actsOf } = await ext;
  const session = () => shownOf(addon.app.look().held['TwinmapForever_Example:session']).blocks;
  const act = (t, k, on) => (addon.lua(`(...).receivers.act({ { t = ${t}, id = "TwinmapForever_Example:session", k = "${k}"${on === undefined ? '' : `, on = ${on}`} } })`), addon.run(5));
  assert.deepEqual(session(), [], 'empty: no buttons either');
  for (let i = 0; i < 7; i++) addon.slash('/twexample loot');
  addon.run(30);
  assert.deepEqual(session().find((b) => b.type === 'actions').items.map((i) => i.key), ['new', 'quests']);
  assert.deepEqual(noticesOf(addon.app.look().sections.notices).map((n) => [n.id, n.tone]), [['TwinmapForever_Example:bags', 'bad']]);
  act(1, 'quests', true);
  assert.ok(session().find((b) => b.type === 'list').rows.every((r) => r.what.quest), 'only what quests want');
  act(2, 'new');
  assert.deepEqual(session(), [], 'a new session');
  assert.deepEqual(noticesOf(addon.app.look().sections.notices), [], 'bags no longer full');
  act(3, 'new');
  assert.deepEqual(actsOf(addon.app.look().sections.acts)[3], { s: 'x', why: 'gone' }, 'an empty session has no button to press');
});
