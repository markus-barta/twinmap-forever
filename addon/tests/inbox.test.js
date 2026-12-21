// The way back, end to end: the app's own code writes the fonts into a folder, and the addon reads
// them in the stand-in client.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const SIGNAL = 'TwinmapForever_Signal';

// One game folder with the channel installed, for all the tests: the bank takes seconds to make.
let app, addons; // app/src/main/signal.ts: Node runs it as it is
before(async () => {
  app = await import('../../app/src/main/signal.ts');
  addons = fs.mkdtempSync(path.join(os.tmpdir(), 'twinmap-inbox-'));
  assert.equal(await app.installChannel(addons), true);
});

after(() => fs.rmSync(addons, { recursive: true, force: true }));

// A new run of the game on that folder, with nothing sent yet as far as app and addon know, and the
// addon in the world with one receiver per part named: what each was told, in order, is in GOT.
// The addon of the test under way: before each send, and four times a second while the game runs,
// the app hears what it says it has, as it does off the strip.
let playing;
const hearNow = () => {
  const [id, seq, got, piece] = (playing.lua('local ns = ...; local i = ns.db.inbox; return (i.id or "") .. " " .. i.seq .. " " .. (ns.pieces and ns.pieces.seq .. " " .. ns.pieces.i or "")') || '').split(' ');
  if (id) app.hear(addons, { id, seq: Number(seq), ...(got ? { got: [Number(got), Number(piece)] } : {}) });
};
const send = (changed) => (hearNow(), app.send(addons, changed));

function world(...parts) {
  const outbox = path.join(addons, SIGNAL, 'outbox.json');
  const was = fs.existsSync(outbox) ? JSON.parse(fs.readFileSync(outbox, 'utf8')) : { seq: 0 };
  const seq = was.seq;
  fs.writeFileSync(outbox, JSON.stringify({ seq, parts: {}, id: 'test', mark: was.mark ?? seq, floor: seq, at: {}, gone: {} }));
  const addon = loadAddon(DIR, { addons });
  playing = addon;
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = ${seq}, parts = {} }`);
  const run = addon.run;
  addon.run = (seconds) => {
    for (let left = seconds; left > 0; left -= 0.25) (run(Math.min(left, 0.25)), hearNow());
  };
  const enter = () => {
    addon.lua(`local ns = ...; GOT = GOT or {}
      for name in ("${parts.join(' ')}"):gmatch("%S+") do ns.receivers[name] = function(v) GOT[#GOT + 1] = name .. "=" .. tostring(type(v) == "table" and v.name or v) end end`);
    addon.fire('PLAYER_LOGIN');
    addon.fire('PLAYER_ENTERING_WORLD');
  };
  enter();
  const got = () => (addon.lua('local out = table.concat(GOT, " "); GOT = {}; return out') || '').split(' ').filter(Boolean);
  return { addon, enter, got };
}
// What the strip told the app of the inbox, oldest first.
const told = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'inbox').map((b) => JSON.parse(b.text));
const part = (addon, code) => addon.lua(`local parts = (...).db.inbox.parts; return ${code}`);

test('small news arrives in the font within seconds, once, and spends no slot', () => {
  const { addon, got } = world('pin');
  addon.run(12);
  assert.deepEqual(got(), ['pin=nil'], 'told at login what there is: nothing');
  assert.equal(send({ pin: { name: 'Inn', m: 1429, x: 43.7, y: 65.8 } }).pieces, 1);
  addon.run(7);
  assert.deepEqual(got(), ['pin=Inn']);
  assert.equal(part(addon, 'parts.pin.x + parts.pin.m'), '1472.7');
  addon.run(20);
  assert.deepEqual(got(), [], 'told twice');
  assert.equal(addon.slots(), 0);
  assert.equal(addon.ns('signal'), 'reading');
});

test('the setting far turned off is kept as a no, not as never told', () => {
  const { addon } = world();
  addon.run(12);
  send({ far: true });
  addon.run(7);
  assert.equal(part(addon, 'tostring(parts.far)'), 'true');
  send({ far: false });
  addon.run(7);
  assert.equal(part(addon, 'tostring(parts.far)'), 'false');
});

test('the app says which panels of other addons are open: they go out while it runs, and no more once it is closed', () => {
  const { addon } = world();
  addon.lua(`PANEL = (...).Lane.Add("Their Addon:queue", function() return { { type = "text", text = "n " .. tostring(N) } } end)
    CLOCK = 1000000; time = function() return CLOCK + math.floor(GetTime()) end`);
  const lane = () => addon.plain().map(decodeStrip).filter((b) => b.section.startsWith('ext_')).map((b) => JSON.parse(b.text));
  const now = () => Number(addon.lua('return time()'));
  addon.run(12);
  assert.deepEqual(lane(), [], 'nobody asked');
  send({ ext: { open: { 'Their Addon:queue': 1, 'Not There:x': 1 } }, alive: now() });
  addon.run(8);
  assert.equal(lane().length, 1);
  assert.equal(lane()[0].id, 'Their Addon:queue');
  assert.deepEqual(lane()[0].w, [{ text: 'n nil', type: 'text' }]);
  // The app closed: its word grows old, and a change stays here.
  addon.run(200);
  const before = lane().length;
  addon.lua('N = 2; (...).Lane.Changed(PANEL)');
  addon.run(10);
  assert.equal(lane().length, before);
  send({ alive: now() });
  addon.run(8);
  assert.deepEqual(lane().at(-1).w, [{ text: 'n 2', type: 'text' }], 'a panel this small goes whole: it is shorter than what changed');
  send({ ext: { open: {} } });
  addon.run(8);
  const closed = lane().length;
  addon.lua('N = 3; (...).Lane.Changed(PANEL)');
  addon.run(10);
  assert.equal(lane().length, closed);
});

