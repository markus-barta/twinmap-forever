// The scan of the auction house on the Chinese servers (Auction.lua), against a stand-in auction house of 50,000 rows: what
// is kept of it, who comes first when the player searches, how much is done in a frame, and when nothing at all is asked.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const SUFFIXES = [14300, 14299, 14325, 14314, 14473, 14310, 14455, 14340];

// The auction house: ROWS rows, 500 a page, a page 0.05 seconds after it is asked. Every row read is counted by the frame.
const HOUSE = `
  ROWS, ASKED, RESULTS, SENT_ALL, HEARS, READ, MOST, TEXTS = 50000, nil, {}, {}, {}, {}, 0, {}
  GAME.region, GAME.faction, GAME.guid, GAME.presence, GAME.serverOffset = "CN", "Alliance", "Player-1", "Forever - 普通 - 暴风城", 1798000000
  local EVENTS = { "AUCTION_HOUSE_BROWSE_RESULTS_UPDATED", "AUCTION_HOUSE_BROWSE_RESULTS_ADDED", "AUCTION_HOUSE_BROWSE_FAILURE" }
  local SUFFIXES = { ${SUFFIXES.join(', ')} }
  -- Row n: 10,000 items of 5 kinds, the first of them the item alone. Cheaper and fewer with every STEP, the second scan of a test.
  STEP = 0
  local function row(n)
    local item, kind = 1000 + math.floor((n - 1) / 5), (n - 1) % 5
    local real = { itemKey = { itemID = item, itemLevel = 5, itemSuffix = kind == 0 and 0 or SUFFIXES[(item + kind) % 8 + 1] }, minPrice = 100000 + n - STEP, totalQuantity = n % 7 + 1 - (STEP > 0 and 1 or 0) }
    return setmetatable({}, { __index = function(_, key)
      if key == "itemKey" then READ[FRAME] = (READ[FRAME] or 0) + 1 MOST = math.max(MOST, READ[FRAME]) end
      return real[key]
    end })
  end
  local function page(from, to) local out = {} for n = from, math.min(to, ROWS) do out[#out + 1] = row(n) end return out end
  local function ask(what) SENT_ALL[#SENT_ALL + 1] = what ASKED = { what = what, at = GetTime() + 0.05 } end
  local got, whole = 0, true
  C_AuctionHouse = {
    IsThrottledMessageSystemReady = function() return ASKED == nil end,
    SendBrowseQuery = function(q) assert(q.searchString and q.sorts and q.filters and q.itemClassFilters) ask(q.searchString == "" and "all" or "search") end,
    SearchForItemKeys = function() ask("search") end,
    SearchForFavorites = function() ask("favorites") end,
    RequestMoreBrowseResults = function() ask("more") end,
    HasFullBrowseResults = function() return whole end,
    GetBrowseResults = function() return RESULTS end,
  }
  function hooksecurefunc(t, name, fn) local old = t[name] t[name] = function(...) old(...) fn(...) end end
  local function tell(event, rows)
    if HEARS[event] then LIST = event == "AUCTION_HOUSE_BROWSE_RESULTS_ADDED" and "ours too" or RESULTS.name or "ours" end
    T_fire(event, rows)
  end
  CreateFrame("Frame"):SetScript("OnUpdate", function()
    if not ASKED or GetTime() < ASKED.at then return end
    local what = ASKED.what
    ASKED = nil
    if REFUSE then REFUSE = nil return tell("AUCTION_HOUSE_BROWSE_FAILURE") end
    if what == "more" then
      local more = page(got + 1, got + 500)
      got = got + #more
      whole = got >= ROWS
      return tell("AUCTION_HOUSE_BROWSE_RESULTS_ADDED", more)
    end
    if what == "all" then RESULTS, got = page(1, 500), 500 whole = got >= ROWS
    else RESULTS, whole = { { itemKey = { itemID = 1, itemSuffix = 0 }, minPrice = 1, totalQuantity = 1 }, name = what }, true end
    tell("AUCTION_HOUSE_BROWSE_RESULTS_UPDATED")
  end)
  local list = {}
  function list:RegisterEvent(e) HEARS[e] = true end
  function list:UnregisterEvent(e) HEARS[e] = nil end
  for _, e in ipairs(EVENTS) do HEARS[e] = true end
  function HEARING() local n = 0 for _ in pairs(HEARS) do n = n + 1 end return n end
  AuctionHouseFrame = { BrowseResultsFrame = list, CreateFontString = function() return { SetPoint = function() end, SetText = function(_, t) TEXTS[#TEXTS + 1] = t end } end }`;

