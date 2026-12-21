-- 5. What every character holds, of the things the player keeps an eye on: a long table.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
local me, why = api.Register("MyBank")
if not me then return print(why) end

local who = { { "Castor", "WARRIOR" }, { "Pollux", "PRIEST" }, { "Helen", "MAGE" } }
local stock = {}
for i = 1, 120 do stock[i] = { item = 2770 + i, 20 + i, i % 7, 3 * i, low = i % 9 == 0 } end

local panel = me:Panel("stock", {
  title = "Stock",
  build = function()
    local columns, rows = { { title = "Item" } }, {}
    for i, w in ipairs(who) do columns[i + 1] = { title = w[1] } end
    columns[#columns + 1] = { title = "All" }
    for i, s in ipairs(stock) do rows[i] = { key = s.item, cells = { { item = s.item }, s[1], s[2], s[3], s[1] + s[2] + s[3] }, tone = s.low and "bad" } end
    return {
      { type = "heading", text = "Three characters" },
      { type = "list", key = "who", rows = { { key = 1, what = { class = "WARRIOR", text = "Castor" }, value = { money = 1204500 } }, { key = 2, what = { class = "PRIEST", text = "Pollux" }, value = { money = 88000 } } } },
      { type = "table", key = "stock", columns = columns, rows = rows },
    }
  end,
})

function CRAFTED() stock[7][2] = stock[7][2] + 5 panel:Changed() end
