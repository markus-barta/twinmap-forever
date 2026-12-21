-- The functions around panels and feeds. Examples of a version that is out are never changed.
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end
if not api.Has("panel") or api.version < 1 then return end

local me, why = api.Register("MySurfaces")
if not me then return print(why) end

local function Blocks(text) return function() return { { type = "text", text = text } } end end

local main = me:Panel("main", { title = "A title", build = Blocks("Open: " .. tostring(api.IsConnected())) })
main:SetTitle("A title set later")

local other = me:Panel("other", { title = "For some characters", build = Blocks("Shown") })
other:SetAvailable(false, "Not for this character.")
other:SetAvailable(true)

local never = me:Panel("never", { title = "Not for this one", build = Blocks("Never built") })
never:SetAvailable(false, "Only for priests.")

local gone = me:Panel("gone", { title = "Taken away", build = Blocks("Gone") })
gone:Remove()

local nothing = me:Panel("nothing", { title = "Nothing now", empty = "Nothing to show now.", build = function() return {} end })

local stop = api.On("link", function(connected)
  main:Changed()
  if main:IsShown() then other:Changed() end
end)

for _, s in ipairs({ main, other, never, nothing }) do s:Changed() end