// A character in the world. said: the app's last word on the scan, as the inbox keeps it.
function world(said = 'true', before = 'ROWS = 5000') {
  const addon = loadAddon(DIR);
  addon.lua(HOUSE);
  addon.lua(before);
  addon.fire('PLAYER_LOGIN');
  addon.lua(`TwinmapForeverDB.inbox = { id = "test", seq = 1, parts = { scan = ${said} } }`);
  addon.fire('PLAYER_ENTERING_WORLD');
  return addon;
}
const open = (addon) => addon.fire('AUCTION_HOUSE_SHOW');
const close = (addon) => (addon.fire('AUCTION_HOUSE_CLOSED'), addon.lua('ASKED = nil'));
const get = (addon, code) => addon.lua(`return tostring(${code})`);
const asked = (addon) => get(addon, 'table.concat(SENT_ALL, " ")').split(' ').filter(Boolean);
const later = (addon, minutes) => addon.lua(`GAME.serverOffset = GAME.serverOffset + ${minutes * 60}`); // by the server's clock, with no frame drawn

// The scans in the file the game writes, read the way the app reads the sessions of the log: by house.
function scansIn(file) {
  const out = {};
  for (const [, quoted] of file.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
    const text = quoted.replace(/\\(.)/g, '$1');
    if (!text.startsWith('{"scan":1,')) continue;
    const scan = JSON.parse(text), prices = new Map();
    for (const item of scan.items.split(';')) {
      const [id, ...kinds] = item.split(' ');
      for (const kind of kinds) {
        const [bonus, price, count] = kind.split(/[:,]/).map(Number);
        prices.set(bonus ? `${id}:${bonus}` : id, [price, count]);
      }
    }
    out[`${scan.side} ${scan.rs}`] = { ...scan, prices };
  }
  return out;
}
const scans = (addon) => scansIn(addon.saved());

test('50,000 rows are kept by item and kind, with the key of the prices of the server, under a megabyte, with no name, 100 rows a frame', () => {
  const addon = world('true', '');
  open(addon);
  addon.run(25);
  const file = addon.saved(), scan = scansIn(file)['A 普通'];
  assert.equal(scan.region, 'CN');
  assert.equal(scan.v, addon.meta.Version);
  assert.ok(scan.at > 1798000100 && scan.at < 1798000200, String(scan.at));
  // The same sums made here, with the bonuses the addon has for the suffixes: their own test is below.
  const bonus = JSON.parse(get(addon, '(function(ns) local o = {} for s, b in pairs(ns.AUCTION_BONUS) do o[#o + 1] = ("[%d,%d]"):format(s, b) end return "[" .. table.concat(o, ",") .. "]" end)(...)'));
  const usual = new Map(bonus);
  const apart = new Set(get(addon, '(function(ns) local o = {} for items in pairs(ns.AUCTION_BONUS_OF) do o[#o + 1] = items end return table.concat(o, " ") end)(...)').split(' ').map(Number));
  let checked = 0;
  for (let n = 1; n <= 50000; n++) {
    const item = 1000 + Math.floor((n - 1) / 5), kind = (n - 1) % 5;
    if (apart.has(item)) continue;
    const key = kind === 0 ? String(item) : `${item}:${usual.get(SUFFIXES[(item + kind) % 8])}`;
    assert.deepEqual(scan.prices.get(key), [100000 + n, (n % 7) + 1], key);
    checked++;
  }
  assert.ok(checked > 49000);
  assert.equal(scan.prices.size, 50000);
  assert.ok(Buffer.byteLength(file) < 1_000_000, String(Buffer.byteLength(file)));
  assert.doesNotMatch(file, /Catubbio|Sucameli|Player-1/);
  assert.equal(asked(addon).length, 100); // 100 pages, each asked once
  assert.equal(Number(get(addon, 'MOST')), 100); // rows read in a frame, at most
});

test('a kind has the bonus of the prices of the server, an item with bonuses of its own too; an unknown suffix is left out', () => {
  // As the prices of the server had them on 23 December 2026.
  const rows = [[6567, 14300, '6567:12718'], [15247, 14325, '15247:12906'], [866, 14325, '866:12905'], [15247, 14300, '15247:12718'], [862, 14300, '862:13028'], [6266, 14299, '6266:12691'],
    [9428, 14455, '9428:13014'], [10504, 14314, '10504:13055'], [2589, 0, '2589'], [2589, 99999, null]];
  const addon = world('true', `C_AuctionHouse.GetBrowseResults = function() return { ${rows.map(([i, s]) => `{ itemKey = { itemID = ${i}, itemSuffix = ${s} }, minPrice = 5, totalQuantity = 2 }`).join(', ')},
    { itemKey = { itemID = 2589, itemSuffix = 0 }, minPrice = 4, totalQuantity = 3 }, { itemKey = { itemID = 2592, itemSuffix = 0 }, minPrice = 4, totalQuantity = 0 }, { itemKey = { itemID = SECRET }, minPrice = SECRET } } end
    ROWS = 500`);
  open(addon);
  addon.run(7);
  const want = Object.fromEntries(rows.filter((r) => r[2]).map((r) => [r[2], [5, 2]]));
  want['2589'] = [4, 5]; // the same kind twice: the lowest, and both added up
  assert.deepEqual(Object.fromEntries(scans(addon)['A 普通'].prices), want);
});

