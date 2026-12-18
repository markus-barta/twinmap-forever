// What's new of 1.9.1 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### Changed

- **Cinq boss des profondeurs des Saisons.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner et Elder Tangleclaw ont leur crâne sur la carte du raid, là où les joueurs les tuent, et il est barré quand vous les tuez.
- **Withermaw au Repaire des Noiregueules.** Son crâne, et le trajet qui y mène, sont désormais au bout est de sa grotte, là où les joueurs le tuent. Merci à Stalioot.
- **Moins de mémoire après la 3D.** Une minute après votre retour en 2D, Twinmap rend la mémoire que la vue 3D utilisait : avec tout activé, environ 900 Mo de RAM et 400 Mo de la carte graphique. Pendant cette minute, la 3D revient toujours aussitôt.
- **Plus de prises sur la couche Pêche.** 2 637 prises de plus venant des joueurs qui partagent leurs données : 65 nouveaux endroits, dont les premiers aux Carmines, plus de prises à 132 endroits, et à 38 d’entre eux le poisson montré en premier est désormais celui que les joueurs y pêchent le plus.
- **Plus de maîtres.** Le panneau des maîtres a les sorts et les coûts de onze maîtres de plus, et de nouvelles lignes pour dix autres. Deux maîtres des familiers ne listent plus le Dressage des bêtes du chasseur lui-même.
- **Repères d’objectif et PNJ.** Deux repères d’objectif placés à une banque et à une boîte aux lettres ont disparu, et un autre s’ajoute dans les Maleterres de l’est. La marchande du Voile d’hiver de Thunder Bluff est là où les joueurs la trouvent, et trois PNJ sont remis là où Questie les place.

### Fixed

- **Twinmap bloquée au Sommet d’Hyjal.** Chercher votre position dans le raid pouvait prendre si longtemps que la recherche recommençait sans fin, et Twinmap ne répondait presque plus. Elle est désormais plusieurs fois plus rapide, et votre flèche vous suit à partir de là.
- **Votre flèche dans les donjons et les raids.** La position lue à partir de l’endroit que le jeu indique sur votre écran est parfois décalée de 20 à 45 m : quand la minicarte est sûre, la flèche reste désormais là où la minicarte vous montre. Une position perdue est retrouvée plus vite, et un écran de chargement n’est plus pris pour un endroit.
- **La carte après une mise à jour du jeu.** Quand le jeu était mis à jour avec Twinmap ouverte, la carte pouvait rester fermée jusqu’à ce que vous relanciez Twinmap. Elle revient désormais.
- **La 3D avec un fichier du jeu endommagé.** Un seul fichier endommagé du jeu pouvait laisser le monde entier sans bâtiments, ou sans arbres ni objets. Désormais, seul manque ce à quoi sert ce fichier, et Twinmap réessaie à chaque lancement.
- **Une carte qui échouait à chaque lancement.** Si le PC s’éteignait pendant que Twinmap créait la carte, celle-ci pouvait échouer à chaque lancement, même avec Réessayer. Twinmap refait désormais la partie restée incomplète.
- **Modifier un trajet.** Un trajet qui repasse par un endroit déjà fait n’arrête plus le panneau Prochaine étape quand vous le modifiez.
- **La liaison à travers l’accentuation.** Les filtres qui accentuent la luminosité de l’image du jeu, et non chaque couleur à part, ne coupent plus la liaison, sauf s’ils sont très forts.`,
    deDE: `### Changed

