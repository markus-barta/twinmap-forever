// What's new of 1.13.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Les prix de l’Hôtel des ventes sur les serveurs chinois.** Blizzard ne les publie pas, ce sont donc les joueurs qui les relèvent. Si vous acceptez Partager les prix de l’Hôtel des ventes, l’addon scanne l’Hôtel des ventes quand vous l’ouvrez, pendant environ une minute et au plus toutes les 15 minutes, et Twinmap envoie les numéros des objets, les prix les plus bas, les quantités, l’heure et l’Hôtel des ventes, pour que tout le monde les voie. Jamais un nom. C’est désactivé tant que vous ne dites pas oui, et vous voyez les prix dans tous les cas. Personne ne l’a encore essayé sur un vrai serveur chinois : si les prix ne s’affichent pas, dites-le-nous avec Avis.
- **La carte revient à votre personnage.** Avec Suivre activé, quand vous déplacez la carte puis n’y touchez plus, elle revient à votre personnage après 10 secondes. Un trait sur le bouton Suivre montre l’attente. Dans Options > Apparence, Retour à votre personnage la règle sur 30 secondes, 1 minute ou jamais.
- **Retirez les étapes et les repères temporaires sur la carte.** Cliquez sur une étape de votre itinéraire pour ouvrir son étiquette, puis sur Retirer l’étape. Un repère temporaire, posé en jeu avec Alt et un clic, se supprime aussi depuis son étiquette.

### Changed

- **Les maîtres des métiers de récolte.** Le panneau des maîtres était vide pour 100 maîtres d’Herboristerie, de Minage, de Dépeçage et de Pêche. Il montre désormais les rangs et les recettes qu’ils enseignent, la compétence qu’il faut et le prix.
- **Les profondeurs des Saisons.** La carte montre aussi leur entrée du Mont Hyjal, en plus de celle du Berceau-de-l’Hiver. Leurs neuf boss ont tous leur crâne : The Fallen Warden est désormais dans la salle où les joueurs le combattent, et Umbrinoth est pour l’instant à un endroit approximatif.
- **Votre itinéraire suit les routes.** Le trait blanc entre les étapes d’un itinéraire allait tout droit, à travers les murs. Il suit désormais le chemin à pied, partout où il y en a un.
- **Pêche.** Les joueurs qui partagent leurs données ont trouvé 57 endroits de plus où peuvent flotter des épaves et des débris, dont 29 dans la Vallée de Strangleronce, et d’autres prises. Ce que la carte appelait Battered Chest est désormais ce qu’il a toujours été : un banc de lutjans de nagefeu.
- **Votre flèche dans les donjons.** La minicarte de certains joueurs marque chaque créature alentour, et dans une salle pleine la flèche se perdait pendant des minutes. Twinmap ignore désormais ces marques et trouve plus souvent votre position.
- **Les quêtes et les PNJ là où les joueurs les trouvent.** Saera Wirraway, à Hurlevent, est désormais là où les joueurs trouvent ce PNJ, à 792 mètres de l’ancien endroit. Twinmap connaît désormais les deux endroits de Karana et de Thylaen, et marque l’Arène des Gurubashi pour une quête que QuestieDB n’a pas.
- **Ce qu’envoie Aidez à améliorer Twinmap.** Quand c’est activé, chaque prise de pêche dit aussi dans quelle direction regarde votre personnage et quel banc est sous votre souris, et les rapports des erreurs de Twinmap disent si vous utilisez Windows, macOS ou Linux.

### Fixed

- **Les chemins sous Hurlevent et Orgrimmar.** Certains chemins à pied finissaient sur le terrain sous la ville, et étaient tracés à travers les murs et les bâtiments. Ils restent désormais dans ses rues.
- **Le panneau des maîtres.** Certains sorts s’affichaient avec un numéro au lieu d’un nom, d’autres étaient donnés comme prêts à apprendre quel que soit votre niveau, et les maîtres d’armes semblaient n’enseigner qu’à une seule classe. Les trois sont corrigés.`,
    deDE: `### New

