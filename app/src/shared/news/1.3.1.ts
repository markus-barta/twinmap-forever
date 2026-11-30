// What's new of 1.3.1 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Sept addons de guide de plus dans le panneau Guide.** En plus de Polestar, le panneau Guide suit maintenant le guide que vous avez ouvert dans RestedXP, Dugi Guides, Joana's Guides, Guidelime (avec TUGs, Sage et ses autres packs), Azeroth Pilot Reloaded, WoW-Pro et Forever Pathfinder : chaque étape numérotée comme l’addon la numérote, celle où vous êtes, et où chacune mène sur la carte. Les boutons que chaque addon accepte de l’extérieur marchent aussi depuis Twinmap (Retour, Passer, Suivant, Terminé, le choix du guide), et seulement ceux-là. Si plusieurs sont installés, c’est celui qui a un guide ouvert qui est suivi. Pour Guidelime, tapez une fois \`/lime debug true\` dans le jeu pour voir le guide entier ; sans cela, Twinmap montre seulement où pointe sa flèche.
- **Là où pointe votre flèche.** L’endroit que montre la flèche de TomTom ou le repère cartographique du jeu apparaît sur la carte, avec la ligne depuis votre personnage, même sans guide.
- **Le journal des quêtes dans Maintenant.** Le bloc Quêtes range vos quêtes en groupes comme les titres du journal du jeu (une zone, une classe, un métier), la zone où vous êtes en premier. Chaque quête montre son XP à votre niveau, en violet quand elle va bientôt baisser. En dessous, Disponibles ici liste les quêtes à prendre dans votre zone, la plus proche d’abord, avec leur XP, leur distance et leur flèche.

### Changed

- **Les étiquettes des objectifs avec votre avancée.** Un clic sur le repère d’un objectif liste, sous chaque quête, ses objectifs tels que le jeu les écrit, avec leur compte.
- **Plus de maîtres.** Le panneau du maître connaît 537 maîtres, sept de plus qu’avant (dont deux maîtres démonistes, deux maîtres chamans et un maître voleur), et plus de ce qu’enseignent certains maîtres prêtres et guerriers.
- **Une page Strip plus simple.** Les options Strip de l’addon ne gardent que la pause et la position. Les réglages d’un ancien essai ont disparu, et un choix fait avec eux revient à la valeur par défaut à la connexion.

### Fixed

- **L’entrée de Blackmaw Hold.** Sa porte sur la carte, et le chemin qui y mène, sont là où les joueurs entrent, au nord d’Azshara.`,
    deDE: `### New

- **Sieben weitere Guide-Addons im Panel Guide.** Neben Polestar folgt das Panel Guide jetzt dem Guide, den Ihr in RestedXP, Dugi Guides, Joana's Guides, Guidelime (mit TUGs, Sage und seinen anderen Paketen), Azeroth Pilot Reloaded, WoW-Pro und Forever Pathfinder offen habt: jeder Schritt so nummeriert wie im Addon, der aktuelle, und wohin jeder auf der Karte führt. Die Knöpfe, die ein Addon von außen annimmt, funktionieren auch in Twinmap (Zurück, Auslassen, Weiter, Fertig, die Wahl des Guides), und nur diese. Sind mehrere installiert, wird das mit einem offenen Guide verfolgt. Für Guidelime gebt einmal \`/lime debug true\` im Spiel ein, um den ganzen Guide zu sehen; sonst zeigt Twinmap nur, wohin sein Pfeil zeigt.
- **Wohin Euer Pfeil zeigt.** Der Ort, auf den der Pfeil von TomTom oder die Kartenmarkierung des Spiels zeigt, erscheint auf der Karte, mit der Linie von Eurem Charakter, auch ohne Guide.
- **Das Questlog in Jetzt.** Der Block Quests ordnet Eure Quests in Gruppen wie die Überschriften im Questlog des Spiels (ein Gebiet, eine Klasse, ein Beruf), das Gebiet, in dem Ihr seid, zuerst. Jede Quest zeigt ihre EP auf Eurer Stufe, violett, wenn sie bald sinken. Darunter listet Hier verfügbar die Quests, die Ihr in Eurem Gebiet annehmen könnt, die nächste zuerst, mit EP, Entfernung und Pfeil.

