// What's new of 1.6.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Thèmes.** Options > Apparence > Thèmes change l’aspect de toute l’application : Twinmap tel qu’il a toujours été, Slate, plat et sombre avec une seule couleur d’accent, ou Dusk, bleu nuit avec l’or des étoiles. En dessous, la couleur d’accent (celle du thème, de votre faction, de votre classe ou une autre) et la Densité, où Compacte fait tenir plus de lignes dans un panneau. Un téléphone ou une tablette sur votre réseau domestique affiche le choix de l’ordinateur.
- **La pêche sur la carte.** Filtres > Ressources > Pêche montre où des bancs de poissons peuvent apparaître, chacun avec le poisson qu’il donne, et où des joueurs ont pêché chaque poisson, avec le nombre d’espèces prises à cet endroit. La flèche à côté de Pêche liste les bancs et les poissons : décochez Tous et cochez un poisson pour ne voir que l’endroit où on le pêche. Elle est activée pour un personnage qui a appris la Pêche. Les emplacements viennent de GatherLite, de Wuild.
- **Une démo en direct.** twinmap.app propose une démo de Twinmap qui fonctionne dans le navigateur, sans rien installer : la carte en 2D et en 3D, un personnage, ses quêtes et un trajet.

### Changed

- **Votre position dans les donjons et les raids.** Le jeu ne donne plus aux addons la distance d’un maître de vol dans les instances. Twinmap prend désormais votre position de MapUtils ou de Dungeon Maps Navigation quand l’un d’eux est installé, et sinon la trouve lui-même à partir de l’endroit que le jeu indique sur votre écran, une méthode adaptée de MapUtils. En 3D, la flèche se tient à l’étage où vous êtes. Pendant que Twinmap cherche votre position, la flèche du jeu vers la quête suivie est masquée ; elle revient quand vous sortez. Options > Jeu et addons > Position exacte dans les donjons et les raids le désactive, et la position vient alors du seul minimap.
- **PNJ, portes et boss là où les joueurs les trouvent.** D’après ce qu’ont vu les joueurs qui partagent leurs données : 28 PNJ que Questie place ailleurs ou nulle part (parmi eux les marchands des rangs JcJ à Orgrimmar et à Hurlevent, et Dame Jaina Portvaillant), les portes arrière de Stratholme et de Gnomeregan, les portes latérales de Hache-Tripes, la porte de Maraudon là où les joueurs entrent, et onze repères de boss là où ils sont tués.
- **Plus de maîtres.** Le panneau des maîtres a les sorts et les coûts de trente maîtres de plus, et de nouvelles lignes pour quatorze autres.
- **Ce que vous pêchez.** Avec Aidez à améliorer Twinmap activé, ce que vous pêchez est aussi partagé, pour que la couche Pêche s’enrichisse à chaque version.

### Fixed

- **Le guide d’un autre personnage.** Après un changement de personnage, le panneau Guide n’affiche plus le guide du personnage précédent quand le nouveau n’a aucun addon de guide activé.
- **Les bâtiments en 3D.** Un bâtiment qui ne s’est pas chargé une fois, pendant que Twinmap refaisait sa carte, est redemandé au lieu de rester absent.
- **La carte 2D sur Mac.** À mi-zoom, plus de fines lignes claires là où les tuiles de la carte se rejoignent.`,
    deDE: `### New

