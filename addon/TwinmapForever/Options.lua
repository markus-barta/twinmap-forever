-- The addon's pages in the game's settings. Its own: what it does on the game's map, and its commands. Under it, the
-- strip's: where it sits, how it is drawn, and its pause.
local _, ns = ...

local L = ns.L

-- key in the saved settings, the values a click cycles through with the keys of their names (Locale.lua: options.<text>,
-- options.<text>.<name>, options.<text>.hint)
local ROWS = {
  { key = "paused", text = "strip", values = { false, true }, names = { "on", "paused" } },
  { key = "position", text = "position", values = { "TOP", "BOTTOM", "LEFT", "RIGHT" }, names = { "top", "bottom", "left", "right" } },
  { key = "mode", text = "mode", values = { "steady", "fast" }, names = { "steady", "fast" } },
  { key = "idle", text = "idle", values = { "hide", "flat", "repeat" }, names = { "hide", "flat", "repeat" } },
}

-- Temporary, for the camouflage trials: remove with the settings they change once values are chosen.
-- key in the saved settings (and of its label, options.trials.<key>), lowest, highest, the unit after the number
local SLIDERS = {
  { key = "on", min = 0, max = 200, unit = "frames" },
  { key = "neg", min = 0, max = 200, unit = "frames" },
  { key = "gap", min = 0, max = 500, unit = "ms" },
  { key = "cycles", min = 1, max = 60, unit = "none" },
  { key = "base", min = 0, max = 254, unit = "of255" },
  { key = "amp", min = 1, max = 255, unit = "of255" },
}

local function SliderText(s, value)
  return ns.T("options.row", { label = L["options.trials." .. s.key], value = ns.T("options.unit." .. s.unit, { n = value }) })
end

-- The strip paints a block once and shows it many times: this tells it the looks changed.
local function Changed()
  ns.tuneStamp = (ns.tuneStamp or 0) + 1
end

local function IndexOf(row)
  for i, value in ipairs(row.values) do
    if value == ns.db[row.key] then return i end
  end
  return 1
end

-- The addon's own page, the one opened first: a heading for each part, under it its rows.
local main = CreateFrame("Frame")

local mainTitle = main:CreateFontString(nil, "ARTWORK", "GameFontNormalLarge")
mainTitle:SetPoint("TOPLEFT", 16, -16)
mainTitle:SetText("Twinmap Forever")

local function Heading(text, under, y)
  local h = main:CreateFontString(nil, "ARTWORK", "GameFontNormal")
  h:SetPoint("TOPLEFT", under, "BOTTOMLEFT", 0, y)
  h:SetText(text)
  return h
end

local mapHeading = Heading(L["options.map"], mainTitle, -16)

-- Alt and a left click on the game's map sets a pin (Marks.lua). No template, as for the sliders: the game's own pictures.
local altClick = CreateFrame("CheckButton", "TwinmapForeverAltClick", main)
altClick:SetSize(26, 26)
altClick:SetPoint("TOPLEFT", mapHeading, "BOTTOMLEFT", -4, -8)
altClick:SetNormalTexture("Interface\\Buttons\\UI-CheckBox-Up")
altClick:SetPushedTexture("Interface\\Buttons\\UI-CheckBox-Down")
altClick:SetHighlightTexture("Interface\\Buttons\\UI-CheckBox-Highlight", "ADD")
altClick:SetCheckedTexture("Interface\\Buttons\\UI-CheckBox-Check")
altClick:SetScript("OnClick", function(self) ns.db.altClick = self:GetChecked() and true or false end)
local altLabel = main:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
altLabel:SetPoint("LEFT", altClick, "RIGHT", 2, 0)
altLabel:SetText(L["options.altClick"])
local altHint = main:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
altHint:SetPoint("TOPLEFT", altClick, "BOTTOMLEFT", 32, 0)
altHint:SetWidth(530)
altHint:SetJustifyH("LEFT")
altHint:SetText(L["options.altClick.hint"])

-- The commands typed in the chat (TwinmapForever.lua): each with what it does.
local above = Heading(L["options.commands"], altHint, -20)
-- the word after /twinmap, and the key of what it does; the command in gold
for i, command in ipairs({ { "", "status" }, { " pause", "pause" }, { " skip", "skip" } }) do
  local line = main:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
  line:SetPoint("TOPLEFT", above, "BOTTOMLEFT", 0, i == 1 and -10 or -6)
  line:SetWidth(560)
  line:SetJustifyH("LEFT")
  local typed = "|cffffd100" .. SLASH_TWINMAP1 .. command[1] .. "|r"
  line:SetText(ns.T("options.command", { command = typed, what = L["options.commands." .. command[2]] }))
  above = line
end

main:SetScript("OnShow", function() altClick:SetChecked(ns.db.altClick ~= false) end)

