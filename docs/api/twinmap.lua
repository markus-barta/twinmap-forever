---@meta
-- TwinmapAPI.v1 for the Lua language server: put this file in your workspace's library and your editor knows the API.
-- The words are in docs/api.md.

---@class TwinmapPlace
---@field map integer the game's uiMapID
---@field x number 0 to 1
---@field y number 0 to 1

---@class TwinmapTyped one of the fields but `text` and `per`, which says what the value is
---@field text? string the name to show
---@field item? integer
---@field spell? integer
---@field quest? integer
---@field npc? integer
---@field object? integer
---@field money? number copper
---@field percent? number 0 to 100
---@field seconds? number a length of time
---@field ends? number a time of GetTime(): counts down
---@field since? number a time of GetTime(): counts up
---@field rate? TwinmapValue with `per`
---@field per? "second"|"minute"|"hour"|"day"
---@field place? TwinmapPlace
---@field class? string the game's word: "PRIEST"

---@alias TwinmapValue string|number|TwinmapTyped
---@alias TwinmapTone false|"good"|"warn"|"bad"|"dim"|"accent"
---@alias TwinmapProgress number[]|{ from: number, ends: number } { done, total }, or two times of GetTime()

---@class TwinmapRow
---@field key string|integer what the row is, the same at every build
---@field what TwinmapValue
---@field count? number|false
---@field value? TwinmapValue|false
---@field progress? TwinmapProgress|false
---@field note? string|false
---@field tone? TwinmapTone
---@field done? boolean true: ticked off
---@field place? TwinmapPlace|false
---@field group? string|false

---@class TwinmapHeading
---@field type "heading"
---@field text string
---@field key? string|integer
---@field fold? boolean with a key: a click on it folds the blocks down to the next heading, in the app alone
---@field fallback? TwinmapBlock

---@class TwinmapText
---@field type "text"
---@field text string
---@field tone? TwinmapTone
---@field fallback? TwinmapBlock

---@class TwinmapStats
---@field type "stats"
---@field items { label: string, value: TwinmapValue, note?: string|false, tone?: TwinmapTone }[] up to 12
---@field fallback? TwinmapBlock

---@class TwinmapBar
---@field type "progress"
---@field what TwinmapValue
---@field progress TwinmapProgress
---@field note? string|false
---@field tone? TwinmapTone
---@field fallback? TwinmapBlock

---@class TwinmapList
---@field type "list"
---@field key string|integer
---@field rows TwinmapRow[]
---@field title? string
---@field empty? string
---@field select? boolean the player can select a row, in the app alone
---@field fallback? TwinmapBlock

---@class TwinmapTable
---@field type "table"
---@field key string|integer
---@field columns { title: string }[]
---@field rows { key: string|integer, cells: TwinmapValue[], tone?: TwinmapTone }[]
---@field title? string
---@field empty? string
---@field select? boolean the player can select a row, in the app alone
---@field fallback? TwinmapBlock

---@class TwinmapActions buttons and boxes; only in a panel with act
---@field type "actions"
---@field items { key: string|integer, label: string, check?: boolean, on?: boolean }[] up to 12 in a panel; check: a box, on: ticked, or the button lit
---@field pick? boolean its buttons are one choice, drawn joined
---@field row? string|integer the key of a list or a table with select: its buttons are for the row selected there
---@field fallback? TwinmapBlock

---@alias TwinmapBlock TwinmapHeading|TwinmapText|TwinmapStats|TwinmapBar|TwinmapList|TwinmapTable|TwinmapActions

---@class TwinmapSurface
local Surface = {}
---Your data moved. Costs nothing: call it as often as you like.
function Surface:Changed() end
---@param title string
---@return true? done
---@return string? why
function Surface:SetTitle(title) end
---@param on boolean false: not for this character
---@param why? string shown where the player has it already
function Surface:SetAvailable(on, why) end
---@return boolean shown open on some screen, and the app listening
function Surface:IsShown() end
function Surface:Remove() end

