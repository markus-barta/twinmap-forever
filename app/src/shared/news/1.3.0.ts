// What's new of 1.3.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### Changed

- **Un Twinmap plus léger.** La carte suit votre personnage à pleine vitesse en 2D, et en 3D elle va environ six fois plus vite pendant que vous marchez. Une vue 3D laissée immobile laisse votre PC presque au repos. Quand le jeu est sur l’écran des personnages, réduit, en pause ou fermé, Twinmap ne fait presque rien.
- **Un addon plus léger.** L’addon écrit la fiche de votre personnage seulement quand elle change, et redessine la ligne du trajet, sa flèche et les drapeaux de la minicarte seulement quand ils bougent. Les messages de Twinmap se lisent un peu à la fois : ils ne retiennent jamais une image du jeu.
- **Dans un donjon sans pause.** Entrer dans un donjon ou un raid ne fige plus Twinmap pendant jusqu’à deux secondes, et revenir dans le dernier ne coûte rien. Twinmap rend aussi la mémoire qu’il gardait après avoir montré l’image d’un objet.

### Fixed

- **La flèche dans le Repaire de l’Aile noire et les Grottes du temps.** Twinmap y retrouve de nouveau votre position grâce à la minicarte.
- **Les marchands de l’autre continent.** Un marchand ou un maître trouvé par la recherche sur l’autre continent ouvre de nouveau son panneau.
- **Changer de langue.** Les notes de la recherche et les noms des quêtes passent tout de suite à la nouvelle langue, sans redémarrer Twinmap.
- **Shortest Path, avec le jeu lancé après.** Quand Twinmap est ouvert avant le jeu, les chemins à pied utilisent la grille de marche du Shortest Path que vous avez installé, et non celle fournie avec Twinmap.
- **Avis avec un long journal.** Un message envoyé avec un long journal est bien remis, au lieu d’échouer.
- **Un blocage rare du jeu.** L’addon ne peut plus bloquer le jeu quand celui-ci annonce une fenêtre large de quelques pixels seulement.`,
    deDE: `### Changed

- **Ein leichteres Twinmap.** Die Karte folgt Eurem Charakter in 2D mit voller Geschwindigkeit, und in 3D läuft sie beim Gehen etwa sechsmal schneller. Eine ruhende 3D-Ansicht lässt Euren PC fast untätig. Solange das Spiel in der Charakterauswahl, minimiert, pausiert oder geschlossen ist, tut Twinmap so gut wie nichts.
- **Ein leichteres Addon.** Das Addon schreibt das Blatt Eures Charakters nur, wenn es sich ändert, und zeichnet die Reiselinie, ihren Pfeil und die Fahnen auf der Minikarte nur neu, wenn sie sich bewegen. Nachrichten von Twinmap werden Stück für Stück gelesen, damit sie nie ein Bild des Spiels aufhalten.
- **In einen Dungeon ohne Pause.** Das Betreten eines Dungeons oder Schlachtzugs lässt Twinmap nicht mehr bis zu zwei Sekunden stocken, und die Rückkehr in den letzten kostet nichts. Twinmap gibt außerdem den Speicher frei, den es nach dem Anzeigen eines Gegenstandsbildes behielt.

### Fixed

- **Der Pfeil im Pechschwingenhort und in den Höhlen der Zeit.** Twinmap findet Euren Ort dort wieder über die Minikarte.
- **Händler auf dem anderen Kontinent.** Ein Händler oder Lehrer, den die Suche auf dem anderen Kontinent findet, öffnet wieder sein Panel.
- **Sprache wechseln.** Die Hinweise der Suche und die Namen der Quests wechseln sofort in die neue Sprache, ohne Twinmap neu zu starten.
- **Shortest Path, wenn das Spiel später startet.** Ist Twinmap vor dem Spiel offen, nutzen Fußwege das Laufgitter des installierten Shortest Path und nicht das, das Twinmap mitbringt.
- **Feedback mit langem Protokoll.** Eine Nachricht mit langem Protokoll kommt an, statt zu scheitern.
- **Ein seltenes Einfrieren des Spiels.** Das Addon kann das Spiel nicht mehr aufhängen, wenn das Spiel ein nur wenige Pixel breites Fenster meldet.`,
    esES: `### Changed

