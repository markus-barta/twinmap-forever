# Changelog

What changed in each version of Twinmap, newest first. The section of a version is also the text of its release on GitHub and of the addon's file on CurseForge.

## 1.17.0 - 2027-01-02

### New

- **The dungeon you are in.** Inside a dungeon or a raid, Now lists its bosses with their portraits, wing by wing. A boss you kill goes dark. Click one to see what it drops, with the chance where one is known, and the + puts an item on your Shopping list.
- **Dungeon log.** In the same place, Twinmap times your run and counts the bosses, your deaths and the gold you loot. For your past runs, up to 60 for each character, open Edit layout and choose Add panel > Dungeon log. A run goes on after a death or a /reload. It ends when you have been out for half an hour, reset the dungeon or enter another one. Nobody has tried the bosses and the log in the real game yet: if something looks wrong, tell us with Feedback.
- **Group panel.** In Add panel, Group lists your companions, in a party or in a raid: role, level, zone, how far they are, and who is dead, a ghost or offline. Click one to see it on the map. Health is not there, because the game hides it from addons in a fight. Nobody has tried it in the real game yet: if something looks wrong, tell us with Feedback.
- **Friends panel.** In Add panel, Friends lists who is playing Forever now, from the game and from Battle.net: character, level, zone, away or busy. The addon never sends their BattleTag or real name, and it reads the list only while you have the panel. Nobody has tried it in the real game yet: if something looks wrong, tell us with Feedback.
- **When the ship leaves.** Every dock on the map now says when its ship or zeppelin arrives and leaves, counting down. A ~ marks an estimate: take that ship once, and Twinmap puts its time right for a day. The way Twinmap plans for you waits for the ship as long as it really takes. Nobody has tried it in the real game yet: if something looks wrong, tell us with Feedback.
- **Two more languages.** Twinmap now speaks Português (Brasil) and 繁體中文, the app and the addon. Choose yours in Settings > General. If something reads wrong in your language, tell us with Feedback.
- **Footlockers to pick.** Filters > Resources > Lockpicking shows 597 places of footlockers and strongboxes, with the skill they ask where it is known. It is on for rogues and off for every other class.
- **Quest areas as the game draws them.** In Settings > Appearance > Objectives, choose The game's areas to see the blue areas of the game's own map. Thanks to jdrobertso.
- **Objectives in the quest list.** In the same place, Show objectives in the quest list puts them under each quest, and Show progress on hover adds their count when you rest the pointer on a quest. Both are off until you turn them on. Thanks to jdrobertso.
- **Your quest list, your way.** The button at the end of the title of Quests puts the lowest level first, and hides the quests to do, to hand in or to take, or the XP. It changes the list only: the map has its own Filters.
- **XP ready to hand in.** A yellow stripe on the experience bar shows how much XP your finished quests give, with the number above it. The same menu of Quests turns it off.
- **PathLab.** With this addon in the game, and without Shortest Path Forever, PathLab guides you to the point or the route you choose in Twinmap, and the map draws the way it found.

### Changed

- **Purple quests.** The ! and ? of a quest of a dungeon or a raid are now purple on the map. With Questie this covers the quests to take too.
- **Small panels.** Character, Bags, Bank, Talents and Next stop now get smaller, down to 70%, before they scroll. Character fits whole in a small square.
- **Shortest Path Forever 1.62.8.** Twinmap has the newer ways on foot of this addon. It finds some that were missing, such as the way into the Tower of Azora, and reads the files of the new version.
- **One more library book.** A Luddite's Guide to Caring for Your Demonic Pet, in the Swamp of Sorrows, goes away from the map once you hand it in, like the others.
- **A thicker strip on a Mac.** The line the addon draws is now two pixels thick on a Mac, because macOS can cover or blend the first one. On Windows and Linux it is still one.

### Fixed

- **Link lost on a Mac.** In a window, or full screen at a lower resolution, Twinmap could stay without a link, or lose it while you played until you opened it again. It now finds the strip there, and looks for it again when it loses it. Full screen on a MacBook with a notch has not been tried yet.
- **Link lost at some sizes.** When the game draws at a size smaller than its window, Twinmap could not read the strip. It now tries every width.
- **The way after a flight.** After you landed, the map could keep the way from before the flight. Twinmap now plans it again from where you are. Nobody has tried this in the real game yet.
- **A long list of characters.** With more characters than fit in the window, the last ones could not be reached. The list now scrolls.

## 1.16.0 - 2026-12-31

### New

- **Zone exits.** A sign on the map shows where you go from one zone into the next: 70 places, from passes, roads and tunnels to city gates, lifts and portals, in 2D and in 3D. Rest the pointer on one for the names of its zones, or click it for the way there. Filters > World > Zone exits turns them off.
- **Library books.** The 38 library books of WoW: Forever are on the map, each where it lies. A book in your bags or bank is dark, with a tick, and one you have handed in goes away. Click a book for the way there, or to add it to your route. Filters > World > Library books turns them off.
- **How rested your characters are.** The list of characters, at the start of the top row, now shows the experience of each one and how much of a level is rested by now, with the game closed too. A character shows it once you have played it with this version.
- **Icon size.** In Settings > Appearance, make the icons of the map smaller or larger, from 50% to 150%. Your computer and your phone each keep their own size. Bosses and My pins stay as they are.
- **Zygor in the Guide panel.** Twinmap now follows the guide you have open in Zygor, step by step, and numbers its steps on the map. Back, Next and the choice between your open guides work from Twinmap.
- **Workspaces from your addons.** An addon can now suggest a workspace with its panels and Twinmap's, all in place. In Edit layout, the + beside the workspaces lists them, and a click adds one. The workspaces you have are not touched.
- **More in the panels of other addons.** Where an addon uses it, you can select a row of a list, so that its buttons act on that row, and fold a group with a click. For addon authors: `docs/api.md` tells how.
- **Routes from other addons.** An addon can now fill your route in Twinmap and move it on as you go. It never replaces a route you made yourself. Nobody has tried it in the real game yet: if something looks wrong, tell us with Feedback.

### Changed

- **Long ways on foot take the roads.** They went straight across fields and rivers. To keep to the roads even more, choose Prefer roads in Settings > Appearance > Paths on foot. The distances on foot follow it too.
- **A smaller Guide panel.** Beside the map, with no guide open, it is now only as tall as its text. A click on its title folds it, and Twinmap remembers.
- **The log in Feedback.** When the link to the game is lost, or after Twinmap stopped unexpectedly, Feedback now has Add the log ticked and says why. Untick it to leave the log out.
- **What Help improve Twinmap sends.** With it on, Twinmap now also tells us when a part of it stopped unexpectedly, and with which error.

### Fixed

- **Panels stuck on "Waiting for".** The panels of other addons could stay empty for good when the addon had lost its saved data, or when the game's folder had been copied. Twinmap now repairs this by itself: after a copy, it takes about a minute the first time you open it.
- **Day and night in 3D.** Some zones were almost as bright at night as at noon, and Moonglade was red. Night is now as dark everywhere. The view also keeps the right hour when the link to the game is lost.
- **Vendor prices.** In the Auction House, many weapons and armour, most of them new in WoW: Forever, had a wrong vendor price, often 0. Twinmap now works it out as the game does.
- **A Guide panel that went away.** If your guide came only from an addon made for Twinmap, the Guide panel left your workspaces each time you opened the app.
- **Downloads for Mac and Linux.** After a new version, their buttons could answer Not Found for hours. They now always give you an app, which then updates itself.
- **Small things.** The Defense line of the Character panel showed a colour code, the rested part of the experience bar started too far to the left, and an icon of the map could stay empty until you opened Twinmap again.

## 1.15.0 - 2026-12-28

### New

- **NPCs in 3D.** Come near enough to see a whole town in the 3D view, and the NPCs of quests and services stand at their pins as in the game: dressed, armed and moving. They are twice their size, so that you can tell them from above, and the pin is over their head. Click the pin or the NPC. Those under a roof stay a pin. Those you turn off in Filters go away with their pin. In Settings > Graphics, NPCs shows or hides them, and Animated NPCs lets them move or stand still.
- **Your character in 3D.** From as near as the NPCs, your own character stands on the arrow, in what it wears now. It walks, runs, swims and rides the mount you are on, and druids change form. As a ghost you see through it. In Settings > Appearance, You, in the 3D view, chooses between the arrow, the character or both. From farther away, on a flight and on a few mounts and forms, you see the arrow. Mounts, forms and ghosts have not been tried in the real game yet: if something looks wrong, tell us with Feedback.
- **Your character's face.** The game does not tell addons your face and hair, but Blizzard does. In Settings > Appearance, press Get it from Blizzard: Twinmap says what is sent, and asks only if you say yes. The answer stays on your computer for 30 days at most. Until then your character has a starting face of its race. It works for the EU and US regions.
- **Ore and herbs in the new zones.** Riverglades, Zephras Isle, Shen'dralas and Mount Hyjal had few on the map, or none. They now show many more, with Demonsage and Hyjal Silphium, the two herbs of Mount Hyjal. You can make gathering loops there too.
- **Buttons of other addons.** The panels of other addons can now show which of their buttons is on, or join a few in one choice, such as 2D and 3D on the map. For addon authors: `docs/api.md` tells how.
- **What the bosses of two more raids drop.** Click a boss of Hyjal Summit or The Barrow Deeps, or Doom'rel in Blackrock Depths for The Seven, and the panel lists what it drops. The chances are not known yet.

### Changed

