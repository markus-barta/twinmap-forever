-- Buttons and a box in a panel, and lines in the app's Attention. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
if not (api.Has("actions") and api.Has("notices")) then return end

local me, why = api.Register("MyQueue")
if not me then return print(why) end

local queue = { { item = 2862, count = 5 }, { item = 2851, count = 2 } }
local hideDone = false

local panel = me:Panel("queue", {
  title = "Crafting queue",
  build = function()
    local rows = {}
    for _, q in ipairs(queue) do
      if not (hideDone and q.done) then rows[#rows + 1] = { key = q.item, what = { item = q.item }, count = q.count, done = q.done } end
    end
    return {
      { type = "list", key = "queue", rows = rows, empty = "The queue is empty." },
      { type = "actions", items = {
        { key = "clear", label = "Clear done" },
        { key = "hide", label = "Hide what is done", check = true, on = hideDone },
      } },
    }
  end,
  -- A click of the player in the app: once, never in a fight. Nothing back: done. false and why: not done.
  act = function(key, on)
    if key == "clear" then
      local left = {}
      for _, q in ipairs(queue) do if not q.done then left[#left + 1] = q end end
      if #left == #queue then return false, "Nothing is done yet" end
      queue = left
    elseif key == "hide" then
      hideDone = on
    end
  end,
})

queue[1].done = true
panel:Changed()

-- A line in Attention while something waits for the player; me:Notice(key) takes it away.
me:Notice("ready", { text = "Rough Sharpening Stone x5 is ready", tone = "good" })
me:Notice("missing", { text = "Missing 10 Copper Bar", place = { map = 1453, x = 0.61, y = 0.70 } })
me:Notice("missing")
