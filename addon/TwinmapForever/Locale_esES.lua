-- El español de España del addon: the notes on every key are in Locale.lua, the rules and the glossary in the design
-- notes (l10n.md).
local _, ns = ...

ns.texts.esES = {
  ["say"] = "Twinmap Forever: {line}",

  ["command.noRoute"] = "no hay ninguna ruta en la que avanzar.",
  ["command.paused"] = "franja en pausa.",
  ["command.on"] = "franja activada.",
  ["command.appPausedToo"] = "Twinmap también ha pausado la franja. Reanúdala desde Twinmap.",
  ["status.version"] = "Twinmap Forever {version}, protocolo {protocol}",
  ["status.appPaused"] = "Twinmap ha pausado la franja. Reanúdala desde Twinmap, o /reload.",
  ["status.noInbox"] = "En esta sesión no puede llegar nada de Twinmap ({why}). Abre Twinmap una vez y reinicia el juego.",

  ["inbox.newer"] = "hay una versión nueva ({version}) en CurseForge. Estás usando la {current}.",

  ["arrow.followed"] = "la flecha señala a {name}.",
  ["arrow.afterRoute"] = "la flecha señalará a {name} cuando termines la ruta.",
  ["arrow.unfollowed"] = "la flecha ya no señala a {name}.",
  ["arrow.nextStop"] = "es la próxima parada de la ruta: /twinmap skip pasa a la siguiente.",
  ["arrow.onRoute"] = "la flecha sigue la ruta: /twinmap skip pasa a la siguiente parada.",
  ["arrow.arrived"] = "has llegado: {name}.",
  ["arrow.yards"] = "{yards} m",
  ["arrow.noWay"] = "no hay dirección desde aquí",
  ["arrow.stopOf"] = "{far} · parada {index} de {count}",
  ["pin.default"] = "Marca",
  ["pin.point"] = "El punto",

  ["marks.removed"] = "{name} ya no está entre tus marcas.",
  ["marks.waiting"] = "abre Twinmap antes de poner más marcas: aún no ha recogido las últimas {count}.",
  ["marks.set"] = "{name} será una marca hasta que llegues. Guárdala en Twinmap para conservarla.",
  ["marks.tip"] = "Marca de Twinmap. Haz clic para que la flecha la señale.",
  ["marks.tipFollowed"] = "Marca de Twinmap, señalada por la flecha. Haz clic para dejar de seguirla.",
  ["marks.tipRemove"] = "Alt y clic derecho la eliminan.",

  ["route.stop"] = "parada {index} de {count}: {name}.",
  ["route.complete"] = "ruta completada.",
  ["route.defaultStop"] = "Parada {index}",

  ["alerts.again"] = "{item} vuelve a estar a la venta en la casa de subastas, desde {price}.",
  ["alerts.againHour"] = "{item} vuelve a estar a la venta en la casa de subastas, desde {price} (precios de las {hour}).",
  ["alerts.below"] = "{item} está a {price} en la casa de subastas, por debajo de {limit}.",
  ["alerts.belowHour"] = "{item} está a {price} en la casa de subastas, por debajo de {limit} (precios de las {hour}).",
  ["alerts.above"] = "{item} está a {price} en la casa de subastas, por encima de {limit}.",
  ["alerts.aboveHour"] = "{item} está a {price} en la casa de subastas, por encima de {limit} (precios de las {hour}).",
  ["alerts.undercut"] = "Han superado tu subasta de {item} a {limit} por unidad: {price} en la casa de subastas.",
  ["alerts.undercutHour"] = "Han superado tu subasta de {item} a {limit} por unidad: {price} en la casa de subastas (precios de las {hour}).",

  ["strip.reminder"] = "Twinmap: minimapa despejado,\nsin rotar y con el zoom al mínimo",
  ["strip.tipInside"] = "En las mazmorras y los campos de batalla, Twinmap te sitúa gracias a este minimapa.",
  ["strip.tipHideInside"] = "Clic derecho para ocultarla hasta la próxima mazmorra o el próximo campo de batalla.",

  ["options.flicker"] = "Aviso de fotosensibilidad: Twinmap envía datos a la aplicación cambiando muchas veces por segundo los colores de una línea de un píxel en el borde de la ventana del juego. Si las luces parpadeantes te afectan, pon la franja en pausa con el botón de abajo o en cualquier momento con /twinmap pause.",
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
  ["options.position.hint"] = "El borde de la ventana del juego en el que está la línea.",
  ["options.map"] = "Mapa del juego",
  ["options.altClick"] = "Alt y clic izquierdo ponen una marca de Twinmap",
  ["options.altClick.hint"] = "En el mapa del mundo del juego. Desactivado: el clic queda para otros addons de navegación.",
  ["options.commands"] = "Comandos",
  ["options.command"] = "{command}: {what}",
  ["options.commands.status"] = "la versión del addon, y si recibe datos de la app",
  ["options.commands.pause"] = "pausa la franja o la vuelve a activar",
  ["options.commands.skip"] = "pasa la ruta a su siguiente parada",
}