### Changed

- **Zielbeschriftungen mit Eurem Fortschritt.** Ein Klick auf die Markierung eines Questziels listet unter jeder Quest ihre Ziele so, wie das Spiel sie schreibt, mit ihrem Zähler.
- **Mehr Lehrer.** Das Lehrerpanel kennt 537 Lehrer, sieben mehr als zuvor (darunter zwei Hexenmeister-, zwei Schamanen- und ein Schurkenlehrer), und mehr von dem, was einige Priester- und Kriegerlehrer lehren.
- **Eine einfachere Strip-Seite.** Die Strip-Optionen des Addons behalten nur die Pause und die Position. Die Einstellungen eines alten Tests sind weg, und eine damit getroffene Wahl springt beim Einloggen auf den Standard zurück.

### Fixed

- **Der Eingang von Blackmaw Hold.** Seine Tür auf der Karte und der Weg dorthin liegen dort, wo die Spieler hineingehen, im Norden von Azshara.`,
    esES: `### New

- **Siete addons de guías más en el panel Guía.** Además de Polestar, el panel Guía sigue ahora la guía que tienes abierta en RestedXP, Dugi Guides, Joana's Guides, Guidelime (con TUGs, Sage y sus otros paquetes), Azeroth Pilot Reloaded, WoW-Pro y Forever Pathfinder: cada paso numerado como lo numera el addon, el paso en el que estás y adónde lleva cada uno en el mapa. Los botones que cada addon acepta desde fuera funcionan también en Twinmap (Volver, Saltar, Siguiente, Listo, la elección de la guía), y solo esos. Si hay varios instalados, se sigue el que tiene una guía abierta. Para Guidelime, escribe una vez \`/lime debug true\` en el juego para ver la guía entera; sin eso, Twinmap muestra solo adónde apunta su flecha.
- **Adónde apunta tu flecha.** El lugar al que apunta la flecha de TomTom o la marca de mapa del juego aparece en el mapa, con la línea desde tu personaje, también sin guía.
- **El registro de misiones en Ahora.** El bloque Misiones agrupa tus misiones como los títulos del registro del juego (una zona, una clase, una profesión), con la zona en la que estás primero. Cada misión muestra su XP a tu nivel, en morado cuando va a bajar pronto. Debajo, Disponibles aquí lista las misiones que puedes aceptar en tu zona, la más cercana primero, con su XP, su distancia y su flecha.

### Changed

- **Etiquetas de objetivos con tu progreso.** Un clic en la marca de un objetivo lista, bajo cada misión, sus objetivos tal como los escribe el juego, con su recuento.
- **Más instructores.** El panel del instructor conoce 537 instructores, siete más que antes (entre ellos dos instructores de brujo, dos de chamán y uno de pícaro), y más de lo que enseñan algunos instructores de sacerdote y de guerrero.
- **Una página Strip más sencilla.** Las opciones Strip del addon solo conservan la pausa y la posición. Los ajustes de una prueba antigua ya no están, y una elección hecha con ellos vuelve al valor por defecto al iniciar sesión.

### Fixed

- **La entrada de Blackmaw Hold.** Su puerta en el mapa, y el camino que lleva hasta ella, están donde entran los jugadores, en el norte de Azshara.`,
    esMX: `### New

- **Siete addons de guías más en el panel Guía.** Además de Polestar, el panel Guía ahora sigue la guía que tienes abierta en RestedXP, Dugi Guides, Joana's Guides, Guidelime (con TUGs, Sage y sus otros paquetes), Azeroth Pilot Reloaded, WoW-Pro y Forever Pathfinder: cada paso numerado como lo numera el addon, el paso en el que estás y a dónde lleva cada uno en el mapa. Los botones que cada addon acepta desde afuera funcionan también en Twinmap (Volver, Omitir, Siguiente, Listo, la elección de la guía), y solo esos. Si hay varios instalados, se sigue el que tiene una guía abierta. Para Guidelime, escribe una vez \`/lime debug true\` en el juego para ver la guía completa; sin eso, Twinmap muestra solo a dónde apunta su flecha.
- **A dónde apunta tu flecha.** El lugar al que apunta la flecha de TomTom o el marcador de mapa del juego aparece en el mapa, con la línea desde tu personaje, también sin guía.
- **El registro de misiones en Ahora.** El bloque Misiones agrupa tus misiones como los títulos del registro del juego (una zona, una clase, una profesión), con la zona en la que estás primero. Cada misión muestra su XP a tu nivel, en morado cuando va a bajar pronto. Abajo, Disponibles aquí lista las misiones que puedes aceptar en tu zona, la más cercana primero, con su XP, su distancia y su flecha.

