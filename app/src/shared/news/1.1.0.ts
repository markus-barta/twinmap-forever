// What's new of 1.1.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Le chemin, sans Shortest Path.** Envoyez un point au jeu, cliquez sur un drapeau de la carte du jeu ou suivez votre itinéraire, et Twinmap prépare le trajet jusque-là comme le fait Shortest Path Forever : à pied par les routes, par les vols que votre personnage connaît, en bateau, en zeppelin, par le Tram des profondeurs et les ascenseurs, et avec la pierre de foyer quand elle fait gagner du temps. La carte le dessine, la marche en or, les vols, bateaux et zeppelins dans leurs propres couleurs, et Maintenant en liste les étapes et le temps pour arriver. Il est recalculé à mesure que vous avancez. Avec Shortest Path dans le jeu, c’est son trajet qui est affiché, comme avant.
- **Le trajet dans le jeu.** Sans Shortest Path, le jeu montre le même trajet : une ligne pointillée sur la carte du monde et la minicarte, dont la partie parcourue s’efface, et la flèche de Twinmap qui pointe vers le prochain virage, puis vers le maître de vol, le quai ou le tram.
- **Les trajets aériens que vous connaissez.** Les maîtres de vol que vous n’avez pas encore découverts sont estompés sur la carte, avec « Trajet aérien pas encore découvert ». Twinmap apprend vos trajets aériens chaque fois que vous ouvrez la carte d’un maître de vol, et les garde pour chaque personnage.
- **Votre pierre de foyer sur la carte.** La pierre de foyer se tient à côté de l’auberge à laquelle elle est liée, avec le nom de l’aubergiste.
- **Les maîtres que vous n’avez pas rencontrés.** Le panneau du maître montre ce qu’enseignent 530 maîtres et ce que cela coûte, y compris les maîtres de classe des autres classes, tels que les ont vus les joueurs qui partagent leurs données.

### Changed

- **À pied d’un bout à l’autre d’un continent.** Un chemin à pied suit maintenant les routes d’un bout à l’autre d’un continent : au-delà d’une zone ou deux, c’était une ligne droite.
- **La grille de marche de Shortest Path Forever 1.48.1.** Twinmap l’inclut, et lit celle du Shortest Path que vous avez installé, aussi à partir des 1.4x : les chemins à pied sont ceux que parcourt Shortest Path.
- **Les mises à jour pendant que Twinmap reste ouvert.** Twinmap cherche une nouvelle version toutes les deux heures, pas seulement au démarrage, et l’installe quand vous le fermez.
- **Une page d’options pour l’addon.** Dans les options du jeu, Twinmap Forever a sa propre page : Alt et clic sur la carte du monde peut être désactivé, pour laisser ce clic aux autres addons de navigation, et les commandes de l’addon y sont listées. Les réglages de la bande sont en dessous, dans Bande.
- **Plus fluide sous Windows.** Lire le jeu ne bloque plus la fenêtre de Twinmap, même avec les graphismes du jeu poussés.

### Fixed

- **Incliner la vue 3D.** Le bouton droit incline de nouveau la vue 3D quand elle est restée tournée droit vers le bas. Merci à Stalioot.
- **Les noms des objets au démarrage.** Sacs, Banque, Inventaire, l’hôtel des ventes et les marchands montrent le nom des objets dès le démarrage, et non « Objet 2589 ».
- **Deux boss de Stratholme.** Ezra Grimm et le Fabricant d’épées de la Garde noire ont leur repère sur la carte de Stratholme.
- **Dressage des bêtes.** Le Dressage des bêtes d’un chasseur n’est plus pris pour le maître du dernier personnage à qui vous avez parlé.
- **La porte du Bastion Krol’dok.** La porte est là où le jeu la place, dans les Rives Claires. Merci à Stalioot.`,
    deDE: `### New