- **Each character has its own route and pins.** Route, Next stop and My pins were the same for all your characters, so a new one found those of another. Now each character keeps its own, and they come back when you play it again. What you have today goes to the first character you play after the update. Your Shopping list is still one for all.
- **The line of your guide follows the way on foot.** It went straight to the step, over mountains and through walls. Where there is no way on foot it still does. When your route already leads to the step, only the route is drawn.
- **A still 3D view works less.** With the view still, Twinmap no longer draws the pins again and again. The difference is large on integrated graphics cards. With NPCs or your character close to the camera it works more than that, unless you turn off Animated NPCs.
- **When a window covers the strip.** If the bar of an overlay covered part of the addon's strip, the arrow moved but Character, Bags and Professions stayed empty. The addon now sends shorter pieces that end before the bar.
- **Shortest Path Forever 1.61.** Twinmap reads the new files of this addon. With its beta installed, ways on foot in cities came out longer, or were not found.
- **Fishing.** Players who share data found 44 more fishing pools, 24 of them in Riverglades. Where a place may have more than one kind of pool, its label now names them all.
- **Trainers and bosses.** Ten more trainers have their pin, among them Strahad Farsan and Alanndarian Nightsong. The skulls of Skul, Hearthsinger Forresten and Lordaeron Captain are now where players kill them most.
- **Damaged game files.** If some files of your game are damaged, the 3D view leaves out what they are for. Settings > Graphics now says how many there are, and how to repair them from Battle.net.
- **What Help improve Twinmap sends.** With it on, ore and herbs you gather in a zone where QuestieDB does not have that kind are now sent too.
- **Your arrow in dungeons.** Twinmap now finds your place in the smallest huts of Zul'Farrak, where the arrow was missing for minutes, and is surer of it in The Barrow Deeps.
- **In the water.** In 3D, your arrow is now on the surface when you swim, no longer on the bed.

### Fixed

- **Link lost on a MacBook.** On a MacBook that shows its screen scaled, Twinmap could say Link lost all the time. It now looks for the strip at those sizes too. Nobody has tried it on a MacBook with the game yet: if the link is still lost, tell us with Feedback.
- **The 3D view no longer shakes.** Up close, a view that followed your character shook a little as you moved.
- **The arrow in Ironforge.** In 3D the arrow was black in the rooms under the ground.
- **An empty window.** If the page of the app stopped twice in a minute, the window stayed empty until you opened Twinmap again. It now comes back by itself.
- **The memory of the graphics card.** After a long look around in 3D, some objects inside buildings below the ground, such as those of Ironforge, stayed in the memory of the graphics card. Twinmap now lets them go.

## 1.14.0 - 2026-12-27

### New

- **What a boss drops.** Click a boss on the map of a dungeon or a raid, and a panel lists what it drops, its own items first, with the chance where one is known. In raids whose bosses are not on the map, such as Molten Core, click their names. The search finds what bosses drop too. The bosses of The Barrow Deeps and some of Hyjal Summit have no known loot yet.
- **Items you want from dungeons.** The + beside an item in that panel puts it on your Shopping list, in the new group From dungeons, with its boss and its dungeon. A click on the boss opens the dungeon there. What you already have moves to Ready.
- **Gathering loops.** In Filters > Resources, open the arrow beside Ore or Herbs: at the foot of the list, choose 5, 10 or 15 minutes and click Make the loop. Twinmap draws a loop through the kinds you ticked, in the zone in the middle of the map. You follow it as any route, in the game too, and it starts over until you press Clear. It passes where ore and herbs may be, not where they are now.
- **Items you never had.** Their popup said little more than the name. Now it has damage, armour, stats and the level they ask for, worked out from your own game files. With the game open, the addon asks for the game's own tooltip, which takes their place. Nobody has tried this last part in the real game yet: if something looks wrong, tell us with Feedback.
- **Turn off the line of your guide.** Filters > You now has Guide line. Untick it, and the blue line to the steps of your guide leaves the map. The numbered steps stay.

### Changed

- **Filters on the game's picture.** Sharpening filters, such as NVIDIA game filters and ReShade, can keep Twinmap from reading the addon's strip. When that happens the addon now adds a still gray line beside it, 2 pixels in all instead of 1, and tells you once. You can remove it in the game, in Options > AddOns > Twinmap Forever > Strip. Windows only, and tried only on simulated pictures so far: if the link is still lost, turn the filter off and tell us with Feedback.
- **Chinese auction houses.** A scan stopped before its end was thrown away. Now the prices it read count, and the Auction House shows when each of them was read.
- **Removing a pin.** Rest the pointer on a pin and it says that a click renames or removes it. The right button opens its label too.
- **Your workspaces are safer.** Deleting or resetting a workspace, or restoring the default ones, asks first in a window that says what is lost.
- **Your arrow in dungeons.** Twinmap finds your place more often in small rooms, where the dots of your party cover half of what the minimap shows, such as the huts of Scarlet Monastery and the buildings of Stratholme.
- **Fishing and trainers.** Players who share data found 20 more fishing pools, 18 of them in Riverglades. The panel of Valgar Highforge, a paladin trainer in Ironforge, is no longer empty.
- **When the link is lost.** Twinmap says so when the top left corner of the game window, where the addon's strip starts, is off your screens, and what to do. On Linux, the log you can send with Feedback now says what Twinmap sees of the game.

### Fixed

- **The map goes back to your character.** With a label, Filters or another menu open on the map, it never did. Now it goes back all the same, and they stay open.
- **Panels of other addons.** If another program held a file of the game just as Twinmap started, they stayed on "Waiting for" until you opened Twinmap again. They no longer do.

## 1.13.0 - 2026-12-24

### New

- **Auction prices for the Chinese servers.** Blizzard does not publish them, so players collect them. If you say yes to Share auction prices, the addon scans the auction house when you open it, for about a minute and at most every 15 minutes, and Twinmap sends item numbers, lowest prices, quantities, the time and the house, for everyone to see. Never a name. It is off until you say yes, and you see the prices either way. Nobody has tried it on a real Chinese server yet: if the prices do not show, tell us with Feedback.
- **The map goes back to your character.** With Follow on, when you move the map away and then leave it alone, it goes back to your character after 10 seconds. A line on the Follow button shows the wait. In Settings > Appearance, Back to your character makes it 30 seconds, 1 minute or never.
- **Remove stops and temporary pins on the map.** Click a stop of your route to open its label, then Remove stop. A temporary pin, set in the game with Alt and a click, can be removed from its label too.

### Changed

- **Trainers of the gathering professions.** The trainer panel was empty for 100 trainers of Herbalism, Mining, Skinning and Fishing. It now shows the ranks and recipes they teach, the skill they ask for and what they cost.
- **The Barrow Deeps.** The map shows its entrance in Mount Hyjal too, as well as the one in Winterspring. All nine of its bosses now have their skull: The Fallen Warden is now in the hall where players fight him, and Umbrinoth is in an approximate place for now.
- **Your route follows the roads.** The white line between the stops of a route went straight, through walls. It now follows the way on foot, wherever there is one.
- **Fishing.** Players who share data found 57 more places where wreckage and debris may float, 29 of them in Stranglethorn Vale, and more catches. What the map called Battered Chest is now what it always was: a Firefin Snapper School.
- **Your arrow in dungeons.** Some players' minimaps mark every creature around, and in a full room the arrow was lost for minutes. Twinmap now leaves those marks out and finds your place more often.
- **Quests and NPCs where players find them.** Saera Wirraway, in Stormwind City, is now where players find this NPC, 792 yards from the old place. Twinmap now knows both places of Karana and Thylaen, and marks the Gurubashi Arena for a quest that QuestieDB does not have.
- **What Help improve Twinmap sends.** With it on, each catch when fishing now also says which way your character faces and which pool is under your mouse, and the reports of Twinmap's own errors say whether you use Windows, macOS or Linux.

### Fixed

- **Ways under Stormwind and Orgrimmar.** Some ways on foot ended on the ground under the city, and were drawn through walls and buildings. They now stay on its streets.
- **The trainer panel.** Some spells showed as a number instead of a name, some were listed as ready to learn whatever your level, and weapon masters seemed to teach one class only. All three are corrected.

## 1.12.0 - 2026-12-23

### New

- **Routes of the two new raids.** In Hyjal Summit and The Barrow Deeps the Route button now draws the way through, with the bosses numbered on their skulls. They come from Forever Dungeon Routes. How to reach The Wild King, and the three bosses of the prison in The Barrow Deeps, is not known yet, so no line goes there. In every raid, the list of bosses in the corner follows the order of the route while it is on.
- **Choose which trainers to show.** In Filters, Trainers now opens a list: the nine classes, the twelve professions, weapon masters and riding, each with its own tick box. Only mine keeps the trainers of your character's class and professions, and those who teach everyone.

### Changed

- **Eight more boss skulls.** All thirteen bosses of Hyjal Summit, and eight of the nine of The Barrow Deeps, now have their skull on the map. Four of them are in approximate places for now: Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound and The Fallen Warden. In Stratholme, Magistrate Barthilas is now at the gate where most players kill him.
- **Ways on foot avoid enemy towns.** The way drawn on the map, and the journey Twinmap plans, now go round the towns of the other side, such as Goldshire or Razor Hill, wherever there is another way.
- **Your arrow in The Deadmines and Stratholme.** Twinmap finds your place more often on the dark water around the ship in The Deadmines, and in a house of Stratholme where it was always lost.
- **More trainers.** The trainer panel was empty for 32 profession trainers: it now shows what they teach and what it costs.
- **More catches on the Fishing layer.** 1,222 more catches from the players who share data: 16 new places, more catches at 100 places, and at 26 of them the fish shown first is now the one players catch most there.
- **NPCs where players find them.** Magus Olvek and Bart Tidewater are shown in both of their places, and Noruu, on Mount Hyjal, where players find them.

### Fixed

- **Journeys by lift.** Without Shortest Path Forever, Twinmap could not go up by the Great Lift, or by the lifts of Thunder Bluff and Freewind Post: from Bloodhoof Village to Thunder Bluff it sent you round by two ships, 28 minutes. It now takes the lift, 4 minutes.
- **No quests without QuestieDB.** When the QuestieDB addon is missing, the Quests section now says so, with a button to its page. Once you install it, your quests appear within seconds, with no restart.
- **Icons with the game in another language.** With the game not in English, many vendors and trainers had the plain icon. They now have the icon of what they sell or teach.
- **Two fingers in 3D.** Two fingers on the same point of a touch screen could throw the 3D view far away. It now stays where it is.
- **Bags over the minimap.** With Help improve Twinmap on, pictures of the minimap could be sent with your open bags over it. They no longer are.