---@class TwinmapPanelDef
---@field title string
---@field build fun(...): TwinmapBlock[]|nil a new table every time. {}: nothing to show. nil: leave what is there.
---@field about? string one sentence for Add panel
---@field empty? string
---@field act? fun(key: string, on: boolean|nil, row: string|nil): false|nil, string|nil a click of the player on a button or a box: once, never in a fight. row: the key of the row its block is for, as a text. false and why: not done.

---@class TwinmapFeedDef
---@field title string
---@field about? string one sentence for the list of feeds
---@field read fun(...): { value: TwinmapValue, note?: string|false, tone?: TwinmapTone, lines?: TwinmapValue[] }|nil

---@alias TwinmapLineKind "accept"|"turnin"|"kill"|"collect"|"use"|"talk"|"train"|"vendor"|"go"|"hearth"|"note"

---@class TwinmapGuideLine
---@field text string
---@field kind? TwinmapLineKind its sign; "note" when it is none of them
---@field quest? integer
---@field done? boolean
---@field progress? number[] { have, need }

---@class TwinmapGuideStep
---@field title string
---@field n? integer the number your window shows; else its place among the steps
---@field note? string shown on the current step
---@field why? string why it is not for now
---@field chapter? string a heading where a chapter starts
---@field level? number the level the step is for
---@field lines? TwinmapGuideLine[] up to 30
---@field place? TwinmapPlace where the step goes

---@class TwinmapGuideOpen
---@field id string what your addon knows the guide by, 300 characters at most
---@field title? string
---@field group? string
---@field steps TwinmapGuideStep[]|any[] the steps; anything, with `step` in the def

---@class TwinmapGuideLive
---@field current? integer the n of the step on
---@field states? ("done"|"skipped"|"current"|"next"|"later")[] one for each step, in the order of steps
---@field lines? table<integer, { done?: boolean, progress?: number[] }[]> the lines as they stand now, by n, up to 10 steps
---@field target? { map: integer, x: number, y: number, label?: string, kind?: TwinmapLineKind, quest?: integer } where your arrow points
---@field id? string the guide it is about

---@class TwinmapGuideDef
---@field title string the guide's name in Settings
---@field about? string
---@field guide fun(): TwinmapGuideOpen|nil the guide the player follows now; nil: none of yours
---@field live? fun(): TwinmapGuideLive|nil where the player stands now
---@field step? fun(entry: any): TwinmapGuideStep|nil one step, for a long guide
---@field guides? fun(): { id: string, title?: string, group?: string, levels?: number[] }[] the guides to choose from
---@field commands? { prev?: fun(), next?: fun(), skip?: fun(), unskip?: fun(n: integer), complete?: fun(), goto?: fun(n: integer), guide?: fun(id: string) } called after a click of the player in the app

---@class TwinmapGuide: TwinmapSurface
local Guide = {}
---nothing or "live": where the player stands moved; "guide": another guide, or its steps; "guides": the list to choose from.
---@param what? "live"|"guide"|"guides"
function Guide:Changed(what) end
---@class TwinmapMark
---@field key string|integer what the mark is, the same at every build
---@field x number 0 to 1 of the map it is built for
---@field y number 0 to 1
---@field title? string|false else the title of the set
---@field note? string|false
---@field icon? integer|string|false a picture of the game: the number of its file, or its path. Else the one of the set.

---@class TwinmapMarksDef
---@field title string the name of the layer in the map's Filters
---@field icon integer|string a picture of the game: the number of its file, or its path
---@field build fun(map: integer, ...): TwinmapMark[]|nil called for each zone in sight, by its uiMapID: a new table every time. nil or {}: none there.
---@field about? string one sentence, on the layer in Filters

---@alias TwinmapPanelName "map"|"now"|"next"|"attention"|"pins"|"quests"|"nearby"|"experience"|"shopping"|"guide"|"character"|"bags"|"bank"|"inventory"|"professions"|"spellbook"|"talents"|"auction"|"feeds"|string Twinmap's own, or "my:" and the key of a panel of yours