const notices = (addon) => addon.printed().split('\n').filter((line) => line.includes('newer version'));

test('a newer version told by the app is said in chat once, and spends no slot', () => {
  const { addon } = world('pin');
  addon.lua('(...).VERSION = "0.9.5"');
  addon.run(12);
  assert.equal(send({ sync: 1, latest: '0.10.0' }).pieces, 1);
  addon.run(7);
  assert.deepEqual(notices(addon), ['Twinmap Forever: a newer version (0.10.0) is available on CurseForge. You are using 0.9.5.']);
  send({ sync: 2, latest: '0.10.1' });
  addon.run(7);
  assert.equal(notices(addon).length, 1, 'said twice in one session');
  assert.equal(addon.slots(), 0);
});

test('the same version, an older one, or anything that is not a version says nothing', () => {
  const { addon } = world('pin');
  addon.lua('(...).VERSION = "0.9.5"');
  addon.run(12);
  for (const latest of ['0.9.5', '0.9.4', '0.0.0', '0.10', '1.0.0 |cffff0000now', 7]) {
    send({ latest });
    addon.run(7);
  }
  assert.deepEqual(notices(addon), []);
});

const alertLines = (addon) => addon.printed().split('\n').filter((line) => line.includes('auction house'));

test('a met alert on prices is said in chat once, to its own character only, and again after it is set anew', () => {
  const { addon, enter } = world('pin');
  addon.lua('GAME.surname = "Sucameli"');
  addon.run(12);
  send({ alert7: { who: 'Catubbio Sucameli', t: 7, name: 'Linen Cloth |cffff0000x', at: 9, when: 'below', price: 10, h: '17:23' }, alert8: { who: 'Padre Gaetano', t: 8, name: 'Copper Bar', at: 50, when: 'above', price: 40, h: '17:23' } });
  addon.run(7);
  assert.deepEqual(alertLines(addon), ['Twinmap Forever: Linen Cloth ||cffff0000x is at 9c, below 10c at the auction house (prices of 17:23).']);
  enter(); // a login tells every part again
  addon.run(7);
  assert.equal(alertLines(addon).length, 1, 'said twice');
  send({ alert7: false });
  addon.run(7);
  send({ alert7: { who: 'Catubbio Sucameli', t: 7, name: 'Linen Cloth', at: 120, when: 'appears', price: 0, h: '18:23' } });
  addon.run(7);
  assert.equal(alertLines(addon).at(-1), 'Twinmap Forever: Linen Cloth is on sale again, from 1s 20c at the auction house (prices of 18:23).');
  assert.equal(alertLines(addon).length, 2);
});

test("one of the character's own auctions undercut is said as such", () => {
  const { addon } = world('pin');
  addon.lua('GAME.surname = "Sucameli"');
  addon.run(12);
  send({ alert9: { who: 'Catubbio Sucameli', t: 9, name: 'Glowing Scorpid Blood', at: 1100, when: 'below', price: 1147, h: '02:17', mine: true } });
  addon.run(7);
  assert.deepEqual(alertLines(addon), ['Twinmap Forever: Your Glowing Scorpid Blood at 11s 47c each is undercut: 11s at the auction house (prices of 02:17).']);
});

test('every number of the channel is read right where the interface is scaled, and no slot is spent', () => {
  // Seen on 13 November 2026 at a scale of 1.2 (a font of 77 pixels): 48 was read as 47 at every
  // read, and each read spent a slot.
  for (const px of [77, 51, 64]) {
    const { addon } = world('pin');
    addon.lua(`GAME.fontPx = ${px}`);
    addon.run(6);
    for (let i = 0; i < 61; i++) {
      const { seq } = send({ pin: { name: 'Inn', m: 1429, x: i, y: 1 } });
      addon.run(6);
      assert.equal(addon.lua('return (...).db.inbox.seq'), String(seq), `send ${seq} at ${px} pixels`);
      addon.run(12);
    }
    assert.equal(addon.slots(), 0, `slots spent at ${px} pixels`);
  }
});

test('in a fight the fonts are read all the same, and the strip tells the app what arrived', () => {
  const { addon, got } = world('pin');
  addon.run(6);
  got();
  addon.lua('GAME.combat = true');
  const { seq } = send({ pin: { name: 'Now' } });
  addon.run(7);
  assert.deepEqual(got(), ['pin=Now']);
  assert.equal(told(addon).at(-1).seq, seq);
  assert.equal(addon.slots(), 0);
});

