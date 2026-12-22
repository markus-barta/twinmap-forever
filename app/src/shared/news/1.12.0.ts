// What's new of 1.12.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Les itinéraires des deux nouveaux raids.** Au Sommet d’Hyjal et dans Les profondeurs des Saisons, le bouton Itinéraire trace désormais le chemin, avec les boss numérotés sur leur crâne. Les itinéraires viennent de Forever Dungeon Routes. On ne sait pas encore comment rejoindre The Wild King, ni les trois boss de la prison des profondeurs des Saisons : aucun trait n’y mène. Dans chaque raid, la liste des boss dans le coin suit l’ordre de l’itinéraire tant qu’il est affiché.
- **Choisissez les maîtres à afficher.** Dans Filtres, Maîtres ouvre désormais une liste : les neuf classes, les douze métiers, les maîtres d’armes et la monte, chacun avec sa case à cocher. Les miens seulement garde les maîtres de la classe et des métiers de votre personnage, et ceux qui servent à tous.

### Changed

- **Huit crânes de boss de plus.** Les treize boss du Sommet d’Hyjal et huit des neuf boss des profondeurs des Saisons ont désormais leur crâne sur la carte. Quatre d’entre eux sont pour l’instant à un endroit approximatif : Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound et The Fallen Warden. À Stratholme, Magistrate Barthilas est désormais à la grille où la plupart des joueurs le tuent.
- **Les chemins à pied évitent les villes ennemies.** Le chemin tracé sur la carte et le voyage que prévoit Twinmap contournent désormais les villes de l’autre faction, comme Comté-de-l’Or ou Tranchecolline, partout où un autre chemin existe.
- **Votre flèche aux Mortemines et à Stratholme.** Twinmap trouve plus souvent votre position sur l’eau sombre autour du navire des Mortemines, et dans une maison de Stratholme où elle se perdait toujours.
- **Plus de maîtres.** Le panneau des maîtres était vide pour 32 maîtres de métier : il montre désormais ce qu’ils enseignent et à quel prix.
- **Plus de prises sur le calque Pêche.** 1 222 prises de plus, venues des joueurs qui partagent leurs données : 16 nouveaux endroits, plus de prises à 100 endroits, et à 26 d’entre eux le poisson affiché en premier est désormais celui que les joueurs y pêchent le plus.
- **Les PNJ là où les joueurs les trouvent.** Magus Olvek et Bart Tidewater sont affichés à leurs deux endroits, et Noruu, sur le Mont Hyjal, là où les joueurs le trouvent.

### Fixed

- **Les voyages en ascenseur.** Sans Shortest Path Forever, Twinmap ne pouvait pas monter par la Grande élévation ni par les ascenseurs de Thunder Bluff et du Poste de Librevent : de Sabot-de-Sang à Thunder Bluff, elle vous faisait faire le tour par deux bateaux, en 28 minutes. Elle prend désormais l’ascenseur, en 4 minutes.
- **Pas de quêtes sans QuestieDB.** Quand l’addon QuestieDB manque, la section Quêtes le dit désormais, avec un bouton vers sa page. Une fois installé, vos quêtes apparaissent en quelques secondes, sans redémarrer.
- **Les icônes quand le jeu est dans une autre langue.** Quand le jeu n’était pas en anglais, beaucoup de vendeurs et de maîtres avaient l’icône ordinaire. Ils ont désormais celle de ce qu’ils vendent ou enseignent.
- **Deux doigts en 3D.** Deux doigts au même point d’un écran tactile pouvaient envoyer la vue 3D très loin. Elle reste désormais où elle est.
- **Des sacs sur la minicarte.** Avec Aidez à améliorer Twinmap activé, des images de la minicarte pouvaient partir avec vos sacs ouverts par-dessus. Ce n’est plus le cas.`,
    deDE: `### New