test('a search of the player goes first: the scan stops, keeps what was there, says so, and starts again at the next opening', () => {
  const addon = world();
  open(addon);
  addon.run(6);
  const first = scans(addon)['A 普通'];
  close(addon);
  later(addon, 15);
  addon.lua('SENT_ALL, STEP = {}, 50');
  open(addon);
  addon.run(3.5);
  assert.ok(asked(addon).length > 1);
  assert.equal(get(addon, 'HEARING()'), '0');
  addon.lua('SENT_ALL = {} C_AuctionHouse.SendBrowseQuery({ searchString = "linen", sorts = {}, filters = {}, itemClassFilters = {} })');
  assert.equal(get(addon, 'HEARING()'), '3');
  addon.run(3);
  assert.deepEqual(asked(addon), ['search']); // nothing of ours after it
  assert.equal(get(addon, 'LIST'), 'search'); // and the list shows the player's
  assert.equal(addon.printed(), 'Twinmap: your search stopped the reading. It starts again the next time you open the auction house.');
  assert.deepEqual(scans(addon)['A 普通'], first);
  // A scan stopped does not start the 15 minutes.
  close(addon);
  open(addon);
  addon.run(6);
  const second = scans(addon)['A 普通'];
  assert.ok(second.at > first.at);
  assert.deepEqual(second.prices.get('1000'), [100001 - 50, 1]);
});

test('the house closed halfway, a page never answered: the scan of before stays', () => {
  const addon = world();
  open(addon);
  addon.run(6);
  const first = scans(addon)['A 普通'];
  close(addon);
  later(addon, 15);
  addon.lua('STEP = 50');
  open(addon);
  addon.run(3.5);
  close(addon);
  addon.run(3);
  assert.deepEqual(scans(addon)['A 普通'], first);
  open(addon);
  addon.run(3.5);
  addon.lua('C_AuctionHouse.IsThrottledMessageSystemReady = function() return false end');
  addon.run(32);
  assert.deepEqual(scans(addon)['A 普通'], first);
  assert.equal(get(addon, 'TEXTS[#TEXTS]'), '');
});

test('the list of the game stays as it was, after the scan too, until the house closes; the line under it says how far it is', () => {
  const addon = world('true', 'ROWS = 5000');
  open(addon);
  addon.lua('C_AuctionHouse.SearchForFavorites({})'); // the game's own search at the opening: answered first
  addon.run(2);
  assert.deepEqual(asked(addon), ['favorites']);
  addon.run(6);
  assert.equal(get(addon, 'LIST'), 'favorites');
  assert.equal(get(addon, 'HEARING()'), '0');
  assert.equal(get(addon, 'table.concat(TEXTS, "|")'), 'Twinmap: reading the prices|Twinmap: prices read');
  addon.fire('AUCTION_HOUSE_BROWSE_RESULTS_UPDATED'); // an item looked at: the game tells the results again
  assert.equal(get(addon, 'HEARING()'), '0');
  close(addon);
  assert.equal(get(addon, 'HEARING()'), '3');
  assert.equal(get(addon, 'TEXTS[#TEXTS]'), '');
  // Of the next scan the share is known.
  later(addon, 15);
  addon.lua('TEXTS = {}');
  open(addon);
  addon.run(6);
  const texts = get(addon, 'table.concat(TEXTS, "|")').split('|');
  assert.deepEqual(texts.slice(0, 3), ['Twinmap: reading the prices', 'Twinmap: reading the prices, 10%', 'Twinmap: reading the prices, 20%']);
  assert.equal(texts.at(-1), 'Twinmap: prices read');
});

test('a search of the player before the first request: nothing is asked at that opening, and nothing said', () => {
  const addon = world();
  open(addon);
  addon.run(1);
  addon.lua('C_AuctionHouse.SendBrowseQuery({ searchString = "linen", sorts = {}, filters = {}, itemClassFilters = {} })');
  addon.run(5);
  // The hooks are there from the opening, so this first one is seen.
  assert.deepEqual(asked(addon), ['search']);
  assert.equal(addon.printed(), '');
});

