// What's new of 1.8.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Les ailes du Monastère Écarlate.** Sur la carte, chacune de ses quatre ailes a sa propre porte, nommée Cimetière, Bibliothèque, Armurerie et Cathédrale, et chercher une aile vous mène à sa porte, comme pour Hache-Tripes.
- **Ce que vendent les intendants JcJ.** Les intendants de Hurlevent et d’Orgrimmar listent l’équipement Premier que les joueurs les ont vus vendre, et chercher un objet trouve l’intendant qui le vend.

### Changed

- **Les mises à jour au prochain lancement.** Une nouvelle version trouvée pendant que Twinmap est ouverte se télécharge toujours en arrière-plan, mais s’installe désormais à la prochaine ouverture de Twinmap au lieu de sa fermeture. Windows qui s’éteint ou redémarre avec Twinmap ouverte ne peut plus la laisser à moitié installée.
- **Plus de prises sur la couche Pêche.** 990 prises de plus venant des joueurs qui partagent leurs données : 20 nouveaux endroits, 65 endroits avec plus de prises ou plus d’espèces, et les premières prises à Riverglades, Zephras Isle et Mount Hyjal.
- **PNJ, portes et boss là où les joueurs les trouvent.** D’après ce qu’ont vu les joueurs qui partagent leurs données : trois PNJ placés là où on les rencontre et deux remis là où Questie les place, les portes de City of Dalaran, Alcaz Prison et The Shaper’s Terrace là où les joueurs entrent, six repères de boss là où les joueurs les tuent, et un repère pour deux boss qui n’en avaient pas.
- **Plus de maîtres.** Le panneau des maîtres a les sorts et les coûts de huit maîtres de plus, et de nouvelles lignes pour onze autres.

### Fixed

- **Ruins of Lordaeron.** À l’intérieur, la carte montre les ruines au lieu de la Fossoyeuse que le jeu garde en dessous, et en 3D la flèche et le trajet restent sur les ruines.
- **La carte arrêtée par deux Twinmap.** Quand deux Twinmap préparaient le même morceau de la carte au même moment, la carte pouvait s’arrêter en échec jusqu’à ce que vous réessayiez. Elle continue désormais.
- **Deux intendants dessinés comme des bâtiments.** Deux intendants JcJ s’affichaient comme une auberge et un hôtel des ventes : ils sont de nouveau des marchands, avec leur panneau.`,
    deDE: `### New

- **Die Flügel des Scharlachroten Klosters.** Auf der Karte hat jeder seiner vier Flügel eine eigene Tür, benannt Friedhof, Bibliothek, Waffenkammer und Kathedrale, und die Suche nach einem Flügel führt Euch zu seiner Tür, wie bei Düsterbruch.
- **Was die PvP-Rüstmeister verkaufen.** Die Rüstmeister in Sturmwind und Orgrimmar listen die Premier-Ausrüstung, die Spieler sie verkaufen sahen, und die Suche nach einem Gegenstand findet den Rüstmeister, der ihn verkauft.

### Changed

- **Updates beim nächsten Start.** Eine neue Version, die gefunden wird, während Twinmap offen ist, lädt weiter im Hintergrund herunter, wird aber jetzt beim nächsten Öffnen von Twinmap installiert statt beim Schließen. Fährt Windows mit offenem Twinmap herunter oder startet neu, kann es nicht mehr halb installiert zurückbleiben.
- **Mehr Fänge auf der Ebene Angeln.** 990 weitere Fänge von den Spielern, die Daten teilen: 20 neue Orte, 65 Orte mit mehr Fängen oder mehr Fischarten und die ersten Fänge in Riverglades, Zephras Isle und Mount Hyjal.
- **NSCs, Türen und Bosse, wo Spieler sie finden.** Nach dem, was die Spieler gesehen haben, die Daten teilen: drei NSCs dort, wo man sie trifft, und zwei zurück, wo Questie sie hat, die Türen von City of Dalaran, Alcaz Prison und The Shaper’s Terrace dort, wo Spieler hineingehen, sechs Boss-Markierungen dort, wo Spieler die Bosse töten, und eine Markierung für zwei Bosse, die keine hatten.
- **Mehr Lehrer.** Das Lehrer-Panel hat die Zauber und Kosten von acht weiteren Lehrern und neue Zeilen für elf andere.