- **Un Twinmap más ligero.** El mapa sigue a tu personaje a toda velocidad en 2D, y en 3D va unas seis veces más rápido mientras caminas. Una vista 3D quieta deja tu PC casi en reposo. Mientras el juego está en la pantalla de personajes, minimizado, en pausa o cerrado, Twinmap apenas hace nada.
- **Un addon más ligero.** El addon escribe la ficha de tu personaje solo cuando cambia, y vuelve a dibujar la línea del trayecto, su flecha y las banderas del minimapa solo cuando se mueven. Los mensajes de Twinmap se leen poco a poco, así que nunca retienen una imagen del juego.
- **A una mazmorra sin pausa.** Entrar en una mazmorra o una banda ya no congela Twinmap hasta dos segundos, y volver a la última no cuesta nada. Twinmap también devuelve la memoria que guardaba tras mostrar la imagen de un objeto.

### Fixed

- **La flecha en la Guarida Alanegra y las Cavernas del Tiempo.** Twinmap vuelve a encontrar allí tu posición con el minimapa.
- **Vendedores en el otro continente.** Un vendedor o un instructor encontrado con la búsqueda en el otro continente vuelve a abrir su panel.
- **Cambiar de idioma.** Las notas de la búsqueda y los nombres de las misiones pasan al nuevo idioma al instante, sin reiniciar Twinmap.
- **Shortest Path, con el juego abierto después.** Cuando Twinmap se abre antes que el juego, los caminos a pie usan la cuadrícula del Shortest Path que tienes instalado, no la que trae Twinmap.
- **Comentarios con un registro largo.** Un mensaje enviado con un registro largo llega, en lugar de fallar.
- **Un bloqueo raro del juego.** El addon ya no puede colgar el juego cuando este indica una ventana de solo unos pocos píxeles de ancho.`,
    esMX: `### Changed

- **Un Twinmap más ligero.** El mapa sigue a tu personaje a toda velocidad en 2D, y en 3D va unas seis veces más rápido mientras caminas. Una vista 3D quieta deja tu PC casi en reposo. Mientras el juego está en la pantalla de personajes, minimizado, en pausa o cerrado, Twinmap casi no hace nada.
- **Un addon más ligero.** El addon escribe la ficha de tu personaje solo cuando cambia, y vuelve a dibujar la línea del trayecto, su flecha y las banderas del minimapa solo cuando se mueven. Los mensajes de Twinmap se leen poco a poco, así que nunca detienen un cuadro del juego.
- **A un calabozo sin pausa.** Entrar a un calabozo o una banda ya no congela Twinmap hasta dos segundos, y volver al último no cuesta nada. Twinmap también libera la memoria que guardaba después de mostrar la imagen de un objeto.

### Fixed

- **La flecha en la Guarida Alanegra y las Cavernas del Tiempo.** Twinmap vuelve a encontrar ahí tu posición con el minimapa.
- **Vendedores en el otro continente.** Un vendedor o un instructor que encuentra la búsqueda en el otro continente vuelve a abrir su panel.
- **Cambiar de idioma.** Las notas de la búsqueda y los nombres de las misiones cambian al nuevo idioma al instante, sin reiniciar Twinmap.
- **Shortest Path, con el juego abierto después.** Cuando Twinmap se abre antes que el juego, los caminos a pie usan la cuadrícula del Shortest Path que tienes instalado, no la que incluye Twinmap.
- **Comentarios con un registro largo.** Un mensaje enviado con un registro largo sí llega, en lugar de fallar.
- **Un bloqueo raro del juego.** El addon ya no puede trabar el juego cuando este indica una ventana de solo unos pocos píxeles de ancho.`,
    ruRU: `### Changed

- **Twinmap легче.** В 2D карта следует за персонажем на полной скорости, а в 3D во время ходьбы работает примерно в шесть раз быстрее. Неподвижный вид 3D почти не нагружает компьютер. Пока игра на экране выбора персонажа, свёрнута, на паузе или закрыта, Twinmap почти ничего не делает.
- **Аддон легче.** Аддон записывает лист персонажа, только когда он меняется, и перерисовывает линию маршрута, её стрелку и флажки на миникарте, только когда они сдвигаются. Сообщения от Twinmap читаются понемногу и никогда не задерживают кадр игры.
- **В подземелье без паузы.** Вход в подземелье или рейд больше не замораживает Twinmap на время до двух секунд, а возврат в последнее ничего не стоит. Кроме того, Twinmap освобождает память, которую держал после показа изображения предмета.

### Fixed