test('news too big for a font comes in pieces, a font each, whole; a /reload between two pieces starts them over', () => {
  const { addon, enter, got } = world('route');
  addon.run(6);
  got();
  const stops = Array.from({ length: 60 }, (_, i) => ({ m: 1429, x: i, y: i, label: 'Stop number è ' + i }));
  const sent = send({ route: { name: 'Big', stops } });
  assert.ok(sent.pieces > 2 && sent.bytes > app.CAPACITY);
  addon.run(6 + 1.5 * sent.pieces);
  assert.deepEqual(got(), ['route=Big']);
  assert.equal(part(addon, '#parts.route.stops .. parts.route.stops[60].label'), '60Stop number è 59');

  send({ route: { name: 'Bigger', stops } });
  for (let i = 0; i < 40 && addon.lua('return (...).pieces and (...).pieces.i') !== '1'; i++) addon.run(0.25);
  assert.equal(addon.lua('return (...).pieces.i'), '1', 'no piece came');
  addon.reload();
  enter();
  got();
  addon.run(8 + 1.5 * sent.pieces);
  assert.deepEqual(got(), ['route=Bigger']);
  assert.equal(addon.slots(), 0);
});

test('two sends before one read: the font tells both', () => {
  const { addon, got } = world('pin', 'route');
  addon.run(6);
  got();
  send({ pin: { name: 'First' } });
  send({ route: { name: 'Second' } });
  addon.run(7);
  assert.deepEqual(got().sort(), ['pin=First', 'route=Second']);
  assert.equal(addon.slots(), 0);
});

test('taking a part away rides the font too, and the others stay', () => {
  const { addon, got } = world('pin', 'route');
  addon.run(6);
  send({ pin: { name: 'Here' } });
  addon.run(6);
  send({ route: { name: 'Round' } });
  addon.run(6);
  got();
  assert.equal(send({ pin: false }).pieces, 1);
  addon.run(6);
  assert.deepEqual(got(), ['pin=nil']);
  assert.equal(part(addon, 'parts.route.name'), 'Round');
  assert.equal(addon.slots(), 0);
});

test('a font whose data does not add up (a read in the middle of a write) is no data: the next read has the news', () => {
  const { addon, got } = world('pin');
  addon.run(6);
  got();
  send({ pin: { name: 'Whole' } });
  const whole = [];
  for (let b = 0; b < app.BANK / 1023; b++) {
    const file = path.join(addons, SIGNAL, app.nameOf(b * 1023));
    const font = fs.readFileSync(file), at = app.hmtx(font)[0] + 16 + 4 * 10; // one data letter, far off
    whole.push([file, Buffer.from(font)]);
    font.writeUInt16BE(font.readUInt16BE(at) ^ 0x800, at);
    const fd = fs.openSync(file, 'r+');
    fs.writeSync(fd, font);
    fs.closeSync(fd);
  }
  addon.run(7);
  assert.deepEqual(got(), []);
  for (const [file, font] of whole) {
    const fd = fs.openSync(file, 'r+');
    fs.writeSync(fd, font);
    fs.closeSync(fd);
  }
  addon.run(7);
  assert.deepEqual(got(), ['pin=Whole']);
  assert.equal(addon.slots(), 0);
});

test('text stays text whatever it holds, in one font and in pieces', () => {
  const { addon } = world();
  const name = 'a"} os.exit() --\\ |n \n è]]';
  send({ pin: { name }, big: 'x'.repeat(1100) });
  addon.run(10);
  assert.equal(part(addon, 'parts.pin.name'), name);
  assert.equal(part(addon, '#parts.big'), '1100');
  assert.equal(send({ pin: { name: name + '!' } }).pieces, 1);
  addon.run(7);
  assert.equal(addon.slots(), 0);
  assert.equal(part(addon, 'parts.pin.name'), name + '!');
});

test('a full font is measured 200 letters a frame at most, and arrives whole', () => {
  const { addon } = world();
  // Every letter measured on the inbox's text, counted by frame.
  addon.lua(`local make = UIParent.CreateFontString
    function UIParent:CreateFontString(...)
      local s = make(self, ...)
      local set = s.SetText
      function s:SetText(t) LETTERS = LETTERS + 1 return set(self, t) end
      return s
    end
    LETTERS, MOST = 0, 0`);
  const frames = (n) => addon.lua(`for _ = 1, ${n} do LETTERS = 0; T_run(1 / 60); MOST = math.max(MOST, LETTERS) end`);
  frames(60);
  assert.equal(send({ big: 'x'.repeat(950) }).pieces, 1);
  for (let i = 0; i < 40; i++) (frames(15), hearNow());
  assert.equal(part(addon, '#parts.big'), '950');
  assert.equal(addon.lua('return MOST'), '200');
});

test('after a /reload the news is still there, reading goes on from the next name and no slot is spent', () => {
  const { addon, enter, got } = world('pin');
  send({ pin: { name: 'Kept' } });
  addon.run(7);
  got();
  const at = Number(addon.lua('return (...).db.signalPos'));
  addon.reload();
  enter();
  assert.deepEqual(got(), ['pin=Kept'], 'told again at login');
  addon.run(12);
  assert.ok(Number(addon.lua('return (...).db.signalPos')) > at, 'not reading');
  assert.deepEqual(got(), []);
  assert.equal(addon.slots(), 0);
});

test('forty sends too big for a font arrive in one session of the interface, and no /reload is asked', () => {
  const { addon, got } = world('big');
  addon.run(6);
  for (let i = 1; i <= 40; i++) {
    send({ big: { name: 'n' + i, fill: 'x'.repeat(1100) } });
    addon.run(8);
    assert.equal(got().at(-1), 'big=n' + i);
  }
  assert.equal(addon.slots(), 0);
  assert.equal(addon.printed(), '');
});