- **Designs.** Optionen > Darstellung > Designs ändert das Aussehen der ganzen App: Twinmap, wie es immer war, Slate, flach und dunkel mit einer einzigen Akzentfarbe, oder Dusk, Nachtblau mit dem Gold der Sterne. Darunter die Akzentfarbe (die des Designs, Eurer Fraktion, Eurer Klasse oder eine andere) und die Dichte, wobei Kompakt mehr Zeilen in ein Panel bringt. Ein Telefon oder Tablet in Eurem Heimnetz zeigt die Wahl des Computers.
- **Angeln auf der Karte.** Filter > Rohstoffe > Angeln zeigt, wo Fischschwärme erscheinen können, jeder mit dem Fisch, den er gibt, und wo Spieler welchen Fisch gefangen haben, mit der Zahl der Arten, die dort gefangen wurden. Der Pfeil neben Angeln listet die Schwärme und die Fische: Nehmt den Haken bei Alle heraus und setzt ihn bei einem Fisch, um nur zu sehen, wo er gefangen wird. Die Ebene ist für einen Charakter an, der Angeln gelernt hat. Die Orte stammen aus GatherLite von Wuild.
- **Eine Live-Demo.** twinmap.app hat eine Demo von Twinmap, die im Browser läuft, ohne etwas zu installieren: die Karte in 2D und 3D, ein Charakter, seine Quests und eine Reise.

### Changed

- **Eure Position in Dungeons und Schlachtzügen.** Das Spiel nennt Addons in Instanzen nicht mehr die Entfernung zu einem Flugmeister. Twinmap nimmt Eure Position jetzt von MapUtils oder Dungeon Maps Navigation, wenn eines davon installiert ist, und findet sie sonst selbst daraus, wohin das Spiel auf Eurem Bildschirm zeigt, ein Verfahren nach MapUtils. In 3D steht der Pfeil auf der Ebene, auf der Ihr seid. Während Twinmap Eure Position sucht, ist der Pfeil des Spiels zur verfolgten Quest ausgeblendet; er kommt zurück, wenn Ihr hinausgeht. Optionen > Spiel und Addons > Genaue Position in Dungeons und Schlachtzügen schaltet es aus, und die Position kommt dann nur von der Minikarte.
- **NSCs, Türen und Bosse, wo Spieler sie finden.** Nach dem, was die Spieler gesehen haben, die Daten teilen: 28 NSCs, die Questie woanders oder gar nicht hat (darunter die Händler der PvP-Ränge in Orgrimmar und Sturmwind sowie Lady Jaina Prachtmeer), die Hintertüren von Stratholme und Gnomeregan, die Seitentüren von Düsterbruch, die Tür von Maraudon dort, wo Spieler hineingehen, und elf Boss-Markierungen dort, wo die Bosse getötet werden.
- **Mehr Lehrer.** Das Lehrer-Panel hat die Zauber und Kosten von dreißig weiteren Lehrern und neue Zeilen für vierzehn andere.
- **Was Ihr fangt.** Mit Helft, Twinmap zu verbessern wird auch geteilt, was Ihr beim Angeln fangt, damit die Ebene Angeln mit jeder Version wächst.

### Fixed

- **Der Guide eines anderen Charakters.** Nach einem Charakterwechsel zeigt das Panel Guide nicht mehr den Guide des vorigen Charakters, wenn der neue kein Guide-Addon aktiviert hat.
- **Gebäude in 3D.** Ein Gebäude, das einmal nicht geladen wurde, während Twinmap seine Karte neu erstellte, wird erneut angefordert, statt zu fehlen.
- **Die 2D-Karte auf dem Mac.** Bei halbem Zoom keine feinen hellen Linien mehr, wo sich die Kacheln der Karte treffen.`,
    esES: `### New

- **Temas.** Opciones > Apariencia > Temas cambia el aspecto de toda la aplicación: Twinmap como siempre ha sido, Slate, plano y oscuro con un solo color de acento, o Dusk, azul noche con el oro de las estrellas. Debajo, el color de acento (el del tema, el de tu facción, el de tu clase u otro) y la Densidad, donde Compacta hace caber más filas en un panel. Un teléfono o una tableta en tu red de casa muestra la elección del ordenador.
- **La pesca en el mapa.** Filtros > Recursos > Pesca muestra dónde pueden aparecer bancos de peces, cada uno con el pez que da, y dónde los jugadores han pescado cada pez, con cuántas especies se pescaron allí. La flecha junto a Pesca enumera los bancos y los peces: desmarca Todos y marca un pez para ver solo dónde se pesca. Está activada para un personaje que ha aprendido Pesca. Los lugares vienen de GatherLite, de Wuild.
- **Una demo en directo.** twinmap.app tiene una demo de Twinmap que funciona en el navegador, sin instalar nada: el mapa en 2D y 3D, un personaje, sus misiones y un trayecto.

