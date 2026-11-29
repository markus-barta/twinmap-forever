// What's new of 1.2.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Votre guide dans Twinmap.** Avec Polestar dans le jeu, le panneau Guide, sous Maintenant dans l’onglet Carte, montre le guide que vous suivez comme Polestar le montre : les étapes faites, celle où vous êtes avec ses lignes et ses compteurs, et les étapes à venir. L’étape où vous êtes et les suivantes sont numérotées sur la carte, avec la ligne qui y mène. Retour, Passer, Suivant, un clic sur une étape et le choix du guide vont à Polestar dans le jeu. Le panneau n’est là que si un addon de guide est installé.

### Changed

- **Une icône pour l’addon.** Twinmap Forever a sa propre icône dans la liste des AddOns du jeu, au lieu du point d’interrogation rouge.

### Fixed

- **Une carte de nouveau fluide.** Depuis la 1.1.0, la carte refaisait tous ses repères à chaque mise à jour venue du jeu : elle avançait à 10 ou 13 images par seconde pendant que vous marchiez, et prenait du retard sur le jeu. Elle prend maintenant chaque mise à jour et suit votre personnage sans à-coups, en 2D comme en 3D.
- **« Connexion perdue » quand elle ne l’était pas.** Sur un ordinateur où la fenêtre de Twinmap dessine plus lentement, les mises à jour du jeu faisaient la queue, la carte prenait du retard et la connexion paraissait perdue alors qu’elle allait bien. Twinmap les prend maintenant au rythme où il les dessine.`,
    deDE: `### New

- **Euer Guide in Twinmap.** Mit Polestar im Spiel zeigt das Panel Guide, unter Jetzt im Tab Karte, den Guide, dem Ihr folgt, so wie Polestar ihn zeigt: die erledigten Schritte, den aktuellen mit seinen Zeilen und Zählern und die kommenden Schritte. Der aktuelle Schritt und die nächsten sind auf der Karte nummeriert, mit der Linie dorthin. Zurück, Auslassen, Weiter, ein Klick auf einen Schritt und die Wahl des Guides gehen an Polestar im Spiel. Das Panel ist nur da, wenn ein Guide-Addon installiert ist.

### Changed

- **Ein eigenes Symbol für das Addon.** Twinmap Forever hat in der AddOn-Liste des Spiels ein eigenes Symbol statt des roten Fragezeichens.

### Fixed

- **Wieder eine flüssige Karte.** Seit 1.1.0 baute die Karte bei jedem Update aus dem Spiel alle ihre Markierungen neu: Sie lief mit 10 bis 13 Bildern pro Sekunde, während Ihr gelaufen seid, und hing dem Spiel hinterher. Jetzt nimmt sie jedes Update und folgt Eurem Charakter flüssig, in 2D und in 3D.
- **"Getrennt", obwohl es nicht so war.** Auf einem Computer, auf dem Twinmaps Fenster langsamer zeichnet, standen die Updates des Spiels Schlange, die Karte hing hinterher und die Verbindung wirkte getrennt, obwohl sie in Ordnung war. Twinmap nimmt sie jetzt in dem Tempo, in dem es sie zeichnet.`,
    esES: `### New

- **Tu guía en Twinmap.** Con Polestar en el juego, el panel Guía, bajo Ahora en la pestaña Mapa, muestra la guía que sigues tal como la muestra Polestar: los pasos hechos, el paso en el que estás con sus líneas y recuentos, y los pasos que vienen. El paso en el que estás y los siguientes van numerados en el mapa, con la línea hasta ellos. Volver, Saltar, Siguiente, un clic en un paso y la elección de la guía van a Polestar en el juego. El panel solo aparece cuando hay un addon de guías instalado.

### Changed

- **Un icono propio para el addon.** Twinmap Forever tiene su propio icono en la lista de AddOns del juego, en lugar del signo de interrogación rojo.

### Fixed

- **Un mapa fluido otra vez.** Desde la 1.1.0, el mapa rehacía todos sus marcadores con cada actualización del juego: iba a 10 o 13 imágenes por segundo mientras caminabas y se quedaba atrás respecto al juego. Ahora recibe cada actualización y sigue a tu personaje con fluidez, en 2D y en 3D.
- **"Conexión perdida" cuando no lo estaba.** En un ordenador donde la ventana de Twinmap dibuja más despacio, las actualizaciones del juego hacían cola, el mapa se quedaba atrás y la conexión parecía perdida aunque iba bien. Ahora Twinmap las recibe al ritmo al que las dibuja.`,
    esMX: `### New

- **Tu guía en Twinmap.** Con Polestar en el juego, el panel Guía, debajo de Ahora en la pestaña Mapa, muestra la guía que sigues tal como la muestra Polestar: los pasos hechos, el paso en el que estás con sus líneas y conteos, y los pasos que siguen. El paso en el que estás y los siguientes aparecen numerados en el mapa, con la línea hasta ellos. Volver, Omitir, Siguiente, un clic en un paso y la elección de la guía van a Polestar en el juego. El panel solo aparece cuando hay un addon de guías instalado.

