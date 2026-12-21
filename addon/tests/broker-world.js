// The game with addons that bring LibDataBroker, for the tests of Broker.lua: a stand-in with the library's shape, and
// objects as the addons read in the game's folder make them (Books on map, Questie, TomTom, Bagnon), and one of gold an hour.
const LIBRARY = `
  LDB = { objects = {}, events = 0 }
  local held = setmetatable({}, { __mode = "k" })
  local proxy = { __metatable = "access denied", __index = function(o, k) return held[o][k] end, __newindex = function(o, k, v) held[o][k] = v LDB.events = LDB.events + 1 end }
  function LDB:NewDataObject(name, o)
    if self.objects[name] then return end
    local fields = {}
    for k, v in pairs(o or {}) do fields[k] = v o[k] = nil end
    o = setmetatable(o or {}, proxy)
    held[o], self.objects[name] = fields, o
    return o
  end
  function LDB:DataObjectIterator() return pairs(self.objects) end
  LibStub = setmetatable({}, { __call = function(_, name) return name == "LibDataBroker-1.1" and LDB or nil end })
  function GetFileIDFromPath(path) return ({ ["Interface\\\\Icons\\\\INV_Misc_Coin_01"] = 133784 })[path] end`;

const REAL = `
  for id, title in pairs({ Books_on_map_Forever = "Books on map (Forever)", Questie = "Questie", TomTom = "|cffffd100TomTom|r", Bagnon = "Bagnon", GoldPerSpot = "Gold Per Spot", RareScanner = "RareScanner" }) do GAME.addons[id] = title end
  BOOKS = LDB:NewDataObject("Books on map (Forever)", { type = "data source", label = "Books", text = "12/39", OnTooltipShow = function(tt)
    tt:AddLine("Books on map (Forever)") tt:AddLine("Collected: 12/39", 1, 1, 1) tt:AddDoubleLine("Nearest:", "Stormwind, 214 yd", 0.36, 0.78, 1) end })
  QUESTIE = LDB:NewDataObject("Questie", { type = "data source", text = "Accepted: an old quest", OnTooltipShow = function(tt)
    tt:AddDoubleLine("|cffffd100Questie|r", "|cff999999v12.4.0|r") tt:AddLine(" ") tt:AddDoubleLine("|cff00bfffLeft Click|r", "|cffffffffToggle My Journey|r") end })
  COORDS = LDB:NewDataObject("TomTom_Coords", { type = "data source", text = "" })
  BAGNON = LDB:NewDataObject("BagnonLauncher", { type = "launcher", label = "Bagnon", text = "37/80", OnTooltipShow = function(tt)
    tt:AddLine("|TInterface/Addons/BagBrother/Art/Bagnon-Small:18:18|t Bagnon") tt:AddLine("Open bags|nOpen bank") end })
  GOLD = LDB:NewDataObject("GoldPerSpot", { type = "data source", label = "Gold/h", text = "|cffffd10012.34|r g/h" })
  RARE = LDB:NewDataObject("RareScannerLDB", { type = "data source", label = "RareScanner", text = "RareScanner" })`;

module.exports = { LIBRARY, REAL };