- **Fünf Bosse der Tiefengrabhügel.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner und Elder Tangleclaw haben ihren Schädel auf der Karte des Schlachtzugs, wo Spieler sie töten, und er wird durchgestrichen, wenn Ihr sie tötet.
- **Withermaw in der Schwarzschlundfeste.** Sein Schädel und die Route dorthin sind jetzt am östlichen Ende seiner Höhle, wo Spieler ihn töten. Danke an Stalioot.
- **Weniger Speicher nach 3D.** Eine Minute nachdem Ihr zu 2D zurückkehrt, gibt Twinmap den Speicher der 3D-Ansicht frei: Wenn alles eingeschaltet ist, etwa 900 MB RAM und 400 MB der Grafikkarte. Innerhalb dieser Minute ist 3D weiterhin sofort wieder da.
- **Mehr Fänge auf der Ebene Angeln.** 2.637 weitere Fänge von den Spielern, die Daten teilen: 65 neue Orte, darunter die ersten im Rotkammgebirge, mehr Fänge an 132 Orten, und an 38 davon ist der zuerst gezeigte Fisch jetzt der, den Spieler dort am häufigsten fangen.
- **Mehr Lehrer.** Das Lehrer-Panel hat die Zauber und Kosten von elf weiteren Lehrern und neue Zeilen für zehn andere. Zwei Tierausbilder listen nicht mehr die Wildtierausbildung des Jägers selbst auf.
- **Questziel-Markierungen und NSCs.** Zwei Questziel-Markierungen an einer Bank und an einem Briefkasten sind weg, und eine in den Östlichen Pestländern kommt hinzu. Die Händlerin des Winterhauchfests von Thunder Bluff steht dort, wo Spieler sie finden, und drei NSCs sind zurück, wo Questie sie hat.

### Fixed

- **Twinmap blockiert im Hyjalgipfel.** Die Suche nach Eurem Standort im Schlachtzug konnte so lange dauern, dass sie endlos von vorn begann, und Twinmap reagierte kaum noch. Sie ist jetzt um ein Mehrfaches schneller, und Euer Pfeil folgt Euch von dort an.
- **Euer Pfeil in Dungeons und Schlachtzügen.** Der Standort, der daraus gelesen wird, wohin das Spiel auf Eurem Bildschirm zeigt, liegt manchmal 20 bis 45 Meter daneben: Wenn die Minikarte sicher ist, bleibt der Pfeil jetzt dort, wo die Minikarte Euch zeigt. Ein verlorener Standort wird schneller wiedergefunden, und ein Ladebildschirm wird nicht mehr für einen Ort gehalten.
- **Die Karte nach einem Spielupdate.** Wurde das Spiel aktualisiert, während Twinmap offen war, konnte die Karte geschlossen bleiben, bis Ihr Twinmap neu gestartet habt. Jetzt kommt sie zurück.
- **3D mit einer beschädigten Spieldatei.** Eine einzige beschädigte Datei des Spiels konnte die ganze Welt ohne Gebäude oder ohne Bäume und Objekte lassen. Jetzt fehlt nur das, wofür diese Datei da ist, und Twinmap versucht es bei jedem Start erneut.
- **Eine Karte, die bei jedem Start scheiterte.** Ging der PC aus, während Twinmap die Karte erstellte, konnte die Karte bei jedem Start scheitern, auch mit Erneut versuchen. Twinmap erstellt den abgebrochenen Teil jetzt neu.
- **Eine Route bearbeiten.** Eine Route, die zu einem schon erledigten Ort zurückführt, hält das Panel Nächster Wegpunkt beim Bearbeiten nicht mehr an.
- **Die Verbindung durch Nachschärfen.** Filter, die die Helligkeit des Spielbilds nachschärfen und nicht jede Farbe für sich, unterbrechen die Verbindung nicht mehr, außer sie sind sehr stark.`,
    esES: `### Changed

