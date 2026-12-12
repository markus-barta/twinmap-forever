// What's new of 1.9.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Des repères d’objectif là où Questie n’en a pas.** Pour certains objectifs de quête, Questie ne connaît aucun endroit, et la carte ne montrait rien. Là où les joueurs qui partagent leurs données accomplissent une telle étape, la carte, la colonne Maintenant et le téléphone montrent désormais le point d’objectif, au nom de la quête, jusqu’à ce que le jeu indique l’étape accomplie : 75 étapes dans une cinquantaine de quêtes, dont 30 sur Mount Hyjal.
- **Les portes de Hyjal Summit et de The Barrow Deeps.** Les deux raids ouverts le 10 décembre ont leur porte sur la carte, sur Mount Hyjal et au Berceau-de-l’Hiver, et chercher l’un ou l’autre vous y mène. Merci à Stalioot.
- **Un interrupteur pour les mises à jour.** Options, Confidentialité propose Rechercher les nouvelles versions, activé au départ. Désactivé, Twinmap ne demande jamais à GitHub s’il existe une version plus récente et ne se met plus à jour toute seule : vous téléchargez les nouvelles versions sur twinmap.app.

### Changed

- **Votre position dans Hyjal Summit.** Dans Hyjal Summit, Twinmap trouve désormais votre position grâce à la minicarte, ce qu’elle n’arrivait jamais à faire, et une recherche sans position connue prend quelques secondes au plus au lieu d’une minute environ.
- **La liaison à travers les filtres de jeu.** Les filtres qui changent l’image du jeu, comme les filtres de jeu NVIDIA et ReShade, ne coupent plus la liaison avec une teinte de couleur ou une accentuation. Quand la bande est vue mais reste illisible, la ligne en bas de la carte le dit, avec ce qu’il faut désactiver, au lieu de « Aucun signal du jeu ». Merci à Stalioot.
- **La désinstallation enlève la carte.** Retirer Twinmap de Windows supprime aussi la carte qu’elle a construite à partir du jeu, près d’un gigaoctet. Vos options et vos personnages restent, pour le jour où vous la réinstallez, et une mise à jour laisse la carte en place.
- **Plus de prises sur la couche Pêche.** 1 406 prises de plus venant des joueurs qui partagent leurs données : 21 nouveaux endroits, dont les premiers à Forgefer, plus de prises à 81 endroits, et à 24 d’entre eux le poisson montré en premier est désormais celui que les joueurs y pêchent le plus.
- **Des PNJ là où les joueurs les trouvent.** Deux PNJ placés là où les joueurs les rencontrent, et deux remis là où Questie les place.
- **Plus de maîtres.** Le panneau des maîtres a les sorts et les coûts de quatre maîtres de plus, et de nouvelles lignes pour neuf autres.

### Fixed

- **Un panneau qui arrêtait toute la page.** Une erreur dans un panneau, comme certains joueurs en ont rencontré les 9 et 10 décembre, pouvait empêcher toute la page de se mettre à jour. Désormais, seul ce panneau indique qu’il ne fonctionne plus, avec Réessayer, et le reste de Twinmap continue de fonctionner.`,
    deDE: `### New

- **Questziel-Markierungen, wo Questie keine hat.** Für manche Questziele kennt Questie keinen Ort, und die Karte zeigte nichts. Wo die Spieler, die Daten teilen, einen solchen Schritt erledigen, zeigen die Karte, die Spalte Jetzt und das Telefon jetzt den Questziel-Punkt, benannt nach der Quest, bis das Spiel den Schritt als erledigt meldet: 75 Schritte in etwa 50 Quests, 30 davon auf Mount Hyjal.
- **Die Türen von Hyjal Summit und The Barrow Deeps.** Die beiden am 10. Dezember geöffneten Schlachtzüge haben ihre Tür auf der Karte, auf Mount Hyjal und in Winterquell, und die Suche nach einem von ihnen führt Euch dorthin. Danke an Stalioot.
- **Ein Schalter für Aktualisierungen.** Unter Optionen, Datenschutz gibt es Nach neuen Versionen suchen, anfangs eingeschaltet. Ausgeschaltet fragt Twinmap GitHub nie nach einer neueren Version und aktualisiert sich nicht mehr selbst: Neue Versionen ladet Ihr von twinmap.app herunter.

