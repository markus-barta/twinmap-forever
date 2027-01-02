// The English of map: see en/index.ts for how a key is written and noted.
export default {
  // The Filters menu, under the Filters button at the top of the map (Map.svelte, layers.ts): what the map draws. Its words
  // are the same as the filters of the Auction House (auction.filters).
  layers: {
    // The button that opens the menu: short.
    button: 'Filters',
    // Its tooltip: L is the key that opens it too.
    buttonTip: 'Filters (L)',
    // The menu itself, read aloud only.
    menu: 'Map filters',
    // Tooltip on the name of a group, which turns all its layers off or on. {group}: one of map.layers.groups.
    hideAll: 'Hide all {group}',
    showAll: 'Show all {group}',
    // The arrow beside Trainers, Ore, Herbs, Fishing and Lockpicking that opens the list of their kinds beside the menu. {layer}: map.layers.names.trainers, .ore, .herbs, .fishing or .lockpicking.
    kinds: 'Kinds of {layer}',
    // The first row of that list: hides the kinds that give the character no more skill points, grey in the game. Short.
    hideGrey: 'Hide grey',
    // Its tooltip.
    hideGreyTip: 'Hide what no longer raises your skill',
    // Right of Hide grey: the character's skill in Mining, in Herbalism or in Lockpicking. {skill}: a number.
    skill: 'Skill {skill}',
    // In its place when the character has not learned the profession.
    notLearned: 'Not learned',
    // In its place before the addon has sent the character's skills.
    skillUnread: 'Skill not read yet',
    // The first row of the list of Fishing in place of Hide grey: ticks or unticks every pool and fish, to keep only one. Short.
    allKinds: 'All',
    // The first row of the list of Trainers: only those of the character's class and professions, and those any character goes to. Short.
    onlyMine: 'Only mine',
    // Its tooltip.
    onlyMineTip: 'Show only the trainers for this character\'s class and professions, and those for everyone',
    // Right of Only mine, small: whose they are. {class}: one of items.classes; {count}: the professions the character has learned.
    mine: { one: '{class}, {count} profession', other: '{class}, {count} professions' },
    // The headings of the list of Trainers, over its classes, its professions and the rest. Short.
    parts: { classes: 'Classes', professions: 'Professions', rest: 'Other' },
    // In the list of Trainers: those who teach the use of a kind of weapon, as the game titles them.
    weaponMasters: 'Weapon masters',
    // At the foot of the list of Ore and of Herbs: makes a loop to gather along, the stops of a route that starts over after the last.
    loop: {
      // The heading. {zone}: the zone in the middle of the map, as the game names it. One line of about 30 letters, else it wraps.
      title: 'Loop in {zone}',
      // Three buttons side by side: how long the loop may take. Very short.
      minutes: '{count} min',
      // The button that makes it. Short.
      make: 'Make the loop',
      // In its place while the player has a route of their own, which the loop takes the place of.
      replace: 'Replace the route',
      // In its place while the loop is worked out, a few seconds.
      making: 'Making the loop',
      // Under the button, small: how many places of the kinds ticked the zone has.
      places: { one: '{count} place shown', other: '{count} places shown' },
      // In its place where it has none.
      none: 'None of the kinds shown are here',
      // In its place once made: how many of those places the way passes, and how long it takes.
      passedMounted: 'Passes {passed} of {places} places, {minutes} min mounted',
      passedOnFoot: 'Passes {passed} of {places} places, {minutes} min on foot',
      // In its place when no loop could be made.
      noWay: 'No loop on foot here',
    },
    // The groups: a heading in the menu, over its layers. Short.
    groups: {
      you: 'You',
      quests: 'Quests',
      services: 'Services',
      resources: 'Resources',
      world: 'World',
      group: 'Group',
    },
    // The layers: a row of the menu beside a tick box, short. The names of the services, ore and herbs
    // are also written under the name of a pin, in its tooltip and on its label, joined by commas.
    names: {
      arrow: 'Arrow',
      route: 'Route',
      // The blue line on the map to the step of the guide the player follows in another addon (app.guide), and on through the next ones.
      guideline: 'Guide line',
      mypins: 'My pins',
      death: 'Corpse and graveyard',
      // Quests to take.
      available: 'Available',
      // Quests to hand in.
      turnin: 'Turn in',
      objectives: 'Objectives',
      // Quests to take that already give less XP (5 levels and more under the character): unticked, they are not on the map.
      lowlevel: 'Low-level',
      // Flight masters.
      flight: 'Flight',
      inn: 'Inn',
      vendors: 'Vendors',
      repair: 'Repair',
      trainers: 'Trainers',
      bank: 'Bank',
      auction: 'Auction',
      stable: 'Stable',
      ore: 'Ore',
      herbs: 'Herbs',
      // Fishing pools and where fish are caught: the secondary skill, as the game names it.
      fishing: 'Fishing',
      // The footlockers a rogue opens: the skill, as the game names it. Under the name of one with the skill it asks after it: "Lockpicking 110".
      lockpicking: 'Lockpicking',
      // The names of towns, regions and areas written over the map.
      zones: 'Place names',
      // The shading of hills and valleys.
      relief: 'Relief',
      // Each zone tinted by its levels against the character's, in the game's colours of difficulty (red, orange, yellow, green, grey).
      levels: 'Zone levels',
      // The parts of each zone the character shown has not explored yet, shaded blue on the map as the game's addons shade them.
      unexplored: 'Unexplored areas',
      caves: 'Caves',
      // The doors of the dungeons on the world map.
      dungeons: 'Dungeons',
      // Where one goes from a zone into another, on foot, by a lift or by a portal. A row of the menu, short.
      exits: 'Zone exits',
      routes: 'Flight routes',
      // The ships and zeppelins between two docks, and their docks.
      vessels: 'Ships and zeppelins',
      // The books of WoW: Forever that players bring to a librarian, one of each. A row of the menu, short.
      books: 'Library books',
      // The skulls of the bosses on the map of a dungeon.
      bosses: 'Bosses in a dungeon',
      // The other members of the character's group.
      companions: 'Companions',
    },
  },

  // The two continents and Zephras Isle: buttons at the top of the map, and what the map is called where no zone is.
  // The game's own names: write them as the game writes them in this language.
  continents: {
    easternKingdoms: 'Eastern Kingdoms',
    kalimdor: 'Kalimdor',
    // Zephras Isle, the island of Forever with a map of its own, shortened on its button. A name of Forever the game
    // does not translate: the same in every language.
    zephras: 'Zephras',
  },

  // The buttons in the corners of the map (Map.svelte).
  corner: {
    // A button at the top of the map, after the continents (M34-F6): it opens the list of the battlegrounds, to look at one's map. The game's word for player against player. Short.
    pvp: 'PvP',
    // Its tooltip.
    pvpTip: 'The maps of the battlegrounds',
    // The title on top of that list, and its name read aloud: the game's word for battlegrounds.
    battlegrounds: 'Battlegrounds',
    // A button, top of the map, after a dungeon was opened from outside it. {place}: the zone, continent or dungeon the map showed before.
    back: 'Back to {place}',
    // The switch between the flat map and the 3D view, read aloud only.
    view3d: '3D view',
    // Its tooltip: 3 is the key that does it too.
    view3dTip: '2D or 3D view (3)',
    // The compass in the 3D view, read aloud only.
    turn: 'Turn with your character',
    // Tooltips on the compass: N is the key that does it too.
    turnTip: 'Turn with your character (N)',
    northUpTip: 'North up (N)',
    // Inside a dungeon: a small tag before the buttons 1, 2, 3 that show the rooms up to that level. Short.
    levels: 'Levels',
    // The row of those buttons, read aloud only.
    levelsShown: 'Levels shown',
    // Tooltips on those buttons: the last shows every room; {level} is the number on the button.
    everyRoom: 'Every room',
    roomsUpTo: 'Rooms up to level {level}',
    // The last one in a raid walked in the open air over its caves (Hyjal Summit): it shows the ground, the ones before it the caves.
    overCaves: 'The ground, without the caves under it',
    // Inside a dungeon in parts kilometres apart (the wings of Scarlet Monastery, Caverns of Time): a small tag before the buttons 1, 2, 3 that put each part in view. Short. Also the row of those buttons, read aloud.
    parts: 'Parts',
    // Tooltip on such a button, for a part with no name of its own; {part} is the number on the button.
    partTip: 'Part {part}',
    // Inside a dungeon or a raid: a button beside its name that shows the usual way through it, the bosses numbered in order. Short.
    route: 'Route',
    // Its tooltip; the second for the dungeons World of Warcraft: Forever added, whose routes come from guides and videos.
    routeTip: 'The usual way through, the bosses in order',
    routeRoughTip: 'The usual way through, the bosses in order: approximate, from guides',
    // Buttons with a plus and a minus, read aloud only; then their tooltips, with the keys that do it too.
    zoomIn: 'Zoom in',
    zoomInTip: 'Zoom in (+)',
    zoomOut: 'Zoom out',
    zoomOutTip: 'Zoom out (-)',
    // A button, bottom of the map: the map follows the character again. Short.
    follow: 'Follow',
    // Its tooltip: F is the key that does it too.
    followTip: 'Follow your character (F)',
    // Inside a dungeon, the 2D/3D switch pressed while "3D Dungeon (Experimental)" (settings.graphics.dungeons) is off: a small window, its title, its text, the button that opens Settings on Graphics, the one that closes it.
    dungeonsOff: '3D dungeons are off',
    dungeonsOffText: 'Dungeons in 3D are experimental. Turn on "3D Dungeon (Experimental)" in Settings to see this one in 3D.',
    dungeonsOpen: 'Open Settings',
    dungeonsLater: 'Not now',
  },

  // A note over the map when the character is somewhere the map has no picture of.
  offMap: 'This place is not on the map.',
  // On the map in 3D, when the view stays under 30 frames a second while it moves; two buttons beside it. {fps}: a whole number.
  slowView: 'The 3D view is slow here ({fps} frames a second).',
  // Those buttons. {quality}: a step of Settings > Graphics > Quality, as settings.graphics.low, medium, high or custom write it.
  lowerTo: 'Lower to {quality}',
  keepQuality: 'Keep {quality}',
  // On the map when the graphics card took the 3D view away, the app having set Quality to Low (settings.graphics.low); a button beside it opens Settings.
  lostView: 'The graphics card ran out of memory: graphics set to Low.',
  lostSettings: 'Settings',
  // Frames a second of the 3D view, shown only in trials.
  fps: '{fps} fps',
  // Why Send to game did nothing: the point clicked is in no zone.
  nothingToSend: 'There is nothing to send.',

  // Tooltips on the pins of the map, and the line under a pin's name on its label (Map.svelte).
  pins: {
    // In the tooltip of a quest pin, under each quest: the XP it gives the character, before its money. {xp}: a number.
    rewardXp: '{xp} XP',
    // After a quest's XP in a pin's tooltip, in purple: the level from which the quest gives less XP (the next or the one after). {level}: a number.
    lessXpFrom: 'less from level {level}',
    // The same where the quest gives less XP already: the XP before it is already the lesser one.
    lessXp: 'reduced',
    // On the door of a dungeon, and on the entrance inside its map.
    entrance: 'Entrance',
    // On the label of a door of a dungeon that has several, in place of Entrance: which door it is. The dungeon's name is the
    // title above. front, back: Uldaman's two. purple, orange: Maraudon's two sides, as players call them. north, west, east:
    // the doors of the wings of Dire Maul; westSide, eastSide: a second door of its west and of its east wing, beside the
    // first; eastBack: the back door of its east wing, far from the others. Gnomeregan and Stratholme have front and back too.
    // graveyard, library, armory, cathedral: the doors of the four wings of Scarlet Monastery, each by its wing's name (as game-names.ts).
    doors: {
      front: 'Front entrance',
      back: 'Back entrance',
      purple: 'Purple entrance',
      orange: 'Orange entrance',
      north: 'North entrance',
      west: 'West entrance',
      westSide: 'West side entrance',
      east: 'East entrance',
      eastSide: 'East side entrance',
      eastBack: 'East back entrance',
      graveyard: 'Graveyard',
      library: 'Library',
      armory: 'Armory',
      cathedral: 'Cathedral',
      // The two entrances of The Barrow Deeps, by the zone each is in, named as the game names the zone.
      winterspring: 'Winterspring entrance',
      mountHyjal: 'Mount Hyjal entrance',
    },
    // Under the name of a library book, and a second line when the character has it already.
    book: 'Library book',
    bookHeld: 'Already in your bags or bank',
    // On a dock, where a ship or a zeppelin goes from there. {place}: the game's name of each place, with commas.
    shipTo: 'Ship to {place}',
    zeppelinTo: 'Zeppelin to {place}',
    // Under it, when the ship or zeppelin is at that dock next, counting down. {arrives}, {leaves}: a time in minutes and seconds, "2:12", with ~ before it while it is an estimate.
    callArrives: 'Arrives in {arrives}, leaves in {leaves}',
    // The same while it is at the dock already.
    callDocked: 'At the dock, leaves in {leaves}',
    // On the entrance inside the map of a dungeon of several wings. {name}: the wing.
    entranceOf: 'Entrance: {name}',
    // The name of a boss under its skull, on the map of a dungeon, when it is not there in every run. {name}: the boss.
    rareBoss: '{name} (rare)',
    // A flag of a battleground on its map (M34-F4), shown under the pointer.
    flagAlliance: 'Alliance flag',
    flagHorde: 'Horde flag',
    flag: 'Flag',
    graveyard: 'Graveyard',
    corpse: 'Your corpse',
    // Under a flight master's name, when the character has not discovered its flight path yet (as the game says it, ERR_NEWTAXIPATH).
    notLearned: 'Flight path not discovered yet',
    // On the hearthstone drawn beside the inn it is bound at. {inn}: the innkeeper's name.
    // Over a place where players reported catching fish, then each fish with how many catches (GatherLite's data, from Wowhead).
    catches: 'Catches reported here',
    // Under the name of a fishing pool (a school, floating wreckage): it is not always there.
    poolMay: 'May appear here',
    // Under the name of a vein of ore or of a fishing pool, before the names of the others that may be in the same place in its stead, one a line below.
    veinMay: 'Or in its place:',
    hearth: 'Hearthstone: {inn}',
    // On one of My pins that the game's arrow is following. {name}: the name the player gave it.
    followed: '{name}, followed in the game',
    // The second line of the tooltip of a flag or a stop, dim, under its name: what the label a click opens can do with it. Short.
    // On one of My pins.
    howSaved: 'Click to rename or remove',
    // On a stop of the route, and on a temporary pin set in the game.
    howRemove: 'Click to remove',
    // On a point sent to the game and followed there, not one of My pins.
    howFollowed: 'Click to save or stop following',
    // On the end of the journey Shortest Path shows in the game. {name}: the place it goes to.
    journey: '{name}, the journey in the game',
    // Under the name on the label of a quest pin, by the kind of pin.
    quest: {
      available: 'Quest to take',
      turnin: 'Quest to hand in',
      objective: 'Quest objective',
    },
    // Under the name on the label of a quest objective, by what it asks for.
    objective: {
      slay: 'Objective: slay',
      loot: 'Objective: loot',
      object: 'Objective: use',
      talk: 'Objective: talk',
      event: 'Objective: go there',
    },
  },

  // Where a point is, as the game's own map gives coordinates: on a label, in the search, in the readout.
  place: {
    // {x} and {y}: the coordinates on the zone's map, from 0 to 100, as 42.3.
    coords: '{x}, {y}',
    // The same after the name of the zone.
    inZone: '{zone} {x}, {y}',
  },

  // How far a point is from the character and which way, on its label and on the band of the next stop.
  // {far}: a distance with its unit (units), as 1,335 yd.
  way: {
    north: '{far} north',
    northEast: '{far} north-east',
    east: '{far} east',
    southEast: '{far} south-east',
    south: '{far} south',
    southWest: '{far} south-west',
    west: '{far} west',
    northWest: '{far} north-west',
    // How long a run it is. {time}: minutes and seconds, as 3:11.
    onFoot: '{time} on foot',
    // The same on a mount: the time is at the mount's speed.
    mounted: '{time} mounted',
  },

  // The label that opens on a point of the map (PointLabel.svelte).
  label: {
    // The name of a saved pin, written over to rename it, read aloud only.
    pinName: 'Name of the pin',
    // A line of the label. {far}: one of map.way, as 260 yd north-east; {time}: map.way.onFoot.
    far: '{far}, {time}',
    // A link under the distance (M28-F3), also on the page of an item: opens the page of the quest, the NPC, the object or the
    // item on Wowhead, in the Web panel or the browser. Wowhead is the site's name, never translated.
    wowhead: 'Open on Wowhead',
    // Buttons on the door of a dungeon or raid, opening its map. Short.
    dungeonMap: 'Dungeon Map',
    raidMap: 'Raid Map',
    // The first button: the game's arrow points to this point. It says Sending, then Sent; on the point the arrow already follows, Stop following. Short.
    send: 'Send to game',
    sending: 'Sending',
    sent: 'Sent',
    stopFollowing: 'Stop following',
    // The second button: Remove stop when the point is already a stop, which it takes out of the route. Short.
    addToRoute: 'Add to route',
    removeStop: 'Remove stop',
    // The third button: Save keeps the point among My pins, Remove takes a saved one away. Both on a temporary pin set in the game. Short.
    save: 'Save',
    remove: 'Remove',
    // Under the buttons, when the game said nothing of the point sent.
    noAnswer: 'No answer from the game yet. It takes the pin once you are out of combat.',
  },

  // The band of the next stop of the route, at the top of the side panel, and the list of its stops (NextStop.svelte).
  nextStop: {
    // With no route: one line.
    none: 'No route. Click the map to add a stop.',
    // The heading of the band.
    title: 'Next stop',
    // At the right of the heading. {n}: the number of the stop, {of}: how many there are.
    count: '{n} of {of}',
    complete: 'Route complete',
    // Under the name of a stop on the other continent, or inside or outside a dungeon when the character is not.
    elsewhere: 'Not on the ground you are on',
    // At the right of the band, big, when the character is at the stop. Very short.
    here: 'Here',
    // Under a number of minutes, which shows above it in large type. Short.
    minutes: 'min on foot',
    // The same on a mount. Short.
    minutesMounted: 'min mounted',
    // Three buttons side by side. Short.
    skip: 'Skip',
    edit: 'Edit route',
    clear: 'Clear',
    // Before the button Send route to game, on the same line.
    unsent: 'Not in game yet',
    send: 'Send route to game',
    onItsWay: 'On its way to the game.',
    // On the buttons of a stop in the list, read aloud only. {name}: the stop.
    moveUp: 'Move {name} up',
    moveDown: 'Move {name} down',
    remove: 'Remove {name}',
  },

  // The search field of the top row and the results under it (Search.svelte).
  search: {
    // In the empty field.
    placeholder: 'Search NPCs, items, quests, zones',
    // The field, read aloud only.
    field: 'Search',
    // The list of results, read aloud only.
    results: 'Results',
    none: 'Nothing by that name.',
    // Beside the name of a result, small: what it is. {zone}: where it is.
    zone: 'Zone',
    myPin: 'My pin',
    myPinIn: 'My pin, {zone}',
    dungeon: 'Dungeon',
    dungeonIn: 'Dungeon, {zone}',
    raid: 'Raid',
    raidIn: 'Raid, {zone}',
    // {what}: what the player's QuestieDB says it is, as Innkeeper or Quest, level 12.
    foundIn: '{what}, {zone}',
  },
  // The ring of the hour under the zone's name in the 3D view (Map.svelte): the hour inside it, the sun on it.
  daylight: {
    // The ring, read aloud only.
    ring: 'The hour of the light',
    // Its tooltip: dragging the sun round the ring changes the hour of the light; a click follows the game's hour again.
    ringTip: "Drag to move the sun. Click to go back to the game's hour.",
  },
  // The marks of other addons on the map (M35-F10): under a mark that stands for several lying close, in its tooltip. {count}: a number, 2 or more.
  marks: {
    many: '{count} here. Click to come closer.',
  },
}