- **Cinco jefes de las Cavernas del Túmulo.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner y Elder Tangleclaw tienen su calavera en el mapa de la banda, donde los jugadores los matan, y queda tachada cuando los matas.
- **Withermaw en el Bastión Faucenegra.** Su calavera y la ruta que lleva a ella están ahora en el extremo este de su cueva, donde los jugadores lo matan. Gracias a Stalioot.
- **Menos memoria después del 3D.** Un minuto después de volver al 2D, Twinmap libera la memoria que usaba la vista 3D: con todo activado, unos 900 MB de RAM y 400 MB de la tarjeta gráfica. Durante ese minuto, el 3D sigue volviendo al instante.
- **Más capturas en la capa Pesca.** 2637 capturas más de los jugadores que comparten datos: 65 lugares nuevos, entre ellos los primeros en las Montañas Crestagrana, más capturas en 132 lugares, y en 38 de ellos el pez que se muestra primero es ahora el que más pescan allí los jugadores.
- **Más instructores.** El panel de instructores tiene los hechizos y costes de once instructores más, y líneas nuevas para otros diez. Dos instructores de mascotas ya no muestran la Doma de bestias del propio cazador.
- **Marcas de objetivo y PNJ.** Desaparecen dos marcas de objetivo que estaban en un banco y en un buzón, y se añade una en las Tierras de la Peste del Este. La vendedora del Festival de Invierno de Cima del Trueno está donde la encuentran los jugadores, y tres PNJ vuelven a donde los tiene Questie.

### Fixed

- **Twinmap bloqueada en Cima Hyjal.** Buscar tu posición en la banda podía tardar tanto que la búsqueda volvía a empezar sin fin, y Twinmap apenas respondía. Ahora es varias veces más rápida, y tu flecha te sigue desde ahí.
- **Tu flecha en mazmorras y bandas.** La posición leída a partir de dónde señala el juego en tu pantalla se desvía a veces entre 20 y 45 m: cuando el minimapa está seguro, la flecha se queda ahora donde te muestra el minimapa. Una posición perdida se recupera antes, y una pantalla de carga ya no se toma por un lugar.
- **El mapa tras una actualización del juego.** Cuando el juego se actualizaba con Twinmap abierta, el mapa podía quedarse cerrado hasta que volvieras a iniciar Twinmap. Ahora vuelve.
- **El 3D con un archivo del juego dañado.** Un solo archivo dañado del juego podía dejar el mundo entero sin edificios, o sin árboles ni objetos. Ahora solo falta aquello para lo que sirve ese archivo, y Twinmap lo vuelve a intentar en cada inicio.
- **Un mapa que fallaba en cada inicio.** Si el PC se apagaba mientras Twinmap creaba el mapa, este podía fallar en cada inicio, también con Reintentar. Ahora Twinmap rehace la parte que quedó a medias.
- **Editar una ruta.** Una ruta que vuelve a un lugar ya hecho ya no detiene el panel Siguiente parada cuando la editas.
- **La conexión a través del enfoque.** Los filtros que enfocan el brillo de la imagen del juego, y no cada color por separado, ya no cortan la conexión, salvo que sean muy fuertes.`,
    esMX: `### Changed

- **Cinco jefes de Las Cavernas del Túmulo.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner y Elder Tangleclaw tienen su calavera en el mapa de la banda, donde los jugadores los matan, y queda tachada cuando los matas.
- **Withermaw en el Bastión Faucenegra.** Su calavera y la ruta que lleva a ella ahora están en el extremo este de su cueva, donde los jugadores lo matan. Gracias a Stalioot.
- **Menos memoria después del 3D.** Un minuto después de regresar al 2D, Twinmap libera la memoria que usaba la vista 3D: con todo activado, unos 900 MB de RAM y 400 MB de la tarjeta gráfica. Durante ese minuto, el 3D sigue regresando al instante.
- **Más capturas en la capa Pesca.** 2637 capturas más de los jugadores que comparten datos: 65 lugares nuevos, entre ellos los primeros en las Montañas Crestagrana, más capturas en 132 lugares, y en 38 de ellos el pez que se muestra primero ahora es el que más pescan ahí los jugadores.
- **Más instructores.** El panel de instructores tiene los hechizos y costos de once instructores más, y líneas nuevas para otros diez. Dos instructores de mascotas ya no muestran el Adiestramiento de bestias del propio cazador.
- **Marcas de objetivo y PNJ.** Desaparecen dos marcas de objetivo que estaban en un banco y en un buzón, y se agrega una en las Tierras de la Peste del Este. La vendedora del Festival de Invierno de Cima del Trueno está donde la encuentran los jugadores, y tres PNJ regresan a donde los tiene Questie.