- **Стрелка в Логове Крыла Тьмы и Пещерах Времени.** Twinmap снова находит там ваше место по миникарте.
- **Торговцы на другом континенте.** Торговец или наставник, найденный поиском на другом континенте, снова открывает свою панель.
- **Смена языка.** Заметки поиска и названия заданий сразу переходят на новый язык, без перезапуска Twinmap.
- **Shortest Path, если игра запущена позже.** Когда Twinmap открыт раньше игры, пешие пути используют сетку установленного у вас Shortest Path, а не ту, что поставляется с Twinmap.
- **Отзыв с длинным журналом.** Сообщение с длинным журналом доходит, а не теряется.
- **Редкое зависание игры.** Аддон больше не может подвесить игру, когда та сообщает об окне шириной всего в несколько пикселей.`,
    koKR: `### Changed

- **더 가벼워진 Twinmap.** 2D에서는 지도가 최고 속도로 캐릭터를 따라가고, 3D에서는 걷는 동안 약 6배 빠르게 움직입니다. 가만히 둔 3D 화면은 PC를 거의 쉬게 둡니다. 게임이 캐릭터 선택 화면에 있거나, 최소화되었거나, 일시정지되었거나, 닫혀 있는 동안 Twinmap은 거의 아무것도 하지 않습니다.
- **더 가벼워진 애드온.** 애드온은 캐릭터 정보가 바뀔 때만 기록하고, 여정 선과 그 화살표, 미니맵의 깃발은 움직일 때만 다시 그립니다. Twinmap에서 오는 메시지는 조금씩 읽어서 게임의 한 프레임도 붙잡지 않습니다.
- **멈춤 없이 던전으로.** 던전이나 공격대에 들어갈 때 Twinmap이 최대 2초 동안 멈추던 일이 없어졌고, 마지막 던전에 다시 들어가는 데는 비용이 들지 않습니다. 또한 아이템 그림을 보여준 뒤 붙잡고 있던 메모리를 돌려줍니다.

### Fixed

- **검은날개 둥지와 시간의 동굴의 화살표.** Twinmap이 그곳에서 다시 미니맵으로 위치를 찾습니다.
- **다른 대륙의 상인.** 검색으로 찾은 다른 대륙의 상인이나 훈련사가 다시 자신의 패널을 엽니다.
- **언어 변경.** 검색의 설명과 퀘스트 이름이 Twinmap을 다시 시작하지 않아도 바로 새 언어로 바뀝니다.
- **게임을 나중에 켠 경우의 Shortest Path.** 게임보다 Twinmap을 먼저 열어도, 도보 길은 Twinmap에 포함된 것이 아니라 설치된 Shortest Path의 이동 격자를 사용합니다.
- **긴 로그가 담긴 의견 보내기.** 긴 로그와 함께 보낸 메시지가 실패하지 않고 전달됩니다.
- **드물게 일어나던 게임 멈춤.** 게임이 너비가 몇 픽셀밖에 안 되는 창을 알려줄 때 애드온이 더 이상 게임을 멈추게 하지 않습니다.`,
    zhCN: `### Changed

- **更轻快的 Twinmap。** 在 2D 中地图以全速跟随你的角色，在 3D 中行走时快了约六倍。静止的 3D 视图几乎不占用你的电脑。当游戏处于角色选择界面、最小化、暂停或关闭时，Twinmap 几乎什么都不做。
- **更轻快的插件。** 插件只在角色信息变化时才写入，旅程线、它的箭头和小地图上的旗帜只在移动时才重画。来自 Twinmap 的消息每次只读一点，绝不会拖住游戏的一帧。
- **进入地下城不再停顿。** 进入地下城或团队副本时，Twinmap 不再卡住最多两秒，再次进入上一个地下城也不再耗费时间。Twinmap 还会归还显示物品图片后一直占用的内存。

### Fixed

- **黑翼之巢和时光之穴里的箭头。** Twinmap 又能在那里通过小地图找到你的位置。
- **另一个大陆上的商人。** 通过搜索在另一个大陆找到的商人或训练师又能打开自己的面板。
- **切换语言。** 搜索的说明和任务名称会立即换成新语言，无需重启 Twinmap。
- **稍后启动游戏时的 Shortest Path。** 当 Twinmap 比游戏先打开时，步行路线会使用你安装的 Shortest Path 的行走网格，而不是 Twinmap 自带的那份。
- **带长日志的反馈。** 附带长日志发送的消息能够送达，不再失败。
- **游戏偶发的卡死。** 当游戏报告一个只有几像素宽的窗口时，插件不会再让游戏卡死。`,
  },
  go: {
    'Changing language.': 'settings',
  },
} satisfies News