- **Auktionspreise für die chinesischen Server.** Blizzard veröffentlicht sie nicht, darum sammeln Spieler sie. Wenn Ihr „Auktionspreise teilen“ zustimmt, scannt das Addon das Auktionshaus, wenn Ihr es öffnet, etwa eine Minute lang und höchstens alle 15 Minuten, und Twinmap sendet Nummern der Gegenstände, Tiefstpreise, Mengen, die Zeit und das Auktionshaus, damit alle sie sehen. Nie einen Namen. Es ist aus, solange Ihr nicht zustimmt, und die Preise seht Ihr in jedem Fall. Noch hat es niemand auf einem echten chinesischen Server ausprobiert: Wenn die Preise nicht erscheinen, sagt es uns über „Feedback“.
- **Die Karte kehrt zu Eurem Charakter zurück.** Ist „Folgen“ an und Ihr verschiebt die Karte und lasst sie dann in Ruhe, kehrt sie nach 10 Sekunden zu Eurem Charakter zurück. Eine Linie auf dem Knopf „Folgen“ zeigt die Wartezeit. Unter Optionen > Darstellung stellt „Zurück zu Eurem Charakter“ sie auf 30 Sekunden, 1 Minute oder nie.
- **Wegpunkte und temporäre Markierungen auf der Karte entfernen.** Klickt auf einen Wegpunkt Eurer Route, um sein Schild zu öffnen, dann auf „Wegpunkt entfernen“. Auch eine temporäre Markierung, im Spiel mit Alt und einem Klick gesetzt, lässt sich über ihr Schild entfernen.

### Changed

- **Lehrer der Sammelberufe.** Das Lehrer-Panel war bei 100 Lehrern für Kräuterkunde, Bergbau, Kürschnerei und Angeln leer. Jetzt zeigt es die Ränge und Rezepte, die sie lehren, die nötige Fertigkeit und die Kosten.
- **Die Tiefengrabhügel.** Die Karte zeigt jetzt auch ihren Eingang in Hyjal, zusätzlich zu dem in Winterspring. Alle neun Bosse haben jetzt ihren Schädel: The Fallen Warden steht nun in der Halle, in der Spieler ihn bekämpfen, und Umbrinoth vorerst an einem ungefähren Ort.
- **Eure Route folgt den Wegen.** Die weiße Linie zwischen den Wegpunkten einer Route lief geradeaus, durch Wände. Jetzt folgt sie dem Fußweg, wo immer es einen gibt.
- **Angeln.** Spieler, die Daten teilen, haben 57 weitere Orte gefunden, an denen Wrackteile und Trümmer treiben können, 29 davon im Schlingendorntal, dazu weitere Fänge. Was die Karte Battered Chest nannte, ist jetzt das, was es immer war: ein Schwarm Feuerflossenschnapper.
- **Euer Pfeil in Dungeons.** Bei manchen Spielern markiert die Minikarte jede Kreatur in der Nähe, und in einem vollen Raum war der Pfeil minutenlang verschwunden. Twinmap lässt diese Markierungen jetzt außer Acht und findet Euren Standort öfter.
- **Quests und NSCs, wo Spieler sie finden.** Saera Wirraway in Sturmwind steht jetzt dort, wo Spieler diesen NSC finden, 792 Meter vom alten Ort entfernt. Twinmap kennt jetzt beide Orte von Karana und Thylaen und markiert die Arena der Gurubashi für eine Quest, die QuestieDB nicht hat.
- **Was „Helft, Twinmap zu verbessern“ sendet.** Ist es an, sagt jeder Fang beim Angeln auch, in welche Richtung Euer Charakter blickt und welcher Schwarm unter Eurer Maus ist, und Berichte über Fehler von Twinmap sagen, ob Ihr Windows, macOS oder Linux benutzt.

### Fixed

- **Wege unter Sturmwind und Orgrimmar.** Manche Fußwege endeten auf dem Boden unter der Stadt und wurden durch Wände und Gebäude gezeichnet. Jetzt bleiben sie auf ihren Straßen.
- **Das Lehrer-Panel.** Manche Zauber erschienen als Nummer statt mit Namen, manche galten auf jeder Stufe als sofort lernbar, und Waffenmeister schienen nur eine Klasse zu unterrichten. Alle drei Fehler sind behoben.`,
    esES: `### New

