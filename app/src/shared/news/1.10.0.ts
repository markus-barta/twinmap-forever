// What's new of 1.10.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **D’autres addons sur votre second écran.** Les addons peuvent désormais envoyer leurs propres données à Twinmap : des panneaux pour vos espaces de travail (Modifier la disposition > Ajouter un panneau), des lignes de données dans le nouveau panneau Flux, des guides dans le panneau Guide, des repères sur la carte avec leur propre couche dans Filtres, des boutons dans leurs panneaux et des avis dans Attention. Rien ne s’affiche tant que vous ne l’ajoutez pas, et Options > Jeu et addons désactive n’importe quel addon. Les addons qui publient déjà un flux LibDataBroker, comme l’or par heure ou les emplacements libres des sacs, se choisissent dans Flux tels quels.
- **Choisir où installer.** Sous Windows, l’installateur demande désormais le dossier : Twinmap peut aller sur un autre disque, et la carte qu’elle construit à partir du jeu, près d’un gigaoctet, la suit. Pour déplacer Twinmap, relancez l’installateur et choisissez le nouveau dossier.

### Changed

- **Votre flèche dans plus de donjons.** Twinmap trouve plus souvent votre position à Stratholme, dans les grottes de Razorfen Kraul et dans onze autres donjons. Une position perdue est retrouvée plus vite, y compris juste après une porte.
- **Une icône par filon.** Là où le jeu peut mettre l’un de plusieurs minerais, la carte les montrait tous les uns sur les autres, et les Hautes-terres d’Arathi semblaient pleines de vrai-argent. Chaque endroit a désormais une seule icône, le minerai courant de la zone, et son infobulle nomme les autres qui peuvent s’y trouver.
- **Votre zoom est gardé.** En sortant d’un donjon et en rouvrant Twinmap, la carte revient aussi proche que vous l’aviez, au lieu de montrer toute la zone.
- **« Connecté » en combat.** L’état en haut reste « Connecté » pendant un combat, au lieu de changer à chaque engagement.

### Fixed

- **Les objectifs de quête avec ceux de Questie désactivés.** Avec « Objectifs de Blizzard » choisi dans Questie, ou ses objectifs décochés, la carte n’en montrait aucun. Elle les place désormais à partir de votre journal de quêtes.
- **Une carte noire dans un donjon.** Entrer dans un donjon depuis la vue 3D pouvait laisser la carte noire. Elle montre désormais tout le donjon, comme depuis la vue 2D.
- **Le téléphone bloqué sur son premier écran.** La page sur un téléphone ou une tablette pouvait rester sur son écran d’ouverture. Elle s’ouvre désormais à chaque fois.
- **Ajouter un panneau.** Les dernières entrées d’Ajouter un panneau pouvaient se cacher sous la carte et ne pouvaient pas être cliquées.`,
    deDE: `### New

- **Andere Addons auf Eurem zweiten Bildschirm.** Addons können jetzt ihre eigenen Daten an Twinmap senden: Panels für Eure Arbeitsbereiche (Anordnung bearbeiten > Panel hinzufügen), einzelne Datenzeilen im neuen Panel „Live-Daten“, Guides im Panel „Guide“, Markierungen auf der Karte mit einer eigenen Ebene unter „Filter“, Schaltflächen in ihren Panels und Hinweise unter „Achtung“. Nichts wird angezeigt, bis Ihr es hinzufügt, und Optionen > Spiel und Addons schaltet jedes Addon aus. Addons, die schon einen LibDataBroker-Feed haben, etwa Gold pro Stunde oder freie Taschenplätze, lassen sich in „Live-Daten“ so auswählen, wie sie sind.
- **Wählt, wohin installiert wird.** Unter Windows fragt das Installationsprogramm jetzt nach dem Ordner: Twinmap kann auf eine andere Festplatte, und die Karte, die es aus dem Spiel erstellt, fast ein Gigabyte, kommt mit. Um Twinmap zu verschieben, startet das Installationsprogramm erneut und wählt den neuen Ordner.

### Changed

- **Euer Pfeil in mehr Dungeons.** Twinmap findet Euren Standort öfter in Stratholme, in den Höhlen von Razorfen Kraul und in elf weiteren Dungeons. Ein verlorener Standort wird schneller wiedergefunden, auch direkt nach einer Tür.
- **Ein Symbol pro Vorkommen.** Wo das Spiel eines von mehreren Erzen hinsetzen kann, zeigte die Karte alle übereinander, und das Arathihochland sah voller Echtsilber aus. Jeder Ort hat jetzt ein einziges Symbol, das übliche Erz der Zone, und sein Tooltip nennt die anderen, die dort stehen können.
- **Euer Zoom bleibt.** Wenn Ihr aus einem Dungeon kommt oder Twinmap neu öffnet, ist die Karte so nah wie vorher, statt die ganze Zone zu zeigen.
- **„Verbunden“ im Kampf.** Der Zustand oben bleibt im Kampf „Verbunden“, statt sich bei jedem Pull zu ändern.

