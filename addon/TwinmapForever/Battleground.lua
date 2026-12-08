-- Inside a battleground: its bases, towers, graveyards and mines as they stand, and where its flags are, as the game's own
-- map draws them. Only there: anywhere else this sends nothing. Each point goes with the picture the game gives it (the
-- cell of the minimap's sheet of icons, which tells the state) and its place in percent of the battleground's map; the app
-- draws them over its own map of the battleground. Nothing the game hides from addons: no player's place.
local _, ns = ...
local Try, Num, Str = ns.Try, ns.Num, ns.Str

local function Round(v, step) return math.floor(v / step + 0.5) * step end

-- Warsong Gulch (Winter) has no map of its own in the game: its fields stand where Warsong Gulch's do.
local MAP_OF = { [2996] = 1460 }

local function Build()
  local _, kind, id = ns.Instance()
  if kind ~= "pvp" or not Num(id) then return end
  local map = Num(Try(C_Map.GetBestMapForUnit, "player")) or MAP_OF[id]
  if not map then return end
  local out = { id = id, map = map, p = {}, f = {} }
  -- Bases, towers, graveyards, mines: x, y in percent of the map, the picture, the name in the player's language.
  local ids = C_AreaPoiInfo and Try(C_AreaPoiInfo.GetAreaPOIForMap, map)
  for _, poi in ipairs(type(ids) == "table" and ids or {}) do
    local info = Try(C_AreaPoiInfo.GetAreaPOIInfo, map, poi)
    local x, y
    if type(info) == "table" and info.position then x, y = Try(info.position.GetXY, info.position) end
    if Num(x) and Num(y) and Num(info.textureIndex) then
      out.p[#out.p + 1] = { Round(x * 100, 0.1), Round(y * 100, 0.1), info.textureIndex, Str(info.name) or "" }
    end
  end
  -- The flags: x, y as the points, and the game's picture of each (a file of the game's), which says whose it is. A place
  -- with no flag answers 0 0 (seen at Darkspear Islands): left out, or the app would draw it in the map's corner.
  local flags = C_PvP and Num(Try(GetNumBattlefieldFlagPositions)) or 0
  for i = 1, flags do
    local x, y, picture = Try(C_PvP.GetBattlefieldFlagPosition, i, map)
    if Num(x) and Num(y) and (x ~= 0 or y ~= 0) then out.f[#out.f + 1] = { Round(x * 100, 0.1), Round(y * 100, 0.1), Num(picture) or 0 } end
  end
  return out
end

ns.sections[#ns.sections + 1] = { name = "bg", period = 1, build = Build }