- **Precios de subastas de los servidores chinos.** Blizzard no los publica, así que los recogen los jugadores. Si aceptas Compartir precios de subastas, el addon escanea la casa de subastas cuando la abres, durante un minuto más o menos y como mucho cada 15 minutos, y Twinmap envía números de objeto, precios mínimos, cantidades, la hora y la casa de subastas, para que todos los vean. Nunca un nombre. Está desactivado mientras no digas que sí, y ves los precios en cualquier caso. Nadie lo ha probado todavía en un servidor chino de verdad: si los precios no aparecen, dínoslo con Comentarios.
- **El mapa vuelve a tu personaje.** Con Seguir activado, cuando mueves el mapa y luego lo dejas quieto, vuelve a tu personaje tras 10 segundos. Una línea en el botón Seguir muestra la espera. En Opciones > Apariencia, Volver a tu personaje la cambia a 30 segundos, 1 minuto o nunca.
- **Quita paradas y marcadores temporales en el mapa.** Haz clic en una parada de tu ruta para abrir su etiqueta y luego en Quitar parada. Un marcador temporal, puesto en el juego con Alt y un clic, también se puede quitar desde su etiqueta.

### Changed

- **Instructores de las profesiones de recolección.** El panel de instructores estaba vacío para 100 instructores de Botánica, Minería, Desollar y Pesca. Ahora muestra los rangos y las recetas que enseñan, la habilidad que piden y lo que cuestan.
- **Cavernas del Túmulo.** El mapa muestra también su entrada del Monte Hyjal, además de la de Cuna del Invierno. Sus nueve jefes tienen ya su calavera: The Fallen Warden está ahora en la sala donde lo combaten los jugadores, y Umbrinoth está por ahora en un lugar aproximado.
- **Tu ruta sigue los caminos.** La línea blanca entre las paradas de una ruta iba recta, a través de los muros. Ahora sigue el camino a pie, siempre que lo haya.
- **Pesca.** Los jugadores que comparten datos han encontrado 57 lugares más donde pueden flotar restos de naufragios y escombros, 29 de ellos en Vega de Tuercespina, y más capturas. Lo que el mapa llamaba Battered Chest es ahora lo que siempre fue: un banco de pargos de fuego.
- **Tu flecha en las mazmorras.** El minimapa de algunos jugadores marca todas las criaturas cercanas, y en una sala llena la flecha se perdía durante minutos. Twinmap ignora ahora esas marcas y encuentra tu posición más a menudo.
- **Misiones y PNJ donde los encuentran los jugadores.** Saera Wirraway, en Ciudad de Ventormenta, está ahora donde los jugadores encuentran a este PNJ, a 792 metros de donde estaba. Twinmap conoce ahora los dos lugares de Karana y de Thylaen, y marca la Arena Gurubashi para una misión que QuestieDB no tiene.
- **Lo que envía Ayuda a mejorar Twinmap.** Cuando está activado, cada captura de pesca dice también hacia dónde mira tu personaje y qué banco está bajo tu ratón, y los informes de errores de Twinmap dicen si usas Windows, macOS o Linux.

### Fixed

- **Caminos por debajo de Ventormenta y Orgrimmar.** Algunos caminos a pie acababan en el terreno que hay bajo la ciudad y se dibujaban a través de muros y edificios. Ahora se quedan en sus calles.
- **El panel de instructores.** Algunos hechizos aparecían con un número en lugar de un nombre, otros se daban por listos para aprender fuera cual fuera tu nivel, y los maestros armeros parecían enseñar a una sola clase. Los tres errores están corregidos.`,
    esMX: `### New

- **Precios de subastas de los servidores chinos.** Blizzard no los publica, así que los jugadores los recopilan. Si aceptas Compartir precios de subastas, el addon escanea la casa de subastas cuando la abres, durante más o menos un minuto y máximo cada 15 minutos, y Twinmap envía números de objeto, precios mínimos, cantidades, la hora y la casa de subastas, para que todos los vean. Nunca un nombre. Está desactivado mientras no digas que sí, y ves los precios en cualquier caso. Todavía nadie lo probó en un servidor chino real: si los precios no aparecen, avísanos con Comentarios.
- **El mapa regresa a tu personaje.** Con Seguir activado, cuando mueves el mapa y luego lo dejas quieto, regresa a tu personaje después de 10 segundos. Una línea en el botón Seguir muestra la espera. En Opciones > Apariencia, Volver a tu personaje la cambia a 30 segundos, 1 minuto o nunca.
- **Quita paradas y marcadores temporales en el mapa.** Haz clic en una parada de tu ruta para abrir su etiqueta y luego en Quitar parada. Un marcador temporal, puesto en el juego con Alt y un clic, también se puede quitar desde su etiqueta.

### Changed