### Changed

- **Etiquetas de objetivos con tu progreso.** Un clic en el marcador de un objetivo lista, debajo de cada misión, sus objetivos tal como los escribe el juego, con su conteo.
- **Más instructores.** El panel del instructor conoce 537 instructores, siete más que antes (entre ellos dos instructores de brujo, dos de chamán y uno de pícaro), y más de lo que enseñan algunos instructores de sacerdote y de guerrero.
- **Una página Strip más sencilla.** Las opciones Strip del addon solo conservan la pausa y la posición. Los ajustes de una prueba antigua ya no están, y una elección hecha con ellos vuelve al valor predeterminado al iniciar sesión.

### Fixed

- **La entrada de Blackmaw Hold.** Su puerta en el mapa, y el camino que lleva hasta ella, están donde entran los jugadores, en el norte de Azshara.`,
    ruRU: `### New

- **Ещё семь аддонов с гайдами в панели «Гайд».** Кроме Polestar, панель «Гайд» теперь следует за гайдом, открытым в RestedXP, Dugi Guides, Joana's Guides, Guidelime (с TUGs, Sage и другими его наборами), Azeroth Pilot Reloaded, WoW-Pro и Forever Pathfinder: каждый шаг с номером, как в самом аддоне, текущий шаг и куда ведёт каждый шаг на карте. Кнопки, которые аддон принимает извне, работают и из Twinmap («Назад», «Пропустить», «Далее», «Готово», выбор гайда), и только они. Если установлено несколько, отслеживается тот, в котором открыт гайд. Для Guidelime один раз введите в игре \`/lime debug true\`, чтобы видеть весь гайд; без этого Twinmap показывает только, куда указывает его стрелка.
- **Куда указывает ваша стрелка.** Место, на которое указывает стрелка TomTom или точка на карте из игры, показано на карте с линией от вашего персонажа, даже без гайда.
- **Журнал заданий в «Сейчас».** Блок «Задания» делит ваши задания на группы, как заголовки журнала в игре (зона, класс, профессия), и первой идёт зона, где вы находитесь. У каждого задания указан опыт на вашем уровне, фиолетовым, когда он скоро уменьшится. Ниже «Доступно здесь» перечисляет задания, которые можно взять в вашей зоне, сначала ближайшие, с опытом, расстоянием и стрелкой.

### Changed

- **Подписи целей с вашим прогрессом.** Щелчок по метке цели показывает под каждым заданием его цели так, как их пишет игра, со счётчиком.
- **Больше учителей.** Панель учителя знает 537 учителей, на семь больше, чем раньше (среди них два учителя чернокнижников, два учителя шаманов и учитель разбойников), и больше того, чему учат некоторые учителя жрецов и воинов.
- **Страница Strip проще.** В настройках Strip аддона остались только пауза и положение. Настройки старого испытания убраны, а выбор, сделанный в них, при входе в игру возвращается к значению по умолчанию.

### Fixed

- **Вход в Blackmaw Hold.** Его дверь на карте и путь к ней теперь там, где игроки входят, на севере Азшары.`,
    koKR: `### New