- **Der Weg dorthin, ohne Shortest Path.** Sendet einen Punkt ins Spiel, klickt auf eine Fahne auf der Karte des Spiels oder folgt Eurer Route, und Twinmap plant die Reise dorthin, wie es Shortest Path Forever tut: zu Fuß entlang der Wege, mit den Flügen, die Euer Charakter kennt, per Schiff, Zeppelin, Tiefenbahn und Aufzug, und mit dem Ruhestein, wenn er Zeit spart. Die Karte zeichnet sie, Fußwege in Gold, Flüge, Schiffe und Zeppeline in ihren eigenen Farben, und Jetzt listet ihre Etappen und die Zeit bis zur Ankunft. Unterwegs wird sie neu geplant. Mit Shortest Path im Spiel wird wie bisher seine Reise gezeigt.
- **Die Reise im Spiel.** Ohne Shortest Path zeigt das Spiel dieselbe Reise: eine gestrichelte Linie auf der Weltkarte und der Minikarte, deren zurückgelegter Teil verschwindet, und Twinmaps Pfeil, der zur nächsten Abzweigung zeigt, dann zum Flugmeister, zum Anleger oder zur Bahn.
- **Flugrouten, die Ihr kennt.** Flugmeister, die Ihr noch nicht entdeckt habt, sind auf der Karte blass, mit "Flugroute noch nicht entdeckt". Twinmap lernt Eure Flugrouten jedes Mal, wenn Ihr die Karte eines Flugmeisters öffnet, und behält sie für jeden Charakter.
- **Euer Ruhestein auf der Karte.** Der Ruhestein steht neben dem Gasthaus, an das er gebunden ist, mit dem Namen des Gastwirts.
- **Lehrer, die Ihr nicht getroffen habt.** Das Lehrerpanel zeigt, was 530 Lehrer lehren und was es kostet, auch die Klassenlehrer anderer Klassen, so wie die Spieler, die Daten teilen, sie gesehen haben.

### Changed

- **Fußwege quer über einen Kontinent.** Ein Fußweg folgt jetzt den Wegen von einem Ende eines Kontinents zum anderen; nach ein oder zwei Zonen war er früher eine gerade Linie.
- **Das Laufgitter von Shortest Path Forever 1.48.1.** Twinmap bringt es mit und liest das des installierten Shortest Path, auch ab 1.4x: Die Fußwege sind die, die Shortest Path läuft.
- **Updates, während Twinmap offen bleibt.** Twinmap sucht alle zwei Stunden nach einer neuen Version, nicht nur beim Start, und installiert sie, wenn Ihr es schließt.
- **Eine eigene Optionsseite für das Addon.** In den Optionen des Spiels hat Twinmap Forever eine eigene Seite: Alt und Klick auf der Weltkarte lässt sich abschalten, um diesen Klick anderen Navigations-Addons zu überlassen, und die Befehle des Addons sind aufgelistet. Die Einstellungen des Streifens liegen darunter, in Streifen.
- **Flüssiger unter Windows.** Das Lesen des Spiels hält Twinmaps Fenster nicht mehr auf, auch mit hochgestellter Grafik im Spiel.

### Fixed

