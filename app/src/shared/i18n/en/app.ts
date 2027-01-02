// The English of app: see en/index.ts for how a key is written and noted.
export default {
  // The top row of the main screen (App.svelte): the tabs of the sections, the state of the link, Feedback and Settings.
  top: {
    // The list of the tabs, read aloud only.
    sections: 'Sections',
    // The name of the side panel beside the map, read aloud.
    now: 'Now',
    // The tabs: short, under or beside a small icon. Map: the map with the panel Now beside it. Character: the character's
    // gear, bags, bank and stats, and what the other characters hold.
    map: 'Map',
    character: 'Character',
    // A panel of the Character workspace: a row for each item the character holds, and what the others hold.
    inventory: 'Inventory',
    // A panel of the Character workspace: the character's professions, their level and their recipes.
    professions: 'Professions',
    // A panel of the Character workspace: the spells the character knows, as the game's spellbook shows them.
    spellbook: 'Spellbook',
    // A panel of the Character workspace: the character's talent trees and the points spent, as the game shows them.
    talents: 'Talents',
    // A panel (M28): a page of the web or of the PC the player keeps at hand. Also the title of the panel when it has no page.
    web: 'Web',
    // The panels of the auction (M20-F9): its search, categories and list; the page of the item chosen.
    auctionSearch: 'Auction search',
    item: 'Item',
    auctionHouse: 'Auction House',
    // Shown in place of auctionHouse when the window is narrow: two or three letters.
    auctionHouseShort: 'AH',
    // The button on the state of the link, read aloud and on hover: pauses or resumes the reading of the game.
    pause: 'Pause Twinmap',
    resume: 'Resume Twinmap',
    // Small, beside the state of the link: how many sends the game can still take before a /reload. {count}: a number.
    sendsLeft: { other: '{count} sends left' },
    // A button: short, beside a bug icon. feedbackHint shows on hover.
    feedback: 'Feedback',
    feedbackHint: 'Report a bug or an idea',
    // A button: short, beside a cog icon.
    settings: 'Settings',
  },

  // Edit layout (App.svelte, frame.svelte.ts): each tab at the top is a layout of panels (the map, Now, Character,
  // Auction House), locked until Edit layout unlocks it.
  layout: {
    // A button beside the tabs at the top, an icon alone: read aloud and on hover. {ctrl}: the name of the key Control
    // (settings.keys.ctrl); {ctrl}+E is its key.
    edit: 'Edit layout ({ctrl}+E)',
    // In Settings > Shortcuts, beside the keys Ctrl and E.
    editKey: 'Edit layout',
    // The bar under the top row while the layout is unlocked, first a hint.
    hint: 'Drag a tab to the edge of a panel to put it beside, or to its middle to group them.',
    // The buttons of the bar: short. addPanel opens the list of the panels the tab open has not.
    addPanel: 'Add panel',
    // On each block of Now while the layout is unlocked, a button with an icon: read aloud and on hover (M20-F7).
    pull: 'Drag onto a panel to take it out, or click to put it under Now',
    reset: 'Reset this workspace',
    restore: 'Restore default workspaces',
    // A window that asks before the open workspace is reset, its layout lost: a title, a line, then restoreNo and resetYes.
    // {name}: the name of the workspace.
    resetTitle: 'Reset the workspace "{name}"?',
    resetText: 'Its panels go back to where they were at first.',
    resetYes: 'Reset',
    // The same before every workspace is put back: restoreNo, which changes nothing, then restoreYes.
    restoreTitle: 'Restore the default workspaces?',
    restoreText: 'They go back to how they were at first. The workspaces you made, and the names you gave, are lost.',
    restoreYes: 'Restore',
    restoreNo: 'Cancel',
    // Locks the layout again: short.
    done: 'Done',
    // At the end of the hint, what is done with the tabs at the top, the workspaces.
    hintSpaces: 'At the top: drag a workspace to move it, double-click it to rename it.',
    // A button after the tabs at the top while the layout is unlocked, a + alone: read aloud and on hover.
    newSpace: 'New workspace',
    // The same button once there are as many workspaces as there can be. {most}: that number.
    spacesMost: 'At most {most} workspaces',
    // With workspaces suggested by the player's addons, that button opens a list: first a new one with the map alone in it,
    // then those of the addons (under app.ext.fromAddons), each with the addon, its own words and the names of its panels.
    emptySpace: 'Empty workspace',
    // A line in place of emptySpace once there are as many as there can be. {most}: that number.
    spacesMostAdd: 'At most {most} workspaces: delete one to add another',
    // In place of the names of its panels, when the player has that workspace already: a click opens it.
    spaceAdded: 'Added: click to open it',
    // The name of a workspace the player made, until they give it one.
    unnamed: 'Workspace',
    // The field a tab at the top becomes on a double click, to rename its workspace: read aloud.
    rename: 'Name of the workspace',
    // A cross on each tab at the top while the layout is unlocked: read aloud and on hover. Also the button that does it, in the window that asks.
    deleteSpace: 'Delete workspace',
    // The same window after that cross: deleteNo, which changes nothing, then deleteSpace. {name}: the name of the workspace.
    deleteTitle: 'Delete the workspace "{name}"?',
    deleteText: 'Its layout is lost. The panels stay in the other workspaces.',
    deleteNo: 'Keep',
  },

  // The state of the link with the game, in the top row (word: short, beside a coloured dot), and the line
  // it puts at the foot of the map when the player has something to do (shared/link.ts).
  link: {
    paused: 'Paused',
    closed: 'Game not running',
    closedLine: 'Game not running. The map still works; your position appears when you log in.',
    minimized: 'Game minimized',
    minimizedLine: 'Game minimized. Your position appears when its window is back on screen.',
    updateApp: 'Update the app',
    updateAddon: 'Update the addon',
    // The line under "Update the app" or "Update the addon" (shared/game.ts): {addon} and {app} are the numbers of the
    // protocol the addon and the app speak.
    newerAddon: 'The Twinmap Forever addon is newer than this app (protocol {addon}, this app speaks {app}). Close Twinmap and open it again: it updates itself when it starts.',
    // macOS only, when Twinmap is outside the Applications folder and so cannot update itself: moving it there is the way.
    // {addon} and {app}: protocol numbers. Name the Applications folder as Finder shows it in this language.
    newerAddonMove: 'The Twinmap Forever addon is newer than this app (protocol {addon}, this app speaks {app}). Move Twinmap to the Applications folder and open it again: it updates itself when it starts.',
    olderAddon: 'The Twinmap Forever addon is older than this app (protocol {addon}, this app speaks {app}). Update the addon from CurseForge, then restart the game.',
    connecting: 'Connecting',
    lost: 'Link lost',
    noSignal: 'No signal from the game. Log in, and check that the Twinmap Forever addon is on and its strip is not paused. If it still does not connect, turn off filters on the game\'s picture (NVIDIA game filters, ReShade).',
    // Instead of noSignal when strips came that did not read: the addon draws, and its strip arrives changed. "The strip" is the
    // thin line the addon draws along an edge of the game window, as in noSignal; the filters are those of the graphics card's app.
    unreadable: 'Twinmap sees the addon\'s strip at the edge of the game window but cannot read it: something changes its colours or covers it. Turn off filters on the game\'s picture (NVIDIA game filters, ReShade) and keep other windows off that edge.',
    // Instead of noSignal when the strip starts where Twinmap cannot see it. Options and AddOns as the game's menu names them;
    // Position and Right edge as the addon's own options do (options.position in its Locale files).
    cornerHidden: 'The top left corner of the game window is off your screens or covered, and the addon\'s strip starts there: Twinmap cannot read it. In the game, open Options, AddOns, Twinmap Forever and set Position to "Right edge". If it is there already, check that the strip is not paused.',
    // macOS only: shown on the map and in setup while Screen Recording permission is missing; Windows needs no such permission.
    // Use the names of System Settings and its panes as macOS shows them in this language; + is the button under the list.
    screenRecording: 'Twinmap cannot read the game window yet. Under System Settings > Privacy & Security > Screen & System Audio Recording, turn on Twinmap (add it with + if it is not listed), then reopen Twinmap.',
    connected: 'Connected',
    // Inside a dungeon, when the arrow is not there. "Rotate Minimap" is the name of the game's own setting.
    minimapTurns: 'Your place in a dungeon is read from the minimap, and it cannot be while the minimap turns: turn off Rotate Minimap in the game.',
    noRooms: 'Twinmap has no pictures of this dungeon: your place is not shown in here.',
    noMinimap: 'Your place in a dungeon is read from the minimap, and the game tells none: update the Twinmap Forever addon and keep the minimap on screen.',
    looking: 'Looking for your place. It is read from the minimap of the game: keep it on screen, with nothing over it.',
  },

  // Lines at the foot of the map (App.svelte), each followed on the same line by a button.
  map: {
    addonMissing: 'The Twinmap Forever addon is not in your game, so no position can come. Get it on CurseForge, then restart the game.',
    // A button after addonMissing: short.
    getAddon: 'Get it on CurseForge',
    paused: 'Twinmap is paused: the map stays where you were and your character is not followed.',
    // A button after paused: short.
    resume: 'Resume',
    // In the corner of the map, in place of the name of the zone, when the game told none.
    unknownZone: 'Unknown zone',
  },

  // In place of the map while it is made from the game's files, or cannot be (App.svelte, shared/tiles-status.ts).
  tiles: {
    // Under the line that says the map is being built.
    builtOnce: 'This happens only the first time, and again after a game update.',
    noGameHelp: 'Choose the folder where World of Warcraft: Forever is installed, the one that holds _forever_.',
    failedHelp: "Twinmap could not read the game's files. Close the game's launcher if it is updating or repairing the game, then try again. If it fails again, repair the game from the launcher and tell us with Feedback.",
    looking: 'Looking for the game.',
    noGame: 'The game folder was not found.',
    // {percent}: a whole number, 0 to 100.
    converting: "Building the map from your game's files, {percent}%.",
    // {tiles}: how many pictures of the map. {version}: the game's version, as 1.14.2.42597. {rooms}: how many pictures of rooms.
    ready: 'Map: {tiles} tiles ready, game {version}, {rooms} rooms',
    readyReading: 'Map: {tiles} tiles ready, game {version}, reading the rooms',
    // {problem}: why, as the system said it, often in English.
    readyNoRooms: 'Map: {tiles} tiles ready, game {version}, rooms not read ({problem})',
    // {message}: why, as the system said it, often in English.
    failed: 'The map could not be built: {message}',
    // Buttons: short.
    chooseFolder: 'Choose the game folder',
    retry: 'Try again',
  },

  // A panel that met an error and stopped, in place of what it shows, while the rest of the app goes on (Stops.svelte).
  // {panel}: the panel's name, as Talents or Auction search. again: a button, short.
  stopped: {
    title: '{panel} stopped working',
    line: 'Something went wrong in this panel. The rest of Twinmap still works.',
    again: 'Try again',
  },

  // The panel of the single lines of live data of other addons (Feeds.svelte), the feeds, from TwinmapAPI.v1 and LibDataBroker.
  feeds: {
    // Its title: on its tab, in Add panel, in Settings. Short.
    title: 'Feeds',
    // A small button on its title: opens the list of every feed there is, each with a box.
    choose: 'Choose',
    // In the panel, with none chosen: a heading and a line under it. {choose}: the button (choose).
    none: 'No feeds chosen',
    noneLine: 'A feed is one line of live data from an addon: gold an hour, free bag slots. Press {choose}.',
    // In the list of Choose, when no addon has one.
    nobody: 'None of your addons has a feed now.',
  },

  // The dungeon log (Runs.svelte): a panel with the runs in dungeons and raids. The names of dungeons and bosses are the game's.
  runs: {
    // Its title: on its tab, in Add panel, on its band. Short.
    title: 'Dungeon log',
    // Beside the name of the dungeon the character is in: the hour it went in. {time}: 21:14.
    since: 'since {time}',
    // In its place once the character is out but may still go back in: the hour it left.
    out: 'out since {time}',
    // Over four numbers of the run under way, side by side: very short. time: how long it has been; looted: money, in coins.
    time: 'Time',
    bosses: 'Bosses',
    deaths: 'Deaths',
    looted: 'Looted',
    // Under the name of a run that is over, in a row: "18:26 · 5 bosses · 1 death". Bosses killed, deaths of the character.
    bossCount: { one: '{count} boss', other: '{count} bosses' },
    deathCount: { one: '{count} death', other: '{count} deaths' },
    // Right of the name of the dungeon the character is in, on its band: how many of its bosses are killed. Short.
    progress: '{killed} of {all}',
    // Right of the name of a boss of that dungeon, small: it was killed in this run; or how many items it drops.
    killed: 'Killed',
    items: { one: '{count} item', other: '{count} items' },
    // With no run yet: a heading and a line under it.
    none: 'No run yet',
    noneLine: 'Go into a dungeon or a raid: each run is written here, with its time, its bosses, your deaths and the gold looted.',
  },

  // The panel of the group (Group.svelte): the companions of a party or a raid. Names, zones and dungeons are the game's.
  group: {
    // Its title, on its tab, in Add panel, on its band; in a raid the band says the other. Short.
    title: 'Group',
    raid: 'Raid',
    // Over the companions of one of the eight groups of a raid. {n}: 1 to 8.
    sub: 'Group {n}',
    // Beside a companion: dead, a ghost on the way to the body, not connected. One word, short.
    dead: 'Dead',
    ghost: 'Ghost',
    offline: 'Offline',
    // On hover over a companion: a click does it.
    show: 'Show {name} on the map',
    // With no companion: a heading, and a line under it with the game connected, or without it.
    none: 'You are on your own',
    noneLine: 'In a party or a raid your companions show here.',
    noGame: 'Your companions show here once the game is connected.',
  },

  // The panel of the friends (Friends.svelte): those online in Forever now. Names of characters and zones are the game's.
  friends: {
    // Its title, on its tab, in Add panel, on its band. Short.
    title: 'Friends',
    // Beside a friend, as the game marks them (AFK, DND). One word, short.
    away: 'Away',
    busy: 'Busy',
    // With none online: a heading and a line under it. asking: before the game has told, or with the game not connected.
    none: 'No friend is online',
    noneLine: 'Friends of the game and of Battle.net show here while they play Forever.',
    asking: 'Your friends show here once the game is connected and out of a fight.',
  },

  // The panels of other addons (Ext.svelte): what Twinmap says itself; the rest is their own words, as they send them.
  ext: {
    // The tab of the phone's page with the panels of other addons: short, read aloud and on hover where it is an icon alone.
    tab: 'Addons',
    // In the list of Add panel, over the panels of other addons, in small capitals.
    fromAddons: 'From your addons',
    // In place of what a panel shows, a heading and a line under it. {addon}: its name.
    waiting: 'Waiting for {addon}',
    waitingLine: 'Its first data is on the way. During a fight it comes right after.',
    waitingGame: 'Its data comes once the game is connected.',
    // In a panel or a list with nothing in it, when its addon says nothing better.
    empty: 'Nothing here now.',
    // A heading; the addon says why under it, in its own words. {name}: the first name of the character in game.
    notFor: 'Not for {name}',
    // {edit}: the name of Edit layout (app.layout.editKey).
    notRunning: '{addon} is not running on {name}',
    notRunningLine: "Turn it on in the game's list of addons, or close this panel in {edit}.",
    // {settings} and {game}: the names of Settings (app.top.settings) and of its page (settings.categories.game). turnOn: a button, short.
    off: '{addon} is off',
    offLine: 'You turned it off in {settings} > {game}.',
    turnOn: 'Turn on',
    // /twinmap api is a command typed in the game: as it is.
    stopped: '{addon} stopped with an error',
    stoppedLine: 'In the game, /twinmap api says which.',
    // One line under the title of a panel whose data is old, and why. {time}: 40 s, 4 min, 1 h 12 min (app.journey).
    fromLink: 'From {time} ago: the game is not connected.',
    fromError: 'From {time} ago: {addon} stopped with an error.',
    fromFight: 'From {time} ago: it goes on after the fight.',
    // At the foot of a panel: a list or a table longer than a panel may hold; then the same of its other parts (blocks, columns, figures).
    cutRows: 'Cut: {shown} of {of} rows are shown. {addon} sends more than a panel holds.',
    cutParts: 'Cut: {shown} of {of} parts are shown. {addon} sends more than a panel holds.',
    // At the foot of a panel: parts of a kind this Twinmap does not know.
    missing: { one: 'One part is not shown: it needs a newer Twinmap.', other: '{count} parts are not shown: they need a newer Twinmap.' },
    // A whole number of hours in a time, with no minutes: app.journey.hours without them.
    hours: '{hours} h',
    // After a value, so much of it in each: 18g 45s / h. Short.
    per: { second: '/ s', minute: '/ min', hour: '/ h', day: '/ day' },
    // A quest, an NPC, an object of the world (a chest, a vein) an addon gave only the number of.
    quest: 'Quest {id}',
    npc: 'NPC {id}',
    object: 'Object {id}',
    // Under the buttons and boxes of a panel, what a click is doing: the game reads what the app sends every 5 seconds, and
    // does nothing of it in a fight. {label}: the words of the button or the box, as the addon wrote them.
    actSent: 'Sent. The game reads it within 5 seconds.',
    actFightWait: 'Waiting for the fight to end.',
    actDone: '{label}: done.',
    // {why}: one of the lines below, or nothing.
    actNotDone: '{label}: not done. {why}',
    // {say}: the reason the addon gave, in its own words.
    actSays: '{addon} says: {say}',
    actError: '{addon} stopped with an error.',
    actFight: 'The fight lasted over a minute.',
    actGone: 'It is no longer in the panel.',
    actProtected: 'The game allows that only from its own buttons.',
    actNoAnswer: 'No answer from the game.',
    // Buttons for the row the player selects in a list of the panel: the line above them, before and after one is selected.
    // {name}: what the row is about (a character, an item, a zone), as the panel shows it. One line, about 250 px.
    rowFirst: 'Select a row first',
    rowFor: 'For {name}',
    // In place of {label} in actDone and actNotDone, for a button of a row: "Ysolde, Bags: done."
    rowAct: '{name}, {label}',
    // On the distance and arrow of a row to select: the tooltip.
    toPlace: 'Show {name} on the map',
  },

  // In a phone's browser, while the app on the computer is still being set up (App.svelte).
  elsewhere: {
    title: 'Finish the setup on your computer',
    text: 'Twinmap on the computer is still being set up: it shows what is left to do. The map opens here by itself when it is done.',
  },

  // The side panel beside the map (App.svelte): its head, its foot with the level, and its edge.
  panel: {
    // The button that opens and closes the panel: close while open, open while closed.
    close: 'Close',
    open: 'Quests and nearby',
    // A button with an icon, read aloud and on hover: moves the map to the other side of the panel. (M) is its key.
    mapLeft: 'Map on the left (M)',
    mapRight: 'Map on the right (M)',
    // Another character than the one in game is on show. {name}: its name, in its class colour.
    showing: 'Showing {name}',
    // A button after showing: short. {name}: the first name of the character in game.
    backTo: 'Back to {name}',
    // At the foot of the panel. {level}: a number. {percent}: a whole number, of the level done.
    level: 'Level {level}',
    levelPercent: 'Level {level}, {percent}%',
    // Under level, dim. {xp} and {max}: numbers of experience points.
    xp: '{xp} of {max} xp',
    // Between the level and app.panel.xp, in yellow: the XP of the quests ready to hand in. {xp}: a number. Very short: the three are on one line.
    xpReady: '+{xp} ready',
    // Its tooltip.
    xpReadyTip: 'XP of the quests ready to hand in',
    // The experience bar, read aloud only; the title of its panel too, once taken out of Now (M20-F7).
    experience: 'Experience',
    // The panel Experience with no character known yet: what to do in the game.
    emptyExperience: 'Your level shows here once you play with the Twinmap Forever addon on.',
    // The panel Item with no item chosen yet.
    emptyItem: 'Click an item in Bags, Bank, Inventory or the auction search to see its prices here.',
    widthHint: 'Drag to resize. Double-click to reset.',
  },

  // The Now panel (Now.svelte, shared/now.ts): bands with a title, and rows of a name, a word and how far.
  now: {
    // The titles of the bands: short, followed by a count on the same line.
    attention: 'Attention',
    inGame: 'In game',
    pins: 'My pins',
    quests: 'Quests',
    nearby: 'Nearby',
    // Under the quests of the log, in the Quests band, folded on its own: the quests to take in the zone the character is in.
    availableHere: 'Available here',
    // The button at the end of the title Quests, which opens a small menu: the order of the quests, and which ones are listed. Its tooltip.
    listing: 'Order and filters',
    // The first heading of that menu, over the two below, one of which is chosen. Short.
    order: 'Order',
    nearestFirst: 'Nearest first',
    lowestFirst: 'Lowest level first',
    // The second heading, over boxes to tick: the quests with objectives still to do, those ready to hand in, app.now.availableHere, and the XP beside each name. Short.
    show: 'Show',
    toDo: 'To do',
    toHandIn: 'To hand in',
    questXp: 'XP of each quest',
    // The last box: on the experience bar, a yellow stripe for the XP of the quests ready to hand in.
    xpOnBar: 'XP to hand in, on the bar',
    // In place of the list when there are quests, but none of the kinds ticked.
    noneListed: 'None of your quests is of a kind shown here.',
    // Over the quests of the log that fit in no group (no header in the game's log, no zone in QuestieDB), last, when there are other groups. The game's own word (GS OTHER).
    otherQuests: 'Other',
    hideQuests: 'Hide the quests',
    showQuests: 'Show the quests',
    hideObjectives: 'Hide the objectives',
    showObjectives: 'Show the objectives',
    // The word of a row, in its second cell: short.
    handIn: 'Hand in',
    // On hover over the row of a quest whose XP is purple: the level from which it gives less XP (the next or the one after). {level}: a number.
    lessXpAt: 'less XP at {level}',
    // The same where it gives less XP already.
    lessXp: 'less XP',
    objective: 'Objective',
    quest: 'Quest',
    // Dead: the way back to life, to the door of a dungeon or to the corpse.
    entrance: 'Entrance',
    corpse: 'Corpse',
    // Someone who offers a service: the word of the row, short.
    flight: 'Flight',
    inn: 'Inn',
    bank: 'Bank',
    auction: 'Auction',
    stable: 'Stable',
    trainer: 'Trainer',
    repair: 'Repair',
    vendor: 'Vendor',
    // An alert on an auction price that was met: the word of the row, short.
    onSale: 'On sale',
    cheaper: 'Cheaper',
    dearer: 'Dearer',
    // On hover over a row of a place on the other continent, which has no distance.
    otherContinent: 'On the other continent',
    // The journey Shortest Path guides, while its first plan is still searched.
    finding: 'Finding the way',
    updateHint: 'Update Shortest Path and the Twinmap Forever addon to see the whole way here',
    // A block of Now taken out into a panel of its own (M20-F7), with nothing to show: what to do in the game.
    emptyAttention: 'Nothing needs you now. A death, or an auction alert that is met, shows here.',
    emptyPins: 'No pin saved yet. Click a place on the map and Save it to keep it here.',
    emptyQuests: 'No quest in your log. Accept one in the game and it shows here.',
    // In place of the quests while the QuestieDB addon is missing, also in the Now column; under it the button of map.getAddon,
    // which opens its page on CurseForge. Questie is another addon, which the player may think is the one needed.
    noQuestieDb: 'The QuestieDB addon is not in your game: without it Twinmap cannot show your quests, NPCs and services. They show here as soon as it is installed. You do not need Questie itself.',
    emptyNearby: 'Nobody near. Walk on: the vendors, trainers and flight masters around you show here.',
    // In the Now column once every block of it is in a panel of its own.
    allOut: 'Every block of Now is in a panel of its own. Close a panel to bring its block back here.',
  },

  // Times of the journey of Shortest Path, at the right of its rows (shared/journey.ts): short.
  // The Guide panel (M14, Guide.svelte): the guide the player follows in another addon (Polestar and others), as that
  // addon shows it, under Now in the Map workspace.
  guide: {
    // The title of the panel, its tab and its band: one word.
    title: 'Guide',
    // At the right of the band: the step the guide is on, as the guide addon numbers it. {n}, {count}: numbers.
    stepOf: 'Step {n} of {count}',
    // Small, at the right of the name of the guide addon: how many steps are behind. {count}: a number.
    done: '{count} done',
    // Read aloud on the thin bar of the steps done.
    progress: 'Steps done',
    // Read aloud on the field that chooses the guide to follow in the game.
    pick: 'Guide to follow',
    // The buttons of the commands the guide addon has, side by side in a column of 340 px (four at most): short.
    // prev: the step before; skip: leave this step and go on; unskip: take a skipped step back; complete: mark it done.
    prev: 'Back',
    skip: 'Skip',
    unskip: 'Unskip',
    complete: 'Done',
    next: 'Next',
    // On hover over a step, when a click makes it the step the guide is on in the game.
    goTo: 'Go to this step',
    // Small, at the right of a step the player skipped.
    skipped: 'skipped',
    // Under the lines of a step ahead, when it has more than are shown. {count}: a number.
    more: '{count} more',
    // A command on its way to the game, which takes it in 1 to 5 seconds: on hover over the buttons.
    sending: 'Sent to the game, it takes a few seconds',
    // No guide: a title, a line, and small, the guide addons the app reads. {list}: names of addons, never translated.
    noneTitle: 'No guide open in the game',
    noneText: 'Open a guide in the game and it shows here step by step, with its places on the map.',
    noneRead: 'Read from: {list}.',
    // The guide addon changed and a field Twinmap reads is gone: no guide rather than a wrong one. {source}: the name of
    // the addon (Polestar). Small, under it: {version} its version, {fields} names from its code, never translated.
    unreadTitle: '{source} changed, guide not read',
    unreadText: 'This version of {source} keeps its guide where Twinmap does not look for it. Follow it in the game; an update of Twinmap brings it back here.',
    unreadFields: '{source} {version}: no {fields}',
    // The guide addon keeps its guide to itself until the player types a command once (Guidelime without its debug):
    // a title and a line; the map shows only where its arrow points. {source}: the name of the addon. {command}: what to
    // type in the game's chat, never translated, shown as code.
    privateTitle: '{source} keeps its guide to itself',
    privateText: 'Type {command} in the game once: Twinmap then shows the whole guide here. Until then the map shows only where its arrow points.',
    // On the map, on hover over the disc of a step. {n}: its number. {title}: its title, from the guide addon.
    mapStep: 'Step {n}: {title}',
    // On the map, on hover over where the guide addon's arrow points when no step has a place. {source}: its name.
    target: 'Where {source} points',
    // On the map, on hover over the game's own map pin, drawn as a guide's target when no guide has one: the game's word.
    mapPin: 'Map pin',
  },

  journey: {
    // The name of a journey the game told none for.
    name: 'Journey',
    seconds: '{seconds} s',
    minutes: '{minutes} min',
    hours: '{hours} h {minutes} min',
    // A leg of the journey Twinmap plans without Shortest Path (shared/plan.ts), as its row says it: short, about 40
    // letters with the place. {place}: a flight master's place or a harbour as the game names it ("Menethil Harbor,
    // Wetlands"), the place the player goes to, or where the hearthstone is bound. {wait}: about how long until it
    // leaves, written as the times above ("2 min"): the app does not know the timetable, so it is half the time between two.
    walk: 'Walk to {place}',
    walkOn: 'Walk',
    flight: 'Fly to {place}',
    boat: 'Ship to {place}, wait about {wait}',
    zeppelin: 'Zeppelin to {place}, wait about {wait}',
    tram: 'Deeprun Tram, wait about {wait}',
    liftUp: 'Lift up, wait about {wait}',
    liftDown: 'Lift down, wait about {wait}',
    portal: 'Through the portal',
    passage: 'Through the passage',
    hearth: 'Hearthstone to {place}',
  },

  // Dead: the name of the place to walk back to, on the map and in the panel (shared/death.ts).
  death: {
    corpse: 'Your corpse',
  },

  // Why a point or a stop cannot be sent to the game now, under the button that sends it (shared/send.ts).
  send: {
    pointNoZone: 'This point is in no zone the game can mark.',
    stopNoZone: 'A stop is in no zone the game can mark.',
    notConnected: 'The game is not connected.',
    notListening: 'The game is not listening yet. If this stays, update the addon and restart the game.',
    reload: 'Type /reload in the game to send again.',
    restart: 'Restart the game once: its way back from Twinmap opens at the next start.',
    // The names given in the game to a pin and to a stop of the route that have none: one word.
    pin: 'Pin',
    stop: 'Stop',
  },

  // The first run (FirstRun.svelte, shared/setup.ts): five pages, one thing each, with a row of their titles on top.
  firstRun: {
    // The row of the titles of the pages, read aloud only.
    steps: 'Steps',
    // The progress bar of the map, read aloud only.
    building: 'Building the map',
    // How long the map still takes, beside its percent. {count}: a number.
    secondsLeft: { other: 'about {count} seconds left' },
    minutesLeft: { other: 'about {count} min left' },
    // Under the pages: short buttons. skip is plain text, at the left.
    skip: 'Skip, look at the map',
    back: 'Back',
    next: 'Next',
    toMap: 'Go to the map',
    // Buttons on the pages: short.
    chooseFolder: 'Choose the game folder',
    chooseAnother: 'Choose another folder',
    getAddon: 'Get Twinmap Forever on CurseForge',
    // {name}: the name of an optional addon, as QuestieDB.
    getOptional: 'Get {name} on CurseForge',
    retry: 'Try again',
    // Shown on the page of the addon and on the page of the game, in a box of its own.
    photosensitivity: 'Photosensitivity warning: the addon sends data by changing the colors of a line one pixel thick (two on a Mac) at the edge of the game window, many times per second. Its settings in the game can pause it.',
    // Each page: a title (short, also in the row on top), why it is there, then what is true now.
    game: {
      title: 'Find the game',
      intro: 'Twinmap needs to know where World of Warcraft: Forever is installed. It only reads from that folder; it never changes anything in it.',
      // Followed by the folder found, on a line of its own.
      found: 'Found.',
      notFound: 'The game was not found on this PC.',
      choose: 'Choose the folder it is installed in: the one that holds _forever_.',
    },
    map: {
      title: 'Build the map',
      intro: "Twinmap draws its map from your own game's files, so it always matches your version of the game. This is done once, and again only after the game updates. Nothing is downloaded.",
      waiting: 'Waiting for the game folder.',
      opening: "Opening the game's files.",
      reading: "Reading the game's own pictures of the world.",
      // Followed by why, as the system said it, and what to do.
      failed: 'The map could not be built.',
      ready: 'The map is ready.',
      // {count}: a number of pictures. {version}: the game's version, as 1.14.2.42597.
      tiles: '{count} tiles from game version {version}.',
    },
    addon: {
      title: 'Get the addon',
      intro: 'The Twinmap Forever addon tells this app where your character is. It installs like any other addon, from CurseForge.',
      installed: 'Installed.',
      // {version}: the version of the addon, as 1.4.0.
      inFolder: "Twinmap Forever {version} is in the game's AddOns folder.",
      notYet: 'Not installed yet.',
      // _forever_\Interface\AddOns is a folder of the game: as it is.
      howTo: 'Install it with the CurseForge app. Without that app, download the file from the same page and unpack it into _forever_\\Interface\\AddOns.',
      // macOS only: the same game folder as howTo, with forward slashes instead of Windows backslashes. Keep the path as it is.
      howToMac: 'Install it with the CurseForge app. Without that app, download the file from the same page and unpack it into _forever_/Interface/AddOns.',
      notices: 'This page notices by itself when the addon is there.',
    },
    extras: {
      title: 'Optional addons',
      intro: 'None of these is needed. When one is installed, Twinmap shows more.',
      questie: 'QuestieDB: installed. The map shows who offers a service, ore, herbs and the quests of your log. With Questie running too, it shows the same quests Questie shows, the ones to take as well.',
      noQuestie: 'QuestieDB: not installed. It comes with Twinmap Forever from the CurseForge app. Without it the map has no NPCs, no services and no quests.',
    },
    play: {
      title: 'Start the game',
      intro: 'Start World of Warcraft: Forever and log in with a character. Your position appears here on its own.',
      connected: 'Connected. Your position is coming through.',
      silent: 'The game is open, but nothing comes from the addon yet.',
      minimized: 'The game is minimized. Bring its window back on screen.',
      waiting: 'Waiting for the game.',
      // "AddOns" is the name of the button at the game's character list.
      tick: 'At the character list, open AddOns and make sure Twinmap Forever is ticked.',
    },
  },

  // The small window shown while a newer version of the app comes down (Update.svelte). {version}: as 1.4.0.
  update: {
    updating: 'Updating',
    updatingTo: 'Updating to version {version}',
    // installing and reopen show on two lines, one under the other.
    installing: 'Installing version {version}',
    reopen: 'Twinmap will open again in a few seconds',
    // The progress bar, read aloud only.
    downloading: 'Downloading the new version',
  },

  // The Web panel (M28, Web.svelte): a page of the web, or a page or PDF of the PC, shown in a panel of a workspace.
  webPanel: {
    // The button at the left of its bar that opens the menu of the pages saved: one short word.
    pages: 'Pages',
    // The tabs over the bar (M28-F6): the row, read aloud; a tab with no page yet; the cross of a tab, read aloud and on
    // hover; on the + when no more tabs open. {count}: a number.
    tabs: 'Open pages',
    newTab: 'New tab',
    closeTab: 'Close tab',
    tabsMost: '{count} tabs at most',
    // The buttons of the bar, read aloud and on hover.
    back: 'Back',
    forward: 'Forward',
    reload: 'Reload',
    save: 'Save this page',
    unsave: 'Remove from saved pages',
    outside: 'Open in the browser',
    // The field of the address, read aloud; addressHint is written in it while empty.
    address: 'Address',
    addressHint: 'Type or paste an address',
    // In the menu and on the empty panel; also the title of the window that chooses the file. files: the kind of file
    // that window lists.
    openFile: 'Open a file…',
    files: 'Pages and PDFs',
    // At the right of a saved page in the list, small: what it is. A page on the web shows its site instead.
    kindPage: 'Page on this PC',
    kindPdf: 'PDF on this PC',
    // The panel with no page yet: what it is for, under its title; the list of pages saved and the line when there are none.
    intro: 'A page you keep at hand while you play: your guild’s notes, a cheat sheet of your own, a guide.',
    saved: 'Saved pages',
    noneSaved: 'No page saved yet. Open one and press the star.',
    // A line under the bar: what was written is not an address; the page did not open.
    notAddress: 'That is not an address. Write one like wowhead.com/forever.',
    failed: 'This page could not be opened.',
    // On a phone or tablet, the pages saved on the computer that are on the web; or the line when there are none.
    phoneIntro: 'The pages saved in Twinmap on the computer. Each opens in a new tab.',
    phoneNone: 'Pages of the web saved in Twinmap on the computer show here.',
  },

  // Said in a phone's browser when the app on the computer is needed (renderer/src/web.ts).
  web: {
    noAnswer: 'Twinmap on the computer did not answer.',
    chooseOnComputer: 'Choose the game folder in Twinmap on the computer.',
  },

  // Notes of the live demo on the site (renderer/src/demo.ts), at the foot of the page, one at a time. Approved word for
  // word in M31-F2 (design/demo/texts.md). getTwinmap: the link after a note, to the site's page with the downloads.
  demo: {
    // When the page would send something to the game: a pin, a route, a step of a guide.
    toGame: 'In the app this goes to your game. In the demo there is no game to reach.',
    // When Feedback would send. "Feedback" is the name of the button at the top (top.feedback).
    feedback: 'In the demo nothing is sent. Use Feedback in the app, or write to dev@twinmap.app.',
    // Anything else that needs the app on a computer or the game (the game folder, the map on the home network).
    needsApp: 'Not in the demo: this needs the app and your game.',
    getTwinmap: 'Get Twinmap',
  },

  // The visitor's own character in the live demo (renderer/src/Visitor.svelte and the panels of the Character workspace).
  // Approved word for word in M32-F2 (design/demo/m32-texts.md).
  visitor: {
    // The box under the name at the start of the top row, open by itself the first time. About 370 px wide, on a phone the whole screen.
    title: 'See your own character',
    intro: 'Write its name, and the demo shows its gear, its quests and the prices of its auction house.',
    // The three fields, one beside the other: the region's holds EU and US, never translated.
    name: 'Name',
    surname: 'Surname',
    region: 'Region',
    keep: 'Remember this name in this browser',
    show: 'Show my character',
    // A link at the left of the button. Castor is the character of the recording: a name, not translated.
    castor: 'Continue as Castor',
    // Small, under the button. privacy: the link right after it.
    goes: "The name goes to Twinmap's server, which asks Blizzard for the character and forgets it after 15 minutes.",
    privacy: 'Privacy',
    // The line Blizzard's terms ask for, in the box and at the foot of the Character panel: as auction.foot.attribution.
    source: 'Character data: Blizzard Entertainment, through the Battle.net API. Twinmap is not affiliated with or endorsed by Blizzard.',
    // In place of the fields' errors, while the answer is waited for.
    asking: 'Asking Blizzard for {name}',
    // Why there is no character, under the fields. {region} is EU or US.
    invalid: 'Write both the name and the surname, as the game shows them.',
    none: 'There is no character to show with this name in {region}. Check the spelling and the region. It may also be that its player does not share it: Twinmap cannot tell.',
    many: 'Too many characters have been asked for. Try again in a while.',
    off: 'The demo cannot show characters right now. Try again later.',
    // A note at the foot of the page, once, as the character comes. {name} is name and surname, {first} the name alone.
    arrived: 'This is {name}. The arrow on the map follows a recorded session: Blizzard does not say where {first} is.',
    // The box once a character of the visitor is on show: the button, the link, and what the link also does to a name kept.
    another: 'Another character',
    back: 'Back to Castor',
    forgets: 'Going back to Castor also forgets the name.',
    // Under the picture of the character; noPicture in its place.
    logout: 'From Blizzard, as of the last logout',
    noPicture: 'Blizzard has no picture of {name}',
    // Panels empty because Blizzard does not share it: the title, then the reason.
    onlyApp: 'Only in the app',
    bags: "Blizzard does not share what is in a character's bags. In the app this comes from your game.",
    bank: "Blizzard does not share what is in a character's bank. In the app this comes from your game.",
    spellbook: "Blizzard does not share a character's spellbook. In the app this comes from your game.",
    // Above the list of Inventory.
    wears: 'Only what {first} wears: Blizzard does not share bags, bank and money. In the app they come from your game.',
    // In place of a part of the character that did not come: gear, statistics, talents, professions, quests.
    missing: 'Blizzard did not give this part of the character. Try again later.',
  },

  // Messages of the app on the computer (main process), shown in its window or on the phone.
  main: {
    // The title of the window that picks a folder.
    pickFolder: 'Where World of Warcraft: Forever is installed',
    notGame: 'World of Warcraft: Forever is not in that folder. Choose the one that holds _forever_.',
    // The title of the window that saves a picture. {name}: the character, as Name-Realm.
    savePicture: 'Save the picture of {name}',
    // Instead of the address a phone opens.
    noNetwork: 'This computer is on no home network.',
    // macOS only (update.ts): asked as Twinmap opens from outside the Applications folder. moveApp is the question, moveAppWhy
    // the line under it, moveAppYes and moveAppNo the two buttons (short). Name the Applications folder as Finder shows it.
    moveApp: 'Move Twinmap to the Applications folder?',
    moveAppWhy: 'Twinmap can update itself only from there. It then opens again from the Applications folder.',
    moveAppYes: 'Move',
    moveAppNo: 'Not now',
    // {port}: a number.
    portTaken: 'Port {port} is taken by another program.',
    // A whole page in a phone's browser, alone.
    scanAgain: "Open Twinmap's settings on the computer and scan the code again.",
    // When something sent to the game cannot go.
    nothingToSend: 'There is nothing to send.',
    cannotWrite: 'Twinmap could not write next to the addon in the game folder.',
  },

  // Under a name found by the search, in small (main/questie.ts).
  found: {
    // An NPC that has no title of its own.
    npc: 'NPC',
    // {giver}: the name of who gives the quest. {level}: a number.
    quest: 'Quest, from {giver}',
    questLevel: 'Quest, level {level}, from {giver}',
    // {name}: the name of an NPC or of an object.
    soldBy: 'Sold by {name}',
    droppedBy: 'Dropped by {name}',
    foundIn: 'Found in {name}',
    // The name of a quest QuestieDB has none for. {id}: its number.
    questNumber: 'Quest {id}',
    // Under an NPC with no title of its own: what it offers, one word each, in small letters, several joined by commas.
    services: {
      flight: 'flight',
      inn: 'inn',
      vendor: 'vendor',
      repair: 'repair',
      trainer: 'trainer',
      bank: 'bank',
      auction: 'auction',
      stable: 'stable',
    },
  },
}