### Changed

- **Euer Standort in Hyjal Summit.** In Hyjal Summit findet Twinmap Euren Standort jetzt über die Minikarte, was ihm vorher nie gelang, und eine Suche ohne bekannten Standort dauert höchstens ein paar Sekunden statt etwa einer Minute.
- **Die Verbindung durch Spielfilter.** Filter, die das Spielbild verändern, etwa NVIDIA-Spielfilter und ReShade, unterbrechen die Verbindung nicht mehr mit einem Farbstich oder Nachschärfen. Wird der Streifen gesehen, kann aber trotzdem nicht gelesen werden, sagt das die Zeile unten auf der Karte, samt dem, was Ihr ausschalten solltet, statt „Kein Signal vom Spiel“. Danke an Stalioot.
- **Deinstallieren entfernt die Karte.** Wenn Ihr Twinmap aus Windows entfernt, wird auch die Karte gelöscht, die es aus dem Spiel gebaut hat, fast ein Gigabyte. Eure Optionen und Charaktere bleiben, für den Fall, dass Ihr es wieder installiert, und ein Update lässt die Karte, wo sie ist.
- **Mehr Fänge auf der Ebene Angeln.** 1.406 weitere Fänge von den Spielern, die Daten teilen: 21 neue Orte, darunter die ersten in Eisenschmiede, mehr Fänge an 81 Orten, und an 24 davon ist der zuerst gezeigte Fisch jetzt der, den Spieler dort am häufigsten fangen.
- **NSCs, wo Spieler sie finden.** Zwei NSCs dort, wo Spieler sie treffen, und zwei zurück, wo Questie sie hat.
- **Mehr Lehrer.** Das Lehrer-Panel hat die Zauber und Kosten von vier weiteren Lehrern und neue Zeilen für neun andere.

### Fixed

- **Ein Panel, das die ganze Seite anhielt.** Ein Fehler in einem Panel, wie ihn manche Spieler am 9. und 10. Dezember hatten, konnte die ganze Seite an der Aktualisierung hindern. Jetzt meldet nur dieses Panel, dass es nicht mehr funktioniert, mit Erneut versuchen, und der Rest von Twinmap funktioniert weiter.`,
    esES: `### New

- **Marcas de objetivo donde Questie no tiene.** Para algunos objetivos de misión, Questie no conoce ningún lugar y el mapa no mostraba nada. Donde los jugadores que comparten datos hacen ese paso, el mapa, la columna Ahora y el teléfono muestran ahora el punto de objetivo, con el nombre de la misión, hasta que el juego da el paso por hecho: 75 pasos en unas 50 misiones, 30 de ellos en Mount Hyjal.
- **Las puertas de Hyjal Summit y The Barrow Deeps.** Las dos bandas abiertas el 10 de diciembre tienen su puerta en el mapa, en Mount Hyjal y en Cuna del Invierno, y buscar cualquiera de ellas te lleva allí. Gracias a Stalioot.
- **Un interruptor para las actualizaciones.** En Opciones, Privacidad está Buscar nuevas versiones, activado de inicio. Si lo desactivas, Twinmap nunca pregunta a GitHub si hay una versión más reciente y deja de actualizarse sola: descargas las nuevas versiones de twinmap.app.

### Changed

- **Tu posición en Hyjal Summit.** Dentro de Hyjal Summit, Twinmap encuentra ahora tu posición con el minimapa, algo que antes nunca lograba, y una búsqueda sin posición conocida tarda unos segundos como mucho en lugar de cerca de un minuto.
- **La conexión a través de los filtros de juego.** Los filtros que cambian la imagen del juego, como los filtros de juego de NVIDIA y ReShade, ya no cortan la conexión con un tinte de color o con el enfoque. Cuando la franja se ve pero aun así no se puede leer, la línea al pie del mapa lo dice, junto con lo que hay que desactivar, en lugar de «No llega ninguna señal del juego». Gracias a Stalioot.
- **Desinstalar quita el mapa.** Quitar Twinmap de Windows borra también el mapa que creó a partir del juego, casi un gigabyte. Tus opciones y personajes se quedan, por si vuelves a instalarla, y una actualización deja el mapa en su sitio.
- **Más capturas en la capa Pesca.** 1406 capturas más de los jugadores que comparten datos: 21 lugares nuevos, entre ellos los primeros en Forjaz, más capturas en 81 lugares, y en 24 de ellos el pez que se muestra primero es ahora el que más pescan allí los jugadores.
- **PNJ donde los encuentran los jugadores.** Dos PNJ colocados donde los jugadores los encuentran, y dos devueltos a donde los tiene Questie.
- **Más instructores.** El panel de instructores tiene los hechizos y costes de cuatro instructores más, y líneas nuevas para otros nueve.