### Fixed

- **Twinmap trabada en La Cima Hyjal.** Buscar tu posición en la banda podía tardar tanto que la búsqueda volvía a empezar sin fin, y Twinmap casi no respondía. Ahora es varias veces más rápida, y tu flecha te sigue desde ahí.
- **Tu flecha en calabozos y bandas.** La posición leída a partir de dónde señala el juego en tu pantalla a veces se desvía entre 20 y 45 m: cuando el minimapa está seguro, la flecha ahora se queda donde te muestra el minimapa. Una posición perdida se recupera antes, y una pantalla de carga ya no se toma por un lugar.
- **El mapa después de una actualización del juego.** Cuando el juego se actualizaba con Twinmap abierta, el mapa podía quedarse cerrado hasta que volvieras a iniciar Twinmap. Ahora regresa.
- **El 3D con un archivo del juego dañado.** Un solo archivo dañado del juego podía dejar el mundo entero sin edificios, o sin árboles ni objetos. Ahora solo falta aquello para lo que sirve ese archivo, y Twinmap lo vuelve a intentar en cada inicio.
- **Un mapa que fallaba en cada inicio.** Si la PC se apagaba mientras Twinmap creaba el mapa, este podía fallar en cada inicio, también con Reintentar. Ahora Twinmap vuelve a hacer la parte que quedó a medias.
- **Editar una ruta.** Una ruta que regresa a un lugar ya hecho ya no detiene el panel Próxima parada cuando la editas.
- **La conexión a través del enfoque.** Los filtros que enfocan el brillo de la imagen del juego, y no cada color por separado, ya no cortan la conexión, a menos que sean muy fuertes.`,
    ruRU: `### Changed

- **Пять боссов Обители.** У Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner и Elder Tangleclaw есть череп на карте рейда, там, где игроки их убивают, и он перечеркивается, когда вы их убиваете.
- **Withermaw в Крепости Черночревов.** Его череп и путь к нему теперь в восточном конце его пещеры, там, где игроки его убивают. Спасибо Stalioot.
- **Меньше памяти после 3D.** Через минуту после возвращения в 2D Twinmap отдает память, которую занимал 3D-вид: когда включено все, это около 900 МБ оперативной памяти и 400 МБ памяти видеокарты. В течение этой минуты 3D по-прежнему возвращается сразу.
- **Больше улова в слое «Рыбная ловля».** Еще 2637 уловов от игроков, которые делятся данными: 65 новых мест, среди них первые в Красногорье, больше улова в 132 местах, и в 38 из них первой показана та рыба, которую игроки там ловят чаще всего.
- **Больше учителей.** В панели учителя есть заклинания и цены еще одиннадцати учителей и новые строки для десяти других. Два учителя питомцев больше не показывают «Дрессировку» самого охотника.
- **Метки задач и НИП.** Двух меток задач, стоявших у банка и у почтового ящика, больше нет, и одна добавлена в Восточных Чумных землях. Торговка Зимнего Покрова в Громовом Утесе стоит там, где ее находят игроки, а три НИП возвращены туда, где их держит Questie.

### Fixed

