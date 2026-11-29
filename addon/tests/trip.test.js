// The journey the app plans without Shortest Path Forever (M24-F7), end to end: the app's own code makes the trip of a
// journey (app/src/main/trip.ts) and writes it into the fonts (signal.ts), and the addon in the stand-in client draws it
// on the world map and the minimap, cuts it as the character goes, and turns the arrow to its next turn.
// The stand-in world: every zone map is 2000 yards a side, Elwynn (1429) around the middle of the world, the map of
// 1430 5000 yards north of it; the world map's canvas is 1000 by 600, so Elwynn's middle is at 500, 300 on it.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const SIGNAL = 'TwinmapForever_Signal';

let app, trips, addons;
before(async () => {
  app = await import('../../app/src/main/signal.ts');
  trips = await import('../../app/src/main/trip.ts');
  addons = fs.mkdtempSync(path.join(os.tmpdir(), 'twinmap-trip-'));
  assert.equal(await app.installChannel(addons), true);
});
after(() => fs.rmSync(addons, { recursive: true, force: true }));

// The addon in the world, hearing the app as it does off the strip; send() writes news as the app does.
let playing;
const hearNow = () => {
  const [id, seq] = (playing.lua('local i = (...).db.inbox; return (i.id or "") .. " " .. i.seq') || '').split(' ');
  if (id) app.hear(addons, { id, seq: Number(seq) });
};
const send = (changed) => (hearNow(), app.send(addons, changed));
function world() {
  const outbox = path.join(addons, SIGNAL, 'outbox.json');
  const was = fs.existsSync(outbox) ? JSON.parse(fs.readFileSync(outbox, 'utf8')) : { seq: 0 };
  fs.writeFileSync(outbox, JSON.stringify({ seq: was.seq, parts: {}, id: 'test', mark: was.mark ?? was.seq, floor: was.seq, at: {}, gone: {} }));
  const addon = loadAddon(DIR, { addons });
  playing = addon;
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = ${was.seq}, parts = {} }`);
  const run = addon.run;
  addon.run = (seconds) => {
    for (let left = seconds; left > 0; left -= 0.25) (run(Math.min(left, 0.25)), hearNow());
  };
  const enter = () => {
    addon.fire('PLAYER_LOGIN');
    addon.lua('(...).db.mode = "fast"');
    addon.fire('PLAYER_ENTERING_WORLD');
  };
  enter();
  addon.lua('GAME.north, GAME.west, GAME.facing, GAME.mapOpen, GAME.shown = 0, 0, 0, true, 1429');
  addon.lua('Minimap = CreateFrame("Frame"); function Minimap:GetWidth() return 140 end; function Minimap:GetFrameLevel() return 1 end; function Minimap:GetZoom() return 0 end');
  return { addon, enter };
}

const walk = (...way) => ({ mode: 'walk', seconds: 10, from: way[0], to: way.at(-1), name: '', way });
// From the middle of Elwynn north 300 yards, a step west, then to North Gate, 500 yards north of the start.
const TO_GATE = [walk([0, 0, 0], [0, 300, 0], [0, 300, 100], [0, 500, 0])];
const GATE = { m: 1429, x: 50, y: 25, name: 'North Gate' };
const gold = '1.00 0.82 0.00 1.00';
const place = (north, west) => [(0.5 - west / 2000) * 1000, (0.5 - north / 2000) * 600];
// The first dash is at most a gap after the place: the dashes keep their place on the way, they do not start at the character.
const startsAt = (line, north, west) => {
  const [x, y] = place(north, west), dx = line[0] - x, dy = line[1] - y;
  assert.ok(Math.hypot(dx, dy) < 12, `the line starts at ${line.slice(0, 2)}, not near ${[x, y]}`);
};

function onTrip(legs, pin = GATE) {
  const { addon, enter } = world();
  send({ pin: { ...pin, t: Date.now() }, trip: trips.tripOf(legs, 1764400000) });
  addon.run(8);
  return { addon, enter };
}

test('the journey received is drawn on the world map from the character, and the arrow points to its next turn', () => {
  const { addon } = onTrip(TO_GATE);
  const lines = addon.lines('map');
  assert.ok(lines.length > 15, `${lines.length} dashes`); // 210 points of the canvas, a dash every 12
  assert.deepEqual(lines[0], [500, 300, 500, 294, gold], 'the first dash starts at the character, 6 points long, in gold');
  assert.deepEqual(lines[1].slice(0, 4), [500, 288, 500, 282], 'and the next 12 points on');
  // The last dash ends at North Gate, 500 yards north: 150 on the canvas.
  const end = lines.at(-1);
  assert.ok(Math.abs(end[2] - 500) <= 1 && end[3] >= 150 && end[3] < 160, `ends at ${end.slice(2, 4)}`);
  // 300 yards to the turn, then 100 and 224 along the rest of the walk.
  assert.equal(addon.arrow(), 'North Gate | 624 yd | 0 26');
  assert.equal(addon.lua('return tostring((...).tripError)'), 'nil');
});

test('the line gets shorter as the character walks, and the arrow moves on to the turn after', () => {
  const { addon } = onTrip(TO_GATE);
  const before = addon.lines('map').length;
  addon.lua('GAME.north = 150');
  addon.run(1);
  const lines = addon.lines('map');
  startsAt(lines[0], 150, 0);
  assert.ok(lines.length <= before - 3, `${before} dashes, now ${lines.length}`);
  assert.equal((300 - lines[1][1]) % 12, 0, 'none starts between two of before');
  assert.equal(addon.arrow(), 'North Gate | 474 yd | 0 26');
  // Round the corner: the next turn is to the left of one who faces north.
  addon.lua('GAME.north, GAME.west = 300, 50');
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 274 yd | -26 0');
  startsAt(addon.lines('map')[0], 300, 50);
  const there = JSON.stringify(addon.lines('map'));
  // Never back: a step back south leaves the line as it was.
  addon.lua('GAME.north, GAME.west = 250, 0');
  addon.run(1);
  assert.equal(JSON.stringify(addon.lines('map')), there);
});

test('off the line, the arrow points to the line ahead; past the end of the walk, to the goal itself', () => {
  const { addon } = onTrip(TO_GATE);
  addon.lua('GAME.north, GAME.west = 100, -100'); // 100 yards east of the way north
  addon.run(1);
  assert.equal(addon.arrow(), 'North Gate | 100 yd | -26 0', 'back west to the line');
  addon.lua('GAME.north, GAME.west = 480, 10');
  addon.run(1);
  assert.match(addon.arrow(), /^North Gate \| 22 yd \| .* gold$/, 'the goal, in gold');
});

test('a flight: the arrow goes to the flight master, hides on the flight, and the line moves on without the app', () => {
  // On foot to a flight master 100 yards north, a flight 4,900 yards on, then on foot to 1430's middle and 100 yards on.
  const legs = [
    walk([0, 0, 0], [0, 100, 0]),
    { mode: 'flight', seconds: 160, from: [0, 100, 0], to: [0, 5000, 0], name: 'Far', way: [[0, 100, 0], [0, 3000, 0], [0, 5000, 0]] },
    walk([0, 5000, 0], [0, 5100, 0]),
  ];
  const { addon } = onTrip(legs, { m: 1430, x: 50, y: 45, name: 'Far Inn' });
  assert.equal(addon.arrow(), 'Far Inn | 100 yd | 0 26', 'to the flight master');
  const colours = new Set(addon.lines('map').map((l) => l[4]));
  assert.deepEqual([...colours], [gold, '0.20 1.00 0.35 0.85'], 'the walk in gold, the flight in green');
  addon.lua('GAME.north, GAME.taxi, GAME.shown = 2000, true, 1430');
  addon.run(1);
  assert.equal(addon.arrow(), null, 'hidden on the flight');
  assert.equal(addon.lines('map')[0][4], '0.20 1.00 0.35 0.85', 'on the map of where it lands: the flight, then the walk');
  assert.equal(addon.lines('map').at(-1)[4], '1.00 0.82 0.00 0.75');
  addon.lua('GAME.north, GAME.taxi = 5000, false');
  addon.run(1);
  assert.equal(addon.arrow(), 'Far Inn | 100 yd | 0 26', 'landed: on to the goal');
});

test('a ship: from the pier the arrow points to the pier it lands at, also on board', () => {
  const legs = [
    walk([0, 0, 0], [0, 50, 0]),
    { mode: 'boat', seconds: 60, from: [0, 50, 0], to: [0, 800, 0], name: 'Pier', way: [[0, 50, 0], [0, 400, 200], [0, 800, 0]] },
    walk([0, 800, 0], [0, 900, 0]),
  ];
  const { addon } = onTrip(legs, { m: 1429, x: 50, y: 5, name: 'Far Point' });
  addon.lua('GAME.north = 50');
  addon.run(1);
  assert.equal(addon.arrow(), 'Far Point | 750 yd | 0 26');
  assert.equal(addon.lines('map')[0][4], '0.00 0.75 1.00 0.85', 'the ship in blue');
  addon.lua('GAME.north, GAME.west = 400, 200');
  addon.run(1);
  assert.equal(addon.arrow(), 'Far Point | 447 yd | 12 23');
});

test('the minimap has the line too, inside its edge and not over the character', () => {
  const { addon } = onTrip(TO_GATE);
  addon.lua('GAME.miniRadius = 200');
  addon.run(1);
  const lines = addon.lines('mini');
  assert.ok(lines.length > 3, `${lines.length} dashes`); // 200 yards across 70 points
  for (const [x0, y0, x1, y1] of lines) {
    for (const [x, y] of [[x0, y0], [x1, y1]]) {
      const r = Math.hypot(x, y);
      assert.ok(r >= 7.5 && r <= 70.5, `${x} ${y} is ${r} from the middle`);
    }
  }
  assert.ok(lines[0][0] === 0 && lines[0][1] >= 8, 'north is up, the first 8 points left empty');
  // The minimap turns with the character: the line north is now to the right of one who faces west.
  addon.lua('GAME.cvars, GAME.facing = { rotateMinimap = "1" }, math.pi / 2');
  addon.run(1);
  const turned = addon.lines('mini')[0];
  assert.ok(turned[0] >= 8 && Math.abs(turned[1]) < 0.5, `${turned}`);
});

test('with Shortest Path in the game nothing of ours is drawn, and our arrow points as before', () => {
  const { addon } = onTrip(TO_GATE);
  assert.ok(addon.lines('map').length > 0);
  addon.lua('ShortestPathForever = { API = { version = 1 } }');
  addon.run(1);
  assert.deepEqual(addon.lines('map'), []);
  assert.deepEqual(addon.lines('mini'), []);
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26', 'straight to the point: this Shortest Path guides nothing');
  addon.lua('ShortestPathForever = nil');
  addon.run(1);
  assert.ok(addon.lines('map').length > 0, 'back when it is gone');
});

test('a trip to another point than the one followed is not drawn: the arrow points straight at the point meanwhile', () => {
  const { addon } = onTrip(TO_GATE, { m: 1429, x: 40, y: 25, name: 'Elsewhere' });
  assert.deepEqual(addon.lines('map'), []);
  assert.equal(addon.arrow(), 'Elsewhere | 539 yd | -10 24');
  // The trip taken away: nothing either.
  send({ trip: false, pin: { ...GATE, t: Date.now() } });
  addon.run(8);
  assert.deepEqual(addon.lines('map'), []);
  assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
});

test('in a fight the map is left as it is, and drawn again once it ends; a /reload draws the trip again', () => {
  const { addon, enter } = onTrip(TO_GATE);
  const drawn = JSON.stringify(addon.lines('map'));
  addon.fire('PLAYER_REGEN_DISABLED');
  addon.lua('GAME.north = 150');
  addon.run(2);
  assert.equal(JSON.stringify(addon.lines('map')), drawn, 'not drawn again in the fight');
  assert.equal(addon.arrow(), 'North Gate | 474 yd | 0 26', 'the arrow goes on');
  addon.fire('PLAYER_REGEN_ENABLED');
  addon.run(1);
  startsAt(addon.lines('map')[0], 150, 0);
  addon.reload();
  enter();
  addon.lua('GAME.mapOpen, GAME.shown = true, 1429');
  addon.run(2);
  startsAt(addon.lines('map')[0], 150, 0);
});

test('a trip that is not one is left aside, and breaks nothing', () => {
  const { addon } = world();
  for (const trip of [7, { goal: [0, 1], legs: [] }, { goal: [0, 1, 2], legs: [{ m: 'walk', c: 0, p: '!!' }] }, { goal: [0, 1, 2], legs: [{ m: 'walk', c: 0, p: 'A' }] }]) {
    send({ pin: { ...GATE, t: Date.now() }, trip });
    addon.run(8);
    assert.deepEqual(addon.lines('map'), []);
    assert.equal(addon.arrow(), 'North Gate | 500 yd | 0 26');
  }
  assert.equal(addon.lua('return tostring((...).tripError)'), 'nil');
});
