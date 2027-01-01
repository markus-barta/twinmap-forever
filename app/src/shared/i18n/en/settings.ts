// The English of settings: see en/index.ts for how a key is written and noted.
export default {
  // Settings (Settings.svelte), a window over the map: its title, at the top of the column of its categories.
  title: 'Settings',
  // The categories of Settings, in a column on the left of its window, each with its icon: short, they stand beside it.
  // Phone and tablet and Shortcuts take the titles of their groups (phone.title, keys.title).
  categories: {
    // The column of the categories, read aloud only.
    label: 'Categories',
    // The language and the window.
    general: 'General',
    // How the app looks: the layout of the map today; themes and icons later.
    appearance: 'Appearance',
    // How much drawing costs: the switches of the 3D view, and the graphics card.
    graphics: 'Graphics',
    // The game folder and what Twinmap found of the game and its addons.
    game: 'Game and addons',
    // Updates and Help improve Twinmap.
    privacy: 'Privacy',
    // The version, What's new, Feedback, the first steps and the licences.
    about: 'About Twinmap',
  },

  // The group that shows the game folder and lets the player pick it.
  gameFolder: {
    title: 'Game folder',
    // In place of the folder, when none was found.
    notFound: 'Not found',
    // Buttons beside the folder: short.
    change: 'Change folder',
    choose: 'Choose the game folder',
  },

  // A dropdown in General, only in a language whose game counts in yards (English, Chinese): its label, its choices.
  distances: {
    label: 'Distances',
    yards: 'Yards',
    metres: 'Metres',
  },

  // In Appearance: which side of the panel the map stands on.
  layout: {
    // A dropdown, short: its label, its two choices, and the line under it (M is the key).
    label: 'Map',
    left: 'On the left',
    right: 'On the right',
    hint: 'M puts it on the other side at any time.',
    // In place of hint, the dropdown greyed, when no tab at the top has the map and Now side by side and nothing else.
    // {edit}: the name of Edit layout (app.layout.editKey).
    custom: 'Your layout places the map: move it with {edit}.',
  },

  // In Appearance (M29): two tabs at its top, words on a line. Map: the choices of the map below (the same word as the
  // tab Map of the top row). Themes: the looks of the whole app, read aloud for the list of them too.
  appearanceTabs: {
    map: 'Map',
    themes: 'Themes',
  },

  // In the tab Themes: a card for each theme, a picture of the app, its name (a name, the same in every language), and
  // under it one line of what it looks like (two lines at most, about 65 letters). The serif of the mark: the letters
  // with small feet of the TWINMAP of the logo.
  themes: {
    lines: {
      dusk: 'Night blue, the gold of the stars, a band of sky over the top.',
      twinmap: 'Bronze, stone and the serif of the mark. As it has always been.',
      slate: 'Flat and dark, thin edges, one accent colour.',
    },
    // The last card of the list, dashed: more themes are to come with the app's next versions. Two short lines.
    soon: 'More themes with the next versions',
  },

  // In the tab Themes, under the cards (M29-F6): the accent over any theme. A subtitle; three words in pills (the
  // theme's own accent, the colour of the side of the character shown, the colour of its class); round swatches and a
  // picker of any colour, read aloud as Another colour; and the line under them.
  accent: {
    label: 'Accent colour',
    theme: 'The theme\'s',
    faction: 'My faction',
    class: 'My class',
    own: 'Another colour',
    hint: 'Titles, the section on show and what is on. The colours of quests, objectives and services stay as they are.',
  },

  // Under the accent: a dropdown of how tall rows, titles of blocks and items of menus are, and the line under it.
  density: {
    label: 'Density',
    normal: 'Normal',
    compact: 'Compact',
    hint: 'Compact fits more rows in a panel: lower rows and titles, less air.',
  },

  // In Appearance, under the map's side: a dropdown, the 2D map drawn from the game's minimap pictures or as the game's
  // own world map, with the line under it. Minimap and World map as the game names them.
  mapLook: {
    label: '2D map',
    tiles: 'Minimap',
    parchment: 'World map',
    hint: "World map draws it as the game's own map, every zone as explored, without Twinmap's place names. The 3D view keeps the minimap.",
  },

  // In Appearance, under the 2D map: a dropdown, how long after the player moves the map away by hand it goes back to the
  // character and follows it again. Follow is the button of map.corner.follow, the same word. after10 to after60: seconds; after0: never.
  again: {
    label: 'Back to your character',
    after10: 'After 10 seconds',
    after30: 'After 30 seconds',
    after60: 'After 1 minute',
    after0: 'Never',
    hint: 'With Follow on, when you move the map away and then leave it alone. With Follow off the map stays where you put it.',
  },

  // In Appearance, under Back to your character: a dropdown, how much the ways on foot (the lines on the map, and the
  // distances of Nearby, the search and the labels) keep to the roads. Not Twinmap's own Route. hint names the choice prefer, the same words.
  roads: {
    label: 'Paths on foot',
    balanced: 'Balanced',
    prefer: 'Prefer roads',
    hint: 'Prefer roads keeps to the roads more, even where the way is a little longer. The distances on foot follow it too.',
  },

  // In Appearance, under the 2D map: the character's arrow on the 2D map and on the 3D view (the Arrow of map.layers.names).
  arrow: {
    // Its subtitle, short.
    title: 'Arrow',
    // Two rows under it: a colour box, and a dropdown of sizes in percent.
    colour: 'Colour',
    size: 'Size',
    // A button beside the colour box, once another colour is chosen: back to the gold. Short.
    default: 'Default',
  },

  // In Appearance, under the arrow: what stands for the player on the 3D view when it is near. Up close: near the camera.
  you: {
    // The label of a dropdown: the player, as they are shown there. Short.
    label: 'You, in the 3D view',
    // Its three choices, short: the arrow alone; the character standing on the arrow; the character alone. Arrow and character as elsewhere in the app.
    arrow: 'Arrow',
    both: 'Arrow and character',
    character: 'Character',
    // Small, under it.
    hint: 'Up close your character stands there, in what it wears. From farther away, and while it is being made, you see the arrow.',
  },

  // In Appearance, under the arrow: the face and hair of the player's character, which the 3D view draws. The game tells
  // addons neither: Blizzard does, asked through our server, and only after the question of ask.
  face: {
    // Its subtitle, short.
    title: "Your character's face",
    // The button while Blizzard has not been asked; asking is on it while the answer is waited for.
    get: 'Get it from Blizzard',
    asking: 'Asking Blizzard',
    // Once it came: a line of text, {ago} is app-wide words as "2 days ago" (items.ago), and two buttons beside it. Short.
    got: 'From Blizzard, {ago}',
    again: 'Ask again',
    remove: 'Remove',
    // Small, under the button. {name} is the character's name and surname. The starting face is the first one the game offers when a character is made.
    start: 'In 3D, {name} has a starting face of its race. Blizzard knows its real face and hair. Twinmap asks for them only if you press the button and say yes.',
    // Small, under the two buttons. {date} is a day and a month, "January 24".
    kept: 'After a visit to the barber, log out of the game, then ask again. Blizzard lets Twinmap keep the face for 30 days: on {date} it is deleted, and you can ask again.',
    // In place of the button: the region of the character is not known yet, or is one Blizzard is not asked about. EU and US are never translated.
    region: 'Twinmap does not know the region of this character yet. Log in with it once while Twinmap is open.',
    elsewhere: 'This works only for characters of the EU and US regions.',
    // Why there is no answer, in red under the button. Privacy: the section of that name in the settings of a Battle.net account.
    fails: {
      notFound: 'Blizzard has no character with this name, or it is hidden. If it is new, log out of the game once. If it is hidden, allow the sharing of your game data in the Privacy section of your Battle.net account. Then try again.',
      tooMany: 'Too many requests. Try again in an hour.',
      off: 'This is switched off at the moment. Try again another day.',
      busy: 'Too many players are asking right now. Try again later.',
      noAnswer: 'No answer. Check your internet connection and try again.',
    },
    // The question before anything is sent: a window of about 480 px. {region} is EU or US; {again} and {remove} are the two
    // buttons above; full is a link right after later; yes and no the two buttons, the same size.
    ask: {
      title: 'Ask Blizzard for the face of {name}?',
      sends: 'Twinmap sends the name, the surname and the region ({region}) of this character to our server. The server asks Blizzard for its race, its sex, its face and its hair, and keeps no copy of the name or of the answer.',
      gets: 'You get the character as it was when you last logged out of the game. The answer stays on this computer, for 30 days at most. A character hidden in the Privacy section of your Battle.net account is not found.',
      later: 'Twinmap asks again only when you press "{again}". "{remove}" in Settings deletes the answer. Twinmap is not affiliated with or endorsed by Blizzard.',
      full: 'All the details',
      yes: 'Yes, ask Blizzard',
      no: 'No thanks',
    },
  },

  // In Appearance, under the arrow: a dropdown of the icons of the quest pins on the map. Its other two choices are the
  // names Twinmap and Questie, never translated.
  icons: {
    label: 'Map icons',
    // The choice of the game's own icons.
    game: 'Game',
    // Under the dropdown.
    hint: "For quests to take, quests to hand in and objectives. Where the chosen icons have none, Twinmap's is shown.",
  },

  // Under the map icons: a dropdown of percentages, how large the icons of the map are.
  iconSize: {
    label: 'Icon size',
    // Under the dropdown.
    hint: 'For quests, objectives, NPCs, ore, herbs and the other icons of the map. Bosses and My pins stay as they are.',
  },

  // Under the map icons: a dropdown, the objectives of quests drawn as icons or as areas, as the game's map draws them.
  objectives: {
    label: 'Objectives',
    icons: 'Icons',
    areas: 'Areas',
    game: "The game's areas",
    // Under the dropdown. Questie is a name, never translated.
    hint: "Areas, as on the game's map, are drawn round the places where Questie puts each objective. The game's areas are the ones its own map draws.",
    tips: 'Show progress on hover',
    list: 'Show objectives in the quest list',
    listHint: 'The - and + beside a quest hide and show its objectives in the list.',
  },

  // In Graphics: what the 3D view draws, each a switch, and the hardware acceleration (window.gpu) under its own subtitle.
  graphics: {
    // At the top of Graphics: a dropdown that sets every switch of the 3D view at once (not the dungeons), its steps, and the hint under it.
    quality: 'Quality',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    // Shown in that dropdown, never chosen, when the switches are set as none of the three steps has them.
    custom: 'Custom',
    qualityHint: 'Sets everything below at once. Change one of them and it becomes Custom.',
    // A subtitle over the switches of what the 3D view draws.
    view3d: '3D view',
    // Under that subtitle, only when files of the game are damaged on the player's disk, up to three lines. {count}: how many files.
    // "Play" and "Scan and Repair" are the button and the menu entry of the Battle.net app, as it writes them in each language.
    damaged: 'Some files of the game are damaged on this PC ({count}), so a few buildings and objects are missing here. To repair them: Battle.net, the gear beside Play, Scan and Repair.',
    // A switch: the towns, houses, towers and bridges of the game in the 3D view.
    buildings: 'Buildings',
    // Under the switches of the 3D view.
    cost: 'Each one costs memory and graphics card time. Kept by this window: a phone or tablet keeps its own.',
    // A switch: the trees of the game in the 3D view. Beside it a dropdown of how many (few, some, many).
    trees: 'Trees',
    // The name of that dropdown, read aloud only.
    density: 'How many trees',
    few: 'Few',
    some: 'Some',
    many: 'Many',
    // Under the trees.
    treesHint: 'Thick woods are thinned and no leaves are drawn round the character, so the ground and the roads show.',
    // A switch: the other things the game places in the world, as listed under it.
    objects: 'Objects',
    objectsHint: 'Fences, carts, lamps, tents, braziers.',
    // A switch: the people and creatures who give quests or offer a service, drawn in the 3D view as they look in the game, near the camera only.
    npcs: 'NPCs',
    npcsHint: 'People and creatures of quests and services, up close.',
    // A switch under NPCs, greyed out when that is off and the player's own character is not shown either: those people and creatures breathe and shift their weight, instead of standing frozen.
    npcsMove: 'Animated NPCs',
    npcsMoveHint: 'They move as in the game, and your character with them. While one is in view, the 3D view works a little more.',
    // A switch: near the camera the ground of the 3D view is drawn with the game's own ground textures, not the blurred picture of the map.
    ground: 'Ground texture up close',
    groundHint: "Up close the ground is drawn with the game's own textures, so it stays sharp.",
    // A switch: the light of the 3D view follows the hour of the game's day; under it the hint.
    daynight: 'Day and night',
    daynightHint: "The light follows the hour of the game's day, and windows light up at night. The ring under the zone's name moves the sun; a click goes back to the game's hour.",
    // A switch, off at first: dungeons and raids in the 3D view. The name is the owner's, "(Experimental)" and all: it stays while the feature is being built.
    dungeons: '3D Dungeon (Experimental)',
    dungeonsHint: 'Dungeons and raids in the 3D view, their rooms open from above. Still being built: it may be wrong or slow.',
    // Under the switches of the 3D view, in the app only: how much of the graphics card's memory Twinmap takes with the
    // switches on and the size of the view, worked out (graphics.svelte.ts). {amount}: settings.graphics.amount, drawn in gold.
    memory: 'Graphics card memory: {amount}',
    amount: 'about {mb} MB',
    // Beside a switch that costs memory: how much it adds. {mb}: a whole number.
    costMb: '+{mb} MB',
    // A subtitle over the switch window.gpu.
    card: 'Graphics card',
  },

  // In General: the app's window, switches and the text size; the hardware acceleration (gpu) is in Graphics.
  window: {
    onTop: 'Keep Twinmap on top of other windows',
    // Followed by a list of sizes: 80%, 90%, 100%...
    textSize: 'Text size',
    gpu: 'Use hardware acceleration',
    // Under the switch gpu.
    gpuHint: 'Turn it off if the map flickers or stays black. Without it the 3D view is slower.',
    // After the switch gpu is changed, followed on the same line by the button restartNow.
    restartNeeded: 'Takes effect when Twinmap restarts.',
    // A button: short.
    restartNow: 'Restart now',
  },

  // The group that shows the map to a phone or a tablet on the home network.
  phone: {
    title: 'Phone and tablet',
    share: 'Show the map to my other devices',
    // Read aloud only: a square code that a phone's camera reads, beside the address it holds.
    codeLabel: 'The address beside, as a code for the camera of a phone',
    // Beside the code, followed on the next line by the address (http://...).
    scan: 'Scan the code, or open',
    homeOnly: 'For devices on your home network only. Windows may ask once to allow it.',
  },

  // The group of the participation programme: its title is participate.title.
  participate: {
    share: 'Share anonymous data about the world of Forever',
    // Under the switch, followed on the same line by the link participate.full.
    what: "Off unless you turn it on. Twinmap sends what helps it find you better inside dungeons and fill in what the map lacks: the minimap inside dungeons, where bosses and rares die, the doors of dungeons, what trainers teach, the creatures, objects and quests that Questie does not know, and Twinmap's own errors. Never a name, a character, an account, the chat, or the rest of your screen. Turn it off and nothing more is sent.",
    // The Chinese servers (M30): a switch of its own, shown to who has a character there. Its heading is auction.share.title.
    shareAh: 'Scan the auction house and share its prices',
    shareAhWhat: "For the Chinese servers, whose prices Blizzard does not publish. Off unless you turn it on. The addon scans the auction house when you open it, for about a minute and at most every 15 minutes; Twinmap sends item numbers, lowest prices, quantities, the time and the house. Never a name: not yours, not your characters', not a seller's. Turn it off and the addon stops scanning.",
  },
  // In Privacy, over Help improve Twinmap (M11-F1): the look for a newer version of the app (update.ts). A checkbox, on to begin with.
  updates: {
    title: 'Updates',
    on: 'Look for new versions',
    // Under the checkbox.
    what: "On unless you turn it off. When it starts, and every few hours while it stays open, Twinmap asks GitHub whether there is a newer version of itself, and tells it nothing about you. Off: Twinmap no longer updates itself, and you download new versions from twinmap.app.",
  },

  // In Game and addons, under the game folder: each line a name on the left and, on the right, what was found or a button.
  found: {
    // Over the list: what was found in the game folder, the row above.
    inFolder: 'Found in it',
    addon: 'Twinmap Forever addon',
    // Small, after the name QuestieDB.
    questie: 'NPCs, services and quests',
    // On the right of an addon that is there.
    installed: 'Installed',
    // A button on the right of an addon that is missing: short.
    get: 'Get it on CurseForge',
    map: 'Map',
    // On the right of map, how the map stands.
    mapLooking: 'Looking',
    mapNoGame: 'Waiting for the game folder',
    // {percent} is a whole number from 0 to 100.
    mapBuilding: 'Being built, {percent}%',
    // {message} is the error, as the app got it, often in English.
    mapFailed: 'Not built: {message}',
    // {version} is the game's version, such as 1.15.7.
    mapReady: 'Ready, game {version}',
  },

  // In Game and addons, after what was found in the game folder: the other addons that have panels for Twinmap.
  addons: {
    // Over the list, a checkbox for each addon, and on the right the names of its panels.
    title: 'Addons with something for Twinmap',
    // Small, under the name of an addon. /twinmap api is a command typed in the game: as it is.
    error: 'Stopped with an error: /twinmap api in the game says which.',
    // Under the list. {edit} and {add}: the names of Edit layout and Add panel (app.layout); {feeds}: of the panel Feeds (app.feeds.title).
    hint: 'Their panels are in {edit} > {add}, their single lines of data in the panel {feeds}. What they send stays on your devices. An addon turned off here sends nothing.',
  },

  // In Game and addons, after what was found in the game folder: the place inside dungeons and raids from the flight masters (M2-F21).
  far: {
    title: 'In dungeons and raids',
    // A checkbox, on to begin with. "Flight masters" as the game names the NPCs (GS MINIMAP_TRACKING_FLIGHTMASTER).
    on: 'Exact position in dungeons and raids',
    // Under the checkbox. "The game's arrow": the one the game shows toward the quest the player tracks; "leave": the dungeon or raid.
    what: "Twinmap finds where you are from where the game points to the flight masters on your screen, or takes it from MapUtils or Dungeon Maps Navigation if you use them: a yard or two, and the floor you are on. While Twinmap looks for it, the game's arrow for the quest you track is hidden; it comes back when you leave. Off: the position comes from the minimap alone.",
  },

  // The group about the app: its title is "Twinmap" and the version.
  version: {
    // Under the version: the app looks for a new version when it starts and, while open, every two hours.
    updatesNextStart: 'Updates itself. A new version found while Twinmap is open is installed the next time you open it. The addon updates through CurseForge.',
    // Buttons side by side.
    report: 'Report a bug or an idea',
    firstRun: 'Go through the first steps again',
  },

  // The table of the keyboard shortcuts: each line a key on the left and what it does on the right.
  keys: {
    title: 'Shortcuts',
    // Beside the key L.
    layers: 'Filters',
    // Beside the key F.
    follow: 'Follow on and off',
    // Beside the key N.
    north: 'The map turns with your character, or north up',
    // Beside the key M.
    side: 'Map on the other side of the panel',
    // Beside the keys Ctrl, 1 and the number of the last tab.
    spaces: 'The sections at the top, from the left',
    // Beside the key F11.
    fullScreen: 'Full screen',
    // The name of a key: Control, as printed on the keyboards of the language (Strg in German). Short.
    ctrl: 'Ctrl',
    // Beside the keys Ctrl, +, -, 0.
    zoom: 'Text size, also Ctrl and the wheel outside the map',
    // Beside the key Esc.
    close: 'Closes a label, Filters, these settings',
    // The name of a key: the arrow keys. Short.
    arrows: 'Arrows',
    // Beside the keys Arrows, +, -.
    move: 'Move and zoom the map',
    // The name of a key: dragging with the right mouse button. Short.
    rightDrag: 'Right drag',
    // Beside rightDrag.
    turn: 'Turn the map',
    // The name of a key: the space bar. Short.
    space: 'Space',
    // Beside space.
    label: 'Label on the middle of the map',
  },

  // Small print at the bottom of Settings, beside the app's mark.
  about: {
    what: 'A live map of World of Warcraft: Forever for your second screen. Free software under the GNU General Public License, version 3. It comes with no warranty.',
    notAffiliated: 'Not affiliated with or endorsed by Blizzard Entertainment. World of Warcraft is a trademark of Blizzard Entertainment, Inc.',
    // Opens the list of the projects inside the app. {count} is how many.
    built: { other: 'Built with: the licences of the {count} projects inside' },
    // On the right of a project whose licence has no known name: it opens below.
    seeText: 'See the text',
  },

  // The Feedback window (Feedback.svelte), opened from Settings and the menu.
  feedback: {
    title: 'Feedback',
    intro: 'Found a bug, or have an idea? Tell us. Write here and press Send, or open an issue on GitHub, or write an email. You see every word before it leaves.',
    // Inside the empty box where the player writes.
    placeholder: 'What happened, or what you would like',
    // Read aloud only: the box where the player writes.
    message: 'Your message',
    // Inside the empty box of the email, and read aloud.
    email: 'Your email, if you want an answer',
    // A choice with a tick.
    withLog: 'Add the log',
    // Under the message, only while the link to the game is lost. The log is then ticked already: this says why, and how to take it off.
    lost: 'The link to the game is lost. The log says why, so it is added: untick it to leave it out. With your email we can help you.',
    // In its place once something of the app fell over, in this run or the one before (a crash). The log is then ticked already too.
    fell: 'Something in Twinmap stopped unexpectedly. The log may say why, so it is added: untick it to leave it out. With your email we can help you.',
    // The buttons, side by side: short. sending shows on send while the message goes.
    send: 'Send',
    sending: 'Sending',
    github: 'Open an issue on GitHub',
    letter: 'Write an email',
    // Under the buttons, once the message is delivered.
    sent: 'Sent. Thank you.',
    // Followed on the same line by the link privacy.
    delivers: 'Send delivers your message to the Twinmap developer: the text you wrote, the details shown here, your email if you add it, and the log if its box is ticked. Nothing is sent until you press Send.',
    // A link to the privacy page: short.
    privacy: 'Privacy',
    // {email} is the developer's address. The developer reads English and Italian only.
    noGithub: 'No GitHub account? Write to {email}, in English or in Italian.',
    // Above the details the app adds, shown as they are (they stay in English).
    details: 'What Twinmap adds to your message',
    // Under the details, when the window can copy (in the app).
    logCopy: "For a bug, the log helps: it is Twinmap's own record of what happened to it (started, game found, map, link). Add it to what you send, or copy it and paste it into an issue or an email.",
    // The same, where the window cannot copy (a phone).
    log: "For a bug, the log helps: it is Twinmap's own record of what happened to it (started, game found, map, link). Add it to what you send.",
    // Buttons at the bottom, side by side: short. copied replaces the one pressed.
    copyDetails: 'Copy details',
    copyLog: 'Copy log',
    copied: 'Copied',
    close: 'Close',
    // At the top of a new GitHub issue or email, above the room for the player's words.
    letterTop: 'What happened, or what you would like:',
    // Under the buttons, in red, when Send fails.
    fails: {
      empty: 'Write your message first.',
      // {most} is the most characters a message may have, written without separators (5000).
      tooLong: 'Your message is too long: {most} characters at most.',
      tooMany: 'Too many messages in a short time. Wait a minute and send again.',
      badEmail: 'The email address does not look right.',
      notDelivered: 'The message could not be delivered. Try again later, or use GitHub or email.',
      noAnswer: 'No answer from the server. Check your connection and send again.',
    },
  },
}