### Fixed

- **Un panel que detenía toda la página.** Un error dentro de un panel, como el que algunos jugadores encontraron el 9 y el 10 de diciembre, podía impedir que toda la página se actualizara. Ahora solo ese panel dice que ha dejado de funcionar, con Reintentar, y el resto de Twinmap sigue funcionando.`,
    esMX: `### New

- **Marcas de objetivo donde Questie no tiene.** Para algunos objetivos de misión, Questie no conoce ningún lugar y el mapa no mostraba nada. Donde los jugadores que comparten datos hacen ese paso, el mapa, la columna Ahora y el teléfono ahora muestran el punto de objetivo, con el nombre de la misión, hasta que el juego marca el paso como hecho: 75 pasos en unas 50 misiones, 30 de ellos en Mount Hyjal.
- **Las puertas de Hyjal Summit y The Barrow Deeps.** Las dos bandas abiertas el 10 de diciembre tienen su puerta en el mapa, en Mount Hyjal y en Cuna del Invierno, y buscar cualquiera de ellas te lleva ahí. Gracias a Stalioot.
- **Un interruptor para las actualizaciones.** En Opciones, Privacidad está Buscar nuevas versiones, activado desde el inicio. Si lo desactivas, Twinmap nunca le pregunta a GitHub si hay una versión más reciente y ya no se actualiza sola: descargas las nuevas versiones de twinmap.app.

### Changed

- **Tu posición en Hyjal Summit.** Dentro de Hyjal Summit, Twinmap ahora encuentra tu posición con el minimapa, algo que antes nunca lograba, y una búsqueda sin posición conocida tarda unos segundos como máximo en lugar de casi un minuto.
- **La conexión a través de los filtros de juego.** Los filtros que cambian la imagen del juego, como los filtros de juego de NVIDIA y ReShade, ya no cortan la conexión con un tinte de color o con el enfoque. Cuando la franja se ve pero aun así no se puede leer, la línea al pie del mapa lo dice, junto con lo que hay que desactivar, en lugar de «No llega ninguna señal del juego». Gracias a Stalioot.
- **Desinstalar quita el mapa.** Quitar Twinmap de Windows también borra el mapa que creó a partir del juego, casi un gigabyte. Tus opciones y personajes se quedan, por si la vuelves a instalar, y una actualización deja el mapa en su lugar.
- **Más capturas en la capa Pesca.** 1406 capturas más de los jugadores que comparten datos: 21 lugares nuevos, entre ellos los primeros en Forjaz, más capturas en 81 lugares, y en 24 de ellos el pez que se muestra primero ahora es el que más pescan ahí los jugadores.
- **PNJ donde los encuentran los jugadores.** Dos PNJ colocados donde los jugadores los encuentran, y dos devueltos a donde los tiene Questie.
- **Más instructores.** El panel de instructores tiene los hechizos y costos de cuatro instructores más, y líneas nuevas para otros nueve.

### Fixed

- **Un panel que detenía toda la página.** Un error dentro de un panel, como el que algunos jugadores encontraron el 9 y el 10 de diciembre, podía impedir que toda la página se actualizara. Ahora solo ese panel dice que dejó de funcionar, con Reintentar, y el resto de Twinmap sigue funcionando.`,
    ruRU: `### New

