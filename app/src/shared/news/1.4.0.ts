// What's new of 1.4.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### Changed

- **La carte suit le jeu pendant que Twinmap est ouvert.** Quand le serveur vous débloque un raid ou un donjon, ou que le jeu passe à une nouvelle version, Twinmap refait sa carte tout seul, sans redémarrer. Une clé envoyée par le serveur pendant une session arrive dans les fichiers du jeu quand le jeu se ferme : fermez le jeu et rouvrez-le, Twinmap peut rester ouvert.
- **Les trajets aériens démarrent désactivés.** Le réseau des trajets aériens ne couvre plus tout le continent dès le premier lancement : Filtres > Monde > Trajets aériens démarre décoché, et si vous avez déjà Twinmap il est décoché une fois. Cochez-le de nouveau et il reste affiché. Les maîtres de vol et les vols d’un trajet s’affichent comme avant.
- **Plus d’images de la minicarte dans les raids.** Avec Aidez à améliorer Twinmap activé, un passage en raid envoie jusqu’à 300 images de la minicarte au lieu de 100, pour que Twinmap apprenne à vous situer dans les raids qui ouvrent le 9 décembre. Un passage en donjon reste à 100.

### Fixed

- **Les frontières des zones en Carte du monde.** Sur la carte 2D dessinée en Carte du monde, des zones comme Les Carmines, les Steppes ardentes, Dun Morogh, Silithus, le Cratère d’Un’Goro et Azshara ne montrent plus un rectangle d’un autre ton par-dessus leurs voisines. La carte est repeinte au prochain lancement.`,
    deDE: `### Changed

- **Die Karte folgt dem Spiel, solange Twinmap offen ist.** Wenn der Server Euch einen Schlachtzug oder einen Dungeon freischaltet oder das Spiel auf einen neuen Build wechselt, baut Twinmap seine Karte von selbst neu, ohne Neustart. Ein Schlüssel, den der Server während einer Sitzung schickt, landet in den Dateien des Spiels, wenn das Spiel geschlossen wird: Schließt das Spiel und öffnet es wieder, Twinmap kann offen bleiben.
- **Flugrouten sind zu Beginn aus.** Das Netz der Flugrouten bedeckt nicht mehr ab dem ersten Start den ganzen Kontinent: Filter > Welt > Flugrouten ist zu Beginn nicht angehakt, und wenn Ihr Twinmap schon habt, wird es einmal abgehakt. Hakt es wieder an, dann bleibt es an. Die Flugmeister und die Flüge einer Reise werden wie bisher gezeigt.
- **Mehr Bilder der Minikarte aus Schlachtzügen.** Mit Helft, Twinmap zu verbessern eingeschaltet schickt ein Lauf durch einen Schlachtzug bis zu 300 Bilder der Minikarte statt 100, damit Twinmap lernt, Euch in den Schlachtzügen zu finden, die am 9. Dezember öffnen. Ein Lauf durch einen Dungeon bleibt bei 100.

### Fixed