-- The strip's page.
local panel = CreateFrame("Frame")

local title = panel:CreateFontString(nil, "ARTWORK", "GameFontNormalLarge")
title:SetPoint("TOPLEFT", 16, -16)
title:SetText(L["options.strip"])

local warning = panel:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
warning:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -12)
warning:SetWidth(560)
warning:SetJustifyH("LEFT")
warning:SetText(L["options.warning"])

local function Refresh()
  for _, row in ipairs(ROWS) do
    row.button:SetText(ns.T("options.row", { label = L["options." .. row.text], value = L["options." .. row.text .. "." .. row.names[IndexOf(row)]] }))
  end
  for _, s in ipairs(SLIDERS) do
    s.slider:SetValue(ns.db[s.key])
    s.text:SetText(SliderText(s, ns.db[s.key]))
  end
end

for i, row in ipairs(ROWS) do
  local button = CreateFrame("Button", "TwinmapForeverOption" .. i, panel, "UIPanelButtonTemplate")
  button:SetSize(180, 24)
  button:SetPoint("TOPLEFT", warning, "BOTTOMLEFT", 0, -20 - (i - 1) * 56)
  button:SetScript("OnClick", function()
    ns.db[row.key] = row.values[IndexOf(row) % #row.values + 1]
    Changed()
    Refresh()
  end)
  row.button = button

  local hint = panel:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
  hint:SetPoint("TOPLEFT", button, "BOTTOMLEFT", 2, -4)
  hint:SetWidth(560)
  hint:SetJustifyH("LEFT")
  hint:SetText(L["options." .. row.text .. ".hint"])
end

local heading = panel:CreateFontString(nil, "ARTWORK", "GameFontNormal")
heading:SetPoint("TOPLEFT", ROWS[#ROWS].button, "BOTTOMLEFT", 0, -44)
heading:SetText(L["options.trials"])

-- No template: none is sure to exist on this client. Two columns; the mouse wheel moves by one.
for i, s in ipairs(SLIDERS) do
  local slider = CreateFrame("Slider", "TwinmapForeverTune" .. i, panel)
  slider:SetOrientation("HORIZONTAL")
  slider:SetSize(250, 16)
  slider:SetPoint("TOPLEFT", heading, "BOTTOMLEFT", (i - 1) % 2 * 290, -26 - math.floor((i - 1) / 2) * 44)
  slider:SetMinMaxValues(s.min, s.max)
  slider:SetValueStep(1)
  slider:SetObeyStepOnDrag(true)
  local track = slider:CreateTexture(nil, "BACKGROUND")
  track:SetPoint("LEFT")
  track:SetPoint("RIGHT")
  track:SetHeight(4)
  track:SetColorTexture(0.35, 0.35, 0.35, 1)
  local thumb = slider:CreateTexture(nil, "ARTWORK")
  thumb:SetSize(10, 18)
  thumb:SetColorTexture(1, 0.82, 0, 1)
  slider:SetThumbTexture(thumb)
  slider:EnableMouseWheel(true)
  slider:SetScript("OnMouseWheel", function(self, delta) self:SetValue(self:GetValue() + delta) end)
  slider:SetScript("OnValueChanged", function(_, value)
    value = math.floor(value + 0.5)
    if value == ns.db[s.key] then return end
    ns.db[s.key] = value
    Changed()
    s.text:SetText(SliderText(s, value))
  end)
  s.slider = slider
  s.text = panel:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
  s.text:SetPoint("BOTTOMLEFT", slider, "TOPLEFT", 0, 4)
end

local reset = CreateFrame("Button", "TwinmapForeverTuneReset", panel, "UIPanelButtonTemplate")
reset:SetSize(180, 24)
reset:SetPoint("TOPLEFT", heading, "BOTTOMLEFT", 0, -26 - math.ceil(#SLIDERS / 2) * 44)
reset:SetText(L["options.reset"])
-- Every choice on this page goes back to what this version of the addon starts with; those of the addon's own page stay.
reset:SetScript("OnClick", function()
  for _, row in ipairs(ROWS) do ns.db[row.key] = ns.DEFAULTS[row.key] end
  for _, s in ipairs(SLIDERS) do ns.db[s.key] = ns.DEFAULTS[s.key] end
  Changed()
  Refresh()
end)

panel:SetScript("OnShow", Refresh) -- /twinmap pause may have changed a value meanwhile

local category = Settings.RegisterCanvasLayoutCategory(main, "Twinmap Forever")
if Settings.RegisterCanvasLayoutSubcategory then
  Settings.RegisterCanvasLayoutSubcategory(category, panel, L["options.strip"])
else
  Settings.RegisterAddOnCategory(Settings.RegisterCanvasLayoutCategory(panel, "Twinmap Forever: " .. L["options.strip"]))
end
Settings.RegisterAddOnCategory(category)