### Changed

- **Tu posición en mazmorras y bandas.** El juego ya no da a los addons la distancia a un maestro de vuelo dentro de las instancias. Twinmap toma ahora tu posición de MapUtils o de Dungeon Maps Navigation cuando uno de ellos está instalado, y si no la encuentra él mismo a partir de dónde señala el juego en tu pantalla, un método adaptado de MapUtils. En 3D la flecha está en la planta en la que estás. Mientras Twinmap busca tu posición, la flecha del juego hacia la misión que sigues está oculta; vuelve cuando sales. Opciones > Juego y addons > Posición exacta en mazmorras y bandas lo desactiva, y entonces la posición viene solo del minimapa.
- **PNJ, puertas y jefes donde los encuentran los jugadores.** Según lo que vieron los jugadores que comparten datos: 28 PNJ que Questie tiene en otro sitio o en ninguno (entre ellos los vendedores de los rangos JcJ en Orgrimmar y Ventormenta, y Lady Jaina Valiente), las puertas traseras de Stratholme y Gnomeregan, las puertas laterales de La Masacre, la puerta de Maraudon donde entran los jugadores, y once marcadores de jefes donde se les mata.
- **Más instructores.** El panel de instructores tiene los hechizos y costes de treinta instructores más, y líneas nuevas para otros catorce.
- **Lo que pescas.** Con Ayuda a mejorar Twinmap activado, también se comparte lo que pescas, para que la capa Pesca crezca con cada versión.

### Fixed

- **La guía de otro personaje.** Después de cambiar de personaje, el panel Guía ya no muestra la guía del personaje anterior cuando el nuevo no tiene ningún addon de guías activado.
- **Los edificios en 3D.** Un edificio que no se cargó una vez, mientras Twinmap rehacía su mapa, se vuelve a pedir en lugar de quedarse sin aparecer.
- **El mapa 2D en Mac.** Con zoom medio, ya no hay finas líneas claras donde se juntan las teselas del mapa.`,
    esMX: `### New

- **Temas.** Opciones > Apariencia > Temas cambia el aspecto de toda la aplicación: Twinmap como siempre ha sido, Slate, plano y oscuro con un solo color de acento, o Dusk, azul noche con el oro de las estrellas. Debajo, el color de acento (el del tema, el de tu facción, el de tu clase u otro) y la Densidad, donde Compacta hace caber más filas en un panel. Un teléfono o una tableta en tu red de casa muestra la elección de la computadora.
- **La pesca en el mapa.** Filtros > Recursos > Pesca muestra dónde pueden aparecer bancos de peces, cada uno con el pez que da, y dónde los jugadores han pescado cada pez, con cuántas especies se pescaron ahí. La flecha junto a Pesca enumera los bancos y los peces: desmarca Todos y marca un pez para ver solo dónde se pesca. Está activada para un personaje que aprendió Pesca. Los lugares vienen de GatherLite, de Wuild.
- **Una demo en vivo.** twinmap.app tiene una demo de Twinmap que funciona en el navegador, sin instalar nada: el mapa en 2D y 3D, un personaje, sus misiones y un trayecto.

### Changed