- **Routen der beiden neuen Schlachtzüge.** Im Hyjalgipfel und in den Tiefengrabhügeln zeichnet der Knopf Route jetzt den Weg hindurch, mit den nummerierten Bossen auf ihren Schädeln. Die Routen stammen aus Forever Dungeon Routes. Wie man The Wild King und die drei Bosse des Gefängnisses in den Tiefengrabhügeln erreicht, ist noch nicht bekannt, darum führt keine Linie dorthin. In jedem Schlachtzug folgt die Liste der Bosse in der Ecke der Reihenfolge der Route, solange diese an ist.
- **Wählt, welche Lehrer die Karte zeigt.** Unter „Filter“ öffnet „Lehrer“ jetzt eine Liste: die neun Klassen, die zwölf Berufe, Waffenmeister und Reiten, jeweils mit eigenem Kästchen. „Nur meine“ behält die Lehrer für Klasse und Berufe Eures Charakters und die für alle.

### Changed

- **Acht weitere Boss-Schädel.** Alle dreizehn Bosse des Hyjalgipfels und acht der neun Bosse der Tiefengrabhügel haben jetzt ihren Schädel auf der Karte. Vier davon stehen vorerst an einem ungefähren Ort: Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound und The Fallen Warden. In Stratholme steht Magistrate Barthilas jetzt an dem Tor, an dem ihn die meisten Spieler töten.
- **Fußwege meiden feindliche Städte.** Der Weg auf der Karte und die Reise, die Twinmap plant, führen jetzt um die Städte der anderen Fraktion herum, etwa Goldhain oder Klingenhügel, wo immer es einen anderen Weg gibt.
- **Euer Pfeil in den Todesminen und in Stratholme.** Twinmap findet Euren Standort öfter auf dem dunklen Wasser um das Schiff in den Todesminen und in einem Haus von Stratholme, in dem er immer verloren ging.
- **Mehr Lehrer.** Das Lehrer-Panel war bei 32 Berufslehrern leer: Jetzt zeigt es, was sie lehren und was es kostet.
- **Mehr Fänge auf der Ebene Angeln.** 1.222 weitere Fänge von den Spielern, die Daten teilen: 16 neue Orte, mehr Fänge an 100 Orten, und an 26 davon ist der zuerst gezeigte Fisch jetzt der, den Spieler dort am häufigsten fangen.
- **NSCs, wo Spieler sie finden.** Magus Olvek und Bart Tidewater werden an ihren beiden Orten gezeigt, und Noruu auf dem Hyjal dort, wo Spieler ihn finden.

### Fixed

- **Reisen mit dem Aufzug.** Ohne Shortest Path Forever konnte Twinmap mit dem Großen Aufzug und den Aufzügen von Thunder Bluff und Freiwindposten nicht nach oben fahren: Vom Dorf der Bluthufe nach Thunder Bluff schickte es Euch mit zwei Schiffen außen herum, 28 Minuten. Jetzt nimmt es den Aufzug, 4 Minuten.
- **Keine Quests ohne QuestieDB.** Fehlt das Addon QuestieDB, sagt der Abschnitt „Quests“ das jetzt, mit einem Knopf zu seiner Seite. Sobald es installiert ist, erscheinen Eure Quests in wenigen Sekunden, ohne Neustart.
- **Symbole bei einem Spiel in einer anderen Sprache.** War das Spiel nicht auf Englisch, hatten viele Händler und Lehrer nur das einfache Symbol. Jetzt haben sie das Symbol dessen, was sie verkaufen oder lehren.
- **Zwei Finger in 3D.** Zwei Finger auf demselben Punkt eines Touchscreens konnten die 3D-Ansicht weit wegschleudern. Jetzt bleibt sie, wo sie ist.
- **Taschen über der Minikarte.** Mit „Helft, Twinmap zu verbessern“ konnten Bilder der Minikarte gesendet werden, über denen Eure offenen Taschen lagen. Das geschieht nicht mehr.`,
    esES: `### New

- **Rutas de las dos bandas nuevas.** En Cima Hyjal y Cavernas del Túmulo, el botón Ruta dibuja ahora el camino, con los jefes numerados sobre sus calaveras. Las rutas vienen de Forever Dungeon Routes. Aún no se sabe cómo llegar a The Wild King ni a los tres jefes de la prisión de Cavernas del Túmulo, así que ninguna línea lleva hasta allí. En todas las bandas, la lista de jefes de la esquina sigue el orden de la ruta mientras está activada.
- **Elige qué instructores se muestran.** En Filtros, Instructores abre ahora una lista: las nueve clases, las doce profesiones, los maestros armeros y equitación, cada uno con su casilla. Solo los míos deja los instructores de la clase y las profesiones de tu personaje, y los que sirven a todos.

