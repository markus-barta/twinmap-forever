// Records strips the addon really draws, for the app's decoder tests: the two halves are tested
// against the same pixels. `npm run record` rewrites the file; fixture.test.js fails when it is stale.
const fs = require('node:fs');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const FILE = path.join(__dirname, '..', '..', 'app', 'src', 'shared', 'strips.fixture.json');

function enterWorld(before, after) {
  const addon = loadAddon(DIR);
  if (before) addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  if (after) addon.lua(after);
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}

// Each strip is a string of cells, one digit 0 to 7 (R*4 + G*2 + B) per pixel.
function record() {
  // Three positions: every block, then its negative.
  const session = enterWorld();
  session.run(10);
  session.lua('GAME.x, GAME.facing = 0.5, 3.1416');
  session.run(3);
  session.lua('GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.y = "Stormwind City", "Trade District", 1453, 0.612, 0.708');
  session.run(3);

  // A window so narrow that one position takes several blocks: their negatives left out, the parts one by one.
  const zone = 'Città di Roccavento è qui '.repeat(4);
  const narrow = enterWorld(`GAME.width, GAME.zone = 320, ${JSON.stringify(zone)}`);
  narrow.run(10);

  // The same addon, speaking a protocol the app does not know yet.
  const newer = enterWorld(null, 'local ns = ...; ns.PROTOCOL = 3');
  newer.run(10);

  // And the one before this, which the app still reads: an addon not updated yet.
  const older = enterWorld(null, 'local ns = ...; ns.PROTOCOL = 1');
  older.run(10);

  // Into a dungeon, around in it, to where the game stops telling the place, and out again.
  const instance = enterWorld();
  instance.run(10);
  instance.lua('GAME.instance = { name = "Deadmines", kind = "party", id = 36 }; GAME.zone, GAME.sub, GAME.map, GAME.x, GAME.north, GAME.west = "The Deadmines", "", nil, nil, -16.4, -383.1');
  instance.run(3);
  instance.lua('GAME.north, GAME.west = -64.2, -820.7');
  instance.run(3);
  instance.lua('GAME.north, GAME.west = nil, nil');
  instance.run(3);
  instance.lua('GAME.instance = nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Westfall", "Moonbrook", 1436, 0.423');
  instance.run(3);

  // Down the left side of a window 1080 high: a column, read from the top as a row is from the left.
  const side = enterWorld(null, 'local ns = ...; ns.db.position = "LEFT"');
  side.run(10);

  // Into Arathi Basin: the bases as they stand, the farm taken by the Horde, then out of it.
  const battle = enterWorld();
  battle.run(10);
  battle.lua('GAME.instance = { name = "Arathi Basin", kind = "pvp", id = 529 }; GAME.zone, GAME.sub, GAME.map, GAME.x = "Arathi Basin", "", 1461, nil; GAME.pois = { { 1624, "Gold Mine", 0.590, 0.282, 16 }, { 1629, "Farm", 0.588, 0.584, 31 } }');
  battle.run(3);
  battle.lua('GAME.pois[2] = { 1633, "Farm", 0.588, 0.584, 34 }');
  battle.run(3);
  battle.lua('GAME.instance, GAME.pois = nil, nil; GAME.zone, GAME.sub, GAME.map, GAME.x = "Arathi Highlands", "Refuge Pointe", 1417, 0.45');
  battle.run(3);

  return { session: session.strips(), narrow: narrow.plain(), newer: newer.strips(), older: older.strips(), instance: instance.strips(), side: side.strips(), battle: battle.strips() };
}

module.exports = { record, FILE };

if (require.main === module) {
  fs.writeFileSync(FILE, JSON.stringify(record(), null, 1) + '\n');
  console.log('wrote ' + FILE);
}