- **Tu posición en calabozos y bandas.** El juego ya no da a los addons la distancia a un maestro de vuelo dentro de las instancias. Twinmap toma ahora tu posición de MapUtils o de Dungeon Maps Navigation cuando uno de ellos está instalado, y si no la encuentra él mismo a partir de dónde señala el juego en tu pantalla, un método adaptado de MapUtils. En 3D la flecha está en el piso en el que estás. Mientras Twinmap busca tu posición, la flecha del juego hacia la misión que sigues está oculta; vuelve cuando sales. Opciones > Juego y addons > Posición exacta en calabozos y bandas lo desactiva, y entonces la posición viene solo del minimapa.
- **PNJ, puertas y jefes donde los encuentran los jugadores.** Según lo que vieron los jugadores que comparten datos: 28 PNJ que Questie tiene en otro lugar o en ninguno (entre ellos los vendedores de los rangos JcJ en Orgrimmar y Ventormenta, y Lady Jaina Valiente), las puertas traseras de Stratholme y Gnomeregan, las puertas laterales de La Masacre, la puerta de Maraudon donde entran los jugadores, y once marcadores de jefes donde se les mata.
- **Más instructores.** El panel de instructores tiene los hechizos y costos de treinta instructores más, y líneas nuevas para otros catorce.
- **Lo que pescas.** Con Ayuda a mejorar Twinmap activado, también se comparte lo que pescas, para que la capa Pesca crezca con cada versión.

### Fixed

- **La guía de otro personaje.** Después de cambiar de personaje, el panel Guía ya no muestra la guía del personaje anterior cuando el nuevo no tiene ningún addon de guías activado.
- **Los edificios en 3D.** Un edificio que no se cargó una vez, mientras Twinmap rehacía su mapa, se vuelve a pedir en lugar de quedarse sin aparecer.
- **El mapa 2D en Mac.** Con zoom medio, ya no hay líneas claras delgadas donde se juntan los mosaicos del mapa.`,
    ruRU: `### New

- **Темы.** «Параметры» > «Внешний вид» > «Темы» меняет вид всего приложения: Twinmap, каким он был всегда, Slate, плоская и темная тема с одним акцентным цветом, или Dusk, ночной синий с золотом звезд. Под ними акцентный цвет (цвет темы, вашей фракции, вашего класса или любой другой) и «Плотность», где «Компактная» вмещает в панель больше строк. Телефон или планшет в вашей домашней сети показывает выбор компьютера.
- **Рыбная ловля на карте.** «Фильтры» > «Ресурсы» > «Рыбная ловля» показывает, где могут появиться косяки рыб, каждый с рыбой, которую он дает, и где игроки ловили каждую рыбу, с числом видов, пойманных в этом месте. Стрелка рядом с «Рыбная ловля» выводит список косяков и рыб: снимите отметку «Все» и отметьте одну рыбу, чтобы видеть только места, где ее ловят. Слой включен для персонажа, который изучил рыбную ловлю. Места взяты из GatherLite от Wuild.
- **Живое демо.** На twinmap.app есть демо Twinmap, которое работает в браузере и ничего не требует устанавливать: карта в 2D и 3D, персонаж, его задания и маршрут.

### Changed

- **Ваше место в подземельях и рейдах.** Игра больше не сообщает аддонам расстояние до распорядителя полетов внутри подземелий. Теперь Twinmap берет ваше место у MapUtils или Dungeon Maps Navigation, если один из них установлен, а иначе находит его сам по тому, куда игра указывает на вашем экране; способ взят из MapUtils. В 3D стрелка стоит на том этаже, где вы находитесь. Пока Twinmap ищет ваше место, стрелка игры к отслеживаемому заданию скрыта; она возвращается, когда вы выходите. «Параметры» > «Игра и аддоны» > «Точное местоположение в подземельях и рейдах» отключает это, и тогда место берется только с миникарты.
- **НИП, двери и боссы там, где их находят игроки.** По тому, что видели игроки, которые делятся данными: 28 НИП, которых Questie держит в другом месте или нигде (среди них торговцы PvP-званий в Оргриммаре и Штормграде и леди Джайна Праудмур), задние двери Стратхольма и Гномрегана, боковые двери Забытого Города, дверь Мародона там, где входят игроки, и одиннадцать меток боссов там, где их убивают.
- **Больше наставников.** В панели наставника есть заклинания и цены еще тридцати наставников и новые строки для четырнадцати других.
- **Ваш улов.** При включенном «Помогите улучшить Twinmap» передается и то, что вы ловите на рыбалке, чтобы слой «Рыбная ловля» рос с каждой версией.

