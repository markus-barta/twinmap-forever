-- Le français de l'addon: the notes on every key are in Locale.lua, the rules and the glossary in the design notes
-- (l10n.md). Before : ; ! ? the space that does not break is \194\160 (U+00A0), not the narrow one the app uses:
-- the game's fonts may not have U+202F.
local _, ns = ...

ns.texts.frFR = {
  ["say"] = "Twinmap Forever\194\160: {line}",

  ["command.noRoute"] = "aucun itinéraire à faire avancer.",
  ["command.paused"] = "bande en pause.",
  ["command.on"] = "bande activée.",
  ["command.appPausedToo"] = "Twinmap a aussi mis la bande en pause. Reprenez-la depuis Twinmap.",
  ["status.version"] = "Twinmap Forever {version}, protocole {protocol}",
  ["status.appPaused"] = "Twinmap a mis la bande en pause. Reprenez-la depuis Twinmap, ou /reload.",
  ["status.noInbox"] = "Rien ne peut arriver de Twinmap pendant cette session ({why}). Ouvrez Twinmap une fois, puis redémarrez le jeu.",

  ["inbox.newer"] = "une nouvelle version ({version}) est disponible sur CurseForge. Vous utilisez la {current}.",

  ["arrow.followed"] = "la flèche pointe vers {name}.",
  ["arrow.afterRoute"] = "la flèche pointera vers {name} une fois l’itinéraire terminé.",
  ["arrow.unfollowed"] = "la flèche ne pointe plus vers {name}.",
  ["arrow.nextStop"] = "c’est la prochaine étape de l’itinéraire\194\160: /twinmap skip passe à la suivante.",
  ["arrow.onRoute"] = "la flèche suit l’itinéraire\194\160: /twinmap skip passe à l’étape suivante.",
  ["arrow.arrived"] = "vous êtes arrivé(e)\194\160: {name}.",
  ["arrow.yards"] = "{yards} m",
  ["arrow.noWay"] = "aucune direction d’ici",
  ["arrow.stopOf"] = "{far} · étape {index} sur {count}",
  ["pin.default"] = "Repère",
  ["pin.point"] = "Le point",

  ["marks.removed"] = "{name} ne fait plus partie de vos repères.",
  ["marks.waiting"] = "ouvrez Twinmap avant de poser d’autres repères\194\160: il n’a pas encore pris les {count} derniers.",
  ["marks.set"] = "{name} reste un repère jusqu’à ce que vous l’atteigniez. Enregistrez-le dans Twinmap pour le garder.",
  ["marks.tip"] = "Repère Twinmap. Un clic le fait suivre par la flèche.",
  ["marks.tipFollowed"] = "Repère Twinmap, suivi par la flèche. Un clic arrête de le suivre.",
  ["marks.tipRemove"] = "Alt et clic droit le supprime.",

  ["route.stop"] = "étape {index} sur {count}\194\160: {name}.",
  ["route.complete"] = "itinéraire terminé.",
  ["route.defaultStop"] = "Étape {index}",

  ["alerts.again"] = "{item} est de nouveau en vente à l’Hôtel des ventes, à partir de {price}.",
  ["alerts.againHour"] = "{item} est de nouveau en vente à l’Hôtel des ventes, à partir de {price} (prix de {hour}).",
  ["alerts.below"] = "{item} est à {price} à l’Hôtel des ventes, sous les {limit}.",
  ["alerts.belowHour"] = "{item} est à {price} à l’Hôtel des ventes, sous les {limit} (prix de {hour}).",
  ["alerts.above"] = "{item} est à {price} à l’Hôtel des ventes, au-dessus des {limit}.",
  ["alerts.aboveHour"] = "{item} est à {price} à l’Hôtel des ventes, au-dessus des {limit} (prix de {hour}).",
  ["alerts.undercut"] = "Votre enchère de {item} à {limit} l’unité est battue : {price} à l’Hôtel des ventes.",
  ["alerts.undercutHour"] = "Votre enchère de {item} à {limit} l’unité est battue : {price} à l’Hôtel des ventes (prix de {hour}).",
  ["auction.reading"] = "Twinmap\194\160: lecture des prix",
  ["auction.readingPercent"] = "Twinmap\194\160: lecture des prix, {percent}\194\160%",
  ["auction.read"] = "Twinmap\194\160: prix lus",
  ["auction.stopped"] = "Twinmap\194\160: votre recherche a interrompu la lecture des prix. Elle reprendra à votre prochaine visite à l’Hôtel des ventes.",

  ["strip.reminder"] = "Twinmap\194\160: minicarte dégagée,\nsans rotation, zoom au plus loin",
  ["strip.tipInside"] = "Dans les donjons et les champs de bataille, Twinmap vous situe grâce à cette minicarte.",
  ["strip.tipHideInside"] = "Clic droit pour la cacher jusqu’au prochain donjon ou champ de bataille.",

  ["options.flicker"] = "Avertissement sur la photosensibilité\194\160: Twinmap envoie des données à l’application en changeant plusieurs fois par seconde les couleurs d’une ligne d’un pixel au bord de la fenêtre du jeu. Si la lumière clignotante vous gêne, mettez la bande en pause avec le bouton ci-dessous, ou à tout moment avec /twinmap pause.",
  ["options.row"] = "{label}\194\160: {value}",
  ["options.strip"] = "Bande",
  ["options.strip.on"] = "Activée",
  ["options.strip.paused"] = "En pause",
  ["options.strip.hint"] = "En pause\194\160: rien n’est dessiné, et l’application ne suit plus votre personnage.",
  ["options.position"] = "Position",
  ["options.position.top"] = "Bord du haut",
  ["options.position.bottom"] = "Bord du bas",
  ["options.position.left"] = "Bord de gauche",
  ["options.position.right"] = "Bord de droite",
  ["options.position.hint"] = "Le bord de la fenêtre du jeu où se trouve la ligne.",
  ["options.map"] = "Carte du jeu",
  ["options.altClick"] = "Alt et clic gauche posent un repère Twinmap",
  ["options.altClick.hint"] = "Sur la carte du monde du jeu. Décoché\194\160: le clic est laissé aux autres addons de navigation.",
  ["options.commands"] = "Commandes",
  ["options.command"] = "{command}\194\160: {what}",
  ["options.commands.status"] = "la version de l’addon, et s’il communique avec l’app",
  ["options.commands.pause"] = "met la bande en pause, ou la réactive",
  ["options.commands.skip"] = "passe l’itinéraire à son arrêt suivant",
}