### Fixed

- **Ruins of Lordaeron.** Drinnen zeigt die Karte die Ruinen statt der Unterstadt, die das Spiel darunter hat, und in 3D bleiben Pfeil und Route auf den Ruinen.
- **Die Karte, gestoppt von zwei Twinmaps.** Bereiteten zwei Twinmaps im selben Moment dasselbe Stück der Karte vor, konnte die Karte als fehlgeschlagen stehen bleiben, bis Ihr es erneut versucht habt. Jetzt läuft sie weiter.
- **Zwei Rüstmeister als Gebäude gezeichnet.** Zwei PvP-Rüstmeister erschienen als Gasthaus und Auktionshaus: Sie sind wieder Händler, mit ihrem Panel.`,
    esES: `### New

- **Las alas del Monasterio Escarlata.** En el mapa, cada una de sus cuatro alas tiene su propia puerta, llamada Cementerio, Biblioteca, Armería y Catedral, y buscar un ala te lleva a su puerta, como en La Masacre.
- **Lo que venden los intendentes JcJ.** Los intendentes de Ventormenta y Orgrimmar enumeran el equipo Premier que los jugadores les vieron vender, y buscar un objeto encuentra al intendente que lo vende.

### Changed

- **Actualizaciones en el siguiente inicio.** Una versión nueva encontrada con Twinmap abierta se sigue descargando en segundo plano, pero ahora se instala la próxima vez que abras Twinmap en lugar de al cerrarla. Si Windows se apaga o se reinicia con Twinmap abierta, ya no puede quedar instalada a medias.
- **Más capturas en la capa Pesca.** 990 capturas más de los jugadores que comparten datos: 20 lugares nuevos, 65 lugares con más capturas o más especies, y las primeras capturas en Riverglades, Zephras Isle y Mount Hyjal.
- **PNJ, puertas y jefes donde los encuentran los jugadores.** Según lo que vieron los jugadores que comparten datos: tres PNJ colocados donde se les encuentra y dos devueltos a donde los tiene Questie, las puertas de City of Dalaran, Alcaz Prison y The Shaper’s Terrace donde entran los jugadores, seis marcas de jefe donde los jugadores los matan, y una marca para dos jefes que no tenían.
- **Más instructores.** El panel de instructores tiene los hechizos y costes de ocho instructores más, y líneas nuevas para otros once.

### Fixed

- **Ruins of Lordaeron.** Dentro, el mapa muestra las ruinas en lugar de Entrañas, que el juego guarda debajo, y en 3D la flecha y el trayecto se quedan sobre las ruinas.
- **El mapa detenido por dos Twinmap.** Cuando dos Twinmap preparaban el mismo trozo del mapa a la vez, el mapa podía quedarse detenido como fallido hasta que volvieras a intentarlo. Ahora sigue adelante.
- **Dos intendentes dibujados como edificios.** Dos intendentes JcJ aparecían como una posada y una casa de subastas: vuelven a ser vendedores, con su panel.`,
    esMX: `### New

- **Las alas del Monasterio Escarlata.** En el mapa, cada una de sus cuatro alas tiene su propia puerta, llamada Cementerio, Biblioteca, Armería y Catedral, y buscar un ala te lleva a su puerta, como en La Masacre.
- **Lo que venden los intendentes JcJ.** Los intendentes de Ventormenta y Orgrimmar enumeran el equipo Premier que los jugadores les vieron vender, y buscar un objeto encuentra al intendente que lo vende.

### Changed

