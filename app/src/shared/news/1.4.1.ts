// What's new of 1.4.1 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### Changed

- **Votre flèche dans les donjons, à plus d’endroits.** Quand Twinmap n’a pas de position pour vous dans un donjon, il en trouve une dans plus de cas : aussi là où la minicarte ressemble moins à sa carte, tant que rien ne vous place ailleurs. Depuis certaines salles le jeu ne dessine que cette salle sur la minicarte, et la flèche y manquait souvent : la cour du Donjon d'Ombrecroc, des salles du Monastère écarlate, du Pic Rochenoire et de Hache-tripes. Twinmap connaît maintenant ces salles. Dans les petits donjons il regarde de nouveau jusqu’à deux fois par seconde au lieu de toutes les deux secondes.
- **Les trajets à pied dans les villes.** Sans Shortest Path Forever installé, les chemins à pied suivent la grille de sa version 1.51.5 : à Hurlevent et à Orgrimmar ils ne prennent plus de raccourcis que le terrain ne permet pas, ne grimpent plus les falaises et ne coupent plus entre les étages, et les sorties des grottes sont trouvées.

### Fixed

- **Les repères des boss là où ont lieu les combats.** Roogug dans le Kraal de Tranchebauge, Ramstein Grandgosier, Timmy le Cruel et Échine-de-pierre à Stratholme, Pusillin à Hache-tripes et Magmatus dans La salle des Thanes sont là où les joueurs les tuent. Kormok a un repère à Scholomance.
- **Les donjons avec MapUtils.** Avec Aidez à améliorer Twinmap activé et MapUtils installé, les deux addons ne se prennent plus le repère suivi : ce que vous suiviez avant le donjon est de nouveau suivi quand vous en sortez.`,
    deDE: `### Changed

- **Euer Pfeil in Dungeons, an mehr Orten.** Wenn Twinmap in einem Dungeon keine Position für Euch hat, findet es in mehr Fällen eine: auch dort, wo die Minikarte seiner Karte weniger ähnelt, solange nichts Euch woanders hinsetzt. Aus manchen Räumen zeichnet das Spiel nur diesen Raum auf die Minikarte, und dort fehlte der Pfeil oft: der Hof von Burg Shadowfang, Räume im Scharlachroten Kloster, in der Blackrockspitze und im Düsterbruch. Twinmap kennt diese Räume jetzt. In kleinen Dungeons schaut es bis zu zweimal pro Sekunde wieder nach statt alle zwei Sekunden.
- **Fußwege in den Städten.** Ohne installiertes Shortest Path Forever folgen die Wege zu Fuß dem Raster seiner Version 1.51.5: In Sturmwind und Orgrimmar nehmen sie keine Abkürzungen mehr, die das Gelände nicht zulässt, klettern keine Klippen hinauf und schneiden nicht zwischen Stockwerken durch, und die Ausgänge von Höhlen werden gefunden.

### Fixed

- **Bossmarkierungen dort, wo gekämpft wird.** Roogug im Kral von Razorfen, Ramstein der Verschlinger, Timmy der Grausame und Steinbuckel in Stratholme, Pusillin im Düsterbruch und Magmatus in Die Halle der Thanen stehen dort, wo die Spieler sie töten. Kormok hat eine Markierung in Scholomance.
- **Dungeons mit MapUtils.** Mit Helft, Twinmap zu verbessern eingeschaltet und installiertem MapUtils nehmen sich die beiden Addons nicht mehr gegenseitig die verfolgte Markierung weg: Was Ihr vor dem Dungeon verfolgt habt, wird wieder verfolgt, wenn Ihr ihn verlasst.`,
    esES: `### Changed