### Changed

- **Ocho calaveras de jefe más.** Los trece jefes de Cima Hyjal y ocho de los nueve de Cavernas del Túmulo tienen ahora su calavera en el mapa. Cuatro de ellos están por ahora en un lugar aproximado: Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound y The Fallen Warden. En Stratholme, Magistrate Barthilas está ahora en la puerta donde lo matan la mayoría de los jugadores.
- **Los caminos a pie evitan las ciudades enemigas.** El camino dibujado en el mapa y el viaje que planea Twinmap rodean ahora las ciudades de la otra facción, como Villadorada o Cerrotajo, siempre que haya otro camino.
- **Tu flecha en las Minas de la Muerte y Stratholme.** Twinmap encuentra más a menudo tu posición en el agua oscura que rodea el barco de las Minas de la Muerte, y en una casa de Stratholme donde siempre se perdía.
- **Más instructores.** El panel de instructores estaba vacío para 32 instructores de profesión: ahora muestra lo que enseñan y lo que cuesta.
- **Más capturas en la capa Pesca.** 1222 capturas más de los jugadores que comparten datos: 16 lugares nuevos, más capturas en 100 lugares, y en 26 de ellos el pez que se muestra primero es ahora el que más pescan allí los jugadores.
- **Los PNJ donde los encuentran los jugadores.** Magus Olvek y Bart Tidewater se muestran en sus dos lugares, y Noruu, en el Monte Hyjal, donde lo encuentran los jugadores.

### Fixed

- **Viajes en ascensor.** Sin Shortest Path Forever, Twinmap no podía subir por El Gran Elevador ni por los ascensores de Cima del Trueno y Poblado Viento Libre: de Poblado Pezuña de Sangre a Cima del Trueno te llevaba dando un rodeo en dos barcos, 28 minutos. Ahora toma el ascensor, 4 minutos.
- **Sin misiones si falta QuestieDB.** Cuando falta el addon QuestieDB, la sección Misiones lo dice ahora, con un botón a su página. Cuando lo instalas, tus misiones aparecen en unos segundos, sin reiniciar.
- **Iconos con el juego en otro idioma.** Con el juego en un idioma distinto del inglés, muchos vendedores e instructores tenían el icono genérico. Ahora tienen el de lo que venden o enseñan.
- **Dos dedos en 3D.** Dos dedos en el mismo punto de una pantalla táctil podían lanzar la vista 3D muy lejos. Ahora se queda donde está.
- **Bolsas sobre el minimapa.** Con Ayuda a mejorar Twinmap activado, podían enviarse imágenes del minimapa con tus bolsas abiertas encima. Ya no ocurre.`,
    esMX: `### New

- **Rutas de las dos bandas nuevas.** En La Cima Hyjal y Las Cavernas del Túmulo, el botón Ruta ahora dibuja el camino, con los jefes numerados sobre sus calaveras. Las rutas vienen de Forever Dungeon Routes. Todavía no se sabe cómo llegar a The Wild King ni a los tres jefes de la prisión de Las Cavernas del Túmulo, así que ninguna línea lleva hasta ahí. En todas las bandas, la lista de jefes de la esquina sigue el orden de la ruta mientras está activada.
- **Elige qué instructores se muestran.** En Filtros, Instructores ahora abre una lista: las nueve clases, las doce profesiones, los maestros de armas y equitación, cada uno con su casilla. Solo los míos deja los instructores de la clase y las profesiones de tu personaje, y los que sirven a todos.

### Changed