- **Zonengrenzen in der Weltkarte.** Auf der 2D-Karte als Weltkarte zeigen Zonen wie Rotkammgebirge, Brennende Steppe, Dun Morogh, Silithus, Krater von Un'Goro und Azshara kein Rechteck in einem anderen Ton mehr über ihren Nachbarn. Die Karte wird beim nächsten Start neu gemalt.`,
    esES: `### Changed

- **El mapa sigue al juego mientras Twinmap está abierto.** Cuando el servidor te desbloquea una banda o una mazmorra, o el juego pasa a una nueva versión, Twinmap rehace su mapa solo, sin reiniciar. Una clave que el servidor envía durante una sesión llega a los archivos del juego cuando el juego se cierra: cierra el juego y vuelve a abrirlo, Twinmap puede quedarse abierto.
- **Las rutas de vuelo empiezan desactivadas.** La red de rutas de vuelo ya no cubre todo el continente desde el primer inicio: Filtros > Mundo > Rutas de vuelo empieza desmarcado, y si ya tienes Twinmap se desmarca una vez. Márcalo de nuevo y se queda activado. Los maestros de vuelo y los vuelos de un trayecto se muestran como antes.
- **Más imágenes del minimapa en las bandas.** Con Ayuda a mejorar Twinmap activado, una incursión en una banda envía hasta 300 imágenes del minimapa en lugar de 100, para que Twinmap aprenda a situarte en las bandas que abren el 9 de diciembre. Una incursión en una mazmorra se queda en 100.

### Fixed

- **Los bordes de las zonas en Mapa del mundo.** En el mapa 2D dibujado como Mapa del mundo, zonas como las Montañas Crestagrana, las Estepas Ardientes, Dun Morogh, Silithus, el Cráter de Un'Goro y Azshara ya no muestran un rectángulo de otro tono sobre sus vecinas. El mapa se vuelve a pintar en el próximo inicio.`,
    esMX: `### Changed

- **El mapa sigue al juego mientras Twinmap está abierto.** Cuando el servidor te desbloquea una banda o un calabozo, o el juego pasa a una nueva versión, Twinmap vuelve a hacer su mapa solo, sin reiniciar. Una clave que el servidor envía durante una sesión llega a los archivos del juego cuando el juego se cierra: cierra el juego y vuelve a abrirlo, Twinmap puede quedarse abierto.
- **Las rutas de vuelo empiezan desactivadas.** La red de rutas de vuelo ya no cubre todo el continente desde el primer inicio: Filtros > Mundo > Rutas de vuelo empieza sin marcar, y si ya tienes Twinmap se desmarca una vez. Márcalo de nuevo y se queda activado. Los maestros de vuelo y los vuelos de un trayecto se muestran como antes.
- **Más imágenes del minimapa en las bandas.** Con Ayuda a mejorar Twinmap activado, una incursión en una banda envía hasta 300 imágenes del minimapa en lugar de 100, para que Twinmap aprenda a ubicarte en las bandas que abren el 9 de diciembre. Una incursión en un calabozo se queda en 100.

### Fixed

- **Los bordes de las zonas en Mapa del mundo.** En el mapa 2D dibujado como Mapa del mundo, zonas como las Montañas Crestagrana, las Estepas Ardientes, Dun Morogh, Silithus, el Cráter de Un'Goro y Azshara ya no muestran un rectángulo de otro tono encima de sus vecinas. El mapa se vuelve a pintar en el próximo inicio.`,
    ruRU: `### Changed

- **Карта следует за игрой, пока Twinmap открыт.** Когда сервер открывает вам рейд или подземелье или игра переходит на новую сборку, Twinmap сам строит карту заново, без перезапуска. Ключ, который сервер присылает во время сеанса, попадает в файлы игры, когда игра закрывается: закройте игру и откройте её снова, Twinmap может оставаться открытым.
- **Маршруты полетов поначалу выключены.** Сеть маршрутов полетов больше не покрывает весь континент с первого запуска: «Фильтры > Мир > Маршруты полетов» поначалу без галочки, а если Twinmap у вас уже есть, галочка снимается один раз. Поставьте её снова, и она останется. Распорядители полетов и перелеты в пути показываются как раньше.
- **Больше снимков мини-карты из рейдов.** Если включено «Помогите улучшить Twinmap», за один заход в рейд отправляется до 300 снимков мини-карты вместо 100, чтобы Twinmap научился находить вас в рейдах, которые открываются 9 декабря. За заход в подземелье по-прежнему 100.

### Fixed

- **Границы зон в виде «Карта мира».** На 2D-карте в виде «Карта мира» такие зоны, как Красногорье, Пылающие степи, Дун Морог, Силитус, Кратер Ун'Горо и Азшара, больше не показывают прямоугольник другого оттенка поверх соседних зон. Карта перерисовывается при следующем запуске.`,
    koKR: `### Changed

- **Twinmap이 열려 있는 동안 지도가 게임을 따라갑니다.** 서버가 공격대나 던전을 열어 주거나 게임이 새 빌드로 바뀌면, Twinmap이 다시 시작하지 않고 스스로 지도를 새로 만듭니다. 접속 중에 서버가 보낸 키는 게임을 닫을 때 게임 파일에 기록됩니다. 게임을 닫았다가 다시 열면 되고, Twinmap은 열어 둔 채로 두어도 됩니다.
- **비행 경로는 꺼진 채로 시작합니다.** 처음 실행할 때부터 비행 경로망이 대륙 전체를 덮지 않습니다. 필터 > 세계 > 비행 경로는 체크가 해제된 채로 시작하며, 이미 Twinmap을 쓰고 있다면 한 번 해제됩니다. 다시 체크하면 계속 켜져 있습니다. 비행 조련사와 여정의 비행 구간은 전처럼 표시됩니다.
- **공격대 미니맵 사진 늘림.** Twinmap 개선에 참여를 켜 두면, 공격대 한 번에 미니맵 사진을 100장 대신 최대 300장까지 보냅니다. 12월 9일에 열리는 공격대에서 Twinmap이 위치를 찾는 법을 배우기 위해서입니다. 던전 한 번은 그대로 100장입니다.

### Fixed

- **세계 지도 모습의 지역 경계.** 세계 지도로 그린 2D 지도에서 붉은마루 산맥, 불타는 평원, 던 모로, 실리더스, 운고로 분화구, 아즈샤라 같은 지역이 더 이상 이웃 지역 위에 다른 색조의 사각형을 보이지 않습니다. 지도는 다음 실행 때 다시 그려집니다.`,
    zhCN: `### Changed

- **Twinmap 打开时，地图会跟随游戏。** 当服务器为你开放一个团队副本或地下城，或者游戏更新到新版本时，Twinmap 会自动重新生成地图，无需重启。服务器在游戏过程中发送的密钥会在游戏关闭时写入游戏文件：关闭游戏再重新打开即可，Twinmap 可以保持打开。
- **飞行路线默认关闭。** 飞行路线网不再从第一次启动起就铺满整个大陆：筛选 > 世界 > 飞行路线 默认不勾选，如果你已经在用 Twinmap，它会被取消勾选一次。重新勾选后会一直保持开启。飞行管理员和行程中的飞行段照常显示。
- **团队副本中更多的小地图图片。** 开启“帮助改进Twinmap”后，一次团队副本最多发送 300 张小地图图片，而不是 100 张，让 Twinmap 学会在 12 月 9 日开放的团队副本中找到你的位置。一次地下城仍为 100 张。

### Fixed

- **“世界地图”样式下的地区边界。** 在以“世界地图”绘制的 2D 地图上，赤脊山、燃烧平原、丹莫罗、希利苏斯、安戈洛环形山和艾萨拉等地区不再在相邻地区上方显示一块色调不同的矩形。地图会在下次启动时重新绘制。`,
  },
  go: {
    'Flight routes start off.': 'layers',
    'More minimap pictures from raids.': 'settings',
    'Zone borders on the World map look.': 'settings',
  },
} satisfies News