## 1.11.0 - 2026-12-22

### New

- **Quest levels.** In Quests and Available here, each quest has its level before its name, in the colour the game gives it for your character: grey, green, yellow, orange or red.

### Changed

- **Your arrow in Hyjal Summit and Blackfathom Deeps.** Twinmap now finds your place in the caves of Hyjal Summit, which it could not before, and much more often in Blackfathom Deeps. It also follows you in small rooms such as towers and stairs, in the dark cove of the ship in The Deadmines and in the northern streets of Stratholme.
- **The map of Hyjal Summit.** The 2D map now shows the ground you walk on, instead of the caves under it. The caves are on level 1, where the map goes by itself when you enter one.
- **Nine more boss skulls.** Eight bosses of Hyjal Summit, and Crimson Hammersmith in Stratholme, have their skull on the map, where players kill them, and it is crossed out when you kill them. Four others moved to where they are killed: Var'Taka, Primeval Elemental and Zul'Alai in The Drowned City, and Ribbly Screwspigot in Blackrock Depths.
- **NPCs where players find them.** Twinmap now knows each place of eight NPCs that stand in more than one, and four quest givers are where players find them.
- **More trainers.** The trainer panel has one more trainer, for engineering in Booty Bay, and new lines for six others.
- **Uninstalling on Windows.** Removing Twinmap now also takes away the last update it downloaded and its caches. At the end it asks whether to delete your settings, characters and saved prices too: choose No to keep them.

### Fixed

- **Objectives with no pin.** Thirteen quests, among them Kodo Roundup, Triage and Breaking the Breaker, had no objective pin without Questie, or with Questie's own objectives turned off. Now they have it. The Experimental Method, on Mount Hyjal, shows all four of its workstations, not only the first.

## 1.10.0 - 2026-12-21

### New

- **Other addons on your second screen.** Addons can now send their own data to Twinmap: panels for your workspaces (Edit layout > Add panel), one-line feeds in the new Feeds panel, guides in the Guide panel, marks on the map with a layer of their own in Filters, buttons in their panels and notices in Attention. Nothing shows until you add it, and Settings > Game and addons turns any addon off. Addons that already publish a LibDataBroker feed, such as gold per hour or free bag slots, can be picked in Feeds as they are.
- **Choose where to install.** The Windows installer now asks for the folder, so Twinmap can go on another disk, and the map it builds from the game, near a gigabyte, goes with it. To move Twinmap, run the installer again and choose the new folder.

### Changed

- **Your arrow in more dungeons.** Twinmap finds your place more often in Stratholme, in the caves of Razorfen Kraul and in eleven other dungeons, among them The Temple of Atal'Hakkar, Lower Blackrock Spire, Blackmaw Hold, Scarlet Monastery and Shadowfang Keep. A place lost is found again sooner, also right after a door.
- **One icon for each vein.** Where the game may put one of several ores, the map showed them all on top of each other, so Arathi Highlands looked full of Truesilver. Each place now has one icon, the common ore of the zone, and its tooltip names the others that may stand there.
- **Your zoom is kept.** Coming out of a dungeon and opening Twinmap again, the map comes back as near as you had it, instead of showing the whole zone.
- **"Connected" in a fight.** The state at the top stays "Connected" during a fight, instead of changing at every pull.

### Fixed

- **Quest objectives with Questie's own turned off.** With "Blizzard Objectives" chosen in Questie, or its objectives unticked, the map showed none. It now places them from your quest log.
- **A black map in a dungeon.** Going into a dungeon from the 3D view could leave the map black. It now shows the whole dungeon, as from the 2D view.
- **The phone stuck on its first screen.** The page on a phone or tablet could stay on its opening screen. It now opens every time.
- **Add panel.** The last entries of Add panel could hide under the map and could not be clicked.

## 1.9.1 - 2026-12-19

### Changed

- **Five bosses of The Barrow Deeps.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner and Elder Tangleclaw have their skull on the map of the raid, where players kill them, and it is crossed out when you kill them.
- **Withermaw in Blackmaw Hold.** Its skull, and the route to it, are now at the east end of its cave, where players kill it. Thanks to Stalioot.
- **Less memory after 3D.** A minute after you go back to 2D, Twinmap gives back the memory the 3D view used: with everything on, about 900 MB of RAM and 400 MB of the graphics card. Within that minute 3D still comes back at once.
- **More catches on the Fishing layer.** 2,637 more catches from the players who share data: 65 new places, among them the first in Redridge Mountains, more catches at 132 places, and at 38 of them the fish shown first is now the one players catch most there.
- **More trainers.** The trainer panel has the spells and costs of eleven more trainers, and new lines for ten others. Two pet trainers no longer list the hunter's own Beast Training.
- **Objective pins and NPCs.** Two objective pins that stood at a bank and at a mailbox are gone, and one is added in the Eastern Plaguelands. The Winter Veil vendor of Thunder Bluff is where players find her, and three NPCs are back where Questie has them.

### Fixed

- **Twinmap stuck in Hyjal Summit.** Looking for your place in the raid could take so long that it began again without end, and Twinmap hardly answered. It is now several times quicker, and your arrow follows you from there.
- **Your arrow in dungeons and raids.** The place read from where the game points on your screen is sometimes 20 to 45 yards off: when the minimap is sure, the arrow now stays where the minimap shows you. A place lost is found again sooner, and a loading screen is no longer taken for a place.
- **The map after a game update.** When the game was updated with Twinmap open, the map could stay closed until you started Twinmap again. It now comes back.
- **3D with a damaged game file.** One damaged file of the game could leave the whole world without buildings, or without trees and objects. Now only what that file is for is missing, and Twinmap tries it again at every start.
- **A map that failed at every start.** If the PC went off while Twinmap was making the map, the map could fail at every start, and with Retry too. Twinmap now makes again the part that was cut short.
- **Editing a route.** A route that goes back to a place already done no longer stops the Next stop panel when you press Edit.
- **The link through sharpening.** Filters that sharpen the brightness of the game's picture, and not each colour by itself, no longer cut the link, unless they are very strong.

## 1.9.0 - 2026-12-12

### New

- **Objective pins where Questie has none.** For some quest objectives Questie knows no place, and the map showed nothing. Where the players who share data do such a step, the map, the Now column and the phone now show the objective dot, named after the quest, until the game tells the step done: 75 steps in about 50 quests, 30 of them on Mount Hyjal.
- **The doors of Hyjal Summit and The Barrow Deeps.** The two raids opened on 10 December have their door on the map, in Mount Hyjal and in Winterspring, and searching either takes you to it. Thanks to Stalioot.
- **A switch for updates.** Settings, Privacy has Look for new versions, on to begin with. Turned off, Twinmap never asks GitHub for a newer version and no longer updates itself: you download new versions from twinmap.app.

### Changed

- **Your place in Hyjal Summit.** Inside Hyjal Summit Twinmap now finds your place from the minimap, which it never managed before, and a look with no place known takes a few seconds at most instead of about a minute.
- **The link through game filters.** Filters that change the game's picture, such as NVIDIA game filters and ReShade, no longer cut the link with a colour tint or sharpening. When the strip is seen but still cannot be read, the line at the foot of the map says so, and what to turn off, instead of "No signal from the game". Thanks to Stalioot.
- **Uninstalling takes the map away.** Removing Twinmap from Windows also removes the map it built from the game, close to a gigabyte. Your settings and characters stay, for when you install it again, and an update leaves the map in place.
- **More catches on the Fishing layer.** 1,406 more catches from the players who share data: 21 new places, among them the first in Ironforge, more catches at 81 places, and at 24 of them the fish shown first is now the one players catch most there.
- **NPCs where players find them.** Two NPCs placed where players meet them, and two back where Questie has them.
- **More trainers.** The trainer panel has the spells and costs of four more trainers, and new lines for nine others.

### Fixed

- **One panel stopping the whole page.** An error inside one panel, as some players met on 9 and 10 December, could stop the whole page from updating. Now that panel alone says it stopped working, with Try again, and the rest of Twinmap keeps working.

## 1.8.0 - 2026-12-10

### New

- **The wings of Scarlet Monastery.** On the map each of its four wings has its own door, named Graveyard, Library, Armory and Cathedral, and searching a wing takes you to its door, as for Dire Maul.
- **What the PvP quartermasters sell.** The quartermasters in Stormwind and Orgrimmar list the Premier gear players saw them sell, and searching an item finds the quartermaster who sells it.

### Changed

- **Updates at the next start.** A new version found while Twinmap is open still comes down in the background, but is now installed the next time you open Twinmap instead of when you close it. Windows shutting down or restarting with Twinmap open can no longer leave it half installed.
- **More catches on the Fishing layer.** 990 more catches from the players who share data: 20 new places, 65 places with more catches or more kinds of fish, and the first catches in Riverglades, Zephras Isle and Mount Hyjal.
- **NPCs, doors and bosses where players find them.** From what the players who share data saw: three NPCs placed where they are met and two back where Questie has them, the doors of City of Dalaran, Alcaz Prison and The Shaper's Terrace where players walk in, six boss pins where players kill them, and a pin for two bosses that had none.
- **More trainers.** The trainer panel has the spells and costs of eight more trainers, and new lines for eleven others.

### Fixed

- **Ruins of Lordaeron.** Inside, the map shows the ruins instead of the Undercity the game keeps under them, and in 3D the arrow and the route stay on the ruins.
- **The map stopping with two Twinmaps.** When two Twinmaps prepared the same piece of the map at the same moment, the map could stop as failed until you tried again. It now goes on.
- **Two quartermasters drawn as buildings.** Two PvP quartermasters showed as an inn and an auction house: they are vendors again, with their panel.