### Fixed

- **Гайд другого персонажа.** После смены персонажа панель «Гайд» больше не показывает гайд прежнего персонажа, если у нового не включен ни один аддон с гайдами.
- **Здания в 3D.** Здание, которое однажды не загрузилось, пока Twinmap заново строил карту, запрашивается снова, а не остается пропущенным.
- **2D-карта на Mac.** При среднем масштабе больше нет тонких светлых линий там, где сходятся фрагменты карты.`,
    koKR: `### New

- **테마.** 설정 > 모양 > 테마에서 앱 전체의 모습을 바꿉니다. 늘 그래 왔던 Twinmap, 강조 색 하나를 쓰는 평평하고 어두운 Slate, 별의 금빛이 있는 밤하늘색 Dusk 중에서 고를 수 있습니다. 그 아래에는 강조 색(테마의 색, 내 진영의 색, 내 직업의 색 또는 다른 색)과 밀도가 있으며, 촘촘하게를 고르면 패널에 더 많은 줄이 들어갑니다. 집 네트워크의 휴대폰이나 태블릿은 컴퓨터에서 고른 것을 보여 줍니다.
- **지도의 낚시.** 필터 > 채집 > 낚시에서 낚시 물고기 떼가 나타날 수 있는 곳과 각 물고기 떼가 주는 물고기, 그리고 플레이어들이 각 물고기를 낚은 곳과 그곳에서 낚인 물고기의 종류 수를 보여 줍니다. 낚시 옆의 화살표를 누르면 물고기 떼와 물고기 목록이 나오며, 전체를 해제하고 물고기 하나만 선택하면 그 물고기가 낚이는 곳만 볼 수 있습니다. 낚시를 배운 캐릭터에서는 켜져 있습니다. 위치는 Wuild의 GatherLite에서 가져왔습니다.
- **라이브 데모.** twinmap.app에서 아무것도 설치하지 않고 브라우저에서 실행되는 Twinmap 데모를 볼 수 있습니다. 2D와 3D 지도, 캐릭터, 그 퀘스트와 이동 경로가 있습니다.

### Changed

- **던전과 공격대에서의 내 위치.** 이제 게임이 인스턴스 안에서 애드온에 비행 조련사까지의 거리를 알려 주지 않습니다. Twinmap은 MapUtils나 Dungeon Maps Navigation이 설치되어 있으면 그 애드온에서 위치를 가져오고, 그렇지 않으면 게임이 화면에 가리키는 곳으로 직접 위치를 찾습니다. 이 방법은 MapUtils를 바탕으로 만들었습니다. 3D에서는 화살표가 내가 있는 층에 섭니다. Twinmap이 위치를 찾는 동안에는 추적 중인 퀘스트로 향하는 게임 화살표가 숨겨지고, 밖으로 나가면 다시 나타납니다. 설정 > 게임 및 애드온 > 던전 및 공격대의 정확한 위치에서 끌 수 있으며, 그러면 위치는 미니맵으로만 찾습니다.
- **플레이어가 찾는 곳에 있는 NPC, 입구, 우두머리.** 데이터를 공유하는 플레이어들이 본 것을 바탕으로 했습니다. Questie가 다른 곳에 두거나 위치가 없는 NPC 28명(오그리마와 스톰윈드의 PvP 계급 상인, 제이나 프라우드무어 여군주 등), 스트라솔름과 놈리건의 뒷문, 혈투의 전장의 옆문, 플레이어들이 들어가는 곳에 있는 마라우돈의 입구, 그리고 우두머리가 처치되는 곳으로 옮긴 우두머리 표시 11개입니다.
- **더 많은 기술 전문가.** 기술 전문가 패널에 기술 전문가 30명의 주문과 비용이 더해졌고, 다른 14명에게 새 줄이 생겼습니다.
- **낚시로 잡은 것.** Twinmap 개선에 참여를 켜면 낚시로 잡은 것도 공유되어, 낚시 레이어가 버전마다 늘어납니다.