- **가이드 패널에 가이드 애드온 일곱 개 추가.** 이제 가이드 패널은 Polestar뿐 아니라 RestedXP, Dugi Guides, Joana's Guides, Guidelime(TUGs, Sage 및 다른 팩 포함), Azeroth Pilot Reloaded, WoW-Pro, Forever Pathfinder에서 열어 둔 가이드를 따라갑니다. 애드온이 매기는 그대로 번호가 붙은 모든 단계, 지금 단계, 그리고 각 단계가 지도에서 가리키는 곳을 보여줍니다. 각 애드온이 외부에서 받는 버튼은 Twinmap에서도 작동하며(뒤로, 건너뛰기, 다음, 완료, 가이드 선택), 그 외의 버튼은 없습니다. 여러 개가 설치되어 있으면 가이드가 열린 애드온을 따라갑니다. Guidelime은 게임에서 \`/lime debug true\`를 한 번 입력해야 가이드 전체가 보이며, 그렇지 않으면 Twinmap은 화살표가 가리키는 곳만 보여줍니다.
- **화살표가 가리키는 곳.** TomTom 화살표나 게임의 지도 핀이 가리키는 곳이 가이드 없이도 캐릭터에서 이어지는 선과 함께 지도에 표시됩니다.
- **현재 안의 퀘스트 목록.** 퀘스트 블록은 게임 퀘스트 목록의 제목처럼(지역, 직업, 전문 기술) 퀘스트를 묶어 보여주며, 지금 있는 지역이 먼저 나옵니다. 각 퀘스트에는 내 레벨에서의 경험치가 표시되고, 곧 줄어들 때는 보라색입니다. 그 아래 여기서 가능한 퀘스트는 내 지역에서 받을 수 있는 퀘스트를 가까운 순서로 경험치, 거리, 화살표와 함께 보여줍니다.

### Changed

- **진행 상황이 보이는 목표 이름표.** 목표 핀을 클릭하면 퀘스트마다 게임이 쓰는 그대로 목표와 개수를 보여줍니다.
- **더 많은 상급자.** 상급자 패널이 이전보다 일곱 명 많은 537명의 상급자를 알고 있으며(흑마법사 상급자 둘, 주술사 상급자 둘, 도적 상급자 한 명 포함), 일부 사제와 전사 상급자가 가르치는 내용도 더 많이 압니다.
- **더 간단해진 Strip 페이지.** 애드온의 Strip 옵션에는 일시 정지와 위치만 남았습니다. 예전 시험용 설정은 사라졌고, 그 설정으로 고른 값은 접속할 때 기본값으로 돌아갑니다.

### Fixed

- **Blackmaw Hold 입구.** 지도의 입구와 그곳으로 가는 길이 플레이어들이 실제로 들어가는 아즈샤라 북쪽으로 옮겨졌습니다.`,
    zhCN: `### New

- **指南面板新增七个指南插件。** 除了 Polestar，指南面板现在也会跟随你在 RestedXP、Dugi Guides、Joana's Guides、Guidelime（包括 TUGs、Sage 和它的其他包）、Azeroth Pilot Reloaded、WoW-Pro 和 Forever Pathfinder 中打开的指南：每一步都按插件自己的编号显示，标出你所在的步骤，以及每一步在地图上的位置。每个插件允许从外部使用的按钮在 Twinmap 中也能用（返回、跳过、下一步、完成、选择指南），也只有这些。装有多个插件时，跟随打开了指南的那一个。对于 Guidelime，需在游戏中输入一次 \`/lime debug true\` 才能看到完整指南；否则 Twinmap 只显示它的箭头指向哪里。
- **你的箭头指向哪里。** TomTom 箭头或游戏地图标记所指的地点会显示在地图上，并有一条从你的角色出发的线，即使没有指南也一样。
- **“当前”中的任务日志。** 任务区块按照游戏任务日志的标题（地区、职业、专业）对你的任务分组，你所在的地区排在最前。每个任务都显示在你当前等级下的经验值，即将减少时显示为紫色。下方的“此处可接任务”列出你所在地区可接的任务，由近到远，附带经验值、距离和箭头。

### Changed

- **目标标签显示你的进度。** 点击目标标记会在每个任务下按游戏的写法列出它的目标和计数。
- **更多训练师。** 训练师面板现在认识 537 位训练师，比以前多七位（其中有两位术士训练师、两位萨满祭司训练师和一位潜行者训练师），也更清楚一些牧师和战士训练师所教的内容。
- **更简洁的 Strip 页面。** 插件的 Strip 选项只保留暂停和位置。旧测试的设置已移除，用它们做的选择会在登录时恢复为默认值。

### Fixed

- **Blackmaw Hold 的入口。** 地图上的入口以及通往那里的路线，现在位于玩家实际进入的地方：艾萨拉北部。`,
  },
  go: {
    'Seven more guide addons in the Guide panel.': 'now',
    'The quest log in Now.': 'now',
  },
} satisfies News