### Changed

- **Un ícono propio para el addon.** Twinmap Forever tiene su propio ícono en la lista de AddOns del juego, en lugar del signo de interrogación rojo.

### Fixed

- **Un mapa fluido otra vez.** Desde la 1.1.0, el mapa volvía a hacer todos sus marcadores con cada actualización del juego: iba a 10 o 13 imágenes por segundo mientras caminabas y se quedaba atrás del juego. Ahora recibe cada actualización y sigue a tu personaje con fluidez, en 2D y en 3D.
- **"Conexión perdida" cuando no lo estaba.** En una computadora donde la ventana de Twinmap dibuja más lento, las actualizaciones del juego se formaban en fila, el mapa se quedaba atrás y la conexión parecía perdida aunque estaba bien. Ahora Twinmap las recibe al ritmo en que las dibuja.`,
    ruRU: `### New

- **Ваш гайд в Twinmap.** Если в игре есть Polestar, панель «Гайд» под «Сейчас» во вкладке «Карта» показывает гайд, по которому вы идёте, так, как его показывает Polestar: выполненные шаги, текущий шаг с его строками и счётчиками и шаги впереди. Текущий и следующие шаги пронумерованы на карте, с линией к ним. «Назад», «Пропустить», «Далее», щелчок по шагу и выбор гайда передаются в Polestar в игре. Панель появляется, только если установлен аддон с гайдами.

### Changed

- **Своя иконка у аддона.** У Twinmap Forever своя иконка в списке модификаций игры вместо красного вопросительного знака.

### Fixed

- **Карта снова плавная.** С версии 1.1.0 карта заново создавала все свои метки при каждом обновлении из игры: пока вы шли, она шла со скоростью от 10 до 13 кадров в секунду и отставала от игры. Теперь она принимает каждое обновление и плавно следует за персонажем, в 2D и в 3D.
- **«Связь потеряна», когда она не терялась.** На компьютере, где окно Twinmap рисует медленнее, обновления из игры выстраивались в очередь, карта отставала, и связь казалась потерянной, хотя всё было в порядке. Теперь Twinmap принимает их в том темпе, в каком успевает рисовать.`,
    koKR: `### New

- **Twinmap 안의 가이드.** 게임에 Polestar가 있으면, 지도 탭의 현재 아래에 있는 가이드 패널이 따라가는 가이드를 Polestar가 보여주는 그대로 보여줍니다. 완료한 단계, 지금 단계와 그 줄과 개수, 그리고 앞으로의 단계입니다. 지금 단계와 다음 단계들은 지도에 번호가 매겨지고, 그곳까지 선이 이어집니다. 뒤로, 건너뛰기, 다음, 단계 클릭과 가이드 선택은 게임의 Polestar로 전달됩니다. 패널은 가이드 애드온이 설치되어 있을 때만 나타납니다.

### Changed

- **애드온 전용 아이콘.** Twinmap Forever가 게임의 애드온 목록에서 빨간 물음표 대신 자체 아이콘을 갖습니다.

### Fixed

- **다시 부드러운 지도.** 1.1.0부터 지도는 게임에서 업데이트가 올 때마다 모든 표시를 다시 만들었습니다. 걷는 동안 초당 10~13프레임으로 움직였고 게임보다 뒤처졌습니다. 이제 모든 업데이트를 받아 2D와 3D 모두에서 캐릭터를 부드럽게 따라갑니다.
- **연결이 괜찮은데 "연결 끊김".** Twinmap 창이 느리게 그려지는 컴퓨터에서는 게임의 업데이트가 줄을 서서 기다렸고, 지도가 뒤처지며 연결이 멀쩡한데도 끊긴 것으로 보였습니다. 이제 Twinmap은 그릴 수 있는 속도에 맞춰 업데이트를 받습니다.`,
    zhCN: `### New

- **Twinmap 里的指南。** 游戏中装有 Polestar 时，地图标签页中“当前”下方的指南面板会像 Polestar 那样显示你正在跟随的指南：已完成的步骤、当前步骤及其各行和计数，以及之后的步骤。当前步骤和接下来的步骤在地图上标有编号，并有通往它们的线。返回、跳过、下一步、点击某个步骤以及选择指南，都会发送给游戏中的 Polestar。只有安装了指南插件时才会出现这个面板。

### Changed

- **插件有了自己的图标。** 在游戏的插件列表中，Twinmap Forever 有了自己的图标，不再是红色问号。

### Fixed

- **地图重新流畅。** 自 1.1.0 起，游戏每次更新时地图都会重新生成所有标记：你行走时它只有每秒 10 到 13 帧，并且落后于游戏。现在它会接收每次更新，在 2D 和 3D 中都能流畅地跟随你的角色。
- **连接正常却显示“连接中断”。** 在 Twinmap 窗口绘制较慢的电脑上，游戏的更新会排队等待，地图落后，连接明明正常却显得中断。现在 Twinmap 按自己的绘制速度接收更新。`,
  },
  go: {
    'Your guide in Twinmap.': 'now',
  },
} satisfies News