- **Twinmap зависала на Вершине Хиджала.** Поиск вашего места в рейде мог длиться так долго, что начинался заново без конца, и Twinmap почти не отвечала. Теперь он в несколько раз быстрее, и дальше ваша стрелка следует за вами.
- **Ваша стрелка в подземельях и рейдах.** Место, прочитанное по тому, куда игра указывает на вашем экране, иногда отстоит на 20-45 м: когда миникарта уверена, стрелка теперь остается там, где вас показывает миникарта. Потерянное место находится быстрее, а экран загрузки больше не принимается за место.
- **Карта после обновления игры.** Если игра обновлялась при открытой Twinmap, карта могла оставаться закрытой, пока вы не запустите Twinmap снова. Теперь она возвращается.
- **3D с поврежденным файлом игры.** Один поврежденный файл игры мог оставить весь мир без зданий или без деревьев и предметов. Теперь не хватает только того, для чего нужен этот файл, и Twinmap пробует снова при каждом запуске.
- **Карта, не работавшая при каждом запуске.** Если компьютер выключался, пока Twinmap создавала карту, карта могла выдавать ошибку при каждом запуске, даже после «Повторить». Теперь Twinmap заново делает часть, которая осталась незаконченной.
- **Изменение пути.** Путь, который возвращается в уже пройденное место, больше не останавливает панель «Следующая остановка», когда вы его изменяете.
- **Связь сквозь повышение резкости.** Фильтры, которые повышают резкость яркости картинки игры, а не каждого цвета по отдельности, больше не обрывают связь, если только они не очень сильные.`,
    koKR: `### Changed

- **지하굴의 우두머리 다섯.** Chillhowl, Well of Sorrow, Amethrax, Khalith the Dreadspinner, Elder Tangleclaw의 해골이 공격대 지도에서 플레이어들이 처치하는 곳에 표시되며, 처치하면 해골에 줄이 그어집니다.
- **검은아귀 요새의 Withermaw.** 해골과 그곳으로 가는 경로가 이제 플레이어들이 처치하는 동굴 동쪽 끝에 있습니다. Stalioot에게 감사합니다.
- **3D 이후 메모리 사용 감소.** 2D로 돌아가고 1분이 지나면 Twinmap이 3D 보기에 쓰던 메모리를 돌려줍니다. 모두 켠 상태에서 RAM 약 900MB와 그래픽 카드 메모리 약 400MB입니다. 그 1분 안에는 3D가 전처럼 바로 돌아옵니다.
- **낚시 레이어에 더 많은 낚시 기록.** 데이터를 공유하는 플레이어들의 낚시 기록 2,637건이 더해졌습니다. 붉은마루 산맥의 첫 기록을 포함한 새로운 장소 65곳, 기록이 늘어난 장소 132곳이며, 그중 38곳에서는 먼저 보이는 물고기가 플레이어들이 그곳에서 가장 많이 낚는 물고기로 바뀌었습니다.
- **더 많은 상급자.** 상급자 패널에 상급자 11명의 주문과 비용이 더해졌고, 다른 10명에게 새 줄이 생겼습니다. 야수 조련사 2명은 더 이상 사냥꾼 자신의 야수 조련을 목록에 보여 주지 않습니다.
- **임무 표시와 NPC.** 은행과 우체통에 있던 임무 표시 2개가 사라지고, 동부 역병지대에 하나가 더해졌습니다. 썬더 블러프의 겨울맞이 축제 상인은 플레이어들이 찾는 곳에 있으며, NPC 3명은 Questie의 위치로 되돌렸습니다.

### Fixed