---@class TwinmapCell: { [integer]: TwinmapPanelName } panels in one place, as tabs, the first in front
---@field height? number percent of the column

---@class TwinmapColumn: { [integer]: TwinmapPanelName|TwinmapCell } cells from top to bottom
---@field width? number percent of the window

---@class TwinmapWorkspaceDef
---@field title string the name of the workspace: its first 32 characters
---@field columns TwinmapColumn[] from left to right, 4 at most
---@field about? string one sentence for the list

---@class TwinmapWorkspace
local Workspace = {}
---@param title string
function Workspace:SetTitle(title) end
---false: not suggested to this character.
---@param on boolean
---@param why? string
function Workspace:SetAvailable(on, why) end
function Workspace:Remove() end

---@class TwinmapNotice
---@field text string 100 characters at most
---@field tone? TwinmapTone
---@field place? TwinmapPlace|false the way there, and a click shows it on the map

---@class TwinmapProvider
local Provider = {}
---@param key string small letters, digits, - and _, 32 at most
---@param def TwinmapPanelDef
---@return TwinmapSurface? panel
---@return string? why
function Provider:Panel(key, def) end
---@param key string
---@param def TwinmapFeedDef
---@return TwinmapSurface? feed
---@return string? why
function Provider:Feed(key, def) end
---@param key string
---@param def TwinmapGuideDef
---@return TwinmapGuide? guide
---@return string? why
function Provider:Guide(key, def) end
---@param key string
---@param def TwinmapMarksDef
---@return TwinmapSurface? marks
---@return string? why
function Provider:Marks(key, def) end
---A workspace the player can add with a click, and which is theirs from then on.
---@param key string
---@param def TwinmapWorkspaceDef
---@return TwinmapWorkspace? workspace
---@return string? why
function Provider:Workspace(key, def) end
---A line in the app's Attention, put up or changed; with no def, taken away. 3 at once, 6 new or changed in a minute.
---@param key string small letters, digits, - and _, 32 at most
---@param def? TwinmapNotice
---@return true? done
---@return string? why
function Provider:Notice(key, def) end
---@class TwinmapRouteStop
---@field title? string its name; `name` is taken as well
---@field name? string
---@field map? integer the game's uiMapID, with x and y
---@field x? number 0 to 1
---@field y? number 0 to 1
---@field place? TwinmapPlace
---@class TwinmapRouteDef
---@field stops TwinmapRouteStop[] in the order to walk them, 30 at most
---@field next? integer the stop to walk to, counted from 1; left out: the first, or where the player is on these very stops
---Twinmap's route, as Next stop and the map show it. With no def, takes yours away.
---@param def? TwinmapRouteDef
---@return true? done
---@return string? why
function Provider:Route(def) end
---The stop to walk to, counted from 1. Only on a route you set.
---@param n integer
---@return true? done
---@return string? why
function Provider:RouteNext(n) end
---On to the stop after the one you last gave; never back. Only on a route you set.
---@return true? done
---@return string? why
function Provider:AdvanceRoute() end
---Takes away a route you set. A route the player made stays.
---@return true? done
function Provider:ClearRoute() end

---@class TwinmapV1
---@field version integer goes up with every addition
---@field experimental? table what we try out: may change or go at any update. Nothing in it today.
local v1 = {}
---@param id string the name of your addon's folder
---@param info? { title?: string }
---@return TwinmapProvider? me
---@return string? why
function v1.Register(id, info) end
---@param feature string "panel", "feed", "guide", "marks", "actions", "notices", "pick", "workspace", "select", "fold", "route"
---@return boolean
function v1.Has(feature) end
---@return boolean connected the app is listening now
function v1.IsConnected() end
---@param event "link"
---@param fn fun(connected: boolean)
---@return fun()? stop
---@return string? why
function v1.On(event, fn) end

---@type { v1: TwinmapV1 }?
TwinmapAPI = nil