test('the favorites answered late are not taken for the whole house', () => {
  const addon = world();
  open(addon);
  addon.run(3.02);
  assert.deepEqual(asked(addon), ['all']);
  addon.lua('local ours = RESULTS RESULTS = { { itemKey = { itemID = 1, itemSuffix = 0 }, minPrice = 1, totalQuantity = 1 } } T_fire("AUCTION_HOUSE_BROWSE_RESULTS_UPDATED")');
  addon.run(6);
  const { prices } = scans(addon)['A 普通'];
  assert.equal(prices.size, 5000);
  assert.ok(!prices.has('1'));
});

test('a page refused is asked again, one the game\'s list asked for counts, and an item looked at changes nothing', () => {
  const addon = world('true', 'ROWS = 5000');
  open(addon);
  addon.run(3.3);
  addon.lua('REFUSE = true');
  addon.run(1);
  addon.fire('AUCTION_HOUSE_BROWSE_RESULTS_UPDATED');
  addon.lua('C_AuctionHouse.RequestMoreBrowseResults()');
  addon.run(6);
  assert.equal(scans(addon)['A 普通'].prices.size, 5000);
  assert.deepEqual(scans(addon)['A 普通'].prices.get('1000'), [100001, 2]);
});

test('one scan every 15 minutes for each house, from the end of the last', () => {
  const addon = world('true', 'ROWS = 1000');
  const scan = () => (addon.lua('SENT_ALL = {}'), open(addon), addon.run(5), close(addon), asked(addon).length);
  assert.equal(scan(), 2);
  later(addon, 14);
  assert.equal(scan(), 0);
  // The Horde's house, and the neutral one, are others.
  addon.lua('GAME.faction = "Horde"');
  assert.equal(scan(), 2);
  addon.lua('GAME.sub, GAME.areas = "藏宝海湾", { [35] = "藏宝海湾" }');
  assert.equal(scan(), 2);
  addon.lua('GAME.faction, GAME.sub = "Alliance", "贸易区"');
  later(addon, 1);
  assert.equal(scan(), 2);
  assert.deepEqual(Object.keys(scans(addon)).sort(), ['A 普通', 'H 普通', 'N 普通']);
});

test('past a megabyte of scans the oldest go', () => {
  const addon = world('true', 'ROWS = 1000');
  addon.lua(`TwinmapForeverDB.scans = { ["H x"] = { at = 5, pages = 1, text = ("x"):rep(600000) }, ["N x"] = { at = 9, pages = 1, text = ("x"):rep(600000) } }`);
  open(addon);
  addon.run(5);
  assert.equal(get(addon, '(function() local o = {} for house in pairs(TwinmapForeverDB.scans) do o[#o + 1] = house end table.sort(o) return table.concat(o, "|") end)()'), 'A 普通|N x');
});

test('out of China, and without a yes, nothing is asked and the game is not touched', () => {
  for (const [said, region] of [['true', '"EU"'], ['true', '"TW"'], ['true', 'nil'], ['false', '"CN"'], ['nil', '"CN"']]) {
    const addon = world(said, `GAME.region = ${region} local old = C_AuctionHouse.SendBrowseQuery HOOKED = function() return C_AuctionHouse.SendBrowseQuery ~= old end`);
    open(addon);
    addon.run(5);
    assert.deepEqual(asked(addon), [], `${said} ${region}`);
    assert.equal(get(addon, 'HEARING()'), '3');
    assert.equal(get(addon, '#TEXTS'), '0');
    assert.equal(get(addon, 'HOOKED()'), 'false');
    assert.doesNotMatch(addon.saved(), /\["scans"\]/);
  }
});

test('a no stops the scan under way and throws away what was kept, and holds after a /reload', () => {
  const addon = world('true', 'ROWS = 1000');
  open(addon);
  addon.run(5);
  assert.ok(scans(addon)['A 普通']);
  close(addon);
  later(addon, 15);
  addon.lua('ROWS = 50000');
  open(addon);
  addon.run(3.5);
  addon.lua('SENT_ALL = {} local ns = ...; ns.db.inbox.parts.scan = nil ns.receivers.scan(nil)');
  addon.run(2);
  assert.deepEqual(asked(addon), []);
  assert.doesNotMatch(addon.saved(), /\["scans"\]/);
  addon.lua('TwinmapForeverDB.scans = { x = { at = 1, pages = 1, text = "" } }');
  addon.reload();
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  assert.doesNotMatch(addon.saved(), /\["scans"\]/);
});

test('the yes holds after a /reload, with the app closed', () => {
  const addon = world('true', 'ROWS = 1000');
  addon.reload();
  addon.lua(HOUSE); // the /reload took it away with every other frame
  addon.lua('ROWS = 1000');
  addon.fire('PLAYER_LOGIN');
  addon.fire('PLAYER_ENTERING_WORLD');
  open(addon);
  addon.run(5);
  assert.ok(scans(addon)['A 普通']);
});