- **Actualizaciones en el siguiente inicio.** Una versión nueva encontrada con Twinmap abierta se sigue descargando en segundo plano, pero ahora se instala la próxima vez que abras Twinmap en lugar de al cerrarla. Si Windows se apaga o se reinicia con Twinmap abierta, ya no puede quedar instalada a medias.
- **Más capturas en la capa Pesca.** 990 capturas más de los jugadores que comparten datos: 20 lugares nuevos, 65 lugares con más capturas o más especies, y las primeras capturas en Riverglades, Zephras Isle y Mount Hyjal.
- **PNJ, puertas y jefes donde los encuentran los jugadores.** Según lo que vieron los jugadores que comparten datos: tres PNJ colocados donde se les encuentra y dos devueltos a donde los tiene Questie, las puertas de City of Dalaran, Alcaz Prison y The Shaper’s Terrace donde entran los jugadores, seis marcadores de jefe donde los jugadores los matan, y un marcador para dos jefes que no tenían.
- **Más instructores.** El panel de instructores tiene los hechizos y costos de ocho instructores más, y líneas nuevas para otros once.

### Fixed

- **Ruins of Lordaeron.** Adentro, el mapa muestra las ruinas en lugar de Entrañas, que el juego guarda debajo, y en 3D la flecha y el trayecto se quedan sobre las ruinas.
- **El mapa detenido por dos Twinmap.** Cuando dos Twinmap preparaban el mismo pedazo del mapa al mismo tiempo, el mapa podía quedarse detenido como fallido hasta que volvieras a intentarlo. Ahora sigue adelante.
- **Dos intendentes dibujados como edificios.** Dos intendentes JcJ aparecían como una posada y una casa de subastas: vuelven a ser vendedores, con su panel.`,
    ruRU: `### New

- **Крылья Монастыря Алого ордена.** На карте у каждого из четырех крыльев своя дверь, с названиями «Кладбище», «Библиотека», «Оружейная» и «Собор», а поиск крыла ведет к его двери, как в Забытом Городе.
- **Что продают интенданты PvP.** Интенданты в Штормграде и Оргриммаре показывают снаряжение Premier, которое игроки видели у них в продаже, а поиск предмета находит интенданта, который его продает.

### Changed

- **Обновления при следующем запуске.** Новая версия, найденная, пока Twinmap открыт, по-прежнему скачивается в фоне, но теперь устанавливается при следующем запуске Twinmap, а не при закрытии. Если Windows выключится или перезагрузится с открытым Twinmap, он больше не останется установленным наполовину.
- **Больше улова в слое «Рыбная ловля».** Еще 990 уловов от игроков, которые делятся данными: 20 новых мест, 65 мест с большим уловом или большим числом видов рыбы и первые уловы в Riverglades, Zephras Isle и Mount Hyjal.
- **НИП, двери и боссы там, где их находят игроки.** По тому, что видели игроки, которые делятся данными: три НИП там, где их встречают, и два обратно там, где их держит Questie, двери City of Dalaran, Alcaz Prison и The Shaper’s Terrace там, где входят игроки, шесть меток боссов там, где игроки их убивают, и метка для двух боссов, у которых ее не было.
- **Больше наставников.** В панели наставника есть заклинания и цены еще восьми наставников и новые строки для одиннадцати других.

### Fixed

- **Ruins of Lordaeron.** Внутри карта показывает руины, а не Подгород, который игра держит под ними, а в 3D стрелка и путь остаются на руинах.
- **Карта, остановленная двумя Twinmap.** Когда два Twinmap готовили один и тот же кусок карты одновременно, карта могла остановиться с ошибкой, пока вы не попробуете снова. Теперь она продолжает работу.
- **Два интенданта, нарисованные как здания.** Два интенданта PvP показывались как таверна и аукцион: они снова торговцы, со своей панелью.`,
    koKR: `### New

- **붉은십자군 수도원의 각 구역.** 지도에서 네 구역마다 묘지, 도서관, 무기고, 대성당이라는 이름의 입구가 따로 생겼고, 구역을 검색하면 혈투의 전장처럼 그 구역의 입구로 이동합니다.
- **PvP 병참장교가 파는 것.** 스톰윈드와 오그리마의 병참장교가 플레이어들이 본 Premier 장비 판매 목록을 보여 주고, 아이템을 검색하면 그 아이템을 파는 병참장교를 찾습니다.

### Changed