test('an addon that followed another history of sends is told everything, and what it held that is no longer sent is taken away', () => {
  const { addon, got } = world('pin', 'route');
  send({ route: { name: 'Kept' } });
  addon.run(7);
  addon.lua('local db = (...).db; db.inbox = { id = "another", seq = db.inbox.seq + 5, parts = { pin = { name = "Old" } } }');
  got();
  addon.run(7);
  assert.deepEqual(got().sort(), ['pin=nil', 'route=Kept']);
  assert.equal(part(addon, 'tostring(parts.pin) .. parts.route.name'), 'nilKept');
});

test('inside a dungeon the fonts are read every second and a half, outside every five', () => {
  const { addon } = world();
  const reads = (seconds) => {
    const at = Number(addon.lua('return (...).db.signalPos'));
    addon.run(seconds);
    return Number(addon.lua('return (...).db.signalPos')) - at;
  };
  const between = (n, least, most) => assert.ok(n >= least && n <= most, `${n} reads`);
  addon.run(6);
  between(reads(30), 5, 6);
  addon.lua('GAME.instance = { name = "The Stockade", kind = "party", id = 34 }');
  between(reads(30), 18, 20);
  addon.lua('GAME.instance = { name = "Warsong Gulch", kind = "pvp", id = 489 }');
  between(reads(30), 5, 6);
});

test('a game started before the app made the names past the first 8184 reads only those, round and round', () => {
  const last = path.join(addons, SIGNAL, app.nameOf(app.BANK - 1));
  fs.unlinkSync(last);
  try {
    const { addon } = world();
    addon.lua('(...).db.signalPos = 8183');
    addon.run(20);
    assert.equal(addon.ns('signal'), 'reading');
    assert.ok(Number(addon.lua('return (...).db.signalPos')) < 10, 'read past the names it has');
  } finally {
    fs.linkSync(path.join(addons, SIGNAL, app.nameOf(app.BANK - 1023)), last);
  }
  const { addon } = world();
  addon.lua('(...).db.signalPos = 8183');
  addon.run(20);
  assert.ok(Number(addon.lua('return (...).db.signalPos')) > 8183);
});

// Send to game, whole: the arrow of ours follows the pin the app sends, and the strip tells the app it arrived.
// The point the arrow follows: its map and its place on it, 0 to 1. The game's own map pin is never set.
const waypoint = (addon) => {
  assert.equal(addon.lua('return WAYPOINT ~= nil or TRACKED ~= nil'), 'false', 'the game\'s own pin is left alone');
  return addon.lua('local t = (...).Target(); return t and (t.m .. " " .. t.x .. " " .. t.y .. " true")');
};

test('a pin sent from the app is followed by the arrow, and the strip says which send arrived', () => {
  const { addon } = world();
  addon.run(8);
  const before = told(addon).at(-1);
  assert.equal(before.left, 30);
  assert.equal(before.off, undefined);
  const { seq } = send({ pin: { m: 1429, x: 43.71, y: 65.8, name: 'Lion\'s Pride Inn', t: 1001 } });
  assert.equal(seq, before.seq + 1);
  addon.run(8);
  assert.equal(waypoint(addon), '1429 0.4371 0.658 true');
  assert.equal(addon.printed(), 'Twinmap Forever: Lion\'s Pride Inn is followed: the arrow points to it.');
  assert.deepEqual(told(addon).at(-1), { id: 'test', seq, left: 30 });
});

test('a pin the player let go does not come back at the next login, and a new one does', () => {
  const { addon, enter } = world();
  send({ pin: { m: 1429, x: 10, y: 20, name: 'Old', t: 1 } });
  addon.run(7);
  addon.lua('(...).Forget()');
  addon.reload();
  enter();
  addon.run(7);
  assert.equal(waypoint(addon), null);
  send({ pin: { m: 1429, x: 30, y: 40, name: 'New', t: 2 } });
  addon.run(7);
  assert.equal(waypoint(addon), '1429 0.3 0.4 true');
});

test('a point on a map the game tells no place of is followed with no direction; a pin that is not one is left alone', () => {
  const { addon } = world();
  addon.lua('GAME.noWorld, GAME.north, GAME.west = 1455, 0, 0');
  send({ pin: { m: 1455, x: 50, y: 50, name: 'The Great Forge', t: 3 } });
  addon.run(7);
  assert.equal(waypoint(addon), '1455 0.5 0.5 true');
  assert.equal(addon.arrow(), 'The Great Forge | no direction from here | no tip');
  addon.lua('(...).Forget()');
  send({ pin: { m: 1429, x: 500, y: 'north', t: 4 } });
  addon.run(7);
  assert.equal(waypoint(addon), null);
});

// The route in the game: the arrow follows the next stop, and reaching it, skipping it and the end of the route all tell the app.
const onStrip = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'route').map((b) => JSON.parse(b.text)).at(-1);
const threeStops = (t) => ({ t, at: 1, stops: [
  { m: 1432, x: 40, y: 50, rx: 0.5, ry: 0.75, name: 'First' },
  { m: 1432, x: 60, y: 50, rx: 0.5, ry: 0.75, name: 'Second' },
  { m: 1429, x: 20, y: 20, rx: 0.4, ry: 0.6, name: 'Third' },
] });
function onRoute(t) {
  const { addon, enter } = world();
  addon.lua('GAME.map, GAME.x, GAME.y = 1432, 0.30, 0.50');
  send({ route: threeStops(t) });
  addon.run(8);
  return { addon, enter };
}