- **Die 3D-Ansicht neigen.** Die rechte Maustaste neigt die 3D-Ansicht wieder, auch wenn sie zuletzt senkrecht nach unten blickte. Danke an Stalioot.
- **Gegenstandsnamen beim Start.** Taschen, Bank, Inventar, das Auktionshaus und die Händler zeigen die Namen der Gegenstände von Anfang an, nicht "Gegenstand 2589".
- **Zwei Bosse in Stratholme.** Ezra Grimm und der Schwertschmied der schwarzen Wache haben ihre Markierungen auf der Karte von Stratholme.
- **Wildtierausbildung.** Die Wildtierausbildung eines Jägers wird nicht mehr für den Lehrer des letzten Charakters gehalten, mit dem Ihr gesprochen habt.
- **Die Tür der Feste Krol'dok.** Die Tür ist dort, wo das Spiel sie hat, in der Zone Flusslande. Danke an Stalioot.`,
    esES: `### New

- **El camino, sin Shortest Path.** Envía un punto al juego, haz clic en una bandera del mapa del juego o sigue tu ruta, y Twinmap planea el trayecto hasta allí como lo hace Shortest Path Forever: a pie por los caminos, con los vuelos que conoce tu personaje, en barco, en zepelín, en el Tranvía Subterráneo y en los ascensores, y con la piedra de hogar cuando ahorra tiempo. El mapa lo dibuja, los tramos a pie en dorado, los vuelos, barcos y zepelines en sus propios colores, y Ahora enumera sus etapas y el tiempo hasta llegar. Se vuelve a planear a medida que avanzas. Con Shortest Path en el juego, se muestra su trayecto, como antes.
- **El trayecto en el juego.** Sin Shortest Path, el juego muestra el mismo trayecto: una línea discontinua en el mapa del mundo y en el minimapa, que se borra en la parte ya recorrida, y la flecha de Twinmap apuntando al próximo giro, luego al maestro de vuelo, al muelle o al tranvía.
- **Las rutas de vuelo que conoces.** Los maestros de vuelo que aún no has descubierto aparecen atenuados en el mapa, con "Ruta de vuelo aún no descubierta". Twinmap aprende tus rutas de vuelo cada vez que abres el mapa de un maestro de vuelo, y las guarda para cada personaje.
- **Tu piedra de hogar en el mapa.** La piedra de hogar está junto a la posada a la que está vinculada, con el nombre del tabernero.
- **Instructores que no conoces.** El panel del instructor muestra lo que enseñan 530 instructores y lo que cuesta, también los instructores de clase de otras clases, tal como los han visto los jugadores que comparten datos.

### Changed

- **A pie de un extremo a otro de un continente.** Un trayecto a pie sigue ahora los caminos de un extremo a otro de un continente; más allá de una o dos zonas, antes era una línea recta.
- **La cuadrícula de Shortest Path Forever 1.48.1.** Twinmap la incluye, y lee la del Shortest Path que tienes instalado, también desde las 1.4x: los trayectos a pie son los que recorre Shortest Path.
- **Actualizaciones con Twinmap abierta.** Twinmap busca una versión nueva cada dos horas, no solo al arrancar, y la instala cuando la cierras.
- **Una página de opciones propia del addon.** En las opciones del juego, Twinmap Forever tiene su propia página: Alt y clic en el mapa del mundo se puede desactivar, para dejar ese clic a otros addons de navegación, y aparecen los comandos del addon. Los ajustes de la franja están debajo, en Franja.
- **Más fluido en Windows.** Leer el juego ya no frena la ventana de Twinmap, tampoco con los gráficos del juego subidos.

### Fixed

- **Inclinar la vista 3D.** El botón derecho vuelve a inclinar la vista 3D después de dejarla mirando en vertical hacia abajo. Gracias a Stalioot.
- **Nombres de objetos al arrancar.** Bolsas, Banco, Inventario, la casa de subastas y los mercaderes muestran los nombres de los objetos desde el principio, no "Objeto 2589".
- **Dos jefes de Stratholme.** Ezra Grimm y el Armero Guardia Negra tienen sus marcas en el mapa de Stratholme.
- **Doma de bestias.** La Doma de bestias de un cazador ya no se toma por el instructor del último personaje con el que hablaste.
- **La puerta del Bastión Krol'dok.** La puerta está donde la tiene el juego, en Clarofluvial. Gracias a Stalioot.`,
    esMX: `### New

- **El camino, sin Shortest Path.** Envía un punto al juego, haz clic en una bandera del mapa del juego o sigue tu ruta, y Twinmap planea el trayecto hasta allá como lo hace Shortest Path Forever: a pie por los caminos, con los vuelos que conoce tu personaje, en barco, en zepelín, en el Tranvía Subterráneo y en los ascensores, y con la piedra de hogar cuando ahorra tiempo. El mapa lo dibuja, los tramos a pie en dorado, los vuelos, barcos y zepelines en sus propios colores, y Ahora enumera sus etapas y el tiempo para llegar. Se vuelve a planear conforme avanzas. Con Shortest Path en el juego, se muestra su trayecto, como antes.
- **El trayecto en el juego.** Sin Shortest Path, el juego muestra el mismo trayecto: una línea punteada en el mapa del mundo y en el minimapa, que se borra en la parte ya recorrida, y la flecha de Twinmap apuntando a la siguiente vuelta, luego al maestro de vuelo, al muelle o al tranvía.
- **Las rutas de vuelo que conoces.** Los maestros de vuelo que todavía no descubres aparecen atenuados en el mapa, con "Ruta de vuelo aún no descubierta". Twinmap aprende tus rutas de vuelo cada vez que abres el mapa de un maestro de vuelo, y las guarda para cada personaje.
- **Tu piedra de hogar en el mapa.** La piedra de hogar está junto a la posada a la que está vinculada, con el nombre del tabernero.
- **Instructores que no conoces.** El panel del instructor muestra lo que enseñan 530 instructores y lo que cuesta, también los instructores de clase de otras clases, tal como los vieron los jugadores que comparten datos.

### Changed

- **A pie de un extremo a otro de un continente.** Un trayecto a pie ahora sigue los caminos de un extremo a otro de un continente; más allá de una o dos zonas, antes era una línea recta.
- **La cuadrícula de Shortest Path Forever 1.48.1.** Twinmap la incluye, y lee la del Shortest Path que tienes instalado, también desde las 1.4x: los trayectos a pie son los que recorre Shortest Path.
- **Actualizaciones con Twinmap abierta.** Twinmap busca una versión nueva cada dos horas, no solo al iniciar, y la instala cuando la cierras.
- **Una página de opciones propia del addon.** En las opciones del juego, Twinmap Forever tiene su propia página: Alt y clic en el mapa del mundo se puede desactivar, para dejar ese clic a otros addons de navegación, y ahí están los comandos del addon. Los ajustes de la franja están abajo, en Franja.
- **Más fluido en Windows.** Leer el juego ya no frena la ventana de Twinmap, tampoco con los gráficos del juego al máximo.

### Fixed

- **Inclinar la vista 3D.** El botón derecho vuelve a inclinar la vista 3D después de dejarla viendo en vertical hacia abajo. Gracias a Stalioot.
- **Nombres de objetos al iniciar.** Bolsas, Banco, Inventario, la casa de subastas y los mercaderes muestran los nombres de los objetos desde el principio, no "Objeto 2589".
- **Dos jefes de Stratholme.** Ezra Grimm y el Armero Guardia Negra tienen sus marcadores en el mapa de Stratholme.
- **Adiestramiento de bestias.** El Adiestramiento de bestias de un cazador ya no se confunde con el instructor del último personaje con el que hablaste.
- **La puerta del Bastión de Krol'dok.** La puerta está donde la tiene el juego, en Claros del Río. Gracias a Stalioot.`,
    ruRU: `### New

- **Путь туда без Shortest Path.** Отправьте точку в игру, щелкните флажок на карте игры или следуйте своему маршруту, и Twinmap проложит путь туда так же, как Shortest Path Forever: пешком по дорогам, полетами, которые знает ваш персонаж, на корабле, дирижабле, Подземном поезде и подъемниках, и с камнем возвращения, когда это экономит время. Карта рисует его: пешие участки золотом, полеты, корабли и дирижабли своими цветами, а "Сейчас" перечисляет его отрезки и время до прибытия. По ходу движения путь прокладывается заново. Если в игре есть Shortest Path, как и прежде показывается его путь.
- **Путь в игре.** Без Shortest Path игра показывает тот же путь: пунктирную линию на карте мира и мини-карте, пройденная часть которой исчезает, и стрелку Twinmap, указывающую на следующий поворот, затем на распорядителя полетов, причал или поезд.
- **Известные вам маршруты полета.** Распорядители полетов, которых вы еще не открыли, на карте бледные, с надписью "Маршрут полета еще не открыт". Twinmap узнает ваши маршруты полета каждый раз, когда вы открываете карту распорядителя полетов, и хранит их для каждого персонажа.
- **Ваш камень возвращения на карте.** Камень возвращения стоит рядом с таверной, к которой он привязан, с именем хозяина таверны.
- **Учителя, которых вы не встречали.** Панель учителя показывает, чему учат 530 учителей и сколько это стоит, в том числе учителя классовых навыков других классов, такими, какими их видели игроки, которые делятся данными.

### Changed

- **Пешие пути через весь континент.** Пеший путь теперь идет по дорогам от одного края континента до другого; дальше одной или двух зон раньше это была прямая линия.
- **Сетка ходьбы Shortest Path Forever 1.48.1.** Twinmap поставляется с ней и читает сетку установленного у вас Shortest Path, в том числе версий 1.4x: пешие пути те же, по которым ходит Shortest Path.
- **Обновления, пока Twinmap открыт.** Twinmap ищет новую версию каждые два часа, а не только при запуске, и устанавливает ее, когда вы его закрываете.
- **Своя страница параметров аддона.** В параметрах игры у Twinmap Forever есть своя страница: Alt и щелчок по карте мира можно отключить, чтобы оставить этот щелчок другим аддонам навигации, и там перечислены команды аддона. Настройки полосы находятся под ней, в разделе "Полоса".
- **Плавнее в Windows.** Чтение игры больше не задерживает окно Twinmap, в том числе при высоких настройках графики игры.

### Fixed

- **Наклон вида 3D.** Правая кнопка снова наклоняет вид 3D, даже если он остался смотреть прямо вниз. Спасибо Stalioot.
- **Названия предметов при запуске.** "Сумки", "Банк", "Инвентарь", аукцион и торговцы показывают названия предметов с самого начала, а не "Предмет 2589".
- **Два босса Стратхольма.** Эзра Гримм и Оружейник Черной Стражи отмечены на карте Стратхольма.
- **Дрессировка.** Окно "Дрессировка" охотника больше не принимается за учителя последнего персонажа, с которым вы говорили.
- **Вход в Крепость Крол'док.** Вход находится там же, где в игре, в зоне Лесоречье. Спасибо Stalioot.`,
    koKR: `### New

- **Shortest Path 없이 가는 길.** 게임으로 지점을 보내거나, 게임 지도의 깃발을 클릭하거나, 경로를 따라가면 Twinmap이 Shortest Path Forever처럼 그곳까지의 이동 경로를 짭니다: 도로를 따라 걸어서, 캐릭터가 아는 비행 경로로, 배, 비행선, 깊은굴 지하철, 승강기로, 그리고 시간이 절약되면 귀환석으로 갑니다. 지도에 경로가 그려지며, 걷는 구간은 금색으로, 비행, 배, 비행선은 각자의 색으로 표시되고, 현재 탭에는 구간과 도착까지 걸리는 시간이 나옵니다. 이동하는 동안 경로를 다시 짭니다. 게임에 Shortest Path가 있으면 예전처럼 그 경로가 표시됩니다.
- **게임 속 이동 경로.** Shortest Path가 없어도 게임에 같은 이동 경로가 보입니다: 세계 지도와 미니맵에 점선이 그려지고, 지나온 부분은 사라지며, Twinmap의 화살표가 다음 갈림길을, 그다음에는 비행 조련사, 부두, 지하철을 가리킵니다.
- **알고 있는 비행 경로.** 아직 발견하지 않은 비행 조련사는 지도에 흐리게 표시되고 "아직 발견하지 않은 비행 경로"라고 나옵니다. Twinmap은 비행 조련사의 지도를 열 때마다 비행 경로를 익히고, 캐릭터마다 저장합니다.
- **지도 위의 귀환석.** 귀환석이 귀속된 여관 옆에 여관주인의 이름과 함께 표시됩니다.
- **만나지 않은 상급자.** 상급자 패널에 530명의 상급자가 가르치는 것과 그 비용이 나오며, 다른 직업의 직업 상급자도 포함됩니다. 데이터를 공유하는 플레이어들이 본 그대로입니다.

### Changed

- **대륙을 가로지르는 도보 경로.** 이제 도보 경로가 대륙 끝에서 끝까지 도로를 따라갑니다. 예전에는 지역을 한두 개 넘어가면 직선이었습니다.
- **Shortest Path Forever 1.48.1의 보행 격자.** Twinmap에 들어 있으며, 설치된 Shortest Path의 격자도 1.4x부터 읽습니다: 도보 경로는 Shortest Path가 걷는 길과 같습니다.
- **Twinmap을 켜 둔 동안의 업데이트.** Twinmap이 시작할 때만이 아니라 두 시간마다 새 버전을 찾고, 닫을 때 설치합니다.
- **애드온 전용 설정 페이지.** 게임 설정에 Twinmap Forever 전용 페이지가 생겼습니다: 세계 지도의 Alt + 클릭을 꺼서 그 클릭을 다른 길찾기 애드온에 맡길 수 있고, 애드온 명령어도 나옵니다. 띠 설정은 그 아래 띠에 있습니다.
- **Windows에서 더 매끄럽게.** 게임 그래픽을 높여도 게임을 읽느라 Twinmap 창이 멈추지 않습니다.

### Fixed

- **3D 보기 기울이기.** 바로 아래를 내려다보는 상태로 둔 뒤에도 오른쪽 버튼으로 다시 3D 보기를 기울일 수 있습니다. Stalioot에게 감사합니다.
- **시작할 때의 아이템 이름.** 가방, 은행, 소지품, 경매장, 상인이 처음부터 아이템 이름을 보여 주며, "아이템 2589"로 나오지 않습니다.
- **스트라솔름의 우두머리 둘.** 에즈라 그림과 검은호위대 검제작자의 핀이 스트라솔름 지도에 표시됩니다.
- **야수 조련.** 사냥꾼의 야수 조련을 더 이상 마지막으로 대화한 캐릭터의 상급자로 착각하지 않습니다.
- **크롤도크 보루의 문.** 문이 게임과 같은 곳, 강물터에 있습니다. Stalioot에게 감사합니다.`,
    zhCN: `### New

- **不用Shortest Path的前往路线。** 把一个地点发送到游戏、点击游戏地图上的旗帜或沿着你的路线走，Twinmap就会像Shortest Path Forever那样规划前往那里的行程：沿道路步行，乘坐你的角色已知的航线飞行，乘船、飞艇、矿道地铁和升降梯，节省时间时还会使用炉石。地图会画出行程，步行段为金色，飞行、船和飞艇用各自的颜色，“当前”会列出行程的各段和到达所需的时间。行程会随你的前进重新规划。游戏中装有Shortest Path时，和以前一样显示它的行程。
- **游戏中的行程。** 没有Shortest Path时，游戏也会显示同样的行程：世界地图和微缩地图上的一条虚线，走过的部分会消失，Twinmap的箭头指向下一个转弯，然后指向飞行管理员、码头或地铁。
- **你知道的飞行路线。** 尚未发现的飞行管理员在地图上显示为淡色，并标有“尚未发现的飞行路线”。每次你打开飞行管理员的地图，Twinmap都会记下你的飞行路线，并为每个角色分别保存。
- **地图上的炉石。** 炉石显示在它所绑定的旅店旁边，并附有旅店老板的名字。
- **你没见过的训练师。** 训练师面板会显示530位训练师教授的内容和价格，也包括其他职业的职业训练师，内容来自分享数据的玩家所见。

### Changed

- **横跨大陆的步行路线。** 步行路线现在沿道路从大陆的一端通到另一端；以前超过一两个地区就会变成直线。
- **Shortest Path Forever 1.48.1的步行网格。** Twinmap自带这份网格，也会读取你安装的Shortest Path的网格，1.4x起的版本也可以：步行路线就是Shortest Path走的路线。
- **Twinmap开着时也能更新。** Twinmap每两小时检查一次新版本，而不只在启动时检查，并在你关闭它时安装。
- **插件自己的设置页面。** 在游戏的设置中，Twinmap Forever有了自己的页面：可以关闭世界地图上的Alt+点击，把这个点击留给其他导航插件，页面上还列出了插件的命令。信号条的设置在它下面的“信号条”中。
- **在Windows上更流畅。** 读取游戏不再拖慢Twinmap的窗口，调高游戏画质时也是如此。

### Fixed

- **倾斜3D视图。** 3D视图停在垂直俯视之后，右键又能倾斜它了。感谢Stalioot。
- **启动时的物品名称。** 背包、银行、物品栏、拍卖行和商人从一开始就显示物品名称，而不是“物品2589”。
- **斯坦索姆的两个首领。** 艾兹拉·格里姆和黑衣守卫铸剑师在斯坦索姆的地图上有了标记。
- **训练野兽。** 猎人的“训练野兽”不再被当成你最后交谈的角色的训练师。
- **克罗多克要塞的大门。** 大门位于游戏中的位置，在河林。感谢Stalioot。`,
  },
  go: {
    'The way there, without Shortest Path.': 'now',
  },
} satisfies News