- **Ocho calaveras de jefe más.** Los trece jefes de La Cima Hyjal y ocho de los nueve de Las Cavernas del Túmulo ahora tienen su calavera en el mapa. Cuatro de ellos están por ahora en un lugar aproximado: Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound y The Fallen Warden. En Stratholme, Magistrate Barthilas ahora está en la puerta donde lo matan la mayoría de los jugadores.
- **Los caminos a pie evitan las ciudades enemigas.** El camino dibujado en el mapa y el viaje que planea Twinmap ahora rodean las ciudades de la otra facción, como Villadorada o Cerrotajo, siempre que haya otro camino.
- **Tu flecha en las Minas de la Muerte y Stratholme.** Twinmap encuentra más seguido tu posición en el agua oscura alrededor del barco de las Minas de la Muerte, y en una casa de Stratholme donde siempre se perdía.
- **Más instructores.** El panel de instructores estaba vacío para 32 instructores de profesión: ahora muestra lo que enseñan y cuánto cuesta.
- **Más capturas en la capa Pesca.** 1222 capturas más de los jugadores que comparten datos: 16 lugares nuevos, más capturas en 100 lugares, y en 26 de ellos el pez que se muestra primero ahora es el que más pescan ahí los jugadores.
- **Los PNJ donde los encuentran los jugadores.** Magus Olvek y Bart Tidewater se muestran en sus dos lugares, y Noruu, en el Monte Hyjal, donde lo encuentran los jugadores.

### Fixed

- **Viajes en ascensor.** Sin Shortest Path Forever, Twinmap no podía subir por El Gran Elevador ni por los ascensores de Cima del Trueno y Poblado Viento Libre: de Poblado Pezuña de Sangre a Cima del Trueno te mandaba a dar la vuelta en dos barcos, 28 minutos. Ahora toma el ascensor, 4 minutos.
- **Sin misiones si falta QuestieDB.** Cuando falta el addon QuestieDB, la sección Misiones ahora lo dice, con un botón a su página. Cuando lo instalas, tus misiones aparecen en unos segundos, sin reiniciar.
- **Íconos con el juego en otro idioma.** Con el juego en un idioma que no fuera inglés, muchos vendedores e instructores tenían el ícono genérico. Ahora tienen el de lo que venden o enseñan.
- **Dos dedos en 3D.** Dos dedos en el mismo punto de una pantalla táctil podían lanzar la vista 3D muy lejos. Ahora se queda donde está.
- **Bolsas sobre el minimapa.** Con Ayuda a mejorar Twinmap activado, se podían enviar imágenes del minimapa con tus bolsas abiertas encima. Ya no pasa.`,
    ruRU: `### New

- **Маршруты двух новых рейдов.** На Вершине Хиджала и в Обители кнопка «Маршрут» теперь рисует путь, а боссы пронумерованы на своих черепах. Маршруты взяты из Forever Dungeon Routes. Как добраться до The Wild King и до трех боссов тюрьмы в Обители, пока неизвестно, поэтому линии туда нет. В каждом рейде список боссов в углу следует порядку маршрута, пока маршрут включен.
- **Выбирайте, каких учителей показывать.** В «Фильтрах» строка «Учителя» теперь открывает список: девять классов, двенадцать профессий, эксперты по оружию и верховая езда, у каждого своя галочка. «Только мои» оставляет учителей класса и профессий вашего персонажа и тех, кто учит всех.

### Changed

- **Еще восемь черепов боссов.** У всех тринадцати боссов Вершины Хиджала и у восьми из девяти боссов Обители теперь есть череп на карте. Четыре из них пока стоят в примерном месте: Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound и The Fallen Warden. В Стратхольме Magistrate Barthilas теперь стоит у ворот, где его убивает большинство игроков.
- **Пешие пути обходят вражеские города.** Путь на карте и путешествие, которое планирует Twinmap, теперь огибают города другой фракции, например Златоземье или Колючий Холм, везде, где есть другая дорога.
- **Ваша стрелка в Мертвых копях и Стратхольме.** Twinmap чаще находит ваше место на темной воде вокруг корабля в Мертвых копях и в доме Стратхольма, где оно всегда терялось.
- **Больше учителей.** У 32 учителей профессий панель была пустой: теперь она показывает, чему они учат и сколько это стоит.
- **Больше улова в слое «Рыбная ловля».** Еще 1222 улова от игроков, которые делятся данными: 16 новых мест, больше улова в 100 местах, и в 26 из них первой показана та рыба, которую игроки там ловят чаще всего.
- **NPC там, где их находят игроки.** Magus Olvek и Bart Tidewater показаны в обоих своих местах, а Noruu на горе Хиджал там, где его находят игроки.

### Fixed