test('a route sent from the app marks its first stop, and arriving moves the pin to the next', () => {
  const { addon } = onRoute(11);
  assert.equal(waypoint(addon), '1432 0.4 0.5 true');
  assert.equal(addon.printed(), 'Twinmap Forever: stop 1 of 3, First.');
  assert.deepEqual(onStrip(addon), { t: 11, at: 1, of: 3 });
  addon.lua('GAME.x = 0.39'); // one percent away, the stop is half a percent wide
  addon.run(2);
  assert.deepEqual(onStrip(addon), { t: 11, at: 1, of: 3 }, 'arrived from too far');
  addon.lua('GAME.x, GAME.y = 0.397, 0.505');
  addon.run(2);
  assert.equal(waypoint(addon), '1432 0.6 0.5 true');
  assert.deepEqual(onStrip(addon), { t: 11, at: 2, of: 3 });
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: stop 2 of 3, Second.');
  // On another map the place tells nothing of a stop of this one.
  addon.lua('GAME.map, GAME.x, GAME.y = 1429, 0.6, 0.5');
  addon.run(2);
  assert.deepEqual(onStrip(addon), { t: 11, at: 2, of: 3 });
});

test('a stop is skipped from the game and from the app, only forwards', () => {
  const { addon } = onRoute(12);
  addon.slash('/twinmap skip');
  addon.run(2);
  assert.deepEqual(onStrip(addon), { t: 12, at: 2, of: 3 });
  send({ step: { t: 12, at: 3 } });
  addon.run(8);
  assert.equal(waypoint(addon), '1429 0.2 0.2 true');
  assert.deepEqual(onStrip(addon), { t: 12, at: 3, of: 3 });
  send({ step: { t: 12, at: 1 } });
  send({ step: { t: 99, at: 3 } });
  addon.run(8);
  assert.deepEqual(onStrip(addon), { t: 12, at: 3, of: 3 }, 'went back, or took a step of another route');
});

test('past the last stop the route is complete: the pin goes, the strip says so, and there is nothing left to skip', () => {
  const { addon } = onRoute(13);
  addon.slash('/twinmap skip');
  addon.slash('/twinmap skip');
  addon.lua('GAME.map, GAME.x, GAME.y = 1429, 0.2, 0.2');
  addon.run(2);
  assert.equal(waypoint(addon), null);
  assert.deepEqual(onStrip(addon), { t: 13, at: 4, of: 3 });
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: route complete.');
  addon.slash('/twinmap skip');
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: no route to skip on.');
});

test('a /reload keeps the place on the route, a new route starts where the app says, and one taken away clears the pin', () => {
  const { addon, enter } = onRoute(14);
  addon.slash('/twinmap skip');
  addon.reload();
  enter();
  addon.run(8);
  assert.deepEqual(onStrip(addon), { t: 14, at: 2, of: 3 });
  assert.equal(waypoint(addon), '1432 0.6 0.5 true');
  send({ route: { ...threeStops(15), at: 3 } });
  addon.run(8);
  assert.deepEqual(onStrip(addon), { t: 15, at: 3, of: 3 });
  send({ route: false });
  addon.run(8);
  assert.equal(waypoint(addon), null);
  addon.slash('/twinmap skip');
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: no route to skip on.');
  // A route that is not one is no route.
  send({ route: { t: 16, stops: [{ m: 1432, x: 'east' }] } });
  addon.run(8);
  assert.equal(waypoint(addon), null);
});

test('an app just opened asks for everything, and has it within seconds though nothing changed', () => {
  const { addon, enter } = world();
  addon.lua('GAME.level, GAME.xp, GAME.xpMax, GAME.faction = 13, 8400, 13600, "Alliance"');
  addon.run(12);
  const sections = (from) => [...new Set(addon.plain().slice(from).map(decodeStrip).map((b) => b.section))].sort();
  let mark = addon.plain().length;
  addon.run(8);
  assert.deepEqual(sections(mark), ['pos'], 'unchanged sections went out again unasked');
  mark = addon.plain().length;
  assert.equal(send({ sync: 1731350000000 }).pieces, 1);
  addon.run(8);
  assert.deepEqual(sections(mark), ['char', 'inbox', 'pos']);
  assert.equal(addon.slots(), 0);
  // The same number again, at a login, asks for nothing more than a login sends anyway.
  addon.reload();
  enter();
  assert.equal(addon.lua('return string.format("%.0f", (...).db.syncSeen)'), '1731350000000');
});

test('the strip tells the app how far a send in pieces has come, and why nothing can arrive', () => {
  const { addon } = world();
  addon.run(6);
  const { seq } = send({ big: 'x'.repeat(2500) });
  addon.run(12);
  assert.deepEqual(told(addon).filter((t) => t.got).map((t) => t.got), [[seq, 1], [seq, 2]]);
  assert.deepEqual(told(addon).at(-1), { id: 'test', seq, left: 30 });
  const bare = loadAddon(DIR);
  bare.fire('PLAYER_LOGIN');
  bare.fire('PLAYER_ENTERING_WORLD');
  bare.run(20);
  assert.deepEqual(told(bare), [], 'said before it knew');
  bare.run(30);
  assert.deepEqual(told(bare).at(-1), { seq: 0, left: 30, off: 'fonts not readable' });
});