- **하이잘 정상에서 멈추던 Twinmap.** 공격대 안에서 위치를 찾는 데 시간이 너무 오래 걸려 검색이 끝없이 다시 시작되고 Twinmap이 거의 응답하지 않을 수 있었습니다. 이제 몇 배 더 빨라졌고, 그 뒤로 화살표가 계속 따라갑니다.
- **던전과 공격대에서의 화살표.** 게임이 화면에 가리키는 곳으로 읽은 위치가 가끔 20~45미터 벗어납니다. 이제 미니맵이 확실하면 화살표는 미니맵이 보여 주는 곳에 머뭅니다. 잃어버린 위치를 더 빨리 다시 찾고, 로딩 화면을 장소로 착각하지 않습니다.
- **게임 업데이트 뒤의 지도.** Twinmap이 열린 채 게임이 업데이트되면, Twinmap을 다시 시작할 때까지 지도가 닫힌 채로 있을 수 있었습니다. 이제 지도가 돌아옵니다.
- **손상된 게임 파일이 있을 때의 3D.** 손상된 게임 파일 하나 때문에 세계 전체에 건물이 없거나 나무와 사물이 없을 수 있었습니다. 이제 그 파일이 쓰이는 것만 빠지며, Twinmap은 시작할 때마다 다시 시도합니다.
- **시작할 때마다 실패하던 지도.** Twinmap이 지도를 만드는 동안 PC가 꺼지면, 시작할 때마다, 그리고 다시 시도를 눌러도 지도가 실패할 수 있었습니다. 이제 Twinmap은 중간에 끊긴 부분을 다시 만듭니다.
- **경로 편집.** 이미 들른 곳으로 되돌아가는 경로를 편집해도 다음 경유지 패널이 더 이상 멈추지 않습니다.
- **선명도 필터를 거쳐도 이어지는 연결.** 색마다 따로가 아니라 게임 화면의 밝기를 선명하게 하는 필터가, 아주 강하지 않은 한 더 이상 연결을 끊지 않습니다.`,
    zhCN: `### Changed

- **深穴的五个首领。**Chillhowl、Well of Sorrow、Amethrax、Khalith the Dreadspinner和Elder Tangleclaw在团队副本地图上有了骷髅标记，位于玩家击杀它们的地方；你击杀它们后，标记会被划掉。
- **黑喉要塞的Withermaw。**它的骷髅标记和通往它的路线现在位于其洞穴的东端，也就是玩家击杀它的地方。感谢 Stalioot。
- **离开3D后占用更少内存。**回到2D一分钟后，Twinmap会释放3D视图占用的内存：全部开启时，约900MB内存和400MB显存。在这一分钟内，3D仍会立即恢复。
- **钓鱼图层上更多的渔获。**来自分享数据的玩家的2637条新渔获：65个新地点，其中包括赤脊山的第一批渔获；132个地点有了更多渔获，其中38个地点最先显示的鱼现在是玩家在那里钓得最多的鱼。
- **更多训练师。**训练师面板新增了11位训练师的法术和费用，另有10位训练师有了新的条目。2位宠物训练师不再列出猎人自己的训练野兽。
- **任务目标标记和NPC。**位于银行和邮箱处的2个任务目标标记已移除，东瘟疫之地新增了1个。雷霆崖的冬幕节商人放到了玩家找到她的地方，3个NPC回到Questie的位置。

### Fixed

- **Twinmap在海加尔峰卡住。**在这个团队副本中查找你的位置可能耗时过长，以致查找不断重新开始，Twinmap几乎没有响应。现在查找快了数倍，之后你的箭头会一直跟随你。
- **你在地下城和团队副本中的箭头。**根据游戏在你屏幕上指向的位置读取的地点有时会偏差20到45码：现在当小地图可以确定时，箭头会停留在小地图显示的位置。丢失的位置会更快找回，载入画面也不再被当成地点。
- **游戏更新后的地图。**如果在Twinmap打开时更新游戏，地图可能会一直关闭，直到你重新启动Twinmap。现在地图会恢复。
- **游戏文件损坏时的3D。**一个损坏的游戏文件就可能让整个世界没有建筑，或者没有树木和物体。现在只会缺少该文件对应的内容，而且Twinmap每次启动都会重试。
- **每次启动都失败的地图。**如果电脑在Twinmap生成地图时关机，地图可能每次启动都会失败，点击重试也一样。现在Twinmap会重新生成中断的那一部分。
- **编辑路线。**路线再次经过已完成的地点时，编辑它不会再让“下一个途经点”面板停止工作。
- **穿过锐化滤镜的连接。**对游戏画面的亮度而不是对每种颜色分别锐化的滤镜，不会再切断连接，除非强度非常高。`,
  },
  go: {
    'More catches on the Fishing layer.': 'layers',
  },
} satisfies News