- **Tu flecha en las mazmorras, en más sitios.** Cuando Twinmap no tiene una posición para ti dentro de una mazmorra, encuentra una en más casos: también donde el minimapa se parece menos a su mapa, mientras nada te sitúe en otro lugar. Desde algunas salas el juego dibuja solo esa sala en el minimapa, y allí la flecha faltaba a menudo: el patio del Castillo de Colmillo Oscuro, salas del Monasterio Escarlata, de la Cumbre de Roca Negra y de La Masacre. Twinmap ahora conoce esas salas. En las mazmorras pequeñas vuelve a mirar hasta dos veces por segundo en lugar de cada dos segundos.
- **Los trayectos a pie en las ciudades.** Sin Shortest Path Forever instalado, los caminos a pie siguen la cuadrícula de su versión 1.51.5: en Ciudad de Ventormenta y en Orgrimmar ya no toman atajos que el terreno no permite, no suben acantilados ni cortan entre plantas, y se encuentran las salidas de las cuevas.

### Fixed

- **Las marcas de los jefes donde se lucha.** Roogug en Horado Rajacieno, Ramstein el Empachador, Timmy el Cruel y Pidrespina en Stratholme, Pusillín en La Masacre y Magmatus en El Salón de los Feudales están donde los jugadores los matan. Kormok tiene una marca en Scholomance.
- **Las mazmorras con MapUtils.** Con Ayuda a mejorar Twinmap activado y MapUtils instalado, los dos addons ya no se quitan la marca seguida: lo que seguías antes de la mazmorra vuelve a seguirse cuando sales.`,
    esMX: `### Changed

- **Tu flecha en los calabozos, en más lugares.** Cuando Twinmap no tiene una posición para ti dentro de un calabozo, encuentra una en más casos: también donde el minimapa se parece menos a su mapa, mientras nada te ubique en otro lugar. Desde algunas salas el juego dibuja solo esa sala en el minimapa, y ahí la flecha faltaba a menudo: el patio del Castillo de Colmillo Oscuro, salas del Monasterio Escarlata, de la Cumbre de Roca Negra y de La Masacre. Twinmap ahora conoce esas salas. En los calabozos pequeños vuelve a mirar hasta dos veces por segundo en lugar de cada dos segundos.
- **Los trayectos a pie en las ciudades.** Sin Shortest Path Forever instalado, los caminos a pie siguen la cuadrícula de su versión 1.51.5: en Ciudad de Ventormenta y en Orgrimmar ya no toman atajos que el terreno no permite, no suben acantilados ni cortan entre pisos, y se encuentran las salidas de las cuevas.

### Fixed

- **Los marcadores de los jefes donde se pelea.** Roogug en Horado Rajacieno, Ramstein el Empachador, Timmy el Cruel y Pidrespina en Stratholme, Pusillín en La Masacre y Magmatus en El Salón de Señores Feudales están donde los jugadores los matan. Kormok tiene un marcador en Scholomance.
- **Los calabozos con MapUtils.** Con Ayuda a mejorar Twinmap activado y MapUtils instalado, los dos addons ya no se quitan el marcador seguido: lo que seguías antes del calabozo vuelve a seguirse cuando sales.`,
    ruRU: `### Changed

- **Ваша стрелка в подземельях, в большем числе мест.** Когда Twinmap не знает, где вы в подземелье, он находит ваше место в большем числе случаев: и там, где мини-карта меньше похожа на его карту, если ничто не помещает вас в другое место. Из некоторых комнат игра рисует на мини-карте только эту комнату, и там стрелки часто не было: двор Крепости Темного Клыка, комнаты Монастыря Алого ордена, Вершины Черной горы и Забытого Города. Теперь Twinmap знает эти комнаты. В небольших подземельях он смотрит снова до двух раз в секунду, а не раз в две секунды.
- **Пешие маршруты в городах.** Если Shortest Path Forever не установлен, пешие пути идут по сетке его версии 1.51.5: в Штормграде и Оргриммаре они больше не срезают там, где местность этого не позволяет, не взбираются на скалы и не проходят между этажами, а выходы из пещер находятся.

### Fixed

