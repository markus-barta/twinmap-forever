-- Das Deutsch des Addons: the notes on every key are in Locale.lua, the rules and the glossary in the design notes
-- (l10n.md). The game's "Ihr", with Ihr, Euch, Euer capitalized.
local _, ns = ...

ns.texts.deDE = {
  ["say"] = "Twinmap Forever: {line}",

  ["command.noRoute"] = "keine Route, auf der es weitergehen könnte.",
  ["command.paused"] = "Streifen pausiert.",
  ["command.on"] = "Streifen an.",
  ["command.appPausedToo"] = "Twinmap hat den Streifen ebenfalls pausiert. Setzt ihn dort fort.",
  ["status.version"] = "Twinmap Forever {version}, Protokoll {protocol}",
  ["status.appPaused"] = "Twinmap hat den Streifen pausiert. Setzt ihn dort fort, oder /reload.",
  ["status.noInbox"] = "In dieser Sitzung kann nichts von Twinmap ankommen ({why}). Öffnet Twinmap einmal und startet dann das Spiel neu.",

  ["inbox.newer"] = "eine neuere Version ({version}) gibt es auf CurseForge. Ihr nutzt {current}.",

  ["arrow.followed"] = "der Pfeil zeigt auf {name}.",
  ["arrow.afterRoute"] = "der Pfeil zeigt auf {name}, sobald die Route fertig ist.",
  ["arrow.unfollowed"] = "der Pfeil zeigt nicht mehr auf {name}.",
  ["arrow.nextStop"] = "das ist der nächste Wegpunkt der Route: /twinmap skip springt weiter.",
  ["arrow.onRoute"] = "der Pfeil folgt der Route: /twinmap skip springt zum nächsten Wegpunkt.",
  ["arrow.arrived"] = "Ihr seid angekommen: {name}.",
  ["arrow.yards"] = "{yards} m",
  ["arrow.noWay"] = "keine Richtung von hier",
  ["arrow.stopOf"] = "{far} · Wegpunkt {index} von {count}",
  ["pin.default"] = "Markierung",
  ["pin.point"] = "Der Punkt",

  ["marks.removed"] = "{name} gehört nicht mehr zu Euren Markierungen.",
  ["marks.waiting"] = "öffnet Twinmap, bevor Ihr weitere Markierungen setzt: die letzten {count} hat es noch nicht übernommen.",
  ["marks.set"] = "{name} bleibt markiert, bis Ihr dort seid. Speichert die Markierung in Twinmap, um sie zu behalten.",
  ["marks.tip"] = "Twinmap-Markierung. Klicken, damit der Pfeil darauf zeigt.",
  ["marks.tipFollowed"] = "Twinmap-Markierung, der Pfeil zeigt darauf. Klicken, um ihr nicht mehr zu folgen.",
  ["marks.tipRemove"] = "Alt und Rechtsklick entfernen sie.",

  ["route.stop"] = "Wegpunkt {index} von {count}: {name}.",
  ["route.complete"] = "Route abgeschlossen.",
  ["route.defaultStop"] = "Wegpunkt {index}",

  ["alerts.again"] = "{item} ist wieder im Auktionshaus zu haben, ab {price}.",
  ["alerts.againHour"] = "{item} ist wieder im Auktionshaus zu haben, ab {price} (Preise von {hour}).",
  ["alerts.below"] = "{item} kostet im Auktionshaus {price}, weniger als {limit}.",
  ["alerts.belowHour"] = "{item} kostet im Auktionshaus {price}, weniger als {limit} (Preise von {hour}).",
  ["alerts.above"] = "{item} kostet im Auktionshaus {price}, mehr als {limit}.",
  ["alerts.aboveHour"] = "{item} kostet im Auktionshaus {price}, mehr als {limit} (Preise von {hour}).",
  ["alerts.undercut"] = "Deine Auktion von {item} für {limit} pro Stück wurde unterboten: {price} im Auktionshaus.",
  ["alerts.undercutHour"] = "Deine Auktion von {item} für {limit} pro Stück wurde unterboten: {price} im Auktionshaus (Preise von {hour}).",

  ["strip.reminder"] = "Twinmap: Minikarte frei halten,\nnicht drehen, ganz herausgezoomt",
  ["strip.tipInside"] = "In Dungeons und auf Schlachtfeldern findet Twinmap Euch über diese Minikarte.",
  ["strip.tipHideInside"] = "Rechtsklick blendet sie bis zum nächsten Dungeon oder Schlachtfeld aus.",

  ["options.flicker"] = "Warnung zur Lichtempfindlichkeit: Twinmap sendet Daten an die App, indem es viele Male pro Sekunde die Farben einer ein Pixel hohen Linie am Rand des Spielfensters ändert. Wenn Euch flackerndes Licht zu schaffen macht, pausiert den Streifen mit der Schaltfläche unten oder jederzeit mit /twinmap pause.",
  ["options.row"] = "{label}: {value}",
  ["options.strip"] = "Streifen",
  ["options.strip.on"] = "An",
  ["options.strip.paused"] = "Pausiert",
  ["options.strip.hint"] = "Pausiert: Es wird nichts gezeichnet, und die App folgt Eurem Charakter nicht mehr.",
  ["options.position"] = "Position",
  ["options.position.top"] = "Oberer Rand",
  ["options.position.bottom"] = "Unterer Rand",
  ["options.position.left"] = "Linker Rand",
  ["options.position.right"] = "Rechter Rand",
  ["options.position.hint"] = "Der Rand des Spielfensters, an dem die Linie liegt.",
  ["options.map"] = "Spielkarte",
  ["options.altClick"] = "Alt und Linksklick setzen eine Twinmap-Markierung",
  ["options.altClick.hint"] = "Auf der Weltkarte des Spiels. Aus: Der Klick bleibt anderen Navigations-Addons.",
  ["options.commands"] = "Befehle",
  ["options.command"] = "{command}: {what}",
  ["options.commands.status"] = "Version des Addons, und ob es von der App hört",
  ["options.commands.pause"] = "hält den Streifen an oder schaltet ihn wieder ein",
  ["options.commands.skip"] = "führt die Route zum nächsten Halt weiter",
}