test('with no bank to read (the addon without the app) it gives up quietly, and /twinmap tells', () => {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  addon.run(60);
  assert.equal(addon.printed(), '');
  assert.equal(addon.ns('signal'), 'fonts not readable');
  addon.slash('/twinmap');
  assert.match(addon.printed(), /Nothing can arrive from Twinmap in this session \(fonts not readable\)/);
});

test('the addon and the app agree on the numbers of the channel', () => {
  const lua = fs.readFileSync(path.join(DIR, 'Inbox.lua'), 'utf8');
  const ts = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'src', 'main', 'signal.ts'), 'utf8');
  assert.ok(lua.includes(`left = ${app.SLOTS},`) && lua.includes(`local BANK = ${app.BANK} `));
  assert.ok(lua.includes('local EM, A_BASE, A_STEP = 1000, 100, 50') && ts.includes('const EM = 1000, A_BASE = 100, A_STEP = 50'));
  assert.ok(lua.includes('local B_WIDTH, C_WIDTH = 1000, 500') && ts.includes('const B_WIDTH = 1000, C_WIDTH = 500'));
  assert.ok(lua.includes('DATA_FIRST, DATA_LETTERS = 0xE000, 1024') && ts.includes('DATA_FIRST = 0xe000') && ts.includes('DATA_LETTERS = 1024'));
  assert.ok(lua.includes(`AddOns\\\\${SIGNAL}\\\\`) && ts.includes(`'${SIGNAL}'`));
});

// My pins, whole: every point saved in the app is a flag of ours on the game's world map, and one
// removed on either side goes on the other.
const INN = { m: 1429, x: 43.71, y: 65.8, name: 'Inn' }, MINE = { m: 1429, x: 10, y: 20, name: 'Mine' };
const marksTold = (addon) => addon.plain().map(decodeStrip).filter((b) => b.section === 'marks').map((b) => JSON.parse(b.text)).at(-1);

test('the pins saved in the app are flags on the game\'s map, each on its point; one taken away goes, the rest stay through a /reload', () => {
  const { addon, enter } = world();
  addon.lua('GAME.mapOpen, GAME.shown = true, 1429');
  addon.run(8);
  assert.equal(addon.flags(), '');
  const sent = send({ mark1429x4371y6580: INN, mark1429x1000y2000: MINE, mark1433x5000y5000: { m: 1433, x: 50, y: 50, name: 'Elsewhere' } });
  assert.equal(sent.pieces, 1);
  addon.run(8);
  assert.equal(addon.flags(), 'Inn 437 395; Mine 100 120', 'on a canvas 1000 by 600; the one of another map is not on this one');
  assert.equal(part(addon, 'parts.pin'), null, 'the game\'s own pin is not touched');

  send({ mark1429x1000y2000: false });
  addon.run(8);
  assert.equal(addon.flags(), 'Inn 437 395');

  addon.reload();
  enter();
  assert.equal(addon.flags(), 'Inn 437 395');
  addon.lua('GAME.mapOpen = false');
  send({ mark1429x1000y2000: MINE });
  addon.run(8);
  assert.equal(addon.flags(), '', 'with the map closed nothing is drawn');
});

test('Alt and a right click removes a flag: the strip tells the app, until the app takes the pin away itself', () => {
  const { addon } = world();
  addon.lua('GAME.mapOpen, GAME.shown = true, 1429');
  send({ mark1429x4371y6580: INN, mark1429x1000y2000: MINE });
  addon.run(8);
  assert.deepEqual(marksTold(addon), { gone: [], new: [] });

  addon.flagClick('Inn', 'RightButton');
  assert.equal(addon.flags(), 'Inn 437 395; Mine 100 120', 'a right click alone is the map\'s own');
  addon.lua('GAME.alt = true');
  addon.flagClick('Inn', 'LeftButton');
  assert.equal(addon.flags(), 'Inn 437 395; Mine 100 120');
  addon.flagClick('Inn', 'RightButton');
  assert.equal(addon.flags(), 'Mine 100 120');
  assert.equal(addon.printed(), 'Twinmap Forever: Inn is no longer among your pins.');
  addon.run(3);
  assert.deepEqual(marksTold(addon), { gone: ['mark1429x4371y6580'], new: [] });

  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  assert.equal(addon.flags(), 'Mine 100 120', 'removed stays removed while the app has not heard');

  send({ mark1429x4371y6580: false });
  addon.run(8);
  assert.deepEqual(marksTold(addon), { gone: [], new: [] });
  send({ mark1429x4371y6580: INN });
  addon.run(8);
  assert.equal(addon.flags(), 'Inn 437 395; Mine 100 120', 'saved again in the app, it is back');
});

test('more pins than a font holds come in pieces, and one taken away in a send that was missed goes all the same', () => {
  const { addon } = world();
  addon.lua('GAME.mapOpen, GAME.shown = true, 1429');
  const many = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`mark1429x${1000 + i * 100}y5000`, { m: 1429, x: 10 + i, y: 50, name: `Pin number ${String(i).padStart(2, '0')}` }]));
  assert.ok(send(many).pieces > 1);
  addon.run(14);
  assert.equal(addon.flags().split('; ').length, 40);

  send({ mark1429x1000y5000: false });
  send({ mark1429x1100y5000: false });
  addon.run(8);
  assert.equal(addon.slots(), 0);
  assert.equal(addon.flags().split('; ').length, 38);
  assert.ok(!addon.flags().includes('Pin number 00') && !addon.flags().includes('Pin number 01'));
});

