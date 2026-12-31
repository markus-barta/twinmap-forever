# Twinmap API for addons

Put your addon's data on the player's second screen. You describe a panel as a table; Twinmap draws it in its own style, on the monitor, the phone and the tablet. You send data, never frames, textures, HTML or colours.

`TwinmapAPI.v1` is in beta: until it is declared final, a name may still change. Once it is final, it only grows.

## Your first panel

In your `.toc`, so that Twinmap loads first when the player has it:

```text
## OptionalDeps: TwinmapForever
```

In a file of its own, say `Twinmap.lua`, listed last in your `.toc`:

```lua
local api = TwinmapAPI and TwinmapAPI.v1
if not api then return end                        -- no Twinmap: this file does nothing, your addon goes on as always

local me, why = api.Register("MyAddon")           -- the name of your addon's folder
if not me then return print(why) end

local kills = 0
local panel = me:Panel("kills", {
  title = "Kills today",
  build = function()
    return {
      { type = "stats", items = { { label = "Kills", value = kills } } },
    }
  end,
})

-- Whenever your data moves:
kills = kills + 1
panel:Changed()
```

The player finds the panel in the Twinmap app under Edit layout > Add panel > From your addons, with your addon's name. Until they add it nothing is built and nothing is sent. Type `/twinmap api` in the game to see what Twinmap has of your addon.

## How it works

- **You say what changed, Twinmap asks for it.** `Changed()` costs nothing: call it as often as you like, also while no app is listening. `build` is called when the panel is open on some screen and there is room on the way to the app, at most once a second.
- **The way to the app is narrow.** All addons share about 2 KB a second. The first time a panel goes whole, then only the rows that changed, so give your rows steady keys. Nothing goes out during a fight; what changed goes after it.
- **The app counts time by itself.** Send when something ends, not how long is left. Never call `Changed()` to move a clock.
- **What does not hold is left out, the rest is drawn.** A wrong row never takes the panel down. `/twinmap api` tells what was left out and why.

## Functions

| | |
|---|---|
| `api.version` | A number that goes up with every release that adds something. |
| `api.Has(name)` | Whether this Twinmap has something: `"panel"`, `"feed"`, `"guide"`, `"marks"`, `"actions"`, `"notices"`, `"pick"`, `"workspace"`, `"select"`, `"fold"`, `"route"`, and what later versions add. Better than comparing versions. |
| `api.Register(id, info)` | Your addon, once. `id` is its folder's name, as the game knows it. `info` is optional: `title` (else the one of your `.toc`). |
| `api.IsConnected()` | Whether the Twinmap app is listening now. You do not need it to use panels. |
| `api.On("link", fn)` | Calls `fn(connected)` when that changes. Gives back a function that stops it. |
| `me:Panel(key, def)` | A panel. `key`: small letters, digits, `-` and `_`, 32 at most. Never change it: the player's layout knows the panel by it. |
| `me:Feed(key, def)` | One line of live data. |
| `me:Guide(key, def)` | A guide in Twinmap's Guide panel: the steps of a profession, a route, a quest line. |
| `me:Marks(key, def)` | Marks on Twinmap's map. |
| `me:Workspace(key, def)` | A workspace the player can add with a click. |
| `me:Notice(key, def)` | A line in the app's Attention. `me:Notice(key)` takes it away. |
| `me:Route(def)` | Twinmap's route: the stops Next stop and the map walk. `me:Route()` or `me:ClearRoute()` takes yours away. |
| `me:RouteNext(n)` | The stop to walk to, counted from 1. |
| `me:AdvanceRoute()` | On to the stop after. |

Everything that can fail gives back `nil` and a sentence that says why. Nothing raises an error.

### A panel

