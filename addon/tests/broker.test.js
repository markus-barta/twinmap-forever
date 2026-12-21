// The feeds of LibDataBroker (Broker.lua), a rule at a time: what is offered, what goes of it, and when it is read.
const { test } = require('node:test');
const assert = require('node:assert');
const { load } = require('./api-world');
const { LIBRARY, REAL } = require('./broker-world');

// The game with the library and these objects, and the feeds offered after a look.
async function broker(objects = '', { start = true } = {}) {
  const addon = await load(null, { start: false });
  addon.lua(`${LIBRARY}\n${objects}`);
  if (start) {
    addon.fire('PLAYER_ENTERING_WORLD');
    addon.run(6);
  }
  addon.offers = () => (addon.run(6), addon.app.look().sections.ext?.addons ?? []);
  addon.names = () => addon.offers().flatMap((a) => a.all.map((s) => `${a.title}: ${s.title}`));
  // All of them open in the app; held: what it has of one, by its name.
  addon.open = () => {
    const ids = addon.offers().flatMap((a) => a.all.map((s) => s.id));
    addon.lua(`(...).receivers.ext({ open = { ${ids.map((id) => `["${id}"] = 1`).join(', ')} } })`);
    addon.run(12);
    return ids;
  };
  addon.held = (title) => {
    const id = (addon.app.look().sections.ext?.addons ?? []).flatMap((a) => a.all).find((s) => s.title === title)?.id;
    const blocks = addon.app.held[id]?.blocks;
    return blocks && { value: blocks[0].value, lines: blocks[1]?.lines };
  };
  return addon;
}

const one = (fields, name = 'Thing') => `O = LDB:NewDataObject("${name}", { ${fields} })`;
// What goes of an object with this text, offered for sure.
async function value(text, more = '') {
  const addon = await broker(one(`type = "data source", text = "first 1"${more}`));
  addon.open();
  addon.lua(`O.text = ${text}`);
  addon.run(6);
  return addon.held('Thing')?.value;
}

test('with no library, and with one that has no objects, there is nothing and nothing breaks', async () => {
  const none = await load(null);
  assert.equal(none.app.look().sections.ext, undefined);
  assert.deepEqual(await (await broker()).names(), []);
  const broken = await broker('LDB.DataObjectIterator = function() error("not this one") end');
  assert.deepEqual(broken.names(), []);
});

test('the live ones are offered, launchers too, each under its addon; a button that calls itself a data source is not', async () => {
  const addon = await broker(REAL);
  assert.deepEqual(addon.names(), ['Bagnon: Bagnon', 'Books on map (Forever): Books', 'Gold Per Spot: Gold/h', 'Questie: Questie']);
  for (const a of addon.app.sections.ext.addons) for (const s of a.all) assert.match(s.id, new RegExp(`^${a.id}:feed:ldb-[a-z0-9-]+$`));
  assert.ok(addon.app.sections.ext.addons.every((a) => a.all.every((s) => s.kind === 'feed')));
  // A text that begins as the name does is no more than a name; with a number in it, or once it changed, it is data.
  const texts = await broker(`${one('text = "Dugi Guides"', 'Dugi')} ${one('text = "Bags 12"', 'Bags')} P = LDB:NewDataObject("Plater", { text = "Plater" })`);
  assert.deepEqual(texts.names(), ['LibDataBroker: Bags']);
  texts.lua('P.text = "Off"');
  texts.run(1);
  texts.lua('P.text = "Plater"');
  assert.deepEqual(texts.names(), ['LibDataBroker: Bags', 'LibDataBroker: Plater'], 'it changed once: offered from then on');
});

test('whose it is: by the name of the object, by the folder it names, only an addon that runs', async () => {
  const addon = await broker(`GAME.addons = { Titan = "Titan Panel", TitanGold = "Gold for Titan", Sleeping = "Sleeping", ["My-Addon"] = "Mine" }  GAME.off = { Sleeping = true }
    ${one('text = "1g"', 'Titan_Gold')} ${one('text = "2"', 'Sleeping_x')} ${one('text = "3", tocname = "My-Addon"', 'Whatever')} ${one('text = "4"', 'ti')}`);
  assert.deepEqual(addon.names(), ['LibDataBroker: Sleeping x', 'LibDataBroker: ti', 'Mine: Whatever', 'Gold for Titan: Titan Gold']);
});

