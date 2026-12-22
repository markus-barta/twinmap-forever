// What the live demo needs of Questie beside QuestieDB, to show the quests of the visitor's own character (M32-F5): the
// quests Questie never shows in Forever, by its own list, since hundreds in QuestieDB are not in the game or only in a
// season, and the XP of each quest. One file of numbers, beside questie.txt, never in the repository.
//   node scripts/demo-quests.js <game folder, the one over _forever_> <out.json>
// Questie's list is a Lua file: it is run in the Lua VM of the addon's tests (npm ci in addon/), with nothing of the game.
const fs = require('node:fs')
const path = require('node:path')
const { lua, lauxlib, lualib, to_luastring } = require('../addon/node_modules/fengari')

const [game, out] = process.argv.slice(2)
if (!game || !out) {
  console.error('usage: node scripts/demo-quests.js <game folder> <out.json>')
  process.exit(1)
}
const addons = path.join(game, '_forever_', 'Interface', 'AddOns')

const L = lauxlib.luaL_newstate()
lualib.luaL_openlibs(L)
const run = (text, name) => {
  if (lauxlib.luaL_loadbuffer(L, to_luastring(text), null, to_luastring(name)) || lua.lua_pcall(L, 0, 0, 0)) throw new Error(`${name}: ${lua.lua_tojsstring(L, -1)}`)
}
// What the list reads of Questie as it runs in Forever: an Era client, with its own phase of the content.
run(
  `local mods = {}
  local function module(_, name) mods[name] = mods[name] or {} return mods[name] end
  QuestieLoader = { CreateModule = module, ImportModule = module }
  local e = module(nil, 'Expansions')
  e.Era, e.Tbc, e.Wotlk, e.Cata, e.MoP, e.Current = 1, 2, 3, 4, 5, 1
  Questie = { IsForever = true, Debug = function() end, db = { global = {}, profile = {} } }`,
  'game',
)
const corrections = path.join(addons, 'Questie', 'Database', 'Corrections')
for (const file of ['ContentPhases/ContentPhases.lua', 'ContentPhases/Forever.lua', 'QuestieQuestBlacklist.lua']) run(fs.readFileSync(path.join(corrections, file), 'utf8'), file)
run(
  `local ids = {}
  for id, hide in pairs(QuestieLoader:ImportModule('QuestieQuestBlacklist'):Load()) do if hide then ids[#ids + 1] = id end end
  RESULT = table.concat(ids, ',')`,
  'list',
)
lua.lua_getglobal(L, to_luastring('RESULT'))
const listed = new Set(lua.lua_tojsstring(L, -1).split(',').map(Number))

// Only of the quests QuestieDB has. The XP as openQuestie reads it: the files the .toc lists, a later one over an earlier.
const toc = fs.readFileSync(path.join(addons, 'QuestieDB', 'QuestieDB_Forever.toc'), 'utf8')
const quests = new Set([...toc.matchAll(/^## X-Quest-(\d+)-S:/gm)].map((m) => +m[1]))
const xp = new Map()
for (const [, file] of toc.matchAll(/^(support[\\/][^\r\n]*QuestXP[\\/][^\r\n]+\.lua)\s*$/gm))
  for (const row of fs.readFileSync(path.join(addons, 'QuestieDB', ...file.split(/[\\/]/)), 'utf8').matchAll(/\[(\d+)\] = \{(-?\d+), (\d+)\}/g)) if (quests.has(+row[1])) xp.set(+row[1], [+row[2], +row[3]])
const hidden = [...listed].filter((id) => quests.has(id)).sort((a, b) => a - b)
if (!quests.size || hidden.length < 100 || !xp.size) throw new Error(`Questie read wrong: ${quests.size} quests, ${hidden.length} hidden, ${xp.size} with XP`)
fs.writeFileSync(out, JSON.stringify({ hidden, xp: [...xp].flatMap(([id, [level, points]]) => [id, level, points]) }))
console.log(`${out}: ${hidden.length} of ${quests.size} quests hidden, ${xp.size} with XP, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`)
