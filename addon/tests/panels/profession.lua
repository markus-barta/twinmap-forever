-- 3. A profession leveled step by step: where it stands, the step on now, what to buy, the next trainer.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
local me, why = api.Register("MyProfession")
if not me then return print(why) end

local at = { skill = 143, most = 150, step = 3 }
local steps = {
  { to = 130, spell = 3320, name = "Rough Grinding Stone", count = 10 }, { to = 140, spell = 2665, name = "Coarse Sharpening Stone", count = 12 },
  { to = 150, spell = 3326, name = "Coarse Grinding Stone", count = 14, now = true }, { to = 165, spell = 3296, name = "Heavy Copper Maul", count = 20 },
}

local panel = me:Panel("blacksmithing", {
  title = "Blacksmithing 1-300",
  build = function()
    local rows = {}
    for i, s in ipairs(steps) do
      rows[i] = { key = i, what = { spell = s.spell, text = s.name }, count = s.count, note = "to " .. s.to, done = i < at.step, tone = s.now and "accent" }
    end
    return {
      { type = "progress", what = "Blacksmithing", progress = { at.skill, at.most }, note = "Expert at 125, level 20" },
      { type = "text", text = "At 150 see a trainer before the next step." },
      { type = "list", key = "steps", title = "Steps", rows = rows },
      { type = "list", key = "buy", title = "To buy", rows = { { key = 2838, what = { item = 2838 }, progress = { 4, 28 }, value = { money = 9600 } } } },
      { type = "list", key = "trainer", title = "Next trainer", rows = { { key = "t", what = { npc = 5511, text = "Therum Deepforge" }, note = "Stormwind City", place = { map = 1453, x = 0.568, y = 0.162 } } } },
    }
  end,
})
-- Only for who has the profession.
panel:SetAvailable(true)

function CRAFTED() at.skill = at.skill + 1 panel:Changed() end