### Fixed

- **Questziele mit ausgeschalteten Zielen von Questie.** Mit „Blizzard-Ziele“ in Questie oder abgewählten Zielen zeigte die Karte keine. Jetzt setzt sie sie aus Eurem Questlog.
- **Eine schwarze Karte im Dungeon.** Betrat man einen Dungeon aus der 3D-Ansicht, konnte die Karte schwarz bleiben. Jetzt zeigt sie den ganzen Dungeon, wie aus der 2D-Ansicht.
- **Das Telefon auf seinem ersten Bildschirm.** Die Seite auf einem Telefon oder Tablet konnte auf ihrem Startbildschirm stehen bleiben. Jetzt öffnet sie sich jedes Mal.
- **Panel hinzufügen.** Die letzten Einträge von „Panel hinzufügen“ konnten unter der Karte verschwinden und ließen sich nicht anklicken.`,
    esES: `### New

- **Otros addons en tu segunda pantalla.** Los addons ya pueden enviar sus propios datos a Twinmap: paneles para tus espacios de trabajo (Editar disposición > Añadir panel), líneas de datos en el nuevo panel Datos en directo, guías en el panel Guía, marcas en el mapa con su propia capa en Filtros, botones en sus paneles y avisos en Atención. No se muestra nada hasta que lo añades, y Opciones > Juego y addons desactiva cualquier addon. Los addons que ya publican un feed de LibDataBroker, como el oro por hora o los huecos libres de las bolsas, se eligen en Datos en directo tal como están.
- **Elige dónde instalar.** En Windows, el instalador ya pregunta la carpeta: Twinmap puede ir a otro disco, y el mapa que crea a partir del juego, casi un gigabyte, va con ella. Para mover Twinmap, vuelve a ejecutar el instalador y elige la nueva carpeta.

### Changed

- **Tu flecha en más mazmorras.** Twinmap encuentra tu posición más a menudo en Stratholme, en las cuevas de Razorfen Kraul y en otras once mazmorras. Una posición perdida se recupera antes, también justo después de una puerta.
- **Un icono por filón.** Donde el juego puede poner uno de varios minerales, el mapa los mostraba todos uno encima de otro, y las Tierras Altas de Arathi parecían llenas de veraplata. Cada lugar tiene ahora un solo icono, el mineral habitual de la zona, y su descripción nombra los demás que pueden aparecer ahí.
- **Se guarda tu zoom.** Al salir de una mazmorra y al volver a abrir Twinmap, el mapa vuelve tan cerca como lo tenías, en lugar de mostrar toda la zona.
- **«Conectado» en combate.** El estado de arriba sigue siendo «Conectado» durante un combate, en lugar de cambiar en cada pull.

### Fixed

- **Los objetivos de misión con los de Questie desactivados.** Con «Objetivos de Blizzard» elegido en Questie, o sus objetivos desmarcados, el mapa no mostraba ninguno. Ahora los coloca a partir de tu registro de misiones.
- **Un mapa negro en una mazmorra.** Entrar en una mazmorra desde la vista 3D podía dejar el mapa en negro. Ahora muestra toda la mazmorra, como desde la vista 2D.
- **El teléfono atascado en su primera pantalla.** La página en un teléfono o una tableta podía quedarse en su pantalla de inicio. Ahora se abre siempre.
- **Añadir panel.** Las últimas entradas de Añadir panel podían quedar ocultas bajo el mapa y no se podían pulsar.`,
    esMX: `### New

- **Otros addons en tu segunda pantalla.** Los addons ya pueden enviar sus propios datos a Twinmap: paneles para tus espacios de trabajo (Editar disposición > Agregar panel), líneas de datos en el nuevo panel Datos en vivo, guías en el panel Guía, marcadores en el mapa con su propia capa en Filtros, botones en sus paneles y avisos en Atención. No se muestra nada hasta que lo agregas, y Opciones > Juego y addons desactiva cualquier addon. Los addons que ya publican un feed de LibDataBroker, como el oro por hora o los espacios libres de las bolsas, se eligen en Datos en vivo tal como están.
- **Elige dónde instalar.** En Windows, el instalador ahora pregunta la carpeta: Twinmap puede ir a otro disco, y el mapa que crea a partir del juego, casi un gigabyte, va con ella. Para mover Twinmap, vuelve a ejecutar el instalador y elige la nueva carpeta.