test('an object made after the login is found; one emptied stays offered, with no value', async () => {
  const addon = await broker();
  addon.lua(one('type = "data source", text = "5/9"', 'Late'));
  assert.deepEqual(addon.names(), ['LibDataBroker: Late']);
  addon.open();
  assert.deepEqual(addon.held('Late'), { value: '5/9', lines: undefined });
  addon.lua('O.text = ""');
  addon.run(6);
  assert.deepEqual(addon.names(), ['LibDataBroker: Late']);
  assert.equal(addon.held('Late').value, undefined);
});

test('read by the clock: one that changes at every frame goes once a second, and a text emptied for a moment is not seen empty', async () => {
  const addon = await broker(one('type = "data source", text = "0 x"'));
  const [id] = addon.open();
  addon.lua('N = 0; local ns = ...; local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) N = N + 1 O.text = N .. " x" return tick(...) end; BEFORE = LANE["' + id + '"].messages');
  addon.run(20);
  const went = Number(addon.lua(`return LANE["${id}"].messages - BEFORE`));
  assert.ok(went >= 10 && went <= 21, `${went} messages in 20 s`);
  const bytes = Number(addon.lua(`return LANE["${id}"].bytes / LANE["${id}"].messages`));
  assert.ok(bytes < 120, `${bytes} bytes a message`);

  // "" at one look, the text at the next: never empty on the way.
  const blink = await broker(one('type = "data source", text = "1/9"'));
  blink.open();
  for (let i = 2; i < 12; i++) {
    blink.lua('O.text = ""');
    blink.run(0.5);
    blink.lua(`O.text = "${i}/9"`);
    blink.run(1.6);
    assert.equal(typeof blink.held('Thing').value, 'string', `empty at ${i}`);
  }
});

test('colours go from the text, the label and the name of the object', async () => {
  assert.equal(await value('"|cffffd10012|r|cnGREEN_FONT_COLOR: / 40|r"'), '12 / 40');
  const addon = await broker(`GAME.addons = { Red = "Red" } ${one('text = "1", label = "|cffff0000Red|r bags"', '|cffff0000Red|r_Bags')} ${one('text = "2"', '|cnRED_FONT_COLOR:Blue|r_One')}`);
  assert.deepEqual(addon.names(), ['LibDataBroker: Blue One', 'Red: Red bags']);
});

test('a picture of the game goes by its file, one of an addon by its name, in a tooltip not at all', async () => {
  assert.deepEqual(await value('"12|TInterface\\\\MoneyFrame\\\\UI-GoldIcon:14:14:2:0|t 34|TInterface\\\\MoneyFrame\\\\UI-SilverIcon.blp:14|t"'), { said: ['12', 237618, '34', 237620] });
  assert.deepEqual(await value('"|T133784:0|t 5 |TInterface\\\\Icons\\\\INV_Misc_Coin_01:16|t"'), { said: [133784, '5', 133784] });
  assert.equal(await value('"|TInterface\\\\AddOns\\\\Broker_Seals\\\\honor_seal.tga:16|t 5"'), 'honor seal 5');
  assert.equal(await value('"|T:0|t|T|t 7"'), '7');
  // Cut in the middle of a picture: what is before it.
  assert.deepEqual(await value('("x"):rep(117) .. "|T133784:0|t"'), 'x'.repeat(117));
});

test('a text that is nothing, a number, spaces or a placeholder; value and suffix of one with no text', async () => {
  for (const none of ['nil', '""', '"  "', '"n/a"', '"N/A"', '"???"', '"-"', '"..."', '{}', 'true', 'print', '0/0', '"|cffffffff|r"']) assert.equal(await value(none), undefined, none);
  assert.equal(await value('37'), 37);
  assert.equal(await value('37.456'), 37.46);
  assert.equal(await value('nil', ', value = 60, suffix = "fps"'), '60 fps');
  assert.equal(await value('nil', ', value = "60"'), '60');
  assert.equal((await value('("long "):rep(100)')).length, 119);
});

