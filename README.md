<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo-light.svg" alt="Twinmap Forever" width="380">
  </picture>
</h1>

<p align="center"><b>Your position on the map, in real time. In 2D or in 3D, even inside dungeons.</b><br>
An interactive map of World of Warcraft: Forever for your second screen.</p>

<p align="center">
  <a href="https://www.curseforge.com/wow/addons/twinmap-forever"><img src="https://img.shields.io/badge/1._The_addon-Get_it_on_CurseForge-F16436?style=for-the-badge&amp;logo=curseforge&amp;logoColor=white" alt="1. The addon: get it on CurseForge" height="44"></a>
</p>

<p align="center">
  <a href="https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-Setup.exe"><img src="https://img.shields.io/badge/2._The_app-Download_for_Windows-1f6feb?style=for-the-badge&amp;logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDMuNCA5LjggMnY5LjRIMHptMTEgLTEuNkwyNCAwdjExLjRIMTF6TTAgMTIuNmg5LjhWMjJMMCAyMC42em0xMSAwaDEzVjI0bC0xMy0xLjh6Ii8+PC9zdmc+" alt="2. The app: download for Windows" height="44"></a>
  &nbsp;&nbsp;
  <a href="https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-mac-arm64.zip"><img src="https://img.shields.io/badge/2._The_app-Download_for_Mac-1f6feb?style=for-the-badge&amp;logo=apple&amp;logoColor=white" alt="2. The app: download for Mac" height="44"></a>
  &nbsp;&nbsp;
  <a href="https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-linux-x86_64.AppImage"><img src="https://img.shields.io/badge/2._The_app-Download_for_Linux-1f6feb?style=for-the-badge&amp;logo=linux&amp;logoColor=white" alt="2. The app: download for Linux" height="44"></a>
</p>

<p align="center">You need both. Free, with no account, no ads and no Overwolf.</p>

<p align="center">Try it first in your browser: <a href="https://twinmap.app/demo.html">the live demo</a>, with your own character if you like, nothing to install.</p>

<p align="center">
  <a href="https://github.com/catubba/twinmap-forever/releases/latest"><img src="https://img.shields.io/github/v/release/catubba/twinmap-forever?label=version" alt="Latest version"></a>
  <a href="https://github.com/catubba/twinmap-forever/releases"><img src="https://img.shields.io/github/downloads/catubba/twinmap-forever/total" alt="Downloads"></a>
  <a href="https://github.com/catubba/twinmap-forever/releases/latest"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fcatubba%2Ftwinmap-forever%2Fbadges%2Fvirustotal.json" alt="VirusTotal"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/catubba/twinmap-forever" alt="License"></a>
  <a href="https://ko-fi.com/catubba"><img src="https://img.shields.io/badge/Ko--fi-buy%20me%20a%20coffee-ff5e5b?logo=kofi&amp;logoColor=white" alt="Ko-fi"></a>
</p>

![Twinmap on a monitor, a laptop, a tablet and a phone](docs/images/hero.png)

## Install in three steps

