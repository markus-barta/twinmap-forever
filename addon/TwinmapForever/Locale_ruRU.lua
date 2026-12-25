-- Русский аддона: the notes on every key are in Locale.lua, the rules and the glossary in the design notes (l10n.md).
-- The game's "вы", lower case inside a sentence. A name from the game stays in the nominative: after a colon, never
-- after a preposition.
local _, ns = ...

ns.texts.ruRU = {
  ["say"] = "Twinmap Forever: {line}",

  ["command.noRoute"] = "нет маршрута, по которому можно идти дальше.",
  ["command.paused"] = "полоса приостановлена.",
  ["command.on"] = "полоса включена.",
  ["command.appPausedToo"] = "Twinmap тоже приостановил полосу. Включите ее там.",
  ["status.version"] = "Twinmap Forever {version}, протокол {protocol}",
  ["status.appPaused"] = "Twinmap приостановил полосу. Включите ее там или введите /reload.",
  ["status.noInbox"] = "В этом сеансе от Twinmap ничего не придет ({why}). Откройте Twinmap один раз, затем перезапустите игру.",

  ["inbox.newer"] = "на CurseForge есть новая версия ({version}). У вас версия {current}.",

  ["arrow.followed"] = "стрелка указывает на цель: {name}.",
  ["arrow.afterRoute"] = "стрелка укажет на цель, когда маршрут будет пройден: {name}.",
  ["arrow.unfollowed"] = "стрелка больше не указывает на цель: {name}.",
  ["arrow.nextStop"] = "это следующая остановка маршрута: /twinmap skip ведет дальше.",
  ["arrow.onRoute"] = "стрелка ведет по маршруту: /twinmap skip ведет к следующей остановке.",
  ["arrow.arrived"] = "вы на месте: {name}.",
  ["arrow.yards"] = "{yards} м",
  ["arrow.noWay"] = "отсюда нет направления",
  ["arrow.stopOf"] = "{far} · остановка {index} из {count}",
  ["pin.default"] = "Точка",
  ["pin.point"] = "Точка",

  ["marks.removed"] = "точка удалена: {name}.",
  ["marks.waiting"] = "откройте Twinmap, прежде чем ставить новые точки. Еще не переданы последние точки: {count}.",
  ["marks.set"] = "точка стоит, пока вы до нее не дойдете: {name}. Сохраните ее в Twinmap, чтобы она осталась.",
  ["marks.tip"] = "Точка Twinmap. Щелчок: стрелка будет указывать на нее.",
  ["marks.tipFollowed"] = "Точка Twinmap, стрелка указывает на нее. Щелчок: больше не следовать.",
  ["marks.tipRemove"] = "Alt и правый щелчок: удалить.",

  ["route.stop"] = "остановка {index} из {count}: {name}.",
  ["route.complete"] = "маршрут пройден.",
  ["route.defaultStop"] = "Остановка {index}",

  ["alerts.again"] = "снова на аукционе: {item}, от {price}.",
  ["alerts.againHour"] = "снова на аукционе: {item}, от {price} (цены на {hour}).",
  ["alerts.below"] = "на аукционе: {item} за {price}, ниже {limit}.",
  ["alerts.belowHour"] = "на аукционе: {item} за {price}, ниже {limit} (цены на {hour}).",
  ["alerts.above"] = "на аукционе: {item} за {price}, выше {limit}.",
  ["alerts.aboveHour"] = "на аукционе: {item} за {price}, выше {limit} (цены на {hour}).",
  ["alerts.undercut"] = "ваш лот перебит: {item} по {limit} за шт., на аукционе {price}.",
  ["alerts.undercutHour"] = "ваш лот перебит: {item} по {limit} за шт., на аукционе {price} (цены на {hour}).",
  ["auction.reading"] = "Twinmap: чтение цен",
  ["auction.readingPercent"] = "Twinmap: чтение цен, {percent}%",
  ["auction.read"] = "Twinmap: цены прочитаны",
  ["auction.stopped"] = "Twinmap: ваш поиск прервал чтение цен. Оно начнется заново, когда вы снова откроете аукцион.",

  ["strip.reminder"] = "Twinmap: мини-карту не закрывать,\nне поворачивать, отдалить до конца",
  ["strip.tipInside"] = "В подземельях и на полях боя приложение находит вас по этой мини-карте.",
  ["strip.tipHideInside"] = "Правый щелчок: скрыть до следующего подземелья или поля боя.",

  ["options.flicker"] = "Предупреждение о светочувствительности: Twinmap передает данные приложению, много раз в секунду меняя цвета линии толщиной в один пиксель у края окна игры. Если мерцающий свет вам вреден, приостановите полосу кнопкой ниже или в любой момент командой /twinmap pause.",
  ["options.row"] = "{label}: {value}",
  ["options.strip"] = "Полоса",
  ["options.strip.on"] = "Вкл.",
  ["options.strip.paused"] = "Пауза",
  ["options.strip.hint"] = "Пауза: ничего не рисуется, и приложение перестает следить за персонажем.",
  ["options.position"] = "Положение",
  ["options.position.top"] = "Верхний край",
  ["options.position.bottom"] = "Нижний край",
  ["options.position.left"] = "Левый край",
  ["options.position.right"] = "Правый край",
  ["options.position.hint"] = "Край окна игры, у которого лежит линия.",
  ["options.map"] = "Карта игры",
  ["options.altClick"] = "Alt и левый щелчок ставят точку Twinmap",
  ["options.altClick.hint"] = "На карте мира в игре. Выкл.: щелчок остается другим аддонам навигации.",
  ["options.commands"] = "Команды",
  ["options.command"] = "{command}: {what}",
  ["options.commands.status"] = "версия аддона и связь с приложением",
  ["options.commands.pause"] = "ставит полосу на паузу или включает снова",
  ["options.commands.skip"] = "переводит маршрут к следующей остановке",
}
