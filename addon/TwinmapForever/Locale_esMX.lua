-- El español de Latinoamérica del addon: the notes on every key are in Locale.lua, the rules and the glossary in the
-- design notes (l10n.md).
local _, ns = ...

ns.texts.esMX = {
  ["say"] = "Twinmap Forever: {line}",

  ["command.noRoute"] = "no hay ninguna ruta para avanzar.",
  ["command.paused"] = "franja en pausa.",
  ["command.on"] = "franja activada.",
  ["command.appPausedToo"] = "Twinmap también pausó la franja. Reanúdala desde Twinmap.",
  ["status.version"] = "Twinmap Forever {version}, protocolo {protocol}",
  ["status.appPaused"] = "Twinmap pausó la franja. Reanúdala desde Twinmap, o usa /reload.",
  ["status.noInbox"] = "En esta sesión no puede llegar nada de Twinmap ({why}). Abre Twinmap una vez y luego reinicia el juego.",

  ["inbox.newer"] = "hay una nueva versión ({version}) disponible en CurseForge. Estás usando la versión {current}.",

  ["arrow.followed"] = "la flecha apunta a {name}.",
  ["arrow.afterRoute"] = "la flecha apuntará a {name} cuando termines la ruta.",
  ["arrow.unfollowed"] = "la flecha ya no apunta a {name}.",
  ["arrow.nextStop"] = "es la siguiente parada de la ruta: /twinmap skip pasa a la que sigue.",
  ["arrow.onRoute"] = "la flecha sigue la ruta: /twinmap skip pasa a la siguiente parada.",
  ["arrow.arrived"] = "llegaste: {name}.",
  ["arrow.yards"] = "{yards} m",
  ["arrow.noWay"] = "no hay dirección desde aquí",
  ["arrow.stopOf"] = "{far} · parada {index} de {count}",
  ["pin.default"] = "Marcador",
  ["pin.point"] = "El punto",

  ["marks.removed"] = "{name} ya no está entre tus marcadores.",
  ["marks.waiting"] = "abre Twinmap antes de colocar más marcadores: todavía no recibe los últimos {count}.",
  ["marks.set"] = "{name} será un marcador hasta que llegues. Guárdalo en Twinmap para conservarlo.",
  ["marks.tip"] = "Marcador de Twinmap. Haz clic para que la flecha apunte a él.",
  ["marks.tipFollowed"] = "Marcador de Twinmap, la flecha apunta a él. Haz clic para dejar de seguirlo.",
  ["marks.tipRemove"] = "Alt y clic derecho lo eliminan.",

  ["route.stop"] = "parada {index} de {count}: {name}.",
  ["route.complete"] = "ruta completada.",
  ["route.defaultStop"] = "Parada {index}",

  ["alerts.again"] = "{item} está otra vez a la venta en la casa de subastas, desde {price}.",
  ["alerts.againHour"] = "{item} está otra vez a la venta en la casa de subastas, desde {price} (precios de las {hour}).",
  ["alerts.below"] = "{item} está a {price} en la casa de subastas, por debajo de {limit}.",
  ["alerts.belowHour"] = "{item} está a {price} en la casa de subastas, por debajo de {limit} (precios de las {hour}).",
  ["alerts.above"] = "{item} está a {price} en la casa de subastas, por encima de {limit}.",
  ["alerts.aboveHour"] = "{item} está a {price} en la casa de subastas, por encima de {limit} (precios de las {hour}).",
  ["alerts.undercut"] = "Superaron tu subasta de {item} a {limit} por unidad: {price} en la casa de subastas.",
  ["alerts.undercutHour"] = "Superaron tu subasta de {item} a {limit} por unidad: {price} en la casa de subastas (precios de las {hour}).",

  ["strip.reminder"] = "Twinmap: minimapa despejado,\nsin rotar y con el zoom al mínimo",
  ["strip.tipInside"] = "En los calabozos y los campos de batalla, Twinmap te ubica con este minimapa.",
  ["strip.tipHideInside"] = "Clic derecho para ocultarla hasta el siguiente calabozo o campo de batalla.",

  ["options.flicker"] = "Advertencia de fotosensibilidad: Twinmap envía datos a la aplicación cambiando muchas veces por segundo los colores de una línea de un píxel en el borde de la ventana del juego. Si las luces parpadeantes te afectan, pausa la franja con el botón de abajo o en cualquier momento con /twinmap pause.",
  ["options.row"] = "{label}: {value}",
  ["options.strip"] = "Franja",
  ["options.strip.on"] = "Activada",
  ["options.strip.paused"] = "En pausa",
  ["options.strip.hint"] = "En pausa: no se dibuja nada y la aplicación deja de seguir a tu personaje.",
  ["options.position"] = "Posición",
  ["options.position.top"] = "Borde superior",
  ["options.position.bottom"] = "Borde inferior",
  ["options.position.left"] = "Borde izquierdo",
  ["options.position.right"] = "Borde derecho",
  ["options.position.hint"] = "El borde de la ventana del juego donde está la línea.",
  ["options.map"] = "Mapa del juego",
  ["options.altClick"] = "Alt y clic izquierdo ponen un marcador de Twinmap",
  ["options.altClick.hint"] = "En el mapa del mundo del juego. Desactivado: el clic queda para otros addons de navegación.",
  ["options.commands"] = "Comandos",
  ["options.command"] = "{command}: {what}",
  ["options.commands.status"] = "la versión del addon, y si recibe datos de la app",
  ["options.commands.pause"] = "pausa la franja o la vuelve a activar",
  ["options.commands.skip"] = "pasa la ruta a su siguiente parada",
}