- **Instructores de las profesiones de recolección.** El panel de instructores estaba vacío para 100 instructores de Herboristería, Minería, Desuello y Pesca. Ahora muestra los rangos y las recetas que enseñan, la habilidad que piden y cuánto cuestan.
- **Las Cavernas del Túmulo.** El mapa ahora también muestra su entrada del Monte Hyjal, además de la de Cuna del Invierno. Sus nueve jefes ya tienen su calavera: The Fallen Warden ahora está en la sala donde lo combaten los jugadores, y Umbrinoth está por ahora en un lugar aproximado.
- **Tu ruta sigue los caminos.** La línea blanca entre las paradas de una ruta iba derecha, a través de los muros. Ahora sigue el camino a pie, siempre que haya uno.
- **Pesca.** Los jugadores que comparten datos encontraron 57 lugares más donde pueden flotar restos de naufragios y escombros, 29 de ellos en Vega de Tuercespina, y más capturas. Lo que el mapa llamaba Battered Chest ahora es lo que siempre fue: un banco de pargos de fuego.
- **Tu flecha en los calabozos.** El minimapa de algunos jugadores marca todas las criaturas cercanas, y en una sala llena la flecha se perdía por varios minutos. Twinmap ahora ignora esas marcas y encuentra tu posición más seguido.
- **Misiones y PNJ donde los encuentran los jugadores.** Saera Wirraway, en Ciudad de Ventormenta, ahora está donde los jugadores encuentran a este PNJ, a 792 metros de donde estaba. Twinmap ahora conoce los dos lugares de Karana y de Thylaen, y marca la Arena Gurubashi para una misión que QuestieDB no tiene.
- **Lo que envía Ayuda a mejorar Twinmap.** Cuando está activado, cada captura de pesca también dice hacia dónde mira tu personaje y qué banco está debajo de tu mouse, y los informes de errores de Twinmap dicen si usas Windows, macOS o Linux.

### Fixed

- **Caminos por debajo de Ventormenta y Orgrimmar.** Algunos caminos a pie terminaban en el terreno que hay debajo de la ciudad y se dibujaban a través de muros y edificios. Ahora se quedan en sus calles.
- **El panel de instructores.** Algunos hechizos aparecían con un número en lugar de un nombre, otros se mostraban listos para aprender sin importar tu nivel, y los maestros de armas parecían enseñar a una sola clase. Los tres errores están corregidos.`,
    ruRU: `### New

- **Цены аукциона на китайских серверах.** Blizzard их не публикует, поэтому их собирают игроки. Если вы согласитесь на «Делиться ценами аукциона», аддон сканирует аукционный дом, когда вы его открываете, около минуты и не чаще раза в 15 минут, а Twinmap отправляет номера предметов, минимальные цены, количество, время и аукционный дом, чтобы их видели все. Имена не отправляются никогда. Это выключено, пока вы не согласитесь, а цены вы видите в любом случае. На настоящем китайском сервере это еще никто не проверял: если цены не появятся, напишите нам через «Отзыв».
- **Карта возвращается к вашему персонажу.** Если «Следовать» включено, а вы сдвинули карту и больше ее не трогаете, через 10 секунд она возвращается к персонажу. Линия на кнопке «Следовать» показывает ожидание. В «Параметрах», в разделе «Внешний вид», «Возврат к персонажу» меняет его на 30 секунд, 1 минуту или никогда.
- **Удаляйте остановки и временные метки на карте.** Щелкните остановку маршрута, чтобы открыть ее подпись, затем «Из маршрута». Временную метку, поставленную в игре щелчком с Alt, тоже можно удалить из ее подписи.

### Changed

- **Учителя добывающих профессий.** Панель была пустой у 100 учителей травничества, горного дела, снятия шкур и рыбной ловли. Теперь она показывает, каким рангам и рецептам они учат, какой нужен навык и сколько это стоит.
- **Обитель.** Карта показывает и ее вход со стороны горы Хиджал, а не только со стороны Зимних Ключей. Теперь у всех девяти ее боссов есть череп: The Fallen Warden стоит в зале, где с ним сражаются игроки, а Umbrinoth пока в примерном месте.
- **Маршрут идет по дорогам.** Белая линия между остановками маршрута шла напрямик, сквозь стены. Теперь она следует пешему пути везде, где он есть.
- **Рыбная ловля.** Игроки, которые делятся данными, нашли еще 57 мест, где могут плавать обломки кораблекрушений и мусор, 29 из них в Тернистой долине, и новый улов. То, что карта называла Battered Chest, теперь названо тем, чем оно всегда и было: косяком огнеперого снеппера.
- **Ваша стрелка в подземельях.** У некоторых игроков миникарта отмечает каждое существо вокруг, и в полном зале стрелка пропадала на несколько минут. Теперь Twinmap не учитывает эти отметки и чаще находит ваше место.
- **Задания и NPC там, где их находят игроки.** Saera Wirraway в Штормграде теперь там, где этого NPC находят игроки, в 792 м от прежнего места. Twinmap теперь знает оба места Karana и Thylaen и отмечает Арену Гурубаши для задания, которого нет в QuestieDB.
- **Что отправляет «Помогите улучшить Twinmap».** Если оно включено, с каждым уловом отправляется и то, куда смотрит ваш персонаж и какой косяк под курсором, а отчеты об ошибках Twinmap говорят, что у вас: Windows, macOS или Linux.