test('a text kept from the session before is not shown until it changes', async () => {
  const addon = await broker(REAL);
  addon.open();
  assert.equal(addon.held('Questie').value, undefined);
  assert.equal(addon.held('Books').value, '12/39', 'of the others the first text is of now');
  addon.lua('QUESTIE.text = "Accepted: Wanted: Hogger"');
  addon.run(6);
  assert.equal(addon.held('Questie').value, 'Accepted: Wanted: Hogger');
});

test('a text the game hides is never looked into: what was there stays', async () => {
  const addon = await broker(one('type = "data source", text = "5/9", OnTooltipShow = function(tt) tt:AddLine(SECRET) tt:AddDoubleLine("a", SECRET) tt:AddLine("b") end'));
  addon.open();
  addon.lua('O.text = SECRET  O.label = SECRET');
  addon.run(10);
  assert.deepEqual(addon.held('Thing'), { value: '5/9', lines: ['a', 'b'] });
  addon.lua('HIDDEN = LDB:NewDataObject("Hidden", { text = SECRET, label = SECRET, value = SECRET, tocname = SECRET })');
  assert.deepEqual(addon.names(), ['LibDataBroker: Thing']);
  addon.lua('HIDDEN.text = "7/9"');
  assert.deepEqual(addon.names(), ['LibDataBroker: Hidden', 'LibDataBroker: Thing']);
});

test('the tooltip: what OnTooltipShow writes, its colours and spaces gone, thirty lines at most', async () => {
  const addon = await broker(REAL);
  addon.open();
  assert.deepEqual(addon.held('Books').lines, ['Books on map (Forever)', 'Collected: 12/39', ['Nearest:', 'Stormwind, 214 yd']]);
  assert.deepEqual(addon.held('Questie').lines, [['Questie', 'v12.4.0'], ['Left Click', 'Toggle My Journey']]);
  assert.deepEqual(addon.held('Bagnon').lines, ['Bagnon', 'Open bags', 'Open bank']);
  assert.equal(addon.held('Gold/h').lines, undefined);
  const long = await broker(one('text = "1", OnTooltipShow = function(tt) tt:AddLine("gone") tt:SetText("Title") for i = 1, 500 do tt:AddLine(("y"):rep(400)) end LAST = tt:NumLines() end'));
  long.open();
  assert.equal(long.held('Thing').lines.length, 30);
  assert.deepEqual([long.held('Thing').lines[0], long.held('Thing').lines[1].length], ['Title', 100]);
});

test('a tooltip that goes wrong leaves the value, the lines it wrote and everyone else', async () => {
  const wrong = { error: 'error("theirs")', yields: 'coroutine.yield()', missing: 'tt:GetOwner():GetName()', deep: 'local function f() return 1 + f() end f()', odd: 'tt:SetMinimumWidth(5) tt:AddTexture("x") if tt.shoppingTooltips then error("not a field") end tt:Show() tt:AddLine({}) error({})' };
  const addon = await broker(Object.entries(wrong).map(([name, code]) => one(`text = "1/2", OnEnter = function() ENTERED = true end, OnClick = function() CLICKED = true end, OnTooltipShow = function(tt) tt:AddLine("before") ${code} end`, name)).join(' ') + one('text = "3", OnEnter = function() ENTERED = true end', 'window'));
  addon.open();
  for (const name of Object.keys(wrong)) assert.deepEqual(addon.held(name), { value: '1/2', lines: ['before'] }, name);
  assert.deepEqual(addon.held('window'), { value: '3', lines: undefined });
  assert.equal(addon.lua('return tostring(ENTERED) .. tostring(CLICKED)'), 'nilnil', 'a window or a click of theirs was called');
});