test('Alt and a click on the game\'s map sets a flag there: the strip tells the app, and once the app has taken it the pin is the app\'s own', () => {
  const { addon } = world();
  addon.lua('GAME.mapOpen, GAME.shown = true, 1429');
  addon.run(8);
  assert.equal(addon.mapClick('LeftButton', 0.25, 0.5), false, 'a click alone is the map\'s own');
  addon.lua('GAME.alt = true');
  assert.equal(addon.mapClick('RightButton', 0.25, 0.5), false);
  addon.lua('(...).db.altClick = false');
  assert.equal(addon.mapClick('LeftButton', 0.25, 0.5), false, 'turned off in the settings, the click is left to other addons');
  addon.lua('(...).db.altClick = true');
  assert.equal(addon.flags(), '');
  assert.equal(addon.mapClick('LeftButton', 0.25, 0.5), true);
  assert.equal(addon.flags(), 'Elwynn Forest 25.0, 50.0 250 300');
  assert.equal(addon.printed(), 'Twinmap Forever: Elwynn Forest 25.0, 50.0 is a pin until you get there. Save it in Twinmap to keep it.');
  addon.run(3);
  const set = { id: '1429x2500y5000', m: 1429, x: 25, y: 50, name: 'Elwynn Forest 25.0, 50.0' };
  assert.deepEqual(marksTold(addon), { gone: [], new: [set] });

  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  assert.equal(addon.flags(), 'Elwynn Forest 25.0, 50.0 250 300', 'kept while the app has not taken it');

  // A second one, removed here before the app ever heard of it.
  assert.equal(addon.mapClick('LeftButton', 0.6, 0.1), true);
  assert.equal(addon.flags(), 'Elwynn Forest 25.0, 50.0 250 300; Elwynn Forest 60.0, 10.0 600 60');
  addon.flagClick('Elwynn Forest 60.0, 10.0', 'RightButton');
  assert.equal(addon.flags(), 'Elwynn Forest 25.0, 50.0 250 300');

  send({ mark1429x2500y5000: { m: 1429, x: 25, y: 50, name: 'Elwynn Forest 25.0, 50.0' }, taken: ['1429x2500y5000'] });
  addon.run(8);
  assert.equal(addon.flags(), 'Elwynn Forest 25.0, 50.0 250 300', 'one flag, not two');
  assert.deepEqual(marksTold(addon), { gone: [], new: [] });
});

test('no more than twenty pins set in the game wait for the app', () => {
  const { addon } = world();
  addon.lua('GAME.mapOpen, GAME.shown, GAME.alt = true, 1429, true');
  addon.run(8);
  for (let i = 0; i < 21; i++) assert.equal(addon.mapClick('LeftButton', 0.1 + i * 0.01, 0.5), true);
  assert.equal(addon.flags().split('; ').length, 20);
  assert.match(addon.printed().split('\n').at(-1), /open Twinmap before setting more pins/);
});

// The arrow of ours: where it points, how far it says, and when it goes.
// The stand-in world: Elwynn (1429) is 2000 yards a side around the middle of the world; the character at its middle.
test('the arrow turns to the point followed and tells how far; arriving ends it, and so does a right click on it', () => {
  const { addon, enter } = world();
  addon.lua('GAME.north, GAME.west, GAME.facing = 0, 0, 0'); // at the middle of Elwynn, facing north
  assert.equal(addon.arrow(), null);
  send({ pin: { m: 1429, x: 50, y: 25, name: 'North Gate', t: 21 } });
  addon.run(8);
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26', 'straight ahead: the tip is up');
  addon.lua('GAME.facing = math.pi / 2'); // now facing west: the point is to the right
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 26 0');
  addon.lua('GAME.north, GAME.facing = 250, math.pi'); // closer, and with the back to it
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 250 yd | 0 -26');

  addon.reload();
  enter();
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 250 yd | 0 -26', 'followed again after a /reload');

  addon.lua('GAME.north = 475'); // near: the arrow turns gold
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 25 yd | 0 -26 gold');
  addon.lua('GAME.north = 490'); // ten yards from it
  addon.run(1);
  assert.equal(addon.arrow(), null);
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: you are at North Gate.');
  addon.reload();
  enter();
  addon.run(8);
  assert.equal(addon.arrow(), null, 'a point reached does not come back');

  send({ pin: { m: 1429, x: 50, y: 25, name: 'North Gate', t: 22 } });
  addon.lua('GAME.north = 0');
  addon.run(8);
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 -26');
  addon.arrowClick('LeftButton');
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 -26');
  addon.arrowClick('RightButton');
  addon.run(1);
  assert.equal(addon.arrow(), null);
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: North Gate is no longer followed.');
});