### Fixed

- **Пути под Штормградом и Оргриммаром.** Некоторые пешие пути заканчивались на земле под городом и рисовались сквозь стены и здания. Теперь они остаются на его улицах.
- **Панель учителей.** Некоторые заклинания показывались номером вместо названия, некоторые считались доступными для изучения на любом уровне, а эксперты по оружию будто бы учили только один класс. Все три ошибки исправлены.`,
    koKR: `### New

- **중국 서버의 경매 가격.** Blizzard가 공개하지 않기 때문에 플레이어들이 가격을 모읍니다. 경매 가격 공유에 동의하면 경매장을 열 때 애드온이 약 1분 동안, 최대 15분에 한 번 경매장을 스캔하고, Twinmap이 아이템 번호, 최저가, 개수, 시각, 경매장을 보내 모두가 볼 수 있게 합니다. 이름은 절대 보내지 않습니다. 동의하지 않으면 꺼져 있으며, 공유하지 않아도 가격은 볼 수 있습니다. 실제 중국 서버에서는 아직 아무도 시험해 보지 못했습니다. 가격이 나타나지 않으면 의견 보내기로 알려 주십시오.
- **캐릭터로 돌아가는 지도.** 따라가기가 켜져 있을 때 지도를 옮긴 뒤 그대로 두면 10초 후 캐릭터로 돌아갑니다. 따라가기 버튼의 선이 남은 시간을 보여 줍니다. 설정 > 모양의 캐릭터로 돌아가기에서 30초, 1분 또는 안 함으로 바꿀 수 있습니다.
- **지도에서 경유지와 임시 핀 삭제.** 경로의 경유지를 클릭해 이름표를 열고 경로에서 삭제를 누르십시오. 게임에서 Alt와 클릭으로 찍은 임시 핀도 이름표에서 삭제할 수 있습니다.

### Changed

- **채집 전문 기술 상급자.** 약초채집, 채광, 무두질, 낚시 상급자 100명의 상급자 패널이 비어 있었습니다. 이제 가르치는 등급과 제조법, 필요한 숙련도, 비용을 보여 줍니다.
- **지하굴.** 여명의 설원 입구에 더해 하이잘 산 입구도 지도에 표시됩니다. 이제 우두머리 9명 모두의 해골이 있습니다. The Fallen Warden은 플레이어들이 싸우는 방으로 옮겨졌고, Umbrinoth는 아직 대략적인 위치에 있습니다.
- **길을 따라가는 경로.** 경로의 경유지를 잇는 흰 선이 벽을 뚫고 일직선으로 그려졌습니다. 이제 걸어갈 수 있는 길이 있으면 그 길을 따라갑니다.
- **낚시.** 데이터를 공유하는 플레이어들이 난파선 잔해와 파편이 떠 있을 수 있는 곳을 57곳 더 찾았고, 그중 29곳이 가시덤불 골짜기에 있습니다. 낚시 기록도 늘었습니다. 지도에서 Battered Chest라고 부르던 것은 이제 원래 이름대로 불지느러미퉁돔 떼로 표시됩니다.
- **던전에서의 화살표.** 일부 플레이어의 미니맵에는 주변의 모든 생물이 표시되어, 생물이 많은 방에서는 화살표가 몇 분 동안 사라졌습니다. 이제 Twinmap이 그 표시를 무시하고 위치를 더 자주 찾습니다.
- **플레이어들이 찾는 곳에 있는 퀘스트와 NPC.** 스톰윈드의 Saera Wirraway는 이제 플레이어들이 찾는 곳에 표시됩니다. 이전 위치에서 792미터 떨어진 곳입니다. Twinmap은 이제 Karana와 Thylaen의 두 장소를 모두 알고 있으며, QuestieDB에 없는 퀘스트를 위해 구루바시 투기장을 표시합니다.
- **Twinmap 개선에 참여가 보내는 것.** 켜져 있으면 낚시 기록마다 캐릭터가 바라보는 방향과 마우스 아래에 있는 물고기 떼도 함께 보내고, Twinmap 오류 보고서에는 Windows, macOS, Linux 중 무엇을 쓰는지가 들어갑니다.