- **Путешествия на подъемнике.** Без Shortest Path Forever Twinmap не могла подняться на Великом Подъемнике и на подъемниках Громового Утеса и Заставы Вольного Ветра: из Деревни Кровавого Копыта в Громовой Утес она вела в обход, двумя кораблями, 28 минут. Теперь она выбирает подъемник, 4 минуты.
- **Нет заданий без QuestieDB.** Если аддона QuestieDB нет, раздел «Задания» теперь говорит об этом и дает кнопку на его страницу. После установки задания появляются за несколько секунд, без перезапуска.
- **Значки при игре на другом языке.** Если игра была не на английском, у многих торговцев и учителей был обычный значок. Теперь у них значок того, что они продают или чему учат.
- **Два пальца в 3D.** Два пальца в одной точке сенсорного экрана могли отбросить 3D-вид далеко в сторону. Теперь он остается на месте.
- **Сумки поверх миникарты.** При включенном «Помогите улучшить Twinmap» изображения миникарты могли отправляться с вашими открытыми сумками поверх нее. Больше этого не происходит.`,
    koKR: `### New

- **새 공격대 던전 두 곳의 경로.** 이제 하이잘 정상과 지하굴에서 경로 버튼이 진행 경로를 그리고, 우두머리의 해골에 번호를 표시합니다. 경로는 Forever Dungeon Routes에서 가져왔습니다. The Wild King과 지하굴 감옥의 우두머리 3명에게 가는 길은 아직 알려지지 않아 선이 이어지지 않습니다. 모든 공격대 던전에서 경로가 켜져 있는 동안 구석의 우두머리 목록이 경로의 순서를 따릅니다.
- **표시할 상급자 고르기.** 이제 필터에서 상급자를 열면 목록이 나옵니다. 직업 9개, 전문 기술 12개, 무기 전문가, 탈것 타기마다 확인란이 있습니다. 내 상급자만을 켜면 캐릭터의 직업과 전문 기술 상급자, 그리고 모두를 가르치는 상급자만 남습니다.

### Changed

- **우두머리 해골 8개 추가.** 이제 하이잘 정상의 우두머리 13명 모두와 지하굴의 우두머리 9명 중 8명의 해골이 지도에 있습니다. 그중 Gharalis the Abyssal, Council of Thorns, Nythus the Dreambound, The Fallen Warden의 4명은 아직 대략적인 위치에 있습니다. 스트라솔름의 Magistrate Barthilas는 이제 대부분의 플레이어가 처치하는 문 앞에 있습니다.
- **적 마을을 피하는 도보 경로.** 이제 지도에 그려지는 길과 Twinmap이 계획하는 여정이 다른 길이 있으면 골드샤이어나 칼바위 언덕 같은 상대 진영의 마을을 돌아갑니다.
- **죽음의 폐광과 스트라솔름에서의 화살표.** 죽음의 폐광의 배 주위 어두운 물 위에서, 그리고 항상 위치를 놓치던 스트라솔름의 한 집에서 Twinmap이 위치를 더 자주 찾습니다.
- **더 많은 상급자.** 전문 기술 상급자 32명의 상급자 패널이 비어 있었습니다. 이제 무엇을 가르치고 비용이 얼마인지 보여 줍니다.
- **낚시 레이어에 더 많은 낚시 기록.** 데이터를 공유하는 플레이어들의 낚시 기록 1,222건이 더해졌습니다. 새로운 장소 16곳, 기록이 늘어난 장소 100곳이며, 그중 26곳에서는 먼저 보이는 물고기가 플레이어들이 그곳에서 가장 많이 낚는 물고기로 바뀌었습니다.
- **플레이어들이 찾는 곳에 있는 NPC.** Magus Olvek과 Bart Tidewater는 두 장소 모두에 표시되고, 하이잘 산의 Noruu는 플레이어들이 찾는 곳에 표시됩니다.

### Fixed