1. **The addon.** Install [Twinmap Forever from CurseForge](https://www.curseforge.com/wow/addons/twinmap-forever) and restart the game.
2. **The app.** [Download Twinmap for Windows](https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-Setup.exe) and open the file. Keep the folder it proposes or choose another, on any disk: the map goes on the same one. It asks for no administrator rights. On a Mac or on Linux, download [Twinmap for Mac](https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-mac-arm64.zip) or [Twinmap for Linux](https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-linux-x86_64.AppImage): see below.
3. **Play.** The app finds your game and builds the map from your own game files, once, in a minute or two. Log in: your arrow appears on its own.

From then on the app updates itself, and the addon is updated from CurseForge. To move Twinmap on Windows, run the installer again and choose the new folder.

<details>
<summary><b>Windows says "Windows protected your PC"</b></summary>

The installer is not signed yet, so Windows SmartScreen may stop it the first time. Click **More info**, then **Run anyway**. This happens only on the first download, not on updates.

You do not have to take our word for it: the code is all here, every release can be built from it, and every installer is scanned by [VirusTotal](https://www.virustotal.com) when it is published. The result is in the notes of each release and in the badge at the top of this page.
</details>

<details>
<summary><b>What you need, and installing by hand</b></summary>

- Windows 10 or 11
- World of Warcraft: Forever
- The game running and not minimized while you use the map

The CurseForge app installs [QuestieDB](https://www.curseforge.com/wow/addons/questiedb) with the addon: the data about NPCs, items and quests that the map reads. If you install the addon by hand, get QuestieDB too.

The addon is also attached to every release on GitHub, for addon managers that install from there, such as CurseBreaker and WowUp.

Every version of the app, with its notes, is on the [releases page](https://github.com/catubba/twinmap-forever/releases).
</details>

## macOS

Twinmap runs on Apple Silicon Macs (macOS 14 or later), with the macOS client of WoW: Forever.

1. [Download Twinmap for Mac](https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-mac-arm64.zip), open the zip and move **Twinmap** to **Applications**.
2. Open Twinmap. The first time, allow it under **System Settings > Privacy & Security > Screen Recording**, then open it again.

Twinmap looks for the game in `/Applications/World of Warcraft` and `~/Applications/World of Warcraft`. Everything works as on Windows, pins and routes sent to the game included. Opened from Applications, the app updates itself, from version 0.19.0 on. Not on Mac yet: HDR.

The Mac app is signed and notarized by markus-barta, who builds it from the source of each release; every release checks that it holds the same code before attaching it.

## Linux

Twinmap runs on Linux (x86-64), beside WoW: Forever under Wine or Proton, through Steam, Lutris or Wine itself. The game must run on X11 or XWayland, on the same display as Twinmap, as Wine does by default whenever DISPLAY is set: not through Wine's Wayland driver (`PROTON_ENABLE_WAYLAND=1` in the Proton builds that have it) and not in a gamescope session of its own.

1. [Download Twinmap for Linux](https://github.com/catubba/twinmap-forever/releases/latest/download/Twinmap-linux-x86_64.AppImage), make the file executable (`chmod +x Twinmap-linux-x86_64.AppImage`, or Properties > Executable in your file manager) and open it.
2. Twinmap finds the running game, and its folder inside the Wine prefix, by itself. If it does not, choose the folder in Settings, Game and addons.

The AppImage updates itself in place, so your shortcuts to it keep working. Not on Linux yet: games running natively on Wayland, ARM computers and HDR.

## Uninstall

**Windows.** Open **Settings > Apps > Installed apps**, find **Twinmap** and choose **Uninstall**. The map Twinmap built from your game, the last update it downloaded and its caches go with it. At the end it asks whether to delete your settings, the characters and the prices it saved, in `%APPDATA%\Twinmap`: choose No to keep them for when you install it again.

**Mac.** Quit Twinmap and drag it from Applications to the Trash. Its settings, characters and map are in `~/Library/Application Support/Twinmap`.

**The addon.** Remove **Twinmap Forever** with your addon manager, or delete the `TwinmapForever` folder in `Interface\AddOns` of your game. Delete `TwinmapForever_Signal` there too: it holds the files the app uses to send points and routes to the game.

## What it does

### 2D or 3D, one switch

One click turns the flat map into the land itself: mountains, valleys, coasts and rivers in relief, to turn, tilt and zoom, with your arrow, your quests and your route standing on the ground. In 2D and in 3D the map can turn with your character, as Rotate Minimap does in the game, or keep north up. Come close to a cave, a mine or Ironforge and the ground opens over it.

The 3D view draws the game's own buildings, trees and objects, from your game files, and its light follows the hour of the game's day. As you come nearer, the NPCs of quests and services stand at their pins, and your own character walks, runs, swims and rides where the arrow is, in what it wears. Settings, Graphics turns each part on or off, or sets them all with Quality.

![Twinmap goes from the flat map up to Stormwind and to 3D with one click, down to the Trade District as the sun sets](https://twinmap.app/media/3d.gif)

### Even inside dungeons

In dungeons and raids the arrow moves through the rooms, with the bosses marked and your companions beside you, each in the colour of their class. Open a dungeon's map from its door, before you go in. Click a boss to see what it drops, and put what you want on your shopping list. Inside one, Now lists its bosses with their portraits and times your run, and the Dungeon log keeps the last ones. A Route button draws the usual way through each dungeon and raid, the bosses in order; in 3D, as an experimental option, its rooms open from above.

Battlegrounds too: Alterac Valley, Warsong Gulch, Arathi Basin and Darkspear Islands have their map, with your arrow and the bases, towers, graveyards, mines and flags as they stand, with the game's icons. The PvP button at the top of the map opens any of them from anywhere.

![The arrow and four companions run through The Temple of Atal'Hakkar, the bosses killed behind them](https://twinmap.app/media/dungeon.gif)

### Search an item, find who sells it

Search NPCs, items, quests, zones, dungeons and your own pins, with the distance on foot. An item is listed once for each vendor who sells it, the nearest first, and choosing one opens what that vendor sells and at what price. An item that drops in a dungeon is found with its boss.

![Refresh is typed in the search: the vendors of Refreshing Spring Water with their distance, and the wares of the nearest with their prices](https://twinmap.app/media/search.gif)

### Every character, with the game closed

Bags, bank, gear and statistics of every character you play, with a picture of each, and their professions, spellbook and talents. The list of characters tells how rested each one is. A filter leaves lit what you are looking for, and tells you which other character holds it.

![The Character workspace: what a character wears, its bags and its bank, another character chosen by name, and a filter](https://twinmap.app/media/items.gif)

### And more

- **Your own layout.** The tabs at the top are workspaces of panels. With Edit layout, put the map, Now, your bags or the auction house side by side, stack them or group them as tabs, and make workspaces of your own.
- **Web panel.** Keep a page beside the map in a panel of its own: an address on the web, or an HTML page or a PDF on your PC, such as your guild's notes. Pages open in tabs and come back the next time, and the star keeps them in Pages. The label of a quest, an NPC, an object or an item opens its page on Wowhead there.
- **Your look.** Three themes for the whole app (Twinmap, Slate and Dusk), with an accent colour of your choice and a compact density; the 2D map as the game's minimap or as its own World map, your arrow in any colour and size, the quest pins with Twinmap's icons, the game's or Questie's, and objectives as icons, as areas or as the game's own areas, with the icons of the map as large as you like.
- **Shopping list.** Add a recipe or an item, and Twinmap says what is missing, where to get it and what it all costs, and shows the vendors on the map or puts them on your route. What you want from the bosses of dungeons and raids goes there too.
- **In your language.** English, Français, Deutsch, Español (España), Español (Latinoamérica), Português (Brasil), Русский, 한국어, 简体中文 and 繁體中文, the app and the addon, with the names of your game in its own language.
- **Auction House.** The prices of your character's auction house every hour, with Blackwater beside it and the other faction's on asking: what your bags, bank and gear are worth, how a price moved over up to 30 days, deals under the usual or the vendor price, what each recipe costs and leaves, the price to sell your items at, and your own auctions, with an alert when one is undercut or a price crosses your line. On the Chinese servers, whose prices Blizzard does not publish, the prices come from players who choose to share them.
- **Your quests.** Your quest log in groups as the game heads them, the zone you are in first, with where to hand in what is done and where to find what is left, and the level, the XP and the money of each quest. Available here lists the quests to take around you, the nearest first. With Questie installed, the map shows the ones to take as well. Where Questie has no place for an objective, the map shows where players do that step. It tells you which quests will soon give less XP, and can hide the ones that already do. Order the list by distance or by level, and choose what it shows.
- **Your guide.** The guide you follow in Polestar, RestedXP, Zygor, Dugi Guides, Joana's Guides, Guidelime, Azeroth Pilot Reloaded, WoW-Pro or Forever Pathfinder, step by step in the Guide panel, with the step you are on and the next ones numbered on the map. The buttons of the guide (Back, Skip, Next, Done) work from Twinmap. Where TomTom's arrow or the game's map pin points shows on the map too.
- **Your group and your friends.** A panel for each: your companions with their level, zone and distance, and the friends who are playing Forever now.
- **Zone levels and exploration.** Every zone tinted by its levels against your character's, in the game's colours, and what your character has not explored shaded blue.
- **Zephras Isle.** The island of Forever is on the map, in 2D and in 3D, with its quests, trainers, vendors and zeppelins.
- **Services and resources.** Flight masters, inns, vendors, repair, trainers, banks, ships and zeppelins, ore, herbs and fishing, each one a layer you turn on or off. Ore and herbs go by kind too, show for the characters who gather them, and can hide what no longer raises your skill. Trainers go by class and profession, or only your character's. Fishing shows where pools may appear and where each fish is caught. Make a loop through the ore or the herbs of a zone, and follow it as a route, in the game too. Every dock says when its ship or zeppelin arrives and leaves. Rogues see the footlockers they can pick. Zone exits show where you go from one zone into the next, and library books show where each one lies until you hand it in.
- **Caves and mines.** Zoom in on a zone and their galleries show through the ground, before you go in.
- **When you die.** The map marks your corpse, the graveyard and the way back on foot, or the door of the dungeon you died in.
- **The way there.** Mark a point or build a route on Twinmap, and it appears in the game. Twinmap plans the way to it, on foot along the roads and round the towns of the other side, by flight, ship, zeppelin, tram and hearthstone, and draws it on its map and in the game, with the arrow at the next turn.

![The game on one monitor, Twinmap on the other](docs/images/second-monitor.png)

## On a phone, a tablet or a laptop

No second monitor? In the app, open **Settings**, turn on **Phone and tablet**, and scan the code with your phone. The map opens in its browser, in 2D or in 3D, with nothing to install. It works on your home network only, and only for devices that scanned the code.

<p align="center"><img src="docs/images/phone.png" alt="Twinmap on a phone" width="720"></p>

## Good to know

<details>
<summary><b>How it works</b></summary>

Twinmap never touches the game's memory and never plays for you.

- **From the game to the app.** The addon draws a line one pixel tall (two on a Mac) at the edge of the game window and writes your position, your zone, your quests and what your character carries, wears and knows in the colors of its pixels. The app reads that line from the screen.
- **The map.** The app builds the map from the files of your own game, so it always matches your version of the game. No map is downloaded.
- **Inside dungeons.** The game does not tell addons where you are in a dungeon. Twinmap finds your place from where the game points on your screen, or takes it from MapUtils or Dungeon Maps Navigation, and reads the game's minimap on the screen too. Keep the minimap visible, not rotating and zoomed all the way out. In battlegrounds the app finds your place from the minimap alone.
- **The picture of your character.** When you open the character window, the app reads the picture of your character from the screen, as it does the minimap.
- **From the app to the game.** Points and routes go back through a few small files next to the addon, which the game reads by itself.
- **Your group.** The game tells the addon where your companions are. From far away it tells it only every few seconds, so in a group each Twinmap addon also tells the others where its own character is, through the game. Inside a dungeon the game tells nothing at all: there each Twinmap tells the group the place it reads from its own minimap.
</details>

<details>
<summary><b>Optional addons: Questie, guides and TomTom</b></summary>

None of these is needed. When one is installed, Twinmap shows more.

- [Questie](https://www.curseforge.com/wow/addons/questie): the map shows the same quests Questie shows in the game, with the ones you can take. Without it, the map shows the quests of your log.
- Guide addons (Polestar, RestedXP, Zygor, Dugi Guides, Joana's Guides, Guidelime, Azeroth Pilot Reloaded, WoW-Pro, Forever Pathfinder): the Guide panel shows the guide you have open in one of them, and the map its steps. Without one, there is no Guide panel. Guidelime shows its whole guide only after `/lime debug true` in the game.
- TomTom: the map shows where its arrow points, also when no guide is open.
- PathLab: without Shortest Path Forever, it guides you in the game to what you choose in Twinmap, and the map draws its way.
- MapUtils or Dungeon Maps Navigation: inside dungeons and raids Twinmap takes your place from them. Without either, it finds it itself.

![The map draws back from Lakeshire until the whole journey to Ironforge shows, by gryphon and by tram](https://twinmap.app/media/journey.gif)
</details>

<details>
<summary><b>Privacy</b></summary>

- The app sends nothing by itself unless you turn on, in Settings, Help improve Twinmap or, on the Chinese servers, Share auction prices: both are off until you do. There is no account and no tracking.
- It connects to the internet to look for a newer version of itself, on GitHub (you can turn this off in Settings, Privacy); to fetch the prices of your auction house from prices.twinmap.app, about once an hour, asking for that house and nothing about you; when you press Send in the Feedback window; to show the pages you open in the Web panel, Wowhead included, as a browser does; if you turn on Help improve Twinmap, to send anonymous data about the world of Forever; if you play on a Chinese server and turn on Share auction prices, to send the prices your characters see at the auction house; and, if you ask for your character's face, to send its name and region to our server, which asks Blizzard. What is sent and where it goes: [twinmap.app/privacy.html](https://twinmap.app/privacy.html).
- The map on your home network is off until you turn it on.
- What the app keeps of your characters, their picture included, stays on your computer.
</details>

<details>
<summary><b>What is planned</b></summary>

Twinmap is young and it is being worked on all the time. New versions come out often, and the app updates itself.

Here is what is planned, in no particular order. These are plans, not promises: what you ask for can change them.

- **Group**: quests you share, pins everyone sees
- **More on the map**: rares and treasures
- **Quests**: chains, item rewards, and a plan for the session
- **Character**: experience per hour, reputations, a reminder when your trainer has something new
- **Alerts**: full bags, broken gear, a disconnected game, and why you died
- **Tools**: a macro builder, your action bars, a talent calculator, a screenshot gallery
- **Global shortcuts** and a **signed installer**
</details>

> **Photosensitivity warning.** The addon sends data by changing the colors of a line one pixel thick (two on a Mac) at the edge of the game window, many times per second. Its settings in the game can pause it, and the pause button at the top of the app pauses it too.

## For addon authors

Your addon can put its own data on the second screen: panels, one-line feeds, guides, marks on the map and buttons. You describe them in Lua as plain data, and Twinmap draws them on the monitor and on phones, in the player's theme. Start with [the API documentation](docs/api.md); [an example addon](docs/api/TwinmapForever_Example) shows every part of it. [Addons that work with Twinmap](docs/addons.md) lists the ones we know of.

## Feedback

Found a bug, or have an idea? In the app, **Feedback** sends us your message. You can also [open an issue](https://github.com/catubba/twinmap-forever/issues/new/choose) or write to dev@twinmap.app, in English or in Italian.

## Free and open source

All of Twinmap's code is in this repository, under the GNU General Public License, version 3. It is free to use, with no ads and no paid features, and it will stay that way.

**Anyone can contribute.** Report a bug, propose an idea, improve a text, or send a pull request with code. If you plan something large, open an issue first so we can talk about it before you spend your time.

Twinmap is made in spare time and costs nothing. If it is useful to you and you feel like it, you can [buy me a coffee on Ko-fi](https://ko-fi.com/catubba). It is never needed, and it unlocks nothing.

<details>
<summary><b>Build it yourself</b></summary>

The repository holds both parts: `addon/` is the addon, `app/` is the desktop app (Electron, TypeScript, Svelte). You need Node.js 24.

```bash
cd app
npm ci
npm run dev    # run the app from the sources
npm test       # run the tests
npm run dist   # build the installer into app/dist
```

```bash
cd addon
npm ci
npm test       # run the addon in a simulated game
```
</details>

## License

Twinmap Forever is free software under the [GNU General Public License, version 3](LICENSE). It comes with no warranty. It is built with the work of others, listed with their licenses in [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES).

Twinmap is a fan project. It is not affiliated with or endorsed by Blizzard Entertainment, and Blizzard has not authorized it. It only reads what the addon draws on your screen and the files of your own game, and it never automates anything, but you use it at your own risk. World of Warcraft is a trademark of Blizzard Entertainment, Inc.