- **Метки задач там, где у Questie их нет.** Для некоторых задач заданий Questie не знает места, и карта ничего не показывала. Там, где игроки, которые делятся данными, выполняют такой шаг, карта, столбец «Сейчас» и телефон теперь показывают точку задачи с названием задания, пока игра не сочтет шаг выполненным: 75 шагов примерно в 50 заданиях, 30 из них на Mount Hyjal.
- **Двери Hyjal Summit и The Barrow Deeps.** У двух рейдов, открытых 10 декабря, есть дверь на карте, на Mount Hyjal и в Зимних Ключах, и поиск любого из них ведет к ней. Спасибо Stalioot.
- **Переключатель для обновлений.** В разделе «Параметры», «Конфиденциальность» есть пункт «Проверять новые версии», включенный с самого начала. Если его выключить, Twinmap никогда не спрашивает у GitHub о более новой версии и больше не обновляется сама: новые версии вы скачиваете с twinmap.app.

### Changed

- **Ваше место в Hyjal Summit.** В Hyjal Summit Twinmap теперь находит ваше место по миникарте, чего раньше ей никогда не удавалось, а поиск без известного места занимает самое большее несколько секунд вместо примерно минуты.
- **Связь сквозь игровые фильтры.** Фильтры, меняющие картинку игры, например игровые фильтры NVIDIA и ReShade, больше не обрывают связь цветовым оттенком или повышением резкости. Если полоса видна, но прочитать ее все равно нельзя, строка внизу карты так и говорит и подсказывает, что выключить, вместо «Нет сигнала от игры». Спасибо Stalioot.
- **Удаление убирает карту.** Удаление Twinmap из Windows убирает и карту, которую она построила по игре, почти гигабайт. Ваши параметры и персонажи остаются на случай, если вы установите ее снова, а обновление оставляет карту на месте.
- **Больше улова в слое «Рыбная ловля».** Еще 1406 уловов от игроков, которые делятся данными: 21 новое место, среди них первые в Стальгорне, больше улова в 81 месте, и в 24 из них первой показана та рыба, которую игроки там ловят чаще всего.
- **НИП там, где их находят игроки.** Два НИП там, где их встречают игроки, и два обратно там, где их держит Questie.
- **Больше наставников.** В панели наставника есть заклинания и цены еще четырех наставников и новые строки для девяти других.

### Fixed

- **Одна панель останавливала всю страницу.** Ошибка в одной панели, с которой некоторые игроки столкнулись 9 и 10 декабря, могла остановить обновление всей страницы. Теперь только эта панель сообщает, что перестала работать, с кнопкой «Повторить», а остальная часть Twinmap продолжает работать.`,
    koKR: `### New

- **Questie에 없는 임무 표시.** 일부 퀘스트 임무는 Questie가 장소를 알지 못해 지도에 아무것도 표시되지 않았습니다. 이제 데이터를 공유하는 플레이어들이 그런 단계를 수행하는 곳에, 게임이 그 단계를 완료로 알릴 때까지 지도, 현재 열, 휴대폰에 퀘스트 이름이 붙은 임무 점이 표시됩니다. 약 50개 퀘스트의 75단계이며, 그중 30단계가 Mount Hyjal에 있습니다.
- **Hyjal Summit과 The Barrow Deeps의 입구.** 12월 10일에 열린 두 공격대 던전의 입구가 Mount Hyjal과 여명의 설원에 지도에 표시되며, 둘 중 하나를 검색하면 그곳으로 이동합니다. Stalioot에게 감사합니다.
- **업데이트 스위치.** 설정, 개인정보에 새 버전 확인이 생겼으며 처음에는 켜져 있습니다. 끄면 Twinmap은 GitHub에 새 버전을 묻지 않고 더 이상 스스로 업데이트하지 않습니다. 새 버전은 twinmap.app에서 내려받으십시오.

### Changed