- **승강기를 타는 여정.** Shortest Path Forever가 없으면 Twinmap이 구름 승강장과 썬더 블러프, 높새바람 봉우리의 승강기로 올라가지 못했습니다. 블러드후프 마을에서 썬더 블러프까지 배를 두 번 타고 돌아가는 28분 길을 안내했습니다. 이제 승강기를 타고 4분이면 갑니다.
- **QuestieDB가 없을 때의 퀘스트.** QuestieDB 애드온이 없으면 이제 퀘스트 구역에서 알려 주고, 애드온 페이지로 가는 버튼을 보여 줍니다. 설치하면 다시 시작하지 않아도 몇 초 안에 퀘스트가 나타납니다.
- **다른 언어로 된 게임의 아이콘.** 게임이 영어가 아니면 많은 상인과 상급자가 기본 아이콘으로 표시되었습니다. 이제 판매하거나 가르치는 것에 맞는 아이콘으로 표시됩니다.
- **3D에서 두 손가락.** 터치스크린의 같은 지점에 두 손가락을 대면 3D 화면이 멀리 튕겨 나갈 수 있었습니다. 이제 제자리에 있습니다.
- **미니맵 위의 가방.** Twinmap 개선에 참여를 켠 상태에서 열린 가방이 덮고 있는 미니맵 이미지가 전송될 수 있었습니다. 이제 전송되지 않습니다.`,
    zhCN: `### New

- **两个新团队副本的路线。**在海加尔峰和深穴中，路线按钮现在会画出行进路线，并在首领的骷髅标记上标出序号。路线来自Forever Dungeon Routes。如何到达The Wild King以及深穴监狱中的3个首领目前还不清楚，因此没有通往那里的线。在每个团队副本中，路线开启时，角落里的首领列表会按路线的顺序排列。
- **选择显示哪些训练师。**在筛选中，训练师现在会打开一个列表：9个职业、12个专业、武器大师和骑术，各有一个复选框。“仅我的”只保留你角色的职业和专业训练师，以及面向所有人的训练师。

### Changed

- **新增8个首领骷髅标记。**海加尔峰的全部13个首领和深穴9个首领中的8个现在在地图上都有了骷髅标记。其中4个目前只是大致位置：Gharalis the Abyssal、Council of Thorns、Nythus the Dreambound和The Fallen Warden。在斯坦索姆，Magistrate Barthilas现在位于大多数玩家击杀他的大门处。
- **步行路线避开敌方城镇。**只要有其他路可走，地图上画出的路线和Twinmap规划的旅程现在都会绕过对方阵营的城镇，例如闪金镇或剃刀岭。
- **你在死亡矿井和斯坦索姆中的箭头。**在死亡矿井船只周围的昏暗水面上，以及斯坦索姆一间以前总是丢失位置的房屋中，Twinmap现在能更常找到你的位置。
- **更多训练师。**有32位专业训练师的训练师面板以前是空的：现在会显示他们教授的内容和费用。
- **钓鱼图层上更多的渔获。**来自分享数据的玩家的1222条新渔获：16个新地点；100个地点有了更多渔获，其中26个地点最先显示的鱼现在是玩家在那里钓得最多的鱼。
- **NPC位于玩家找到它们的地方。**Magus Olvek和Bart Tidewater会显示在各自的两个地点，海加尔山的Noruu则显示在玩家找到它的地方。

### Fixed

- **乘坐升降梯的旅程。**没有Shortest Path Forever时，Twinmap无法乘坐千针石林的大升降梯以及雷霆崖和乱风岗的升降梯上行：从血蹄村到雷霆崖，它会让你坐两趟船绕行，需要28分钟。现在它会乘坐升降梯，只需4分钟。
- **没有QuestieDB就没有任务。**缺少QuestieDB插件时，任务部分现在会说明这一点，并提供前往其页面的按钮。安装后，你的任务会在几秒内出现，无需重新启动。
- **其他语言游戏中的图标。**当游戏不是英语时，许多商人和训练师只有普通图标。现在他们的图标与所出售或教授的内容一致。
- **3D中的两根手指。**两根手指放在触摸屏的同一点上时，3D视图可能会被甩到很远的地方。现在它会留在原处。
- **小地图上的背包。**开启“帮助改进Twinmap”时，发送的小地图图像上可能盖着你打开的背包。现在不会再发送这样的图像。`,
  },
  go: {
    'Choose which trainers to show.': 'layers',
    'More catches on the Fishing layer.': 'layers',
    'No quests without QuestieDB.': 'now',
  },
} satisfies News