### Fixed

- **다른 캐릭터의 가이드.** 캐릭터를 바꾼 뒤 새 캐릭터에 켜진 가이드 애드온이 없을 때, 가이드 패널에 이전 캐릭터의 가이드가 더 이상 표시되지 않습니다.
- **3D의 건물.** Twinmap이 지도를 다시 만드는 동안 한 번 불러오지 못한 건물을 빠진 채로 두지 않고 다시 요청합니다.
- **Mac의 2D 지도.** 중간 확대에서 지도 타일이 만나는 곳에 가는 밝은 선이 더 이상 보이지 않습니다.`,
    zhCN: `### New

- **主题。**设置 > 外观 > 主题可以改变整个应用的外观：一如既往的Twinmap，扁平深色、只有一种强调色的Slate，或带着星光金色的夜蓝Dusk。下方是强调色（主题自带的、你的阵营的、你的职业的或任意其他颜色）和密度，选择紧凑可以让面板放下更多行。家庭网络中的手机或平板会显示电脑上的选择。
- **地图上的钓鱼。**筛选 > 采集 > 钓鱼会显示可能出现鱼群的地方，每个鱼群都标出它给的鱼，还显示玩家钓到每种鱼的地方，以及那里钓到过多少种鱼。钓鱼旁边的箭头会列出鱼群和鱼：取消勾选全部，再勾选一种鱼，就只看它在哪里能钓到。学会钓鱼的角色默认开启。这些地点来自Wuild的GatherLite。
- **在线演示。**twinmap.app上有一个在浏览器中运行的Twinmap演示，无需安装任何东西：2D和3D地图、一个角色、它的任务和一段行程。

### Changed

- **你在地下城和团队副本中的位置。**游戏不再在副本中告诉插件到飞行管理员的距离。现在，如果安装了MapUtils或Dungeon Maps Navigation，Twinmap会从它们那里获取你的位置；否则它会根据游戏在你屏幕上指向的位置自己找到你，这一方法改编自MapUtils。在3D中，箭头站在你所在的楼层。Twinmap寻找你的位置时，游戏指向所追踪任务的箭头会被隐藏，离开后会恢复。设置 > 游戏和插件 > 地下城和团队副本中的精确位置可以关闭它，此时位置只来自小地图。
- **NPC、入口和首领放在玩家找到它们的地方。**根据分享数据的玩家所见：28个Questie放在别处或没有位置的NPC（其中有奥格瑞玛和暴风城的PvP军衔商人，以及吉安娜·普罗德摩尔女士），斯坦索姆和诺莫瑞根的后门，厄运之槌的侧门，玛拉顿玩家实际进入处的入口，以及移到首领被击杀处的11个首领标记。
- **更多训练师。**训练师面板新增了30位训练师的法术和费用，另有14位训练师有了新的条目。
- **你钓到的东西。**开启“帮助改进Twinmap”时，你钓到的东西也会被分享，让钓鱼图层随每个版本不断增加。

### Fixed

- **另一个角色的指南。**切换角色后，如果新角色没有开启任何指南插件，指南面板不再显示上一个角色的指南。
- **3D中的建筑。**Twinmap重建地图时有一次没加载出来的建筑会被重新请求，而不是一直缺失。
- **Mac上的2D地图。**中等缩放时，地图图块相接处不再出现细细的浅色线条。`,
  },
  go: {
    'Themes.': 'settings',
    'Fishing on the map.': 'layers',
    'Your place in dungeons and raids.': 'settings',
  },
} satisfies News
