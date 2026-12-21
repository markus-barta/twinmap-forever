// The game with other addons that use TwinmapAPI.v1 (Api.lua), for the tests of it: the addon loaded, what the app has read.
const path = require('node:path');
const { loadAddon } = require('./client');
const { decodeStrip } = require('./decode');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const ext = import('../../app/src/shared/ext.ts'); // Node runs it as it is

// The game with ours loaded and an addon called A, "The A" in its .toc, loaded after it and before the login. theirs: its
// code, with api and me; null for none. before: Lua run after it, before the login. BUILD(id): what its panel or feed sends now, as it goes on the strip.
async function load(theirs = '', { start = true, before = '' } = {}) {
  const addon = loadAddon(DIR);
  addon.lua(`local ns = ...
    GAME.addons = { A = "The |cffff0000A|r", B = "B", Plain = "", Fake = "Twinmap Bank", TwinmapForever = "Twinmap Forever" }
    APP, LANE = true, {}
    ns.AppRuns = function() return APP end
    local add = ns.Lane.Add
    ns.Lane.Add = function(id, build) LANE[id] = add(id, build) return LANE[id] end
    api = TwinmapAPI.v1
    function BUILD(id)
      local co, ok, got = coroutine.create(LANE[id].build)
      repeat ok, got = coroutine.resume(co) assert(ok, got) until coroutine.status(co) == "dead"
      return got and ns.Json(got)
    end
    function SAY(a, b) return ns.Json({ ok = a ~= nil and a ~= false, why = b }) end`);
  if (theirs !== null) addon.lua(`me = api.Register("A") ${theirs}`);
  if (before) addon.lua(before); // other addons, loaded before the login as the game does
  addon.fire('PLAYER_LOGIN');
  if (start) {
    addon.fire('PLAYER_ENTERING_WORLD');
    addon.run(6);
  }
  addon.said = (code) => JSON.parse(addon.lua(`return SAY(${code})`));
  addon.build = (id) => JSON.parse(addon.lua(`return BUILD("${id}")`));
  addon.report = () => {
    const before = addon.printed().length;
    addon.slash('/twinmap api');
    return addon.printed().slice(before).trim();
  };
  addon.app = reader(addon, await ext);
  return addon;
}

// What the app has from the strips drawn since the last look.
function reader(addon, { withMessage }) {
  let seen = 0;
  const parts = new Map(), app = { held: {}, sections: {}, pos: [] };
  app.look = () => {
    const all = addon.strips(), blocks = all.slice(seen).map(decodeStrip).filter((b) => !b.negative);
    seen = all.length;
    for (const b of blocks) {
      let p = parts.get(b.section);
      if (p?.version !== b.version) parts.set(b.section, (p = { version: b.version, text: [] }));
      p.text[b.part - 1] = b.text;
      if (Object.keys(p.text).length < b.total) continue;
      const data = JSON.parse(p.text.join(''));
      if (b.section.startsWith('ext_')) app.held = withMessage(app.held, data, 0);
      else app.sections[b.section] = data;
      if (b.section === 'pos') app.pos.push(data.x);
    }
    return app;
  };
  return app;
}

// A panel with these blocks, built once: what goes, and what /twinmap api says of it.
async function panel(blocks, before = '') {
  const addon = await load(`${before} p = me:Panel("p", { title = "P", build = function() return ${blocks} end })`);
  const sent = addon.lua('return BUILD("A:p")');
  return { addon, sent: sent && JSON.parse(sent), said: addon.report().split('\n').filter((l) => l.startsWith('    ')).map((l) => l.trim()) };
}

module.exports = { DIR, load, panel };