## 1.7.2 - 2026-12-08

### Fixed

- **Your place in dungeons and raids.** When you track nothing as you go in, Twinmap now finds your place from where the game points on your screen, as it does when you track a quest. Until now it gave up for the rest of the session after a few seconds, and your arrow came from the minimap alone.

## 1.7.1 - 2026-12-08

### Fixed

- **White bands beside the continents.** On the 2D map with Unexplored areas on, the space past the ground, left and right of a continent, is dark again as before 1.7.0, instead of white.

## 1.7.0 - 2026-12-08

### New

- **Battleground maps.** In Alterac Valley, Warsong Gulch, Warsong Gulch (Winter), Arathi Basin and the new Darkspear Islands, the map shows the battleground, its ground and its buildings, in 2D and in 3D, instead of "no map". The game tells addons nothing of your place there, so Twinmap finds your arrow from the minimap, as in dungeons and raids. Bases, towers, graveyards, mines and flags show as they stand, with the game's own icons. Leaving brings the map back to the continent.
- **A PvP button.** At the top of the map, before the continents, PvP opens the list of the battlegrounds: pick one to look at its map from anywhere, then Back to where you were. Going into a battleground for real takes its place.

### Changed

- **Shortest Path is no longer recommended.** The first run and Settings no longer point to Shortest Path Forever: Twinmap plans the journey itself and walks on the grid it ships with. When Shortest Path is installed, Twinmap still uses its grid and shows its journey.

### Fixed

- **My pins with the game closed.** Now lists your pins in the order you saved them, instead of saying there are none; a click still takes the map to the pin.
- **The 2D map on a Mac.** No more thin light lines where the tiles of the map meet when the window is zoomed, at any zoom of the map.

## 1.6.0 - 2026-12-06

### New

