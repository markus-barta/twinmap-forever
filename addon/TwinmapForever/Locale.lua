-- Every text the player reads in the game, in the language of the game (GetLocale()). English is where every key
-- starts, with a note on where its text shows; another language is a table of its own, ns.texts.<code>, in a file
-- loaded after this one. A key a language has not got shows its English. The rules for writing a language are in the
-- design notes (l10n.md), with its glossary of the game's own words; the app's texts are in app/src/shared/i18n.
-- The addon's name and the /twinmap commands stay as they are in every language.
local _, ns = ...

ns.texts = {
  enUS = {
    -- A line in the chat. {line}: one of the lines below, which start in lower case.
    ["say"] = "Twinmap Forever: {line}",

    -- /twinmap (TwinmapForever.lua).
    ["command.noRoute"] = "no route to skip on.",
    ["command.paused"] = "strip paused.",
    ["command.on"] = "strip on.",
    ["command.appPausedToo"] = "Twinmap has paused the strip too. Resume it there.",
    -- /twinmap status, each on a line of its own, not after "Twinmap Forever:". {version}: as 0.15.1; {protocol}: a number.
    ["status.version"] = "Twinmap Forever {version}, protocol {protocol}",
    ["status.appPaused"] = "Twinmap has paused the strip. Resume it there, or /reload.",
    -- {why}: a short reason in English, for a report to the developer.
    ["status.noInbox"] = "Nothing can arrive from Twinmap in this session ({why}). Open Twinmap once, then restart the game.",

    -- A newer addon (Inbox.lua). {version}: the newer one; {current}: this one.
    ["inbox.newer"] = "a newer version ({version}) is available on CurseForge. You are using {current}.",

    -- The arrow on screen and what it says in the chat (Arrow.lua, Pin.lua, Marks.lua). {name}: a pin, a stop or a place.
    ["arrow.followed"] = "{name} is followed: the arrow points to it.",
    ["arrow.afterRoute"] = "{name} is followed once the route is done.",
    ["arrow.unfollowed"] = "{name} is no longer followed.",
    ["arrow.nextStop"] = "that is the next stop of the route: /twinmap skip moves on.",
    ["arrow.onRoute"] = "the arrow follows the route: /twinmap skip moves on.",
    ["arrow.arrived"] = "you are at {name}.",
    -- Under the name on the arrow, short. {yards}: a whole number.
    ["arrow.yards"] = "{yards} yd",
    ["arrow.noWay"] = "no direction from here",
    -- {far}: arrow.yards or arrow.noWay; {index} of {count}: the stop of the route.
    ["arrow.stopOf"] = "{far} · stop {index} of {count}",
    -- The name of a pin or a point that came without one.
    ["pin.default"] = "Pin",
    ["pin.point"] = "The point",

    -- The pins on the game's map (Marks.lua): the chat, and the tooltip over a pin.
    ["marks.removed"] = "{name} is no longer among your pins.",
    -- {count}: how many pins the app has not taken yet.
    ["marks.waiting"] = "open Twinmap before setting more pins: it has not taken the last {count} yet.",
    ["marks.set"] = "{name} is a pin until you get there. Save it in Twinmap to keep it.",
    ["marks.tip"] = "Twinmap pin. Click follows it.",
    ["marks.tipFollowed"] = "Twinmap pin, followed. Click stops following it.",
    ["marks.tipRemove"] = "Alt and right click removes it.",

    -- The route (Route.lua). {index} of {count}: the stop reached; {name}: the stop.
    ["route.stop"] = "stop {index} of {count}, {name}.",
    ["route.complete"] = "route complete.",
    -- A stop that came without a name. {index}: its number.
    ["route.defaultStop"] = "Stop {index}",

    -- An alert on a price of the auction house, said once in the chat (Alerts.lua). {item}: its name; {price}: the price
    -- now, in coins; {limit}: the price the player set; {hour}: the hour of the prices, as 14:00.
    ["alerts.again"] = "{item} is on sale again, from {price} at the auction house.",
    ["alerts.againHour"] = "{item} is on sale again, from {price} at the auction house (prices of {hour}).",
    ["alerts.below"] = "{item} is at {price}, below {limit} at the auction house.",
    ["alerts.belowHour"] = "{item} is at {price}, below {limit} at the auction house (prices of {hour}).",
    ["alerts.above"] = "{item} is at {price}, above {limit} at the auction house.",
    ["alerts.aboveHour"] = "{item} is at {price}, above {limit} at the auction house (prices of {hour}).",
    -- One of the character's own auctions with a cheaper lot below it (M26-F9): {limit} is its price of one.
    ["alerts.undercut"] = "Your {item} at {limit} each is undercut: {price} at the auction house.",
    ["alerts.undercutHour"] = "Your {item} at {limit} each is undercut: {price} at the auction house (prices of {hour}).",
    -- The scan of the auction house on the Chinese servers (Auction.lua): a small line under the right corner of its window,
    -- while it goes on, with how far it is once a scan was made before, and at its end. {percent}: a whole number, 0 to 99.
    ["auction.reading"] = "Twinmap: reading the prices",
    ["auction.readingPercent"] = "Twinmap: reading the prices, {percent}%",
    ["auction.read"] = "Twinmap: prices read",
    -- In the chat, once, when the player searches during a scan.
    ["auction.stopped"] = "Twinmap: your search stopped the reading. It starts again the next time you open the auction house.",

    -- The red line under the minimap inside a dungeon, a raid or a battleground, on two lines, and its tooltip (Strip.lua).
    ["strip.reminder"] = "Twinmap: keep the minimap clear,\nnot rotated, zoomed all the way out",
    ["strip.tipInside"] = "Inside dungeons and battlegrounds the app finds your place from this minimap.",
    ["strip.tipHideInside"] = "Right-click to hide it until the next dungeon or battleground.",

    -- A window in the middle of the screen, once, with an OK button, when Twinmap sees a filter spoil the strip (Strip.lua).
    -- The last line is where the setting options.shield is: Options and AddOns as the game's menu names them, Strip as options.strip.
    ["strip.filter"] = "A filter on the game's picture (NVIDIA game filter, ReShade) keeps Twinmap from reading the addon's strip. The addon has added a still gray line beside it: 2 pixels instead of 1. If the link is still lost, turn the filter off.\n\nTo remove the line: Options > AddOns > Twinmap Forever > Strip.",

    -- The addon's page in the game's settings (Options.lua). A button reads options.row: "Strip: On". Buttons are 180 wide.
    -- At the top of the strip's page; the button below is the Strip one (On, Paused).
    ["options.flicker"] = "Photosensitivity warning: Twinmap sends data to the app by changing the colors of a line one pixel thick (two on a Mac) at the edge of the game window, many times per second. If flickering light affects you, pause the strip with the button below, or at any time with /twinmap pause.",
    -- {label}: a setting; {value}: its value.
    ["options.row"] = "{label}: {value}",
    ["options.strip"] = "Strip",
    ["options.strip.on"] = "On",
    ["options.strip.paused"] = "Paused",
    ["options.strip.hint"] = "Paused: nothing is drawn, and the app stops following your character.",
    ["options.position"] = "Position",
    ["options.position.top"] = "Top edge",
    ["options.position.bottom"] = "Bottom edge",
    ["options.position.left"] = "Left edge",
    ["options.position.right"] = "Right edge",
    ["options.position.hint"] = "The edge of the game window the line sits on.",
    -- The still line of strip.filter, on or off. This button is 300 wide.
    ["options.shield"] = "Gray line beside the strip",
    ["options.shield.on"] = "On",
    ["options.shield.off"] = "Off",
    ["options.shield.hint"] = "Helps Twinmap read the strip through filters on the game's picture. Twinmap turns it on by itself when it needs it.",
    -- The addon's own settings page (Options.lua): a heading, the box for Alt and a left click on the game's world map (Marks.lua),
    -- then the commands. options.command is one line of them: {command} is "/twinmap pause", {what} what it does.
    ["options.map"] = "Game map",
    ["options.altClick"] = "Alt and left click sets a Twinmap pin",
    ["options.altClick.hint"] = "On the game's world map. Off: the click is left to other navigation addons.",
    ["options.commands"] = "Commands",
    ["options.command"] = "{command}: {what}",
    ["options.commands.status"] = "the addon's version, and whether it hears from the app",
    ["options.commands.pause"] = "pauses the strip, or turns it back on",
    ["options.commands.skip"] = "moves the route on to its next stop",
  },
}

-- Languages written but not spoken yet (none today; design notes, M17-F15): the game in one of them speaks English.
ns.soon = {}

-- The texts of the game's language, read when first asked for (every file asks after all are loaded or at load,
-- both after GetLocale() knows). enGB and any language without a table speak English.
ns.L = setmetatable({}, {
  __index = function(_, key)
    local code = GetLocale and GetLocale() or "enUS"
    local own = not ns.soon[code] and ns.texts[code]
    return own and own[key] or ns.texts.enUS[key] or key
  end,
})

-- A text with its {names} filled from values. A value is put in as it is, with no pattern read in it.
function ns.T(key, values)
  local text = ns.L[key]
  if not values then return text end
  return (text:gsub("{(%a+)}", function(name)
    local value = values[name]
    if value ~= nil then return tostring(value) end
  end))
end

-- A line in the chat, after the addon's name.
function ns.Say(key, values)
  print(ns.T("say", { line = ns.T(key, values) }))
end