- **다음 실행 때 업데이트.** Twinmap이 열려 있는 동안 찾은 새 버전은 여전히 백그라운드에서 내려받지만, 이제 Twinmap을 닫을 때가 아니라 다음에 열 때 설치됩니다. Twinmap이 열린 채 Windows가 종료되거나 다시 시작되어도 더 이상 반쯤 설치된 상태로 남지 않습니다.
- **낚시 레이어에 더 많은 낚시 기록.** 데이터를 공유하는 플레이어들의 낚시 기록 990건이 더해졌습니다. 새로운 장소 20곳, 기록이나 물고기 종류가 늘어난 장소 65곳, 그리고 Riverglades, Zephras Isle, Mount Hyjal의 첫 기록입니다.
- **플레이어가 찾는 곳에 있는 NPC, 입구, 우두머리.** 데이터를 공유하는 플레이어들이 본 것을 바탕으로 했습니다. NPC 3명을 만나는 곳에 두고 2명을 Questie의 위치로 되돌렸으며, City of Dalaran, Alcaz Prison, The Shaper’s Terrace의 입구를 플레이어가 들어가는 곳으로 옮겼고, 우두머리 표시 6개를 플레이어가 처치하는 곳으로 옮겼고, 표시가 없던 우두머리 2명에게 표시를 더했습니다.
- **더 많은 기술 전문가.** 기술 전문가 패널에 기술 전문가 8명의 주문과 비용이 더해졌고, 다른 11명에게 새 줄이 생겼습니다.

### Fixed

- **Ruins of Lordaeron.** 안에서 지도가 게임이 그 아래에 두고 있는 언더시티 대신 폐허를 보여 주며, 3D에서도 화살표와 경로가 폐허 위에 머뭅니다.
- **두 Twinmap 때문에 멈추는 지도.** 두 Twinmap이 같은 순간에 지도의 같은 부분을 준비하면, 다시 시도할 때까지 지도가 실패로 멈출 수 있었습니다. 이제 계속 진행됩니다.
- **건물로 그려진 병참장교 둘.** PvP 병참장교 두 명이 여관과 경매장으로 표시되었습니다. 이제 다시 상인으로, 패널과 함께 표시됩니다.`,
    zhCN: `### New

- **血色修道院的各个区域。**地图上，它的四个区域各有自己的入口，名为墓地、图书馆、武器库和大教堂；搜索一个区域会带你到它的入口，和厄运之槌一样。
- **PvP军需官出售的物品。**暴风城和奥格瑞玛的军需官会列出玩家看到他们出售的Premier装备；搜索一件物品会找到出售它的军需官。

### Changed

- **下次启动时更新。**Twinmap打开时发现的新版本仍会在后台下载，但现在会在下次打开Twinmap时安装，而不是在关闭时。Twinmap打开时Windows关机或重启，不会再让它只安装一半。
- **钓鱼图层上更多的渔获。**来自分享数据的玩家的990条渔获：20个新地点，65个地点有了更多渔获或更多种鱼，以及Riverglades、Zephras Isle和Mount Hyjal的第一批渔获。
- **NPC、入口和首领放在玩家找到它们的地方。**根据分享数据的玩家所见：3个NPC放到了遇见它们的地方，2个回到Questie的位置；City of Dalaran、Alcaz Prison和The Shaper’s Terrace的入口移到玩家进入的地方；6个首领标记移到玩家击杀它们的地方；还为2个原本没有标记的首领加上了标记。
- **更多训练师。**训练师面板新增了8位训练师的法术和费用，另有11位训练师有了新的条目。

### Fixed

- **Ruins of Lordaeron。**在里面，地图显示的是废墟，而不是游戏放在它下面的幽暗城；在3D中，箭头和路线也停留在废墟上。
- **两个Twinmap导致地图停止。**当两个Twinmap同时准备地图的同一块时，地图可能会以失败停下，直到你重试。现在它会继续。
- **两个军需官被画成了建筑。**两个PvP军需官曾显示为旅店和拍卖行：现在它们又是商人，并有自己的面板。`,
  },
  go: {
    'Updates at the next start.': 'settings',
    'More catches on the Fishing layer.': 'layers',
  },
} satisfies News