| In `def` | |
|---|---|
| `title` | Must be there. |
| `build` | Must be there. Gives back the list of blocks. `{}`: nothing to show now. `nil`: leave what is there. It may be given arguments in a later version. |
| `about` | One sentence for Add panel. |
| `empty` | What to say when there is nothing to show. |
| `act` | Called with a click of the player on a button or a box of the panel: [Buttons and boxes](#buttons-and-boxes). |

`build` gives back a **new table every time**. Twinmap reads it over a few frames: a table you keep and change in the meantime may be read half old.

| Then | |
|---|---|
| `panel:Changed()` | Your data moved. |
| `panel:SetTitle(text)` | |
| `panel:SetAvailable(on, why)` | `false`: not for this character. A panel already in the layout stays and says `why`. `true` again when it is. |
| `panel:IsShown()` | Whether it is open on some screen. `false` while the app is not listening. |
| `panel:Remove()` | |

### A feed

`def` has `title`, `read` and, if you like, `about`. `read` gives back a table: `value` (below), and if you like `note`, `tone` and `lines`, a list of up to 12 values shown when the player asks for more. `Changed()`, `SetTitle`, `SetAvailable`, `IsShown` and `Remove` as for a panel.

The player picks the feeds to see in the Feeds panel, under Choose; until then a feed is not read. If your addon already has a LibDataBroker data source, Twinmap reads that one and you need nothing here. Once you register a feed of your own, your LibDataBroker objects are no longer offered: yours are the ones you mean for Twinmap.

### A guide

The Guide panel shows the guide the player follows, one at a time: its steps beside the map, the current one whole, and the places of the next ones on the map. Twinmap already reads the guides of Polestar, RestedXP, Guidelime and five more addons by itself, through this same surface. While the player follows a guide of yours, yours is the one shown.

| In `def` | |
|---|---|
| `title` | Must be there. The guide's name in Settings. |
| `guide` | Must be there. Gives back the guide the player follows now, or `nil` when they follow none of yours. |
| `live` | Gives back where the player stands now. Without it no step is the current one. |
| `step` | For a long guide: give `steps` as a list of anything, and `step(entry)` gives back each step. Twinmap reads a few steps a frame. |
| `guides` | The guides to choose from, for the menu at the top of the panel. Shown only with `commands.guide`. |
| `commands` | What the panel's buttons do: `prev`, `next`, `skip`, `unskip(n)`, `complete`, `goto(n)` (a click on a step), `guide(id)` (a guide picked in the menu). Only those you give are shown. |
| `about` | One sentence for Settings. |

`guide` gives back `{ id, title, group, steps }`: **`id`**, what your addon knows the guide by, up to 300 characters; `title` and `group` ("Professions"), shown at the top; **`steps`**, the list of steps. A step:

| | |
|---|---|
| **`title`** | What to do. |
| `n` | The number your window shows. Else its place in the list. Different for each step. |
| `note` | A line under it, shown on the current step. |
| `why` | Why it is not for now: "From level 10." |
| `chapter` | A heading above the step where a chapter starts. |
| `level` | The level the step is for. |
| `lines` | Up to 30 of { **`text`**, `kind`, `quest`, `done`, `progress` }. `kind` gives the line its sign: `"accept"`, `"turnin"`, `"kill"`, `"collect"`, `"use"`, `"talk"`, `"train"`, `"vendor"`, `"go"`, `"hearth"` or `"note"`. `progress`: `{ 3, 20 }`. |
| `place` | Where the step goes, as in a row of a list. The map shows it. |

`live` gives back `{ current, states, lines, target, id }`, all of them optional:

| | |
|---|---|
| `current` | The `n` of the step the player is on. |
| `states` | One for each step, in the order of `steps`: `"done"`, `"skipped"`, `"current"`, `"next"` or `"later"` (not for now). |
| `lines` | The lines of a few steps as they stand now, by `n`: `{ [12] = { { done = true }, { progress = { 3, 20 } } } }`, one for each line of the step. Up to 10 steps: the current one and the next. |
| `target` | Where your arrow points: `{ map, x, y }` as a `place`, and `label`, `kind`, `quest`. |
| `id` | The guide it is about, when it may be another than the one `guide` gave last. |

| Then | |
|---|---|
| `guide:Changed()` | The player moved: `live` is read again within half a second. |
| `guide:Changed("guide")` | Another guide, or its steps changed: all of it is read again. `"guides"`: the list to choose from. |
| `guide:SetTitle(text)`, `guide:SetAvailable(on, why)`, `guide:Remove()` | As for a panel. A guide not available is not followed. |
| `guide:IsShown()` | Whether it is the guide the panel follows, with the app listening. |

Without a word from you, `live` is read again every 15 seconds and `guide` every 5 minutes. A command is called once, at a frame of its own, a few seconds after the player's click in the app (the game reads what the app says every 5 seconds); nothing else calls it. Call `Changed()` once the step has moved. The player can turn your addon off in Settings: then its guide is not followed.

### Marks on the map

```lua
local chests = me:Marks("chests", {
  title = "Chests",
  icon = "Interface\\Icons\\INV_Box_01",
  build = function(map)
    return { { key = 12, x = 0.395, y = 0.802, title = "Old chest", note = "Behind the farm" } }
  end,
})
```

| In `def` | |
|---|---|
| `title` | Must be there. The name of the layer in the map's Filters, where the player turns it off. |
| `icon` | Must be there. A picture of the game: its path, as `"Interface\\Icons\\INV_Box_01"`, or the number of its file. |
| `build` | Must be there. Called with a map of the game, as `C_Map.GetBestMapForUnit` gives it; gives back a new list of the marks on it. `nil` or `{}`: none there. |
| `about` | One sentence, when the pointer is on the layer in Filters. |

| A mark | |
|---|---|
| **`key`** | What the mark is, the same at every build: a text or a number. |
| **`x`**, **`y`** | Where it is on that map, 0 to 1, as the game's own functions give them. |
| `title` | Its name. Else the title of the set. |
| `note` | A short line under the name. |
| `icon` | A picture of its own. Else the one of the set. |

`build` is called once for each zone Twinmap's map shows, at most 12, the nearest to the middle first, and only while the player has the layer on. When the map moves to other zones it is called again: keep your marks by map, as for MapUtils or HandyNotes. Not in dungeons yet. `Changed()`, `SetTitle`, `SetAvailable`, `IsShown` and `Remove` as for a panel.

A mark is drawn with its picture in a lavender ring, with your addon's name beside its name; the player has the way there, Send to game, Add to route and Save, as for Twinmap's own. Close marks are drawn as one with how many. The first time, a set goes whole, about 40 bytes a mark: 500 take some ten seconds to come. Then only the marks that changed.

### A workspace

```lua
if api.Has("workspace") then
  me:Workspace("questing", {
    title = "Questing",
    about = "The planner and the guide beside the map",
    columns = {
      { "map", width = 65 },
      { { "next", height = 25 }, { "my:planner", "guide" } },
    },
  })
end
```

A workspace is a tab of the app with its own panels. You suggest one, with your panels and Twinmap's; the player finds it in Edit layout, under the + beside the workspaces, and adds it with a click. It is always a new workspace, and from then on it is the player's: a later version of your addon does not change it.

| In `def` | |
|---|---|
| `title` | Must be there. The name of the workspace: its first 32 characters. |
| `columns` | Must be there. The columns, from left to right. |
| `about` | One sentence for the list. |

A column is a list of cells, from top to bottom. A cell is a panel, or a list of panels: tabs in one place, the first in front. `width` of a column and `height` of a cell are percents; those without share what is left.

- Your own panels are `"my:"` and their key: `"my:planner"` is `me:Panel("planner", ...)`.
- Twinmap's are `map`, `now`, `next`, `attention`, `pins`, `quests`, `nearby`, `experience`, `shopping`, `guide`, `character`, `bags`, `bank`, `inventory`, `professions`, `spellbook`, `talents`, `auction` and `feeds`. `guide` is left out while the player has no guide.
- Each panel once. One that does not exist is left out, and `/twinmap api` says so.

`SetTitle`, `SetAvailable` and `Remove` as for a panel. One not available is not suggested.

### Buttons and boxes

```lua
local onlyHere = true
local panel = me:Panel("farming", {
  title = "Farming",
  build = function()
    return {
      { type = "actions", items = {
        { key = "new", label = "New session" },
        { key = "here", label = "Count only this zone", check = true, on = onlyHere },
      } },
    }
  end,
  act = function(key, on)
    if key == "new" then
      if looted == 0 then return false, "Nothing to count yet" end
      NewSession()
    elseif key == "here" then
      onlyHere = on
    end
  end,
})
```

An `actions` block is a row of buttons and, under them, boxes. A click of the player in the app calls your panel's `act` with the `key` of what was clicked and, for a box, `on`: its new state.

| An item | |
|---|---|
| **`key`** | What it is, the same at every build, different for each button and box of the panel. It comes back to `act`. |
| **`label`** | Its words. |
| `check` | `true`: a box, not a button. |
| `on` | Of a box: `true` when it is ticked. Of a button: `true` when it is lit. |

When the buttons of a block are one choice, give the block `pick = true`: they are drawn joined, as the 2D and 3D of Twinmap's map. Give `on` to the one picked. A click lights the new one at once and `act` gets its key; a click on the one already picked sends nothing. An older Twinmap shows plain buttons: `api.Has("pick")` tells.

For buttons about one row of a list, give the list `select = true` and the block `row`: [Rows to select](#rows-to-select).

- `act` runs once for each click, at a frame of its own, and never during a fight: a click in a fight waits for its end, a minute at most, and is then not done. A `/reload` never runs a click twice.
- The game reads what the app sends every 5 seconds (1.5 in a dungeon), so a click takes up to that long. The button says so, and cannot be pressed again until it has an answer.
- Give back nothing when it went, or `false` and a short sentence when it did not: the player reads it under the button, as "New session: not done. My Farm says: Nothing to count yet".
- After `act` the panel is built again by itself, so a box shows its new state: give `on` from your own data.
- `act` is not called from a click in the game. What the game keeps for the player's own clicks (casting, using an item, targeting, buying, crafting) is blocked by the game, and the player is told that the game allows it only from its own buttons. Buttons are for your own data: start a session, clear a list, change what the panel shows.
- A panel with no `act` shows no buttons, and `/twinmap api` says so.

### Rows to select

```lua
local panel = me:Panel("alts", {
  title = "Alt manager",
  build = function()
    return {
      { type = "list", key = "alts", title = "Characters", rows = Characters(), select = true },
      { type = "actions", row = "alts", items = {
        { key = "bags", label = "Bags" },
        { key = "bank", label = "Bank" },
      } },
    }
  end,
  act = function(key, on, row)
    Show(key, row) -- "bags", "Ysolde"
  end,
})
```

With `select = true` the player selects one row of a list or a table with a click. It happens in the app alone, at once: nothing goes to the game, and your addon is not told.

With `row`, the key of that list or table, the buttons of an `actions` block are for the row selected. They cannot be pressed until there is one, and a line above them says which it is. `act` gets the key of the row as its third argument.

- **`row` is a text**, also when you gave a number as the key: `tonumber(row)`.
- `act` is never called without a row, nor with one that is no longer in the panel.
- Nothing is selected at first. Each screen has a selection of its own, kept while your panel changes and until the app is closed.
- Such a block has buttons only: a box is left out, and so is `pick`. Put the others in a block of their own.
- In a list to select from, a click on a row with a `place` selects it; its distance and arrow open the map.
- Ask `api.Has("select")` first: an older Twinmap addon shows the buttons and calls `act` with no row. When it is the app that is older, the buttons are left out, or your `fallback` is shown.

### Notices

```lua
me:Notice("queue", { text = "Crafting queue finished", tone = "good" })
me:Notice("queue") -- taken away
```

A notice is one line in the app's Attention, with your addon's name, for something that wants the player now.

| In `def` | |
|---|---|
| **`text`** | Its words. |
| `tone` | As in a row of a list. |
| `place` | `{ map = 1436, x = 0.5, y = 0.25 }`, as in a row of a list: the line has the way there, and a click shows it on the map. |

- `me:Notice(key, def)` puts it up, or changes it; the same again costs nothing. `me:Notice(key)` takes it away. `key` as for a panel.
- Up to 3 at once, and 6 new or changed in a minute: past that it is refused, and the ones up stay as they are.
- The player can close one: it comes back when you change its text. They go at a `/reload`, so put them up again if they still hold. Nothing goes out during a fight.
- An addon the player turned off in the app's Settings shows no notices.

### A route

Next stop and the line on the map follow Twinmap's own route, the one kept from one run to the next. A guide of yours shows steps; it does not fill that plate. To fill it, set the route:

```lua
me:Route({
  stops = {
    { map = 1429, x = 0.421, y = 0.659, title = "Goldshire" },
    { place = { map = 1413, x = 0.512, y = 0.298 }, title = "The Crossroads" },
  },
  next = 1, -- the stop to walk to, counted from 1; may be left out
})
-- A stop done: on to the next, or say which one.
me:AdvanceRoute()
me:RouteNext(2)
-- The last remaining stops, as they stand now:
me:Route({ stops = remaining })
me:ClearRoute() -- or me:Route()
```

| In `def` | |
|---|---|
| **`stops`** | The places, in the order to walk them. 30 at most, as Twinmap's own route. |
| `next` | The stop to walk to, counted from 1. Past the last: the route is complete. Left out: the first, or where the player is when Twinmap has these very stops already. |

| A stop | |
|---|---|
| **`title`** | Its name. `name` is taken as well. |
| **`map`**, **`x`**, **`y`** | As a `place`: the game's map and 0 to 1. Or give `place = { map, x, y }`. |

- The owner is your addon's folder, the `id` of `Register`. Twinmap writes it on the route.
- An empty route, or a route you set, you may replace, move on or clear. A route the player made, and a route another addon set, stay as they are: your call still gives back `true` (Twinmap has your word), and Next stop does not change. Ask the player to Clear, then set the route again.
- If the player adds, moves or takes away a stop, the route is theirs: you no longer replace it.
- Skip, Arrive and a step the game walked keep you as owner, so you can still move `next` on.
- `AdvanceRoute` goes on to the stop after the one you last gave, and never takes back a player who is further on already. `RouteNext` goes to the stop you say, back too.
- The same route again changes nothing, so you may call `Route` whenever your list may have changed. A route the player cleared stays away until your list changes: a step on the old one does not bring it back. To put the same one back, for a button of yours: `ClearRoute()`, then `Route`.
- `ClearRoute` takes away only a route you set.
- An addon the player turned off in Settings does not change the route.
- The route stays after a `/reload`, but your addon starts anew: set the route again before `RouteNext` or `AdvanceRoute`, which give back `nil` until then.
- It goes out every 3 seconds at most, as it stands then, and not during a fight.

## Blocks

A block is a table with a `type`. In bold what must be there. `false` is the same as leaving a field out, so `tone = low and "bad"` is fine.

| `type` | Fields |
|---|---|
| `heading` | **`text`**, `key`, `fold` |
| `text` | **`text`**, `tone`. It may have line breaks. |
| `stats` | **`items`**: up to 12 of { **`label`**, **`value`**, `note`, `tone` } |
| `progress` | **`what`**: a value, **`progress`**: as in a row of a list, `note`, `tone` |
| `list` | **`key`**, **`rows`** (below), `title`, `empty`, `select` |
| `table` | **`key`**, **`columns`**: up to 8 of { **`title`** }, **`rows`**: { **`key`**, **`cells`**, `tone` }, `title`, `empty`, `select` |
| `actions` | **`items`**: { **`key`**, **`label`**, `check`, `on` }, up to 12 in a panel, `pick` and `row`. Only in a panel with `act`: [Buttons and boxes](#buttons-and-boxes). |

- `title` of a list or a table: a heading above it, with how many rows it has. The player can fold it.
- `fold` of a heading: `true`, with a `key`, and a click on the heading folds all the blocks down to the next heading, of any kind; another click opens them. It happens in the app alone, which remembers it. A heading without `fold` ends the group. What is folded is still sent, so folding does not make a panel lighter. An older Twinmap shows it all open.
- `empty`: what to say when it has no rows.
- `select`: `true` when the player can select a row, for the buttons under it: [Rows to select](#rows-to-select).
- `cells`: a list of values (below), in the order of the columns. A cell missing or wrong is left empty.
- Lists and tables have a `key`: yours to choose, a text or a number, 40 characters at most, different for each block of a panel, the same every time you build. So do their rows, different for each row of a block.

### A row of a list

| | |
|---|---|
| **`key`** | What the row is, not its place in the list: an item's number, a quest's. The same every time. |
| **`what`** | What the row is about: a value (below), most often an item, or a text. |
| `count` | How many, beside `what`: "x3". |
| `value` | A value at the right: money, a time, a number. |
| `progress` | `{ 8, 20 }`: 8 of 20, at the right with a bar. Or `{ from = t0, ends = t1 }`, two times of `GetTime()`: the app moves the bar and shows the time left. |
| `note` | A short grey line. |
| `tone` | `"good"`, `"warn"`, `"bad"`, `"dim"` or `"accent"`: a meaning. The colour is the theme's. |
| `done` | `true`: ticked off. |
| `place` | `{ map = 1453, x = 0.568, y = 0.162 }`, the game's map and 0 to 1 as its own functions give them. The player can open it on Twinmap's map, or have the way there. |
| `group` | Rows with the same group go under that heading. |

## Values

A text, a number, or a table that says what the number is. Twinmap does the rest: an item has its name in the player's language, its icon, its quality, its tooltip and its price at the auction house.

| | |
|---|---|
| `{ item = 2862 }`, `{ spell = 3320 }`, `{ quest = 7 }`, `{ npc = 5511 }`, `{ object = 1731 }` | Something of the game, by its number. |
| `{ money = 48200 }` | Copper. |
| `{ percent = 87.5 }` | 0 to 100. |
| `{ seconds = 95 }` | A length of time, standing still. |
| `{ ends = GetTime() + 95 }` | Counts down by itself, and stays at 0:00 once it is past. |
| `{ since = startedAt }` | Counts up by itself. A time of `GetTime()`. |
| `{ rate = { money = 184500 }, per = "hour" }` | So much a `"second"`, `"minute"`, `"hour"` or `"day"`. `rate` is a value itself. |
| `{ place = { map = 1417, x = 0.46, y = 0.47 } }` | A place. |
| `{ class = "PRIEST" }` | A class, by the game's word for it: its name and colour. |

Any of them can have a `text`: the name to show. Give one to spells, NPCs and objects, which Twinmap may not know by name: `{ npc = 5511, text = "Therum Deepforge" }`. A Twinmap that does not know a kind of value, because it came in a later version, shows its `text`.

Texts are plain. The game's colour codes, textures and links are taken out (the words of a link stay).

## Limits

| | |
|---|---|
| A panel | 30 blocks, 200 rows a list or table, 12 buttons and boxes, 24 KB |
| An addon | 8 panels, 8 feeds, 4 guides, 8 sets of marks, 3 workspaces |
| A workspace | 4 columns, 4 cells a column, 12 panels |
| Marks | 500 a map, 48 KB a set |
| Notices | 3 of an addon at once, 6 new or changed in a minute, 100 characters |
| A route | 30 stops, 60 characters a title |
| A guide | 1000 steps, 30 lines a step, 10 steps in `live`'s `lines`, 1000 guides to choose from |
| Texts | 60 characters a title, a label or the note of a stat, 200 a note or a text value, 600 a `text` block. In a guide: 200 the title of a guide or a step, `why`, a line or a label, 600 a step's note, 100 a chapter or a group, 300 an `id` |
| `build` | Once a second at most, and 5 ms. Slower than that and it is called less often; after an error, 2, 4, 8 seconds later, up to a minute. |

Over a limit the panel is cut and says so, it does not disappear.

## What we promise

- **`v1` only grows.** Once it is final, nothing in it changes its meaning or goes away. Your panel of today works in every Twinmap to come. The examples in [`api/examples`](api/examples) are run by Twinmap's tests on every change: they are never edited, so a change that breaks one cannot go out.
- If something ever has to break, it is a `TwinmapAPI.v2` beside `v1`, and both stay for at least six months.
- Twinmap updates itself, its addon does not always: the two may differ. To use a block added after v1.0 where it is there, give it a `fallback`, a block every version knows:

```lua
{ type = "chart", key = "gold", points = points,
  fallback = { type = "text", text = "Best hour: 22g" } }
```

  (There is no `chart` yet: this is how a later block will be written.)
- What we try out will be in `api.experimental`, off until the player turns it on, and it may change or go at any update. There is nothing in it today. Do not publish an addon that needs it.

## What we ask

- No advertising, no asking for donations, nothing the player has to pay for: the game's rules for addons say so.
- Panels show. They never act for the player on their own: a guide's commands and a panel's `act` run only after a click of the player, and never call protected functions: the game blocks them.
- Say what is true: a title that begins with "Twinmap", in your `.toc` or given to `Register`, `Panel`, `Feed`, `Guide` or `Workspace`, is refused. Your addon's name is shown beside every panel and guide of yours.
- What you send stays on the player's devices. Twinmap never sends it to us or to anyone.

## More

- [`api/twinmap.lua`](api/twinmap.lua): the API for the Lua language server. Add it to your workspace's library and your editor completes and checks it.
- [`api/TwinmapForever_Example`](api/TwinmapForever_Example): a small addon with two panels, a feed, a guide, a set of marks, a button, a box and a notice that uses every part of `v1`. Copy the folder into `Interface\AddOns` and try it with `/twexample`.