- **Hyjal Summit 안에서의 위치.** 이제 Hyjal Summit 안에서 Twinmap이 미니맵으로 위치를 찾습니다. 전에는 한 번도 찾지 못했습니다. 위치를 모를 때의 검색도 약 1분 대신 길어야 몇 초면 끝납니다.
- **게임 필터를 거쳐도 이어지는 연결.** NVIDIA 게임 필터나 ReShade처럼 게임 화면을 바꾸는 필터가 색조나 선명도 조정으로 연결을 끊지 않습니다. 전송 띠가 보이는데도 읽을 수 없을 때는 지도 아래 줄에 "게임에서 신호가 없습니다" 대신 그 사실과 무엇을 꺼야 하는지가 표시됩니다. Stalioot에게 감사합니다.
- **제거하면 지도도 지웁니다.** Windows에서 Twinmap을 제거하면 게임에서 만든 지도(1기가바이트 가까이)도 함께 지워집니다. 설정과 캐릭터는 다시 설치할 때를 위해 남아 있으며, 업데이트는 지도를 그대로 둡니다.
- **낚시 레이어에 더 많은 낚시 기록.** 데이터를 공유하는 플레이어들의 낚시 기록 1,406건이 더해졌습니다. 아이언포지의 첫 기록을 포함한 새로운 장소 21곳, 기록이 늘어난 장소 81곳이며, 그중 24곳에서는 먼저 보이는 물고기가 플레이어들이 그곳에서 가장 많이 낚는 물고기로 바뀌었습니다.
- **플레이어가 찾는 곳에 있는 NPC.** NPC 2명을 플레이어가 만나는 곳에 두고, 2명을 Questie의 위치로 되돌렸습니다.
- **더 많은 기술 전문가.** 기술 전문가 패널에 기술 전문가 4명의 주문과 비용이 더해졌고, 다른 9명에게 새 줄이 생겼습니다.

### Fixed

- **패널 하나가 페이지 전체를 멈추던 문제.** 일부 플레이어가 12월 9일과 10일에 겪은 것처럼, 패널 하나의 오류가 페이지 전체의 업데이트를 멈출 수 있었습니다. 이제는 그 패널만 멈췄다고 알리고 다시 시도 버튼을 보여 주며, Twinmap의 나머지는 계속 작동합니다.`,
    zhCN: `### New

- **Questie没有的任务目标标记。**有些任务目标Questie不知道位置，地图上什么也不显示。现在，在分享数据的玩家完成这类步骤的地方，地图、当前栏和手机会显示以任务命名的任务目标圆点，直到游戏告知该步骤已完成：约50个任务中的75个步骤，其中30个在Mount Hyjal。
- **Hyjal Summit和The Barrow Deeps的入口。**12月10日开放的这两个团队副本在地图上有了入口，分别在Mount Hyjal和冬泉谷，搜索其中任何一个都会带你过去。感谢 Stalioot。
- **更新开关。**设置的隐私中新增“检查新版本”，默认开启。关闭后，Twinmap不会再向GitHub询问是否有新版本，也不再自动更新：新版本请从twinmap.app下载。

### Changed

- **你在Hyjal Summit中的位置。**在Hyjal Summit中，Twinmap现在能通过小地图找到你的位置，这是以前从未做到的；在位置未知时的一次查找最多只需几秒，而不是大约一分钟。
- **穿过游戏滤镜的连接。**改变游戏画面的滤镜，例如NVIDIA游戏滤镜和ReShade，不会再因为色调或锐化而切断连接。当发送条能被看到却仍无法读取时，地图底部的那一行会说明这一点以及需要关闭什么，而不是显示“没有收到游戏的信号”。感谢 Stalioot。
- **卸载时一并删除地图。**从Windows中移除Twinmap时，也会删除它根据游戏建立的地图，将近1GB。你的设置和角色会保留，方便你再次安装；更新则会保留地图。
- **钓鱼图层上更多的渔获。**来自分享数据的玩家的1406条新渔获：21个新地点，其中包括铁炉堡的第一批渔获；81个地点有了更多渔获，其中24个地点最先显示的鱼现在是玩家在那里钓得最多的鱼。
- **NPC放在玩家找到它们的地方。**2个NPC放到了玩家遇见它们的地方，2个回到Questie的位置。
- **更多训练师。**训练师面板新增了4位训练师的法术和费用，另有9位训练师有了新的条目。

### Fixed

- **一个面板让整个页面停止。**一个面板中的错误（部分玩家在12月9日和10日遇到过）可能让整个页面停止更新。现在只有该面板会提示已停止工作并提供“重试”，Twinmap的其余部分继续正常工作。`,
  },
  go: {
    'A switch for updates.': 'settings',
    'More catches on the Fishing layer.': 'layers',
  },
} satisfies News