### Changed

- **Tu flecha en más calabozos.** Twinmap encuentra tu posición más seguido en Stratholme, en las cuevas de Razorfen Kraul y en otros once calabozos. Una posición perdida se recupera antes, también justo después de una puerta.
- **Un ícono por veta.** Donde el juego puede poner uno de varios minerales, el mapa los mostraba todos uno encima de otro, y las Tierras Altas de Arathi parecían llenas de veraplata. Cada lugar tiene ahora un solo ícono, el mineral común de la zona, y su descripción nombra los otros que pueden aparecer ahí.
- **Se guarda tu zoom.** Al salir de un calabozo y al volver a abrir Twinmap, el mapa vuelve tan cerca como lo tenías, en lugar de mostrar toda la zona.
- **"Conectado" en combate.** El estado de arriba sigue siendo "Conectado" durante un combate, en lugar de cambiar en cada pull.

### Fixed

- **Los objetivos de misión con los de Questie desactivados.** Con "Objetivos de Blizzard" elegido en Questie, o sus objetivos sin marcar, el mapa no mostraba ninguno. Ahora los coloca a partir de tu registro de misiones.
- **Un mapa negro en un calabozo.** Entrar a un calabozo desde la vista 3D podía dejar el mapa en negro. Ahora muestra todo el calabozo, como desde la vista 2D.
- **El teléfono atorado en su primera pantalla.** La página en un teléfono o una tableta podía quedarse en su pantalla de inicio. Ahora se abre siempre.
- **Agregar panel.** Las últimas entradas de Agregar panel podían quedar ocultas bajo el mapa y no se podían hacer clic.`,
    ruRU: `### New

- **Другие аддоны на вашем втором экране.** Аддоны теперь могут отправлять в Twinmap свои данные: панели для рабочих пространств (Изменить расположение > Добавить панель), строки данных в новой панели «Показатели», гайды в панели «Гайд», метки на карте со своим слоем в «Фильтрах», кнопки в своих панелях и уведомления во «Внимании». Ничего не появляется, пока вы это не добавите, а «Параметры» > «Игра и аддоны» отключают любой аддон. Аддоны, которые уже публикуют данные через LibDataBroker, например золото в час или свободные места в сумках, можно выбрать в «Показателях» как есть.
- **Выбор папки установки.** В Windows установщик теперь спрашивает папку: Twinmap можно поставить на другой диск, и карта, которую приложение строит из файлов игры (почти гигабайт), переедет вместе с ним. Чтобы перенести Twinmap, запустите установщик снова и выберите новую папку.

### Changed

- **Ваша стрелка в большем числе подземелий.** Twinmap чаще находит ваше место в Стратхольме, в пещерах Лабиринтов Иглошкурых и ещё в одиннадцати подземельях. Потерянное место находится быстрее, в том числе сразу за дверью.
- **Один значок на жилу.** Там, где игра может поставить одну из нескольких руд, карта показывала их все друг на друге, и Нагорье Арати казалось полным истинного серебра. Теперь у каждого места один значок, обычная руда зоны, а подсказка называет остальные, которые могут там появиться.
- **Масштаб сохраняется.** Когда вы выходите из подземелья или снова открываете Twinmap, карта возвращается к тому масштабу, который был, а не показывает всю зону.
- **«Подключено» в бою.** Состояние вверху во время боя остаётся «Подключено» и больше не меняется при каждом пулле.

### Fixed

- **Цели заданий при выключенных целях Questie.** Если в Questie выбраны «Цели Blizzard» или цели сняты, карта не показывала ни одной. Теперь она расставляет их по вашему журналу заданий.
- **Чёрная карта в подземелье.** При входе в подземелье из 3D-вида карта могла остаться чёрной. Теперь она показывает всё подземелье, как из 2D-вида.
- **Телефон на первом экране.** Страница на телефоне или планшете могла остаться на начальном экране. Теперь она открывается каждый раз.
- **«Добавить панель».** Последние пункты «Добавить панель» могли прятаться под картой, и на них нельзя было нажать.`,
    koKR: `### New

- **두 번째 화면에 다른 애드온.** 이제 애드온이 자신의 데이터를 Twinmap에 보낼 수 있습니다. 작업 공간용 패널(배치 편집 > 패널 추가), 새 실시간 정보 패널의 한 줄짜리 데이터, 가이드 패널의 가이드, 필터에 자체 레이어가 있는 지도 위 표시, 애드온 패널 안의 버튼, 주의에 뜨는 알림입니다. 직접 추가하기 전에는 아무것도 표시되지 않으며, 설정 > 게임 및 애드온에서 원하는 애드온을 끌 수 있습니다. 시간당 골드나 가방 빈칸처럼 이미 LibDataBroker 정보를 제공하는 애드온은 그대로 실시간 정보에서 고를 수 있습니다.
- **설치 위치 선택.** 이제 Windows 설치 프로그램이 폴더를 묻습니다. Twinmap을 다른 디스크에 설치할 수 있고, 게임 파일로 만드는 거의 1기가바이트짜리 지도도 함께 옮겨집니다. Twinmap을 옮기려면 설치 프로그램을 다시 실행하고 새 폴더를 고르십시오.