- **Themes.** Settings > Appearance > Themes changes the look of the whole app: Twinmap as it has always been, Slate, flat and dark with one accent colour, or Dusk, night blue with the gold of the stars. Under them, the accent colour (the theme's, your faction's, your class's or any other) and Density, where Compact fits more rows in a panel. A phone or tablet on your home network shows the computer's choice.
- **Fishing on the map.** Filters > Resources > Fishing shows where fishing pools may appear, each with the fish it gives, and where players reported catching each fish, with how many kinds were caught there. The arrow beside Fishing lists the pools and the fish: untick All and tick one fish to see only where it is caught. It is on for a character that has learned Fishing. The places come from GatherLite by Wuild.
- **A live demo.** twinmap.app has a demo of Twinmap that runs in the browser, with nothing to install: the map in 2D and 3D, a character, its quests and a journey.

### Changed

- **Your place in dungeons and raids.** The game no longer tells addons the distance to a flight master inside instances. Twinmap now takes your place from MapUtils or Dungeon Maps Navigation when one of them is installed, and otherwise finds it itself from where the game points on your screen, a method adapted from MapUtils. In 3D the arrow stands on the floor you are on. While Twinmap looks for your place, the game's arrow for the quest you track is hidden; it comes back when you leave. Settings > Game and addons > Exact position in dungeons and raids turns it off, and the place then comes from the minimap alone.
- **NPCs, doors and bosses where players find them.** From what the players who share data saw: 28 NPCs that Questie has somewhere else or nowhere (among them the vendors of the PvP ranks in Orgrimmar and Stormwind, and Lady Jaina Proudmoore), the back doors of Stratholme and Gnomeregan, the side doors of Dire Maul, Maraudon's door where players walk in, and eleven boss pins where the bosses are killed.
- **More trainers.** The trainer panel has the spells and costs of thirty more trainers, and new lines for fourteen others.
- **What you catch.** With Help improve Twinmap on, what you catch when fishing is shared too, so that the Fishing layer grows with each version.

### Fixed

- **The guide of another character.** After you change character, the Guide panel no longer shows the guide of the character before when the new one has no guide addon turned on.
- **Buildings in 3D.** A building that did not load once, while Twinmap was making its map again, is asked for again instead of staying missing.
- **The 2D map on a Mac.** At half zoom, no more thin light lines where the tiles of the map meet.

## 1.5.0 - 2026-12-05

### New

- **Coming Soon: Themes**
- **Zephras Isle on the map.** The island of Forever is on the map, in 2D and in 3D, with a button of its own beside Kalimdor and Eastern Kingdoms. Its quests, trainers and vendors stand on it, the zeppelins from Dalaran and from Skywatcher Plateau are drawn up to its tower, and the journeys Twinmap plans take them and walk the island along its roads. In 3D, day and night follow the game's hour there too.
- **A Web panel.** Add panel > Web shows a page beside the map: an address on the web, or an HTML page or a PDF on your PC, such as your guild's notes or a cheat sheet of your own. Pages open in tabs over its bar, the star keeps a page in Pages, and your tabs come back the next time you open Twinmap. The page runs on its own, with nothing of Twinmap in it.
- **Open on Wowhead.** The label of a quest, an NPC, an object or an item on the map, and the page of an item at the Auction House, have a link to its page in the Forever section of Wowhead. It opens in a tab of the Web panel, which is added to the workspace if it has none. On a phone or a tablet it opens a new tab of the browser.
- **The Auction House helps you decide.** Where to buy: Blackwater beside your faction's house, and the other faction's on asking. Deals under the usual price, under the vendor price and under what disenchanting gives. What each recipe costs and leaves, and what your shopping list costs. In My items, the price to sell each item at. Buying a number of pieces from the cheapest lots. Saved and recent searches. Your own auctions, with an alert when one is undercut. Every chart reads under the pointer, zooms and goes back 30 days.
- **Unexplored areas.** What the character shown has not explored is shaded blue, on both looks of the map. Filters > World > Unexplored areas turns it off.

### Changed

- **Ore and herbs by profession.** A character with Mining sees ore, one with Herbalism sees herbs, and the others do not. Ticking Ore or Herbs in Filters is a choice for that character, and it wins over the profession. Ore or herbs you had turned off stay off for every character until you turn them on again for one.

### Fixed

- **Tooltips beside Waypoint UI.** With Help improve Twinmap on and Waypoint UI installed, the game's tooltips no longer close as soon as they open inside dungeons.

## 1.4.1 - 2026-12-02

### Changed

- **Your arrow in dungeons, in more places.** When Twinmap has no place for you inside a dungeon, it finds one in more cases: also where the minimap is less like its map, as long as nothing puts you elsewhere. From some rooms the game draws only that room on the minimap, and there the arrow was often missing: the courtyard of Shadowfang Keep, rooms of Scarlet Monastery, Blackrock Spire and Dire Maul. Twinmap now knows those rooms. In small dungeons it looks again up to twice a second instead of every two seconds.
- **Walks on foot in the cities.** Without Shortest Path Forever installed, paths on foot follow the grid of its version 1.51.5: in Stormwind and Orgrimmar they no longer take shortcuts the ground does not allow, climb cliffs or cut between floors, and the exits of caves are found.

### Fixed

- **Boss pins where the fights are.** Roogug in Razorfen Kraul, Ramstein the Gorger, Timmy the Cruel and Stonespine in Stratholme, Pusillin in Dire Maul and Magmatus in The Hall of Thanes stand where players kill them. Kormok has a pin in Scholomance.
- **Dungeons with MapUtils.** With Help improve Twinmap on and MapUtils installed, the two addons no longer take the tracked pin from each other: what you tracked before the dungeon is tracked again when you leave it.

## 1.4.0 - 2026-11-30

### Changed

- **The map follows the game while Twinmap is open.** When the server unlocks a raid or a dungeon for you, or the game moves to a new build, Twinmap makes its map again by itself, with no restart. A key the server sends during a session reaches the game's files when the game closes: close the game and open it again, Twinmap can stay open.
- **Flight routes start off.** The net of flight routes no longer covers the whole continent from the first run: Filters > World > Flight routes starts unticked, and if you have Twinmap already it is unticked once. Tick it again and it stays on. The flight masters and the flights of a journey are shown as before.
- **More minimap pictures from raids.** With Help improve Twinmap on, a run of a raid sends up to 300 pictures of the minimap instead of 100, so Twinmap learns to find you in the raids that open on 9 December. A run of a dungeon stays at 100.

### Fixed

- **Zone borders on the World map look.** On the 2D map drawn as World map, zones such as Redridge Mountains, Burning Steppes, Dun Morogh, Silithus, Un'Goro Crater and Azshara no longer show a rectangle of another tone over their neighbours. The map is painted again at the next start.

## 1.3.1 - 2026-11-30

### New

- **Seven more guide addons in the Guide panel.** Besides Polestar, the Guide panel now follows the guide you have open in RestedXP, Dugi Guides, Joana's Guides, Guidelime (with TUGs, Sage and its other packs), Azeroth Pilot Reloaded, WoW-Pro and Forever Pathfinder: every step as the addon numbers it, the one you are on, and where each goes on the map. The buttons each addon takes from outside work from Twinmap too (Back, Skip, Next, Done, the choice of the guide), and only those. With more than one installed, the one with a guide open is followed. For Guidelime, type `/lime debug true` once in the game to see the whole guide; without it Twinmap shows only where its arrow points.
- **Where your arrow points.** The place TomTom's arrow or the game's map pin points at shows on the map, with the line from your character, also without a guide.
- **The quest log in Now.** The Quests block lists your quests in groups as the game's log heads them (a zone, a class, a profession), the zone you are in first. Each quest shows its XP at your level, in purple when it is about to drop. Under it, Available here lists the quests to pick up in your zone, the nearest first, with their XP, distance and arrow.

### Changed

- **Objective labels with your progress.** Clicking an objective pin lists, under each quest, its objectives as the game words them, with their count, such as "0/8 Crystalized Scales".
- **More trainers.** The trainer panel knows 537 trainers, seven more than before (among them two warlock, two shaman and a rogue trainer), and more of what some priest and warrior trainers teach.
- **A simpler Strip page.** The addon's Strip options keep only the pause and the position. The settings of an old trial are gone, and a choice made with them goes back to the default at login.

### Fixed

- **Blackmaw Hold's entrance.** Its door on the map, and the way that leads there, are where players walk in, in northern Azshara.

## 1.3.0 - 2026-11-29

### Changed

- **A lighter Twinmap.** The map follows your character at full speed in 2D, and in 3D it runs about six times faster while you walk. A 3D view left still leaves your PC almost idle. While the game is on the character screen, minimized, paused or closed, Twinmap does next to nothing.
- **A lighter addon.** The addon writes your character's sheet only when it changes, and redraws the journey line, its arrow and the flags on the minimap only when they move. Messages from Twinmap are read a little at a time, so they never hold up a frame of the game.
- **Into a dungeon without a pause.** Entering a dungeon or a raid no longer freezes Twinmap for up to two seconds, and going back into the last one costs nothing. Twinmap also gives back the memory it used to keep after showing an item's picture.

### Fixed

- **The arrow in Blackwing Lair and the Caverns of Time.** Twinmap finds your place from the minimap there again.
- **Vendors on the other continent.** A vendor or a trainer found with the search on the other continent opens its panel again.
- **Changing language.** The notes of the search and the names of quests switch to the new language at once, without restarting Twinmap.
- **Shortest Path, with the game started later.** When Twinmap is open before the game, ways on foot use the walking grid of the Shortest Path you have installed, not the one Twinmap ships.
- **Feedback with a long log.** A message sent with a long log is delivered, instead of "could not be delivered".
- **A rare freeze in the game.** The addon can no longer hang the game when the game reports a window only a few pixels wide.

## 1.2.0 - 2026-11-29

### New

- **Your guide in Twinmap.** With Polestar in the game, the Guide panel, under Now on the Map tab, shows the guide you follow as Polestar shows it: the steps done, the one you are on with its lines and counts, and the steps ahead. The step you are on and the next ones are numbered on the map, with the line to them. Back, Skip, Next, a click on a step and the choice of the guide go to Polestar in the game. The panel is there only when a guide addon is installed.

### Changed

- **The addon's own icon.** Twinmap Forever has its own icon in the game's AddOns list, instead of the red question mark.

### Fixed

- **A smooth map again.** Since 1.1.0 the map built all its pins again at each update from the game: it moved at 10 to 13 frames a second while you walked, and fell behind the game. It now takes every update and follows your character smoothly, in 2D and in 3D.
- **"Link lost" when it was not.** On a computer where Twinmap's window draws more slowly, the game's updates waited in a line, the map ran behind and the link read as lost while it was fine. Twinmap now takes them at the pace it draws them.

## 1.1.0 - 2026-11-29

### New

- **The way there, without Shortest Path.** Send a point to the game, click a flag on the game's map or follow your route, and Twinmap plans the journey there as Shortest Path Forever does: on foot along the roads, by the flights your character knows, by ship, zeppelin, the Deeprun Tram and the lifts, and by hearthstone when it saves time. The map draws it, walks in gold, flights, ships and zeppelins in their own colours, and Now lists its legs and the time to arrive. It is planned again as you go. With Shortest Path in the game, its journey is the one shown, as before.
- **The journey in the game.** Without Shortest Path the game shows the same journey: a dashed line on the world map and the minimap, the part you walked going away, and Twinmap's arrow pointing to the next turn, then to the flight master, the pier or the tram.
- **Flight paths you know.** Flight masters you have not discovered yet are faded on the map, with "Flight path not discovered yet". Twinmap learns your flight paths each time you open a flight master's map, and keeps them for each character.
- **Your hearthstone on the map.** The hearthstone stands beside the inn it is bound to, with the innkeeper's name.
- **Trainers you have not met.** The trainer panel shows what 530 trainers teach and what it costs, the class trainers of other classes too, as the players who share data have seen them.

### Changed

- **Ways on foot across a continent.** A way on foot now follows the roads from one end of a continent to the other; past a zone or two it used to be a straight line.
- **The walking grid of Shortest Path Forever 1.48.1.** Twinmap ships it, and reads the one of the Shortest Path you have installed, from 1.4x on too: the ways on foot are the ones Shortest Path walks.
- **Updates while Twinmap stays open.** Twinmap looks for a new version every two hours, not only when it starts, and installs it when you close it.
- **The addon's own settings page.** In the game's settings, Twinmap Forever has a page of its own: Alt and click on the world map can be turned off, to leave that click to other navigation addons, and the addon's commands are listed. The strip's settings are under it, in Strip.
- **Smoother on Windows.** Reading the game no longer holds up Twinmap's window, also with the game's graphics turned up.

### Fixed

- **Tilting the 3D view.** The right button tilts the 3D view again after it was left looking straight down. Thanks to Stalioot.
- **Item names at start.** Bags, Bank, Inventory, the auction house and the vendors show the items' names from the start, not "Item 2589".
- **Two Stratholme bosses.** Ezra Grimm and the Black Guard Swordsmith have their pins on the map of Stratholme.
- **Beast Training.** A hunter's Beast Training is no longer taken for the trainer of the last character you talked to.
- **Krol'dok Stronghold's door.** The door is where the game has it, in Riverglades. Thanks to Stalioot.

## 1.0.0 - 2026-11-28

### New

- **Graphics, a new tab of Settings.** Everything the 3D view draws has a switch here: Buildings, Trees (Few, Some or Many), Objects, Ground texture up close, Day and night and 3D Dungeon (Experimental), each with what it costs in graphics card memory and the total under them. Quality sets them all at once, Low, Medium or High: a PC with a graphics card starts on High, a phone, a tablet or a PC without one on Low. When the 3D view stays slow, a line on the map offers the Quality below; if the graphics card runs out of memory, Twinmap goes to Low by itself and says so. Use hardware acceleration has moved here from General.
- **Appearance, the look of your map.** New in Settings, Appearance: 2D map draws the map from the game's minimap pictures, or as the game's own World map, every zone as explored and stitched to the next, the cities up close. Appearance keeps the rest of how Twinmap looks: the side of the map, your arrow's colour and size, the map icons and the objectives as areas. Thanks to Stalioot.
- **The game's world in 3D.** The 3D view draws what the game draws, from its own files on your PC, nothing downloaded: the buildings up to the whole continent, rising from the ground as they load; Ironforge, Undercity and the caves under the ground, cut open over their floors; the trees, thinned so the roads show, and the fences, carts, lamps and tents; the water in Stormwind's canals and the lava in Ironforge; the game's own ground up close. In Stormwind and Orgrimmar your arrow and the pins stand on the streets. The light follows the hour of the game's day and windows light up at night; drag the ring under the zone's name to move the sun.
- **Dungeons and raids in 3D (Experimental).** Tick 3D Dungeon (Experimental) in Settings, Graphics, and the 3D button works inside dungeons and raids too: their rooms open from above, your arrow and the pins on the floor they stand on. It is still being built and may be wrong or slow.
- **Zone levels.** Tick Zone levels in Filters, World, and every zone of the 2D map is tinted by its levels against your character's, in the game's colours: red, orange, yellow, green, then grey once it gives no more XP. Thanks to Stalioot.
- **The way through a dungeon.** Inside a dungeon or a raid, the Route button beside its name draws the usual way through it, from the entrance to the last boss, the bosses numbered in order. The routes come from Forever Dungeon Routes.
- **Every door of a dungeon.** The world map now shows Uldaman's back door, Maraudon's purple and orange doors, and a door for each wing of Dire Maul. Thanks to Stalioot.
- **Trainers inside dungeons.** The Artisan Enchanting trainer in Uldaman and a Cooking trainer in Razorfen Downs are on the map of their dungeon, and Search finds them. Search also finds any profession trainer by its profession and rank, in English: try "artisan enchanting". Thanks to Stalioot.

### Changed

- **Quest objectives from farther out.** Objectives now show from the same zoom as the quests to take.
- **Professions in a narrow panel.** The professions on top take only the room they need, so all of them show and the recipes get the rest. Thanks to Stalioot.
- **Linux: no FUSE 2.** The AppImage no longer needs FUSE 2. Thanks to lkshrk.
- **Linux: why the game is not seen.** When Twinmap cannot read the game, twinmap.log says why; when the game has no window on the X display (Wine's Wayland driver, a gamescope of its own), Twinmap says so and what to turn off. Thanks to markus-barta.

### Fixed

- **Zone names at the edges.** A point is named after the zone of the land under it, not after a bigger map that reaches over it: the doors of Dire Maul are in Feralas, not Mulgore. Thanks to Stalioot.
- **Flight lines in 3D.** They curve smoothly from one flight master to the other, without spikes over the mountains and Undercity.
- **Professions in Chinese.** Two recipe headings with the same name no longer stop the map and the arrow.
- **Shortest Path in Russian.** A long quest name in Cyrillic no longer loses the route.

## 0.19.0 - 2026-11-26

### New

- **Twinmap on Linux.** Twinmap now runs on Linux beside the game under Wine or Proton (Steam, Lutris), on X11 or XWayland. Each release has it as an AppImage, beside the Windows and Mac downloads, and it updates itself. With two monitors, the game can be fullscreen on either. Thanks to markus-barta.
- **The shopping list on the map.** Under the list, Vendors on the map shows the nearest vendor of each item you are missing, in a gold ring, whatever the map filters. Add to route puts those vendors on your route, in the order to walk them. In the Professions panel, the + on a recipe adds it to the list. Thanks to Stalioot.
- **Quests that will soon give less XP.** In Quests, in Now, a quest says "less XP at 22" when its XP drops at your next level or the one after, and "less XP" once it has. Its pin on the map says the same. Untick Low-level in Map filters to hide the quests to take that already give less XP. Thanks to Stalioot.
- **Map icons.** Settings, Appearance, Map icons: the quest pins in Twinmap's style, with the game's own icons, or with Questie's when Questie is installed. Thanks to Stalioot.
- **Objectives as areas.** Settings, Appearance, Objectives: Areas draws the objectives of each quest as an area in a colour of its own, round the places Questie gives for them. Thanks to Stalioot.

### Changed

- **The Mac app updates itself.** From this version, the Mac app opened from Applications looks for a new version as it opens and puts it in place, like the Windows app. With a Mac app of 0.18.0 or older, this one is still a download by hand.

## 0.18.0 - 2026-11-26

### New

- **Workspaces, and Edit layout.** The tabs at the top are now workspaces, each a layout of panels that Twinmap keeps: Map, Character and Auction House to start, opened with Ctrl and 1 to 6. Click Edit layout, the icon after the tabs (or press Ctrl+E), to drag panels beside each other, stack them or group them as tabs, add panels from a list and close the ones you do not need. Make up to six workspaces of your own with +, rename one with a double click and drag it to move it. Reset this workspace and Restore default workspaces bring them back as they were.

![Edit layout, the icon after the tabs](https://raw.githubusercontent.com/catubba/twinmap-forever/main/docs/images/news/0.18.0-edit-layout.png)

- **Professions, Spellbook and Talents.** The Character workspace has them as panels beside Inventory: the level and recipes of each of your professions, the game's spellbook tab by tab, and the talent trees of your class with the talents you took. Every spell and talent shows the game's own tooltip.
- **Now, a block at a time.** Next stop, Attention, My pins, Quests, Nearby and Experience can each go into a panel of their own. The Auction House is in panels too: its search, the item, My items and the alerts.
- **Shopping list.** Add a recipe with the + on a profession trainer's window, or an item with the + of the search. The list says what is missing and where to get it (another of your characters, the nearest vendor and its price, the recipe that makes it, who drops it) and what buying it all costs, and it follows your bags and bank as you play. Thanks to Stalioot.
- **Ships and zeppelins.** Every dock has its ship or zeppelin on the map: click one to see its way and where it goes, across the sea too. Turn them on or off with Ships and zeppelins in Map filters. Thanks to Stalioot.
- **Your arrow, your colour.** Settings, Appearance, Arrow: any colour and a size from 75% to 200%, on the 2D map and in the 3D view. Thanks to Stalioot.
- **The Mac app as a download.** Each release now has the Mac app beside the Windows installer, on GitHub and on twinmap.app. Thanks to markus-barta.
- **Eight more bosses on the dungeon maps.** Eight bosses that had no pin on their dungeon map now have one, where the players who share data killed them.

### Changed

- **Items is now Character.** Bags, Bank and Inventory are panels of the Character workspace.
- **Quest objectives by kind.** Objectives near each other that ask the same thing are one pin, drawn by what they ask, with the number of quests at its corner. Point at a quest in Quests, in Now, to keep its pins lit and dim the others. Thanks to Stalioot.
- **A hidden map rests.** The map stops drawing while no workspace shows it.
- **Fewer wrong places in dungeons.** A place found anew is let go when rooms the game always draws from there are not on the minimap.

### Fixed

- **Your arrow inside dungeons.** Since 0.17.0, standing still for a few seconds in a dungeon could make Twinmap read the wrong part of the screen and lose your character. It reads the minimap again.
- **The Filters menu on a short map.** It stays inside the map however low its panel.

## 0.17.0 - 2026-11-24

### New

- **Twinmap on Mac.** Twinmap now runs on Apple Silicon Macs (macOS 14 or later) with the macOS client of WoW: Forever. A download for Mac follows soon; until then the README on GitHub says how to build it. Thanks to markus-barta.
- **What's new.** After an update, Twinmap shows once what changed in the versions you skipped. Settings, About Twinmap, What's new shows it again.
- **Arrival times at your speed.** The time on the label of a point and on the band of the next stop now goes at your character's own speed, and on a mount it says so: "0:50 mounted". Thanks to Stalioot.
- **Metres.** With Twinmap in English or Chinese, Settings, General, Distances writes distances in metres. The numbers stay the game's own, as in the game's clients in other languages: only the unit changes.
- **The line on the side of the game.** In the addon's options, Position now has Left edge and Right edge too, for setups where the top of the game window is covered or off screen, such as a game stretched over two screens.

### Changed

- **Settings in a window.** Settings opens over the map, with its categories in a column on the left. Every choice is one row, and the side of the map is now in Appearance.
- **Layers is now Filters.** The button at the top of the map and its menu have a clearer name. The L key still opens it.

### Fixed

- **Followed in dungeons with the minimap in the corner.** With a minimap of some widths right against the top right corner of the screen, Twinmap did not follow your character inside dungeons. It does now.
- **No more "addon older than this app" by mistake.** A line read while the game was redrawing it could make Twinmap say the addon was too old, with the same version on both sides. Twinmap now believes only a line that checks out.

## 0.16.1 - 2026-11-24

### New

- **Ore and herbs by kind.** In Layers, the arrow beside Ore and beside Herbs opens the list of their kinds, each with the skill it asks, coloured as the game colours it for your Mining or Herbalism. Turn off the kinds you do not want on the map, or tick Hide grey to hide what no longer raises your skill: the list follows you as you learn.
- **Each herb its own icon.** Herbs on the map show their own picture on a dark disc, so Peacebloom and Silverleaf are told apart at a glance.
- **Quest rewards.** The tooltip of a quest icon shows the XP each quest gives your character, and the money it pays for the quests your game has already seen.

### Fixed

- **Ore and herbs in other languages.** With the game in a language other than English, most veins and many herbs were missing from the map since 0.16.0. They are all back, with their names in your game's language.

## 0.16.0 - 2026-11-23

### New

- **Twinmap in eight languages.** English, Français, Deutsch, Español (España), Español (Latinoamérica), Русский, 한국어 and 简体中文: every text of the app and of the addon, written with the words your game uses in each. The first run asks which one, Twinmap asks once after this update if your game is in one of them, and Settings, Language, changes it at any time. If something reads wrong in your language, tell us with Feedback.
- **Names in the language of your game.** Zones, places, quests, NPCs, items, bosses and professions come in the language your game is set to, also when Twinmap speaks another, and the search finds them as the game writes them.

## 0.15.1 - 2026-11-23

### New

- **Hardware acceleration can be turned off.** Settings, Window, Use hardware acceleration. Turn it off if the map flickers or stays black: Twinmap offers to restart, and without it the 3D view is slower.
- **The addon from GitHub.** Every release on GitHub carries the addon's zip too, so addon managers that install from GitHub, such as CurseBreaker and WowUp, can install and update Twinmap Forever. Thanks to burk3.

### Changed

- **A smoother 3D view without the GPU.** When the 3D view is drawn by the processor, its edges are not smoothed: about twice as many frames for the same work, with edges a little rougher.

## 0.15.0 - 2026-11-22

### New

- **Auction House.** A new section after Items, with the prices of the auction house your character sells at. Twinmap finds the house by itself from where you play; the house button picks another one. The categories are the game's own, each kind of an item has its own price ("of the Eagle" is not "of the Monkey"), and the page of an item lists its lots, the cheapest first. The search forgives a wrong letter, with filters for level, quality and price. The prices come every hour and are kept on your computer, so without the network the last ones still show.
- **What your things are worth.** My items, in the Auction House, prices the bags, bank and gear of all your characters on that house, beside what a vendor pays, and says which pays more once the house has taken its cut. The page of an item says who holds it, and for a weapon or a piece of armour what disenchanting it gives on average. Auction prices also show in Items, in a vendor's panel and in the popup of every item.
- **How a price moved.** The page of an item charts its lowest and typical price and how many were on sale, over the last 24 hours or 7 days. The list has a 24 hours column with a small line of the lowest price, green when it went up or stayed, red when it went down.
- **Price alerts.** Set a line on the lowest price of an item, and Twinmap tells you when the price goes below or above it, or when the item is on sale again. A met alert shows in Now, under Attention, and in the new Alerts view, and if you like the addon says it in chat to the character that set it. Alerts are checked while Twinmap is open.
- **The map turns with you.** A click on the compass, or the N key, turns the map so that your character faces up, as Rotate Minimap does in the game, in 2D and in 3D. Another click puts north up again. The 2D map has the compass now, and a drag with the right button turns it by hand.
- **Text size.** Settings, Window, Text size, from 80% to 200%, makes the whole window bigger or smaller, for screens where the text was too small to read. Ctrl with + and -, Ctrl and 0, or Ctrl with the mouse wheel do the same.
- **Pause.** The state of the link at the top of the window is a button now. Press it and Twinmap stops reading the game, and the game stops drawing the line at its edge; the map stays where you were. Press it again and it goes on.

### Changed

- **Keep the minimap clear.** Entering a dungeon or a raid, the addon shows a line in red under the minimap: Twinmap finds your place from that minimap, so keep it clear, not rotated and zoomed all the way out. A right click hides the line until the next dungeon.
- **Items like the Auction House.** The table of Items has the look of the Auction House tables: a heading bar that stays on top as you scroll, and columns you resize with the mouse.
- **Help improve Twinmap** also sends, while it is on, the NPCs you talk to that Questie does not know or places somewhere else, and what the game shows of them. What is sent, in full: [twinmap.app/privacy.html](https://twinmap.app/privacy.html#participation).

### Fixed

- **The world map from a dungeon.** Inside a dungeon, Eastern Kingdoms and Kalimdor now open the continent and keep it on show, where the map went back into the dungeon a moment later. Follow always goes back to your character.

## 0.14.0 - 2026-11-21

### New

- **The panel as wide as you like, the map on either side.** Drag the bronze handle on the edge between the map and the panel to make the panel wider or narrower; a double click puts it back. The button with two arrows on the panel's bar, the M key, or Layout in Settings put the map on the right of the panel instead of the left. The window remembers both.
- **Help improve Twinmap.** A choice, off until you turn it on, that sends anonymous data about the world of Forever so the map can be made right for everyone: pictures of the minimap inside dungeons, where bosses and rares die, the doors of dungeons, what trainers teach, and the creatures, objects and quest steps that Questie has no place for. Nothing sent names you. Twinmap asks you once, and Settings keeps the switch. What is sent, in full: [twinmap.app/privacy.html](https://twinmap.app/privacy.html#participation).

### Changed

- **Your party in the colours of their class.** On the map a warrior is tan and a paladin pink, as in the game.
- **The arrow in the game.** When Shortest Path is not guiding you, Twinmap's arrow in the game is a solid point that turns gold within 30 yards. On a route, the line under the name says which stop of how many; where the game gives no direction, a grey ring takes the arrow's place. The name is one size larger.

### Fixed

- **Thirty folders among your addons.** Twinmap no longer makes the folders TwinmapForever_R01 to R30, which nothing used any more, and takes away those an earlier version left, with the game closed. A folder of the same name that is not Twinmap's own stays.

## 0.13.0 - 2026-11-19

### New

- **Quests from far.** Zoom out past a zone and the quests to take and to hand in stay on the map, where every pin used to go. Those of one kind that would lie on each other become one pin, set a little aside from the others and from your arrow: the pointer on it lists them all with who gives them, and a click goes near enough to tell them apart.
- **An item found opens who sells it.** The search lists an item once for each vendor who sells it, the nearest first. Choose one and the map goes to that vendor, as before, and now the vendor's panel opens too, with everything sold there, the prices and how many you already hold.

### Changed

- **The title from far.** Zoomed out, the map names the continent you are looking at, Eastern Kingdoms or Kalimdor, where it named the zone that happened to be in its middle.
- **The arrow in 3D.** From afar it is half again as large, and nothing lies over it: the pins and the line of a journey leave room round it. In 2D the gold ring of an open label no longer covers it.
- **One click to download.** The buttons on twinmap.app and on GitHub now download the installer itself, where they opened the page of the release.

### Fixed

- **Dun Morogh.** Its vendors, trainers, innkeepers and other services had no pin, nor its ore and its herbs, and neither the search nor Nearby found them: from Kharanos the nearest vendor was said to be in Ironforge. Without Questie, the objectives and the hand-ins of your quests there were missing too. They are all on the map now.
- **Memory on a long journey.** The app took hundreds of MB more as you travelled across a continent, and never gave them back. The same travel now takes about a sixth of that.

The addon is the same as in 0.12.1, with the new number.

## 0.12.1 - 2026-11-19

### Changed

- **Settings, easier to read.** Two columns instead of one long list. On the left, what you choose: the game folder, the window on top, the map on your phone. On the right, what Twinmap found, each with a light: lit when it is there, and with a button to get it when it is not. The shortcuts are shown as keys.
- **Icons in the top row.** Now, Items, Feedback and Settings each have an icon: a map pin, a bag, a bug and a cog. In a narrow window and on a phone the icons stay and the words go, and the search has the room. Feedback is where you report a bug or send an idea.

### Fixed

- **Settings under the window buttons.** In a narrow window Feedback and Settings could end up under the minimize, maximize and close buttons, where they could not be clicked. The top row now makes room.
- **The picture of your character with Auto HDR.** With Auto HDR on in Windows the picture came out far too bright. It now comes out as the game shows it. If yours is too bright, open the character window in game and press Retake in Items.

Both fixes come from messages sent with Feedback: thank you.

The addon is the same as in 0.12.0, with the new number.

## 0.12.0 - 2026-11-19

### New

- **The map in 3D. One switch, 2D or 3D.** A new switch at the top of the map, beside Layers, turns the flat map into the land itself: mountains, valleys, coasts, lakes and rivers in relief, with the game's own ground painted over them. Turn it, tilt it, and zoom from a whole continent down to a single village. Your arrow, your quests, every pin, the names of the places and your route are all there, standing on the ground. Switch back to 2D whenever you like, with the button or with the 3 key: the place and the zoom stay the same. A bronze compass at the bottom left puts the north back up.
- **Look inside the mountains.** In 3D, come close to a cave, a mine or a city dug into the rock, such as Ironforge, and the ground over it opens: you see the rooms where they really are, under the hill, with your arrow and your pins down on their floor.
- **3D on your phone and tablet.** The same switch is on the map you open on your home network. One finger drags the map, two fingers pinch to zoom, turn to turn it and slide up or down to tilt it.
- **Above or below.** When your character is under something it could walk on, in a mine or swimming under a bridge, its arrow fades a little, in 2D and in 3D.
- **The right floor, with Shortest Path Forever 1.43 or later.** Where floors lie over one another, as inside Ironforge or over the canals of Stormwind, the line of your journey keeps to the floor the game guides you on. In 3D it stays on the hill when the way goes over a mine, and goes down inside when the way goes in.

### Changed

- **On a phone, the buttons keep the top row.** On a narrow map the name of the zone and its coordinates now go under the buttons.

The first start after the update builds the 3D ground from your game files, once: about 26 MB more on disk.

This version needs the new addon too: update Twinmap Forever from CurseForge.

## 0.11.1 - 2026-11-18

### New

- **Caves and mines from outside.** A new layer, Caves, under World in Layers, on by default. Zoom in on a zone and the galleries of its caves and mines show through the ground, wherever your character is: you can look into a mine before you go in. Houses keep their roofs. Buildings dug into a hill, as the dwarves' in Dun Morogh, show their inside too.

### Fixed

- **The inside of Ironforge** no longer flickers while you drag the map at one zoom level.

## 0.11.0 - 2026-11-18

### New

- **Your characters.** Twinmap now keeps a sheet of every character you play with the addon on: money, bags, bank, what is worn, statistics, skills, spells and recipes. The character in game is named at the start of the top row; click the name to look at another one. It all reads the same with the game closed. The bank is read when you open it in game, so open it once.
- **Items.** A new section beside Now. On the left, what the character wears, laid out as in the game's character window, with a picture of the character in the middle and its statistics below, the same lines the game shows. On the right, bags, reagent bag, keyring and bank as grids of slots. A filter dims what does not match, and tells you which other character holds what you are looking for. Table shows the same items as a list, with what they are worth at a vendor.
- **The picture of your character.** It is taken off your screen the first time you open the character window in game, and again when you open it wearing something else. Retake takes a new one, Save writes it as a PNG.
- **Item popups.** Hover an item in Items, in a vendor's list or on a trainer's recipe: the game's own tooltip, how worn it is today, who holds it, the nearest vendors that sell it with their price, and who drops it.
- **Vendors and trainers.** Open the label of a vendor or a trainer, from its pin or from the search, and a panel shows what the vendor sells and at what price, with how many you already hold. A class trainer shows what you can learn now, what comes at the next levels and what it costs; a profession trainer shows its recipes, and which you know.
- **Pictures of items.** Items have the game's own picture in the search, in labels and in every list.

### Changed

- **The pin of an open label.** The NPC a label is open on keeps its pin on the map even when its layer is off, with a gold ring around it.

This version needs the new addon too: update Twinmap Forever from CurseForge.

## 0.10.0 - 2026-11-17

### New

- **Relief.** The map shows the shape of the ground: hills, valleys and mountain faces in soft shade, with the light from the north-west. It is a layer of its own, Relief, under World in Layers, and it is on by default. The first start after the update reads the heights from the game's files once: about half a minute, and 80 MB more on disk.
- **The whole journey on the map.** With Shortest Path Forever 1.39 or later, a journey with a flight, a boat, a zeppelin or the tram is drawn on the map leg by leg, each in the colour the game gives it, and the walks between them follow the paths. You no longer need to open the game's world map once for that. With an older Shortest Path the In game band says what to update.

### Changed

- **A dungeon from the search.** A dungeon or a raid chosen in the search now takes the map to its door and opens its label there, as a click on the door does. Dungeon Map, in the label, opens its map, on the wing you searched for.
- **Closing a label.** With a label open, a click elsewhere on the map only closes it. The next click opens a label on its point, as before.
- **Walks on the map** follow the walking grid of Shortest Path Forever 1.41, the one it guides with in the game, and no longer climb faces steeper than the game lets you walk up.
- **Building the map.** While the map is made from the game's files, the app says that this happens only the first time, and again after a game update.

### Fixed

- **The buttons of a dungeon's label.** On a door with one dungeon, the buttons ran out of the label. Dungeon Map now has a row of its own.
- **Walks with the newest Shortest Path.** Since Shortest Path Forever 1.37 the app could not read its walking grid and fell back on an older copy of its own. It reads it again.

## 0.9.0 - 2026-11-16

### New

- **A dungeon's map from outside.** The label of a dungeon's door has a Dungeon Map button (Raid Map for a raid, and one button per map where a door leads to several, as at Ahn'Qiraj). It opens the dungeon's own map, with its rooms, levels, bosses and entrance, while you are still outside. Back to, at the top, takes you back to where you were. The search finds dungeons and raids by name too, and the wings of Scarlet Monastery and Dire Maul open the map on their wing.
- **My pins.** A new band in the Now column lists your saved pins, the nearest first, with how far they are and which way. The search finds them by the names you gave them.
- **Pins that go once you get there.** A pin set in the game with Alt and a click is now temporary: it goes away from the game and the app when you reach it. Save, in its label, keeps it among My pins. The label of a point sent with Send to game closes when you get there too.
- **Bands that fold.** A click on the title of a band (Attention, In game, My pins, Quests, Nearby) folds it away or opens it again. The app remembers which ones are folded.
- **Six more bosses on the dungeon maps.** Ras Frostwhisper, Malor the Zealous, Ribbly Screwspigot, Kirtonos the Herald (at the brazier that calls him), Darkmaster Gandling and Timmy the Cruel now have their skull.
- **Rare bosses.** The seven bosses that are not there in every run, such as Miner Johnson and Skul, have their skull in a silver ring and "(rare)" after their name.

### Fixed

- **Killed bosses in every language.** In a game that is not in English, bosses were never marked as killed. Now they are, with the new version of the addon.
- **A game with another window title.** The app looked for the game's window by its English title, so with the Chinese client it kept saying Game not running. It now finds the game whatever its title.
- **The arrow in the Deadmines cove.** Where the minimap shows nothing, as in the cove of the ship, the arrow could land hundreds of yards off. Now it waits until the minimap shows the place again.
- **Sneed's Shredder** is marked as killed together with Sneed.

## 0.8.0 - 2026-11-15

### New

- **Your corpse and the way back.** When you die the map marks your corpse, the graveyard where your ghost came back, and the way on foot between the two. If you died in a dungeon it marks the door of that dungeon instead: you live again as soon as you walk in. The marks go away when you are alive again. They have a layer of their own, Corpse and graveyard.
- **Attention.** A new block above your quests says what needs you now. Its first line is your corpse, or the dungeon to walk back into, with how far it is.
- **Bosses of the newest dungeons.** The Drowned City, Blackmaw Hold, Alcaz Prison, The Shaper's Terrace and Krol'dok Stronghold have a skull for each boss and their entrance. The places come from players' guides and may be some tens of yards off.

### Changed

- **The doors of dungeons and raids.** A door is now the swirl the game's own maps use, blue for a dungeon and green for a raid, and larger than the other pins.
- **The label of a point.** It opens a little further from its point, and a gold line ties the two, so you see at once which point it speaks of.

### Fixed

- **Bosses that stayed unmarked when killed.** Gelihast, the three Lost Dwarves of Uldaman, Doom'rel, Magmatus, The Baron and the pairs of The Temple of Atal'Hakkar are now marked as killed like the others.

## 0.7.0 - 2026-11-15

### New

- **The newest dungeons of Forever.** The Drowned City, Blackmaw Hold, Alcaz Prison, The Shaper's Terrace and Krol'dok Stronghold now have their map, which is also what your arrow needs to find its place in them. It is built on your computer from your own game, like the others. The bosses of these five are not marked yet.
- **The doors of the dungeons Forever added.** City of Dalaran, The Drowned City, Blackmaw Hold, Alcaz Prison, Excavation Site: Wetlands, Ruins of Lordaeron, The Shaper's Terrace, Krol'dok Stronghold and The Hall of Thanes now have their door on the world map, like the old dungeons.

### Changed

- **Nothing to do to get them.** The first time you open this version the app works for a few seconds on the insides of the dungeons. The map of the continents is not made again.

## 0.6.0 - 2026-11-15

### New

- **Write to us from the app.** The Feedback window now has a field to write in and a Send button: a bug or an idea reaches us without a GitHub account and without your mail program. Your message goes with the details the window shows you, and with your email address and the log only if you add them. Nothing is sent until you press Send. The buttons for GitHub and for email are still there.
- **A privacy page.** [twinmap.app/privacy.html](https://twinmap.app/privacy.html) says what a message carries, where it goes, how long it is kept and how to have it deleted.

## 0.5.0 - 2026-11-15

### New

- **Your companions inside dungeons.** In a dungeon or a raid the game tells addons nothing of where anyone is, so a companion in there had no disc on the map. Each Twinmap now tells the group the place it finds for its own character, and your companions are on the map of the dungeon with you. Each of them needs Twinmap at this version, app and addon. A companion without it is shown without a place inside, as before.

### Changed

- **What you send to the game arrives without a /reload.** After some pins and routes the app could ask you to type /reload in the game before it would send again. It no longer does: there is no limit to what you send, it arrives in a fight too, and a send the game missed goes again by itself.
- **Update the app and the addon together.** The addon of this version needs the app of this version. If the app says "Update the app", close Twinmap and open it again: it updates itself when it starts. An addon not updated yet still works with the new app.

### Fixed

- **The arrow in the wrong part of a dungeon.** In a dungeon whose parts look alike the arrow could take long to come and then stand in the wrong part, outside every room. Seen in Scarlet Monastery, where a character in the Library was shown in the Graveyard.

## 0.4.0 - 2026-11-14

### New

- **Bosses you killed are marked.** On the map of a dungeon a boss you killed turns dark, with a red cut across its skull and its name struck out. In a raid, where bosses have no place on the map, the name is struck out in the list. The marks stay through a /reload and a walk back in, and start again when the dungeon is reset. Needs the new addon, and for now a game played in English: bosses are told by their names.

### Changed

- **Bosses are skulls, with their names.** A boss on the map of a dungeon was a plain red dot that told its name only under the pointer. It is now a skull on a dark red disc, with its name always written under it.

### Fixed

- **The map is built on a game installed without English.** On a game installed in another language only, the setup stopped at "the game has no table of its maps". Twinmap now reads the game's tables in the language your game has, and the names on the map are in that language.
- **A companion who left the group stays off the map of the dungeon.** Their disc could come back at its last place on your way out.

## 0.3.3 - 2026-11-14

### New

- **Each objective shows what it asks for.** The objectives of your quests were all the same small red dot. They are now larger, with a sign on each: a sword for a creature to slay, a pouch for something to loot, a cog for an object to use, a speech bubble for someone to talk to, a star for a place to reach. A soft red light under them makes them easier to find. Needs the new addon: with the old one the dots stay as they were.

### Changed

- **The corner of the map tells what you are looking at.** When you move the map away from your character, the zone and the coordinates at the top left are now those of the middle of the map, not your character's. Press Follow and they are yours again.

### Fixed

- **The last of the stutter while moving.** About once every twenty seconds the addon still took the game more than five milliseconds in a single frame. That work is now spread over several frames. Update the addon and type /reload once.

## 0.3.2 - 2026-11-14

### New

- **The addon tells you when it is out of date.** When a newer version is on CurseForge, a line in the game's chat says so once each time you log in, until you update. The app is what tells the addon, so it needs Twinmap open. You will see it from the update after this one.

### Changed

- **The line at the edge of the game window is harder to see.** Its two colors are now half as far apart. If you never moved the Contrast slider in the addon's settings, yours takes the new value at your next login; a value you chose stays as it is.
- **Reset to defaults.** The button in the addon's settings now puts back every choice on the page, not the sliders only.

### Fixed

- **A slight stutter in the game while moving.** Drawing the line that carries your position to the app took the game several milliseconds, four times a second while your character moved. On a fast screen it showed as a slight stutter. It now takes about a ninth of that. Thanks to the player who reported it on CurseForge. Update the addon and type /reload once.

## 0.3.1 - 2026-11-14

### Fixed

- **"The map could not be built: not a BLTE container".** On some PCs the game keeps a few of its files in a form Twinmap did not expect, and the map was never built, even with the game fully installed and repaired. Twinmap now reads both forms.

### Changed

- **Updates are quicker, and you see them happen.** Putting a new version in place took about sixteen seconds with nothing on screen, and the app looked closed. It now takes five or six: the small window says what is going on, the installer shows its progress, and Twinmap opens right after. You will see all of it from the update after this one; this one is already a few seconds shorter.

## 0.3.0 - 2026-11-14

### New

- **Your group on the map.** The companions of your party are on the map with you, each one a disc in a colour of their own, with a shield, a cross or a sword on it for tank, healer and damage. Everyone in the party shows, with or without Twinmap; a companion who has Twinmap too is followed more closely when far from you. A new layer, Companions, turns them on and off. Inside dungeons and raids companions are not shown yet. Update the addon and type /reload once.

### Fixed

- **The bottom of the map cut off in a smaller window.** With a long Nearby list, a window that was not full screen lost the bottom of the map, with Follow and the zoom buttons, and the end of the panel. The panel now scrolls and the map stays whole.
- **A clearer error when the map cannot be built.** "not a BLTE container" now says which file of the game could not be read, and tells when the game is not fully downloaded.

## 0.2.0 - 2026-11-13

### New

- **Your quests without Questie.** The map now shows the quests of your log even if you do not use Questie: where to hand in what is done, and where to find what is left. With Questie installed nothing changes, and you also see the quests you can take.

### Changed

- **QuestieDB comes with the addon.** The map reads its NPCs, items and quests from QuestieDB, so the CurseForge app now installs it together with Twinmap Forever. If you install addons by hand, get QuestieDB too. Questie itself stays optional.

## 0.1.2 - 2026-11-13

### Fixed

- **"Type /reload in the game to send again" after a few sends.** With a scaled interface the addon could misread what the app sent, and use up everything it can receive in a couple of minutes, even after a /reload. Send to game, routes and your pins on the game's map now keep working. Update the addon and type /reload once.

### Changed

- **Search finds the nearest seller.** An item sold by more than one vendor showed only one of them, sometimes on the other side of the world. The search now shows the nearest vendors that sell it to your faction.

## 0.1.1 - 2026-11-13

### New

- **Click a pin to open it.** A click on a quest, a service, ore, an herb or the entrance of a dungeon now opens its label: who or what is there, where it is and how far on foot, with Send to game, Add to route and Save. Until now these pins only showed a name under the pointer.

### Changed

- **A fuller record for bug reports.** The record that Feedback copies now lists what the app sent to the game and how many sends the game can still take before a /reload. It holds no positions.

## 0.1.0 - 2026-11-13

The first public version of Twinmap: an interactive map of World of Warcraft: Forever for your second screen, which follows your character in real time.

- **Real-time position.** Your arrow moves on the map as you move in the game.
- **Even inside dungeons.** In dungeons and raids the arrow moves through the rooms, with the bosses marked.
- **Your quests, as Questie shows them.** Available quests, turn-ins and objectives.
- **Services and resources.** Flight masters, inns, vendors, repair, trainers, banks, ore and herbs, each one a layer you turn on or off.
- **Search.** NPCs, items, quests and zones, with the distance on foot.
- **From the map to the game.** Mark a point or build a route on Twinmap, and it appears in the game with an arrow to follow.
- **Phone and tablet.** Open the same map in the browser of a phone, a tablet or a laptop on your home network.