### Fixed

- **스톰윈드와 오그리마 아래로 지나던 길.** 일부 도보 경로가 도시 아래의 땅에서 끝나 벽과 건물을 뚫고 그려졌습니다. 이제 도시의 거리를 벗어나지 않습니다.
- **상급자 패널.** 일부 주문이 이름 대신 번호로 표시되고, 일부는 레벨과 관계없이 바로 배울 수 있는 것으로 나왔으며, 무기 전문가는 한 직업만 가르치는 것으로 표시되었습니다. 세 가지 모두 수정되었습니다.`,
    zhCN: `### New

- **中国服务器的拍卖价格。**暴雪不公布这些价格，因此由玩家来收集。如果你同意“分享拍卖价格”，插件会在你打开拍卖行时进行扫描，约需一分钟，最多每15分钟一次，然后Twinmap会发送物品编号、最低价、数量、时间和拍卖行，供所有人查看。绝不发送任何名字。除非你同意，否则保持关闭；无论是否分享，你都能看到价格。目前还没有人在真正的中国服务器上试过：如果价格没有显示，请通过“反馈”告诉我们。
- **地图会回到你的角色。**开启“跟随”时，如果你移动了地图然后不再操作，10秒后地图会回到你的角色。“跟随”按钮上的一条线会显示等待时间。在“设置”>“外观”中，可以用“回到你的角色”把它改为30秒、1分钟或从不。
- **在地图上移除途经点和临时标记。**点击路线上的途经点打开它的标签，然后点击“移出路线”。在游戏中用Alt加点击放置的临时标记，也可以从它的标签中移除。

### Changed

- **采集专业的训练师。**有100位草药学、采矿、剥皮和钓鱼训练师的训练师面板以前是空的。现在会显示他们教授的等级和配方、所需的技能以及费用。
- **深穴。**除了冬泉谷的入口，地图现在还显示它在海加尔山的入口。它的9个首领现在都有了骷髅标记：The Fallen Warden移到了玩家与他战斗的大厅，Umbrinoth目前只是大致位置。
- **你的路线会沿着道路走。**路线各途经点之间的白线以前是直线，会穿过墙壁。现在只要有步行路线，它就会沿着走。
- **钓鱼。**分享数据的玩家又发现了57个可能漂浮着残骸和碎片的地点，其中29个在荆棘谷，还有更多渔获。地图上以前叫做Battered Chest的，现在改回了它一直以来的真身：火鳍鲷鱼群。
- **你在地下城中的箭头。**有些玩家的小地图会标出周围的每个生物，在怪物很多的房间里，箭头会消失好几分钟。现在Twinmap会忽略这些标记，更常找到你的位置。
- **任务和NPC位于玩家找到它们的地方。**暴风城的Saera Wirraway现在位于玩家找到这个NPC的地方，距离原来的位置792码。Twinmap现在知道Karana和Thylaen各自的两个地点，并为一个QuestieDB没有的任务标出了古拉巴什竞技场。
- **“帮助改进Twinmap”发送的内容。**开启后，每条渔获还会附带你角色的朝向和鼠标下的鱼群，Twinmap的错误报告会说明你使用的是Windows、macOS还是Linux。

### Fixed

- **暴风城和奥格瑞玛地下的路线。**有些步行路线的终点落在城市下方的地面上，画出来会穿过墙壁和建筑。现在它们会留在城市的街道上。
- **训练师面板。**有些法术显示为编号而不是名称，有些无论你的等级如何都被列为可以学习，武器大师则显示为只教一个职业。这三个问题都已修正。`,
  },
  go: {
    'Auction prices for the Chinese servers.': 'ah',
    'The map goes back to your character.': 'settings',
    'Fishing.': 'layers',
    'What Help improve Twinmap sends.': 'settings',
  },
} satisfies News