- **Точки боссов там, где идут бои.** Ругуг в Лабиринтах Иглошкурых, Рамштайн Ненасытный, Тимми Беспощадный и Каменный Гребень в Стратхольме, Пузиллин в Забытом Городе и Magmatus в Чертогах танов стоят там, где игроки их убивают. У Кормока есть точка в Некроситете.
- **Подземелья с MapUtils.** Если включено «Помогите улучшить Twinmap» и установлен MapUtils, два аддона больше не отбирают друг у друга отслеживаемую точку: то, что вы отслеживали до подземелья, снова отслеживается, когда вы выходите.`,
    koKR: `### Changed

- **던전 안의 화살표, 더 많은 곳에서.** 던전 안에서 Twinmap이 위치를 모를 때 더 많은 경우에 위치를 찾습니다. 미니맵이 지도와 덜 닮은 곳에서도, 다른 곳으로 볼 만한 것이 없으면 찾습니다. 어떤 방에서는 게임이 미니맵에 그 방만 그리는데, 그런 곳에서는 화살표가 자주 보이지 않았습니다. 그림자송곳니 성채의 안뜰, 붉은십자군 수도원과 검은바위 첨탑과 혈투의 전장의 방들입니다. 이제 Twinmap이 그 방들을 압니다. 작은 던전에서는 2초마다가 아니라 초당 최대 두 번 다시 살펴봅니다.
- **도시 안의 도보 경로.** Shortest Path Forever가 설치되어 있지 않으면 도보 경로는 그 1.51.5 버전의 격자를 따릅니다. 스톰윈드와 오그리마에서 더 이상 지형이 허락하지 않는 지름길로 가거나 절벽을 오르거나 층 사이를 가로지르지 않으며, 동굴 출구도 찾습니다.

### Fixed

- **우두머리 핀을 싸우는 자리로.** 가시덩굴 우리의 루구그, 스트라솔름의 먹보 람스타인과 잔혹한 티미와 뾰족바위, 혈투의 전장의 푸실린, 영주의 전당의 Magmatus가 플레이어들이 처치하는 자리에 있습니다. 스칼로맨스에 코르모크의 핀이 생겼습니다.
- **MapUtils와 함께하는 던전.** Twinmap 개선에 참여를 켜고 MapUtils를 설치한 경우, 두 애드온이 더 이상 서로의 추적 핀을 빼앗지 않습니다. 던전에 들어가기 전에 추적하던 것은 나올 때 다시 추적됩니다.`,
    zhCN: `### Changed

- **地下城里的箭头，出现在更多地方。** 当 Twinmap 在地下城里不知道你的位置时，现在在更多情况下能找到：即使小地图与它的地图不那么相似，只要没有别的地方同样相像。在某些房间里，游戏只在小地图上画出这一个房间，箭头在那里经常不出现：影牙城堡的庭院，以及血色修道院、黑石塔和厄运之槌的一些房间。Twinmap 现在认识这些房间了。在小型地下城里，它最多每秒重新查看两次，而不是每两秒一次。
- **城市里的步行路线。** 未安装 Shortest Path Forever 时，步行路径使用其 1.51.5 版本的网格：在暴风城和奥格瑞玛，路线不再走地形不允许的捷径，不再爬悬崖或在楼层之间穿行，洞穴的出口也能找到了。

### Fixed

- **首领标记移到战斗发生的地方。** 剃刀沼泽的鲁古格，斯坦索姆的吞咽者拉姆斯登、残忍的提米和石脊，厄运之槌的普希林，以及领主大厅的 Magmatus，现在都在玩家击杀他们的位置。通灵学院里的库尔莫克有了标记。
- **与 MapUtils 一起进地下城。** 开启“帮助改进Twinmap”并安装了 MapUtils 时，两个插件不再互相抢走追踪的标记：你进地下城前追踪的目标，出来后会重新追踪。`,
  },
  go: {
    'Dungeons with MapUtils.': 'settings',
  },
} satisfies News