### Changed

- **더 많은 던전에서 화살표 표시.** Twinmap이 스트라솔름, 가시덩굴 우리의 동굴, 그리고 다른 11개 던전에서 위치를 더 자주 찾습니다. 놓친 위치를 더 빨리 다시 찾으며, 문을 막 지난 직후에도 마찬가지입니다.
- **광맥마다 아이콘 하나.** 게임이 여러 광석 중 하나를 둘 수 있는 곳에서는 지도가 모든 광석을 겹쳐 보여 주어, 아라시 고원이 진은으로 가득해 보였습니다. 이제 각 장소에는 그 지역의 흔한 광석 아이콘 하나만 있고, 툴팁에 그곳에 나올 수 있는 다른 광석이 나옵니다.
- **확대 상태 유지.** 던전에서 나오거나 Twinmap을 다시 열면 지역 전체를 보여 주는 대신 이전의 확대 상태로 돌아옵니다.
- **전투 중에도 "연결됨".** 위쪽의 상태가 전투 중에도 "연결됨"으로 남고, 풀링할 때마다 바뀌지 않습니다.

### Fixed

- **Questie의 목표를 끈 경우의 퀘스트 목표.** Questie에서 "블리자드 목표"를 고르거나 목표를 해제하면 지도에 아무 목표도 표시되지 않았습니다. 이제 퀘스트 목록을 바탕으로 표시합니다.
- **던전에서 검게 나오는 지도.** 3D 보기에서 던전에 들어가면 지도가 검게 남을 수 있었습니다. 이제 2D 보기에서처럼 던전 전체를 보여 줍니다.
- **첫 화면에 멈춘 휴대폰.** 휴대폰이나 태블릿의 페이지가 시작 화면에 멈춰 있을 수 있었습니다. 이제 매번 열립니다.
- **패널 추가.** 패널 추가의 마지막 항목이 지도 아래로 숨어 클릭할 수 없었습니다.`,
    zhCN: `### New

- **第二屏幕上的其他插件。** 插件现在可以把自己的数据发送给Twinmap：工作区中的面板（编辑布局 > 添加面板）、新的实时数据面板中的单行数据、指南面板中的指南、地图上的标记（在筛选中有自己的图层）、插件面板中的按钮，以及注意中的提醒。在你添加之前什么都不会显示，在设置 > 游戏和插件中可以关闭任何插件。已经通过LibDataBroker提供数据的插件，例如每小时金币或背包空位，可以直接在实时数据中选择。
- **选择安装位置。** Windows安装程序现在会询问文件夹：Twinmap可以装在其他磁盘上，它根据游戏生成的地图（接近1 GB）也会一起放过去。要移动Twinmap，请再次运行安装程序并选择新的文件夹。

### Changed

- **更多地下城中的箭头。** Twinmap在斯坦索姆、剃刀沼泽的洞穴以及另外十一个地下城中能更常找到你的位置。丢失的位置能更快找回，刚穿过一扇门之后也是如此。
- **每处矿脉一个图标。** 在游戏可能放置几种矿石之一的地方，地图会把它们全部叠在一起显示，阿拉希高地看起来满是真银。现在每处只有一个图标，即该区域的常见矿石，其提示会列出可能在那里出现的其他矿石。
- **保留你的缩放。** 走出地下城或重新打开Twinmap时，地图会回到你之前的缩放，而不是显示整个区域。
- **战斗中的“已连接”。** 顶部的状态在战斗中保持“已连接”，不再在每次开怪时变化。

### Fixed

- **关闭Questie自身目标时的任务目标。** 在Questie中选择“暴雪目标”或取消勾选目标时，地图上一个目标也不显示。现在会根据你的任务日志来放置它们。
- **地下城中的黑色地图。** 从3D视图进入地下城时，地图可能一直是黑的。现在会像从2D视图进入时一样显示整个地下城。
- **手机停在首屏。** 手机或平板上的页面可能停在开始画面。现在每次都能打开。
- **添加面板。** 添加面板的最后几项可能藏在地图下面，无法点击。`,
  },
  go: {
    'Other addons on your second screen.': 'settings',
    'One icon for each vein.': 'layers',
  },
} satisfies News