test('with a route the arrow follows its next stop, and a right click on it does not end the route', () => {
  const { addon } = onRoute(31);
  addon.lua('GAME.north, GAME.west, GAME.facing = 15000, 0, 0'); // the middle of Loch Modan (1432) in the stand-in world
  addon.run(1);
  assert.equal(addon.arrow(), 'First | 200 yd · stop 1 of 3 | -26 0', 'the first stop is at 40, 50: 200 yards west, to the left of one who faces north');
  addon.arrowClick('RightButton');
  addon.run(1);
  assert.equal(addon.arrow(), 'First | 200 yd · stop 1 of 3 | -26 0');
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: the arrow follows the route: /twinmap skip moves on.');
  addon.slash('/twinmap skip');
  addon.run(1);
  assert.equal(addon.arrow(), 'Second | 200 yd · stop 2 of 3 | 26 0');
  addon.slash('/twinmap skip');
  addon.run(1);
  assert.equal(addon.arrow(), 'Third | 14412 yd · stop 3 of 3 | -1 -26', 'the third stop is in Elwynn, far to the south: behind one who faces north');
});

test('a click on a flag of the map has the arrow follow it, in gold; another click lets it go; the flags near are on the minimap', () => {
  const { addon } = world();
  addon.lua('GAME.mapOpen, GAME.shown, GAME.north, GAME.west, GAME.facing, GAME.miniRadius = true, 1429, 0, 0, 0, 200');
  addon.lua('Minimap = CreateFrame("Frame"); function Minimap:GetWidth() return 140 end; function Minimap:GetFrameLevel() return 1 end; function Minimap:GetZoom() return 0 end');
  send({ mark1429x4371y6580: INN, mark1429x1000y2000: MINE });
  addon.run(8);
  assert.equal(addon.arrow(), null);
  // The inn is 316 yards south and 126 west: off a minimap that shows 200 yards around.
  assert.equal(addon.miniFlags(), '');
  addon.flagClick('Inn', 'LeftButton');
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: Inn is followed: the arrow points to it.');
  addon.run(1);
  assert.match(addon.arrow(), /^Inn \| 340 yd \| /);
  assert.equal(addon.flags(), 'Inn 437 395; Mine 100 120', 'no second flag for the point followed');

  addon.lua('GAME.north, GAME.west = -216, 125.8'); // a hundred yards north of the inn
  addon.run(1);
  assert.equal(addon.miniFlags(), 'Inn 0 -35', 'a hundred yards south on a minimap 140 wide that shows 200 around');
  addon.lua('GAME.cvars = { rotateMinimap = "1" }; GAME.facing = math.pi'); // the minimap turns: facing south, the inn is up
  addon.run(1);
  assert.equal(addon.miniFlags(), 'Inn 0 35');

  addon.flagClick('Inn', 'LeftButton');
  addon.run(1);
  assert.equal(addon.arrow(), null);
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: Inn is no longer followed.');
  assert.equal(addon.miniFlags(), 'Inn 0 35', 'the flag stays: only the arrow goes');
});

test('the strip tells the app which point is followed, and the app can ask to let it go', () => {
  const { addon, enter } = world();
  const followTold = () => addon.plain().map(decodeStrip).filter((b) => b.section === 'follow').map((b) => JSON.parse(b.text)).at(-1);
  addon.lua('GAME.north, GAME.west, GAME.facing = 0, 0, 0');
  addon.run(8);
  assert.equal(followTold(), undefined, 'nothing was ever followed: nothing is told');
  send({ pin: { m: 1429, x: 50, y: 25, name: 'North Gate', t: 41 } });
  addon.run(8);
  assert.deepEqual(followTold(), { m: 1429, x: 50, y: 25, name: 'North Gate' });

  send({ unfollow: 7001 });
  addon.run(8);
  assert.equal(addon.arrow(), null);
  assert.equal(addon.printed().split('\n').at(-1), 'Twinmap Forever: North Gate is no longer followed.');
  assert.deepEqual(followTold(), [], 'told that there is none');

  // The same asking, told again at a login, lets go of nothing.
  send({ pin: { m: 1429, x: 50, y: 75, name: 'South Gate', t: 42 } });
  addon.run(8);
  addon.reload();
  enter();
  addon.run(8);
  assert.equal(addon.arrow(), 'South Gate | 500 yd | 0 -26');
  assert.deepEqual(followTold(), { m: 1429, x: 50, y: 75, name: 'South Gate' });
});

test('the pause the app asks stops the strip for this session alone: a /reload draws again until it asks again', () => {
  const { addon, enter } = world();
  // How many positions the strip has carried so far, and whether one more comes once the character moves.
  const drawn = () => addon.plain().map(decodeStrip).filter((b) => b && !b.negative && b.section === 'pos').length;
  const moved = (x) => {
    const was = drawn();
    addon.lua(`GAME.x = ${x}`);
    addon.run(12);
    return drawn() > was;
  };
  addon.run(12);
  assert.ok(moved(0.5), 'no strip to begin with');
  send({ pause: 1 });
  addon.run(7);
  assert.equal(moved(0.6), false, 'drew while the app has it paused');
  assert.equal(addon.lua('return tostring((...).db.paused)'), 'false', "the player's own pause was touched");
  // The part is saved with the rest of the inbox, and told again at login: that never pauses.
  addon.reload();
  enter();
  addon.run(12);
  assert.ok(moved(0.65), 'still paused after a /reload');
  send({ pause: 2 });
  addon.run(7);
  assert.equal(moved(0.7), false, 'a new ask did not pause again');
  send({ pause: false });
  addon.run(7);
  assert.ok(moved(0.75), 'taken back, the strip did not come back');
});