test('the tooltip is read every few seconds and only of one that is open; one not open sends nothing', async () => {
  const addon = await broker(`SHOWN = 0 ${one('text = "1/2", OnTooltipShow = function(tt) SHOWN = SHOWN + 1 tt:AddLine("n " .. SHOWN) end')} C = LDB:NewDataObject("Closed", { text = "1", OnTooltipShow = function() CLOSED = true end })`);
  const id = addon.offers()[0].all.find((s) => s.title === 'Thing').id, closed = addon.app.sections.ext.addons[0].all.find((s) => s.title === 'Closed').id;
  assert.equal(addon.lua('return SHOWN'), 0);
  addon.lua(`(...).receivers.ext({ open = { ["${id}"] = 1 } }) local ns = ...; local tick = ns.Lane.Tick; ns.Lane.Tick = function(...) C.text = tostring(GetTime()) return tick(...) end`);
  addon.run(31);
  const shown = Number(addon.lua('return SHOWN'));
  assert.ok(shown >= 4 && shown <= 7, `${shown} times in 31 s`);
  assert.match(addon.held('Thing').lines[0], /^n [4-7]$/);
  assert.equal(addon.lua(`return tostring(LANE["${closed}"].bytes) .. tostring(CLOSED)`), 'nilnil');
  assert.ok(!(closed in addon.app.held));
});

test('an addon with feeds of its own here is not there twice; with only panels its object is under its name', async () => {
  const addon = await broker(`GAME.addons.A = "The A" ${one('text = "1/2", tocname = "A"', 'A_Bags')}`);
  assert.deepEqual(addon.names(), ['The A: Bags']);
  addon.lua('me = api.Register("A") me:Panel("p", { title = "P", build = function() return {} end })');
  assert.deepEqual(addon.names(), ['The A: P', 'The A: Bags']);
  assert.equal(addon.app.sections.ext.addons.length, 1);
  addon.lua('f = me:Feed("mine", { title = "Mine", read = function() return { value = 1 } end })');
  assert.deepEqual(addon.names(), ['The A: P', 'The A: Mine']);
  addon.lua('f:Remove()');
  assert.deepEqual(addon.names(), ['The A: P', 'The A: Bags']);
});

test('the id of a feed is the same at every login, and none is of Twinmap', async () => {
  const ids = async (...names) => (await broker(names.map((n, i) => one(`text = "${i} x"`, n)).join(' '))).offers().flatMap((a) => a.all.map((s) => s.id));
  const some = ['Bags & Gold', 'bags - gold', 'Мешки', '背包', 'x'.repeat(80)];
  const first = await ids(...some), again = await ids(...some.toReversed());
  assert.equal(new Set(first).size, 5);
  assert.deepEqual(again, first);
  for (const id of first) assert.match(id, /^LibDataBroker:feed:[a-z0-9_-]{1,32}$/);
  assert.deepEqual(await ids('Twinmap pins', 'TwinmapForever'), []);
});

test('sixty at most, and what they hold back in a fight is said', async () => {
  const addon = await broker(`ALL = {} for i = 1, 90 do ALL[i] = LDB:NewDataObject("Thing " .. i, { text = i .. "/99" }) end ${one('text = "1/2", OnTooltipShow = function(tt) tt:AddLine("x") end', 'A fight')}`);
  assert.equal(addon.names().length, 60);
  const fight = await broker(one('text = "1/2", OnTooltipShow = function(tt) tt:AddLine("x") end'));
  fight.open();
  fight.lua('GAME.combat = true');
  fight.run(12);
  assert.equal(fight.app.look().sections.pos.held, undefined, 'its tooltip alone holds nothing back');
  fight.lua('O.text = "2/2"');
  fight.run(2);
  assert.deepEqual(fight.app.look().sections.pos.held, ['ext_a']);
  assert.equal(fight.held('Thing').value, '1/2');
  fight.lua('GAME.combat = false');
  fight.run(4);
  assert.equal(fight.held('Thing').value, '2/2');
});

test('/twinmap api tells of them too', async () => {
  const addon = await broker(REAL);
  addon.open();
  assert.match(addon.report(), /Bagnon \(Bagnon\)\n {2}feed ldb-bagnonlauncher-[0-9a-f]{6}, "Bagnon": open, \d+ bytes/);
});
