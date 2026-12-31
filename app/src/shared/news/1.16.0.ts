// What's new of 1.16.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Passages entre zones.** Un signe sur la carte montre par où l’on passe d’une zone à la suivante : 70 endroits, des cols, routes et tunnels aux portes des villes, aux ascenseurs et aux portails, en 2D et en 3D. Laissez le pointeur sur l’un d’eux pour voir le nom de ses zones, ou cliquez dessus pour le chemin à suivre. Filtres > Monde > Passages entre zones les masque.
- **Livres de bibliothèque.** Les 38 livres de bibliothèque de WoW: Forever sont sur la carte, chacun là où il se trouve. Un livre qui est dans vos sacs ou à la banque est sombre, avec une coche, et un livre déjà rendu disparaît. Cliquez sur un livre pour le chemin à suivre, ou pour l’ajouter à votre itinéraire. Filtres > Monde > Livres de bibliothèque les masque.
- **Le repos de vos personnages.** La liste des personnages, au début de la ligne du haut, montre désormais l’expérience de chacun et la part de niveau reposée à cet instant, même quand le jeu est fermé. Un personnage l’affiche une fois que vous l’avez joué avec cette version.
- **Taille des icônes.** Dans Options > Apparence, rendez les icônes de la carte plus petites ou plus grandes, de 50 % à 150 %. Votre ordinateur et votre téléphone gardent chacun leur taille. Les boss et Mes repères restent tels quels.
- **Zygor dans le panneau Guide.** Twinmap suit désormais le guide que vous avez ouvert dans Zygor, étape par étape, et numérote ses étapes sur la carte. Retour, Suivant et le choix entre vos guides ouverts marchent depuis Twinmap.
- **Des espaces de travail proposés par vos addons.** Un addon peut désormais proposer un espace de travail avec ses panneaux et ceux de Twinmap, déjà en place. Dans Modifier la disposition, le + à côté des espaces de travail en donne la liste, et un clic en ajoute un. Les espaces de travail que vous avez ne changent pas.
- **Du nouveau dans les panneaux des autres addons.** Quand un addon s’en sert, vous pouvez sélectionner une ligne d’une liste, pour que ses boutons agissent sur cette ligne, et replier un groupe d’un clic. Pour les auteurs d’addons : \`docs/api.md\` explique comment.
- **Des itinéraires venus d’autres addons.** Un addon peut désormais remplir votre itinéraire dans Twinmap et le faire avancer avec vous. Il ne remplace jamais un itinéraire que vous avez fait vous-même. Personne ne l’a encore essayé dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.

### Changed

- **Les longs chemins à pied prennent les routes.** Ils coupaient tout droit à travers champs et rivières. Pour suivre encore plus les routes, choisissez Préférer les routes dans Options > Apparence > Chemins à pied. Les distances à pied en tiennent compte aussi.
- **Un panneau Guide plus petit.** À côté de la carte, sans guide ouvert, il n’est plus que de la hauteur de son texte. Un clic sur son titre le replie, et Twinmap s’en souvient.
- **Le journal dans Avis.** Quand la connexion au jeu est perdue, ou après un arrêt inattendu de Twinmap, la case Joindre le journal est désormais déjà cochée dans Avis, qui vous dit pourquoi. Décochez-la pour ne pas l’envoyer.
- **Ce qu’envoie Aidez à améliorer Twinmap.** Si l’option est activée, Twinmap nous dit désormais aussi quand une de ses parties s’est arrêtée de façon inattendue, et avec quelle erreur.

### Fixed

- **Des panneaux bloqués sur « En attente de ».** Les panneaux des autres addons pouvaient rester vides pour de bon quand l’addon avait perdu ses données enregistrées, ou quand le dossier du jeu avait été copié. Twinmap répare désormais cela tout seul : après une copie, il lui faut environ une minute la première fois que vous l’ouvrez.
- **Jour et nuit en 3D.** Certaines zones étaient presque aussi claires la nuit qu’à midi, et Reflet-de-Lune était rouge. La nuit est désormais aussi sombre partout. La vue garde aussi la bonne heure quand la connexion au jeu est perdue.
- **Les prix des marchands.** À l’Hôtel des ventes, beaucoup d’armes et d’armures, pour la plupart nouvelles dans WoW: Forever, avaient un mauvais prix de vente au marchand, souvent 0. Twinmap le calcule désormais comme le jeu.
- **Un panneau Guide qui disparaissait.** Si votre guide venait seulement d’un addon fait pour Twinmap, le panneau Guide quittait vos espaces de travail à chaque ouverture de l’application.
- **Les téléchargements pour Mac et Linux.** Après une nouvelle version, leurs boutons pouvaient répondre Not Found pendant des heures. Ils donnent désormais toujours une application, qui se met ensuite à jour toute seule.
- **De petites choses.** La ligne Défense du panneau Personnage montrait un code de couleur, la part reposée de la barre d’expérience commençait trop à gauche, et une icône de la carte pouvait rester vide jusqu’à ce que vous rouvriez Twinmap.`,
    deDE: `### New

- **Zonenübergänge.** Ein Zeichen auf der Karte zeigt, wo es von einer Zone in die nächste geht: 70 Stellen, von Pässen, Straßen und Tunneln bis zu Stadttoren, Aufzügen und Portalen, in 2D und in 3D. Haltet den Mauszeiger darauf, um die Namen der Zonen zu sehen, oder klickt darauf für den Weg dorthin. Filter > Welt > Zonenübergänge blendet sie aus.
- **Bibliotheksbücher.** Die 38 Bibliotheksbücher von WoW: Forever sind auf der Karte, jedes dort, wo es liegt. Ein Buch in Euren Taschen oder auf der Bank ist dunkel und hat ein Häkchen, und ein abgegebenes verschwindet. Klickt auf ein Buch für den Weg dorthin oder um es zu Eurer Route hinzuzufügen. Filter > Welt > Bibliotheksbücher blendet sie aus.
- **Wie erholt Eure Charaktere sind.** Die Liste der Charaktere, am Anfang der obersten Zeile, zeigt jetzt die Erfahrung jedes Charakters und wie viel einer Stufe er inzwischen erholt ist, auch bei geschlossenem Spiel. Ein Charakter zeigt es, sobald Ihr ihn mit dieser Version gespielt habt.
- **Symbolgröße.** Macht unter Optionen > Darstellung die Symbole der Karte kleiner oder größer, von 50 % bis 150 %. Euer Computer und Euer Handy behalten jeweils ihre eigene Größe. Bosse und Meine Markierungen bleiben, wie sie sind.
- **Zygor im Panel „Guide“.** Twinmap folgt jetzt dem Guide, den Ihr in Zygor geöffnet habt, Schritt für Schritt, und nummeriert seine Schritte auf der Karte. „Zurück“, „Weiter“ und die Wahl zwischen Euren offenen Guides funktionieren von Twinmap aus.
- **Arbeitsbereiche von Euren Addons.** Ein Addon kann jetzt einen Arbeitsbereich vorschlagen, in dem seine Panels und die von Twinmap schon an ihrem Platz sind. Unter „Anordnung bearbeiten“ listet das + neben den Arbeitsbereichen sie auf, und ein Klick fügt einen hinzu. Eure vorhandenen Arbeitsbereiche bleiben unverändert.
- **Mehr in den Panels anderer Addons.** Wo ein Addon es nutzt, könnt Ihr eine Zeile einer Liste auswählen, damit seine Schaltflächen für diese Zeile gelten, und eine Gruppe mit einem Klick einklappen. Für Addon-Autoren: \`docs/api.md\` erklärt, wie es geht.
- **Routen von anderen Addons.** Ein Addon kann jetzt Eure Route in Twinmap füllen und sie weiterführen, während Ihr vorankommt. Eine Route, die Ihr selbst erstellt habt, ersetzt es nie. Im echten Spiel hat das noch niemand ausprobiert: Wenn etwas falsch aussieht, sagt es uns über Feedback.

### Changed

- **Lange Wege zu Fuß nehmen die Straßen.** Sie führten geradewegs über Felder und Flüsse. Um noch mehr auf den Straßen zu bleiben, wählt „Straßen bevorzugen“ unter Optionen > Darstellung > Wege zu Fuß. Die Entfernungen zu Fuß richten sich ebenfalls danach.
- **Ein kleineres Panel „Guide“.** Neben der Karte ist es ohne offenen Guide jetzt nur noch so hoch wie sein Text. Ein Klick auf seinen Titel klappt es ein, und Twinmap merkt es sich.
- **Das Protokoll im Feedback.** Ist die Verbindung zum Spiel getrennt oder wurde Twinmap unerwartet beendet, ist „Protokoll anhängen“ im Feedback jetzt schon angehakt, und Ihr lest dort, warum. Entfernt das Häkchen, um es wegzulassen.
- **Was „Helft, Twinmap zu verbessern“ sendet.** Ist es an, sagt uns Twinmap jetzt auch, wenn ein Teil von ihm unerwartet beendet wurde, und mit welchem Fehler.

### Fixed

- **Panels, die bei „Warten auf“ hängen blieben.** Die Panels anderer Addons konnten für immer leer bleiben, wenn das Addon seine gespeicherten Daten verloren hatte oder der Spielordner kopiert worden war. Twinmap behebt das jetzt von selbst: Nach einer Kopie dauert es beim ersten Öffnen etwa eine Minute.
- **Tag und Nacht in 3D.** Manche Zonen waren nachts fast so hell wie am Mittag, und die Mondlichtung war rot. Die Nacht ist jetzt überall gleich dunkel. Die Ansicht behält auch die richtige Uhrzeit, wenn die Verbindung zum Spiel getrennt ist.
- **Händlerpreise.** Im Auktionshaus hatten viele Waffen und Rüstungen, die meisten davon neu in WoW: Forever, einen falschen Händlerpreis, oft 0. Twinmap berechnet ihn jetzt wie das Spiel.
- **Ein Panel „Guide“, das verschwand.** Kam Euer Guide nur von einem Addon, das für Twinmap gemacht ist, verschwand das Panel „Guide“ bei jedem Öffnen der App aus Euren Arbeitsbereichen.
- **Downloads für Mac und Linux.** Nach einer neuen Version konnten ihre Schaltflächen stundenlang „Not Found“ melden. Jetzt geben sie Euch immer eine App, die sich dann selbst aktualisiert.
- **Kleinigkeiten.** Die Zeile „Verteidigung“ im Panel „Charakter“ zeigte einen Farbcode, der erholte Teil der Erfahrungsleiste begann zu weit links, und ein Symbol der Karte konnte leer bleiben, bis Ihr Twinmap neu geöffnet habt.`,
    esES: `### New

- **Pasos entre zonas.** Una señal en el mapa muestra por dónde se pasa de una zona a la siguiente: 70 lugares, desde puertos de montaña, caminos y túneles hasta puertas de ciudades, ascensores y portales, en 2D y en 3D. Deja el puntero sobre una para ver los nombres de sus zonas, o haz clic en ella para saber cómo llegar. Filtros > Mundo > Pasos entre zonas las oculta.
- **Libros de la biblioteca.** Los 38 libros de la biblioteca de WoW: Forever están en el mapa, cada uno donde se encuentra. Un libro que tienes en las bolsas o en el banco sale oscuro, con una marca de verificación, y uno que ya has entregado desaparece. Haz clic en un libro para saber cómo llegar o para añadirlo a tu ruta. Filtros > Mundo > Libros de la biblioteca los oculta.
- **El descanso de tus personajes.** La lista de personajes, al principio de la fila superior, muestra ahora la experiencia de cada uno y qué parte de un nivel lleva ya descansada, también con el juego cerrado. Un personaje lo muestra cuando has jugado con él con esta versión.
- **Tamaño de los iconos.** En Opciones > Apariencia, haz los iconos del mapa más pequeños o más grandes, del 50 % al 150 %. Tu ordenador y tu móvil guardan cada uno su tamaño. Los jefes y Mis marcas se quedan como están.
- **Zygor en el panel Guía.** Twinmap sigue ahora la guía que tienes abierta en Zygor, paso a paso, y numera sus pasos en el mapa. Volver, Siguiente y la elección entre tus guías abiertas funcionan desde Twinmap.
- **Espacios de trabajo de tus addons.** Un addon puede proponer ahora un espacio de trabajo con sus paneles y los de Twinmap, ya colocados. En Editar disposición, el + que hay junto a los espacios de trabajo los muestra en una lista, y un clic añade uno. Los espacios de trabajo que tienes no cambian.
- **Más en los paneles de otros addons.** Cuando un addon lo usa, puedes seleccionar una fila de una lista, para que sus botones actúen sobre esa fila, y plegar un grupo con un clic. Para autores de addons: \`docs/api.md\` explica cómo.
- **Rutas de otros addons.** Un addon puede rellenar ahora tu ruta en Twinmap y hacerla avanzar contigo. Nunca sustituye una ruta que has hecho tú. Nadie lo ha probado todavía en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.

### Changed

- **Los recorridos largos a pie van por los caminos.** Antes iban en línea recta por campos y ríos. Para seguir aún más los caminos, elige Preferir caminos en Opciones > Apariencia > Recorridos a pie. Las distancias a pie también lo tienen en cuenta.
- **Un panel Guía más pequeño.** Junto al mapa, sin ninguna guía abierta, ahora solo es tan alto como su texto. Un clic en su título lo pliega, y Twinmap lo recuerda.
- **El registro en Comentarios.** Cuando se pierde la conexión con el juego, o después de que Twinmap se detenga de forma inesperada, Comentarios tiene ya marcada la casilla Adjuntar el registro y te dice por qué. Desmárcala si no quieres enviarlo.
- **Qué envía Ayuda a mejorar Twinmap.** Con la opción activada, Twinmap también nos dice ahora cuándo una de sus partes se ha detenido de forma inesperada, y con qué error.

### Fixed

- **Paneles atascados en «Esperando a».** Los paneles de otros addons podían quedarse vacíos para siempre cuando el addon había perdido sus datos guardados, o cuando se había copiado la carpeta del juego. Twinmap lo arregla ahora por sí solo: después de una copia, tarda más o menos un minuto la primera vez que lo abres.
- **Día y noche en 3D.** Algunas zonas eran casi tan claras de noche como a mediodía, y Claro de la Luna se veía rojo. Ahora la noche es igual de oscura en todas partes. La vista mantiene además la hora correcta cuando se pierde la conexión con el juego.
- **Precios de los mercaderes.** En la Casa de subastas, muchas armas y armaduras, la mayoría nuevas en WoW: Forever, tenían un precio de mercader equivocado, a menudo 0. Twinmap lo calcula ahora como lo hace el juego.
- **Un panel Guía que desaparecía.** Si tu guía venía solo de un addon hecho para Twinmap, el panel Guía salía de tus espacios de trabajo cada vez que abrías la aplicación.
- **Descargas para Mac y Linux.** Después de una versión nueva, sus botones podían responder Not Found durante horas. Ahora siempre te dan una aplicación, que después se actualiza sola.
- **Pequeñas cosas.** La línea Defensa del panel Personaje mostraba un código de color, la parte descansada de la barra de experiencia empezaba demasiado a la izquierda, y un icono del mapa podía quedarse vacío hasta que volvías a abrir Twinmap.`,
    esMX: `### New

- **Pasos entre zonas.** Una señal en el mapa muestra por dónde se pasa de una zona a la siguiente: 70 lugares, desde pasos de montaña, caminos y túneles hasta puertas de ciudades, elevadores y portales, en 2D y en 3D. Deja el puntero sobre una para ver los nombres de sus zonas, o haz clic en ella para saber cómo llegar. Filtros > Mundo > Pasos entre zonas las oculta.
- **Libros de la biblioteca.** Los 38 libros de la biblioteca de WoW: Forever están en el mapa, cada uno donde se encuentra. Un libro que tienes en las bolsas o en el banco aparece oscuro, con una palomita, y uno que ya entregaste desaparece. Haz clic en un libro para saber cómo llegar o para agregarlo a tu ruta. Filtros > Mundo > Libros de la biblioteca los oculta.
- **El descanso de tus personajes.** La lista de personajes, al inicio de la fila superior, ahora muestra la experiencia de cada uno y qué parte de un nivel ya tiene descansada, también con el juego cerrado. Un personaje lo muestra una vez que jugaste con él con esta versión.
- **Tamaño de los íconos.** En Opciones > Apariencia, haz los íconos del mapa más pequeños o más grandes, del 50% al 150%. Tu computadora y tu celular guardan cada uno su tamaño. Los jefes y Mis marcadores se quedan como están.
- **Zygor en el panel Guía.** Twinmap ahora sigue la guía que tienes abierta en Zygor, paso a paso, y numera sus pasos en el mapa. Volver, Siguiente y la elección entre tus guías abiertas funcionan desde Twinmap.
- **Espacios de trabajo de tus addons.** Un addon ahora puede proponer un espacio de trabajo con sus paneles y los de Twinmap, ya acomodados. En Editar disposición, el + que está junto a los espacios de trabajo los muestra en una lista, y un clic agrega uno. Los espacios de trabajo que tienes no cambian.
- **Más en los paneles de otros addons.** Cuando un addon lo usa, puedes seleccionar una fila de una lista, para que sus botones actúen sobre esa fila, y contraer un grupo con un clic. Para autores de addons: \`docs/api.md\` explica cómo.
- **Rutas de otros addons.** Un addon ahora puede llenar tu ruta en Twinmap y hacerla avanzar contigo. Nunca reemplaza una ruta que hiciste tú. Todavía nadie lo probó en el juego real: si algo se ve mal, avísanos con Comentarios.

### Changed

- **Los recorridos largos a pie van por los caminos.** Antes iban en línea recta por campos y ríos. Para seguir todavía más los caminos, elige Preferir caminos en Opciones > Apariencia > Recorridos a pie. Las distancias a pie también lo toman en cuenta.
- **Un panel Guía más pequeño.** Junto al mapa, sin ninguna guía abierta, ahora solo es tan alto como su texto. Un clic en su título lo contrae, y Twinmap lo recuerda.
- **El registro en Comentarios.** Cuando se pierde la conexión con el juego, o después de que Twinmap se detuvo de forma inesperada, Comentarios ahora ya tiene marcada la casilla Adjuntar el registro y te dice por qué. Desmárcala si no quieres enviarlo.
- **Qué envía Ayuda a mejorar Twinmap.** Con la opción activada, Twinmap ahora también nos dice cuándo una de sus partes se detuvo de forma inesperada, y con qué error.

### Fixed

- **Paneles atorados en «Esperando a».** Los paneles de otros addons podían quedarse vacíos para siempre cuando el addon había perdido sus datos guardados, o cuando se había copiado la carpeta del juego. Twinmap ahora lo arregla por sí solo: después de una copia, tarda más o menos un minuto la primera vez que lo abres.
- **Día y noche en 3D.** Algunas zonas eran casi tan claras de noche como a mediodía, y Claro de la Luna se veía rojo. Ahora la noche es igual de oscura en todas partes. Además, la vista mantiene la hora correcta cuando se pierde la conexión con el juego.
- **Precios de los mercaderes.** En la Casa de subastas, muchas armas y armaduras, la mayoría nuevas en WoW: Forever, tenían un precio de mercader equivocado, muchas veces 0. Twinmap ahora lo calcula como lo hace el juego.
- **Un panel Guía que desaparecía.** Si tu guía venía solo de un addon hecho para Twinmap, el panel Guía salía de tus espacios de trabajo cada vez que abrías la aplicación.
- **Descargas para Mac y Linux.** Después de una versión nueva, sus botones podían responder Not Found durante horas. Ahora siempre te dan una aplicación, que después se actualiza sola.
- **Pequeños detalles.** La línea Defensa del panel Personaje mostraba un código de color, la parte descansada de la barra de experiencia empezaba demasiado a la izquierda, y un ícono del mapa podía quedarse vacío hasta que volvías a abrir Twinmap.`,
    ruRU: `### New

- **Переходы между зонами.** Знак на карте показывает, где можно перейти из одной зоны в соседнюю: 70 мест, от перевалов, дорог и туннелей до городских ворот, подъемников и порталов, в 2D и в 3D. Наведите указатель на знак, чтобы увидеть названия зон, или щелкните его, чтобы узнать путь. Отключить их можно в «Фильтрах», в разделе «Мир»: «Переходы между зонами».
- **Библиотечные книги.** 38 библиотечных книг WoW: Forever есть на карте, каждая там, где она лежит. Книга, которая у вас в сумках или в банке, темная и с галочкой, а уже сданная исчезает. Щелкните книгу, чтобы узнать путь или добавить ее в маршрут. Отключить их можно в «Фильтрах», в разделе «Мир»: «Библиотечные книги».
- **Бодрость ваших персонажей.** Список персонажей в начале верхней строки теперь показывает опыт каждого и какую часть уровня он уже набрал бодростью, даже когда игра закрыта. У персонажа это появится, когда вы поиграете им с этой версией.
- **Размер значков.** В разделе Параметры > Внешний вид значки на карте можно сделать меньше или больше, от 50% до 150%. Компьютер и телефон хранят каждый свой размер. Боссы и «Мои точки» остаются прежними.
- **Zygor в панели «Гайд».** Twinmap теперь следует гайду, открытому у вас в Zygor, шаг за шагом, и нумерует его шаги на карте. «Назад», «Далее» и выбор между открытыми гайдами работают из Twinmap.
- **Рабочие области от ваших аддонов.** Аддон теперь может предложить рабочую область, где его панели и панели Twinmap уже расставлены. В режиме «Изменить расположение» кнопка + рядом с рабочими областями показывает их список, и одно нажатие добавляет нужную. Ваши рабочие области не меняются.
- **Больше возможностей в панелях других аддонов.** Если аддон это использует, вы можете выбрать строку списка, чтобы его кнопки относились к этой строке, и свернуть группу одним нажатием. Авторам аддонов: как это сделать, написано в \`docs/api.md\`.
- **Маршруты от других аддонов.** Аддон теперь может заполнить ваш маршрут в Twinmap и вести вас по нему дальше. Маршрут, который вы составили сами, он никогда не заменяет. В настоящей игре это еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».

### Changed

- **Длинные пешие пути идут по дорогам.** Раньше они вели напрямик через поля и реки. Чтобы идти по дорогам еще чаще, выберите «Больше по дорогам» в разделе Параметры > Внешний вид > Пешие пути. Расстояния пешком считаются так же.
- **Панель «Гайд» стала меньше.** Рядом с картой, когда гайд не открыт, ее высота теперь равна высоте текста. Нажмите на ее заголовок, чтобы свернуть ее, и Twinmap это запомнит.
- **Журнал в «Отзыве».** Когда связь с игрой потеряна или Twinmap неожиданно перестал работать, флажок «Приложить журнал» в «Отзыве» теперь уже установлен, и там сказано почему. Снимите его, если не хотите отправлять журнал.
- **Что отправляет «Помогите улучшить Twinmap».** Если эта функция включена, Twinmap теперь сообщает нам и о том, что какая-то его часть неожиданно перестала работать, и с какой ошибкой.

### Fixed

- **Панели, застрявшие на «Ожидание данных».** Панели других аддонов могли навсегда остаться пустыми, если аддон потерял сохраненные данные или папку игры скопировали. Теперь Twinmap исправляет это сам: после копирования при первом запуске на это уходит около минуты.
- **День и ночь в 3D.** В некоторых зонах ночью было почти так же светло, как в полдень, а Лунная поляна была красной. Теперь ночь везде одинаково темная. Кроме того, вид сохраняет верное время, когда связь с игрой потеряна.
- **Цены торговцев.** На аукционе у многих видов оружия и доспехов, в основном новых в WoW: Forever, была неверная цена торговца, часто 0. Теперь Twinmap рассчитывает ее так же, как игра.
- **Панель «Гайд», которая исчезала.** Если ваш гайд был только из аддона, сделанного для Twinmap, панель «Гайд» пропадала из рабочих областей при каждом запуске приложения.
- **Загрузки для Mac и Linux.** После выхода новой версии их кнопки могли часами отвечать «Not Found». Теперь они всегда дают приложение, которое затем обновляется само.
- **Мелочи.** Строка «Защита» в панели «Персонаж» показывала код цвета, часть полосы опыта, отвечающая за бодрость, начиналась слишком далеко слева, а значок на карте мог оставаться пустым до следующего запуска Twinmap.`,
    koKR: `### New

- **지역 연결 통로.** 한 지역에서 다음 지역으로 넘어가는 곳을 지도에 표시합니다. 고갯길, 도로, 터널부터 도시의 문, 승강기, 차원문까지 모두 70곳이며 2D와 3D에서 볼 수 있습니다. 표시 위에 마우스를 올리면 두 지역의 이름이 나타나고, 클릭하면 가는 길을 볼 수 있습니다. 필터 > 세계 > 지역 연결 통로에서 끌 수 있습니다.
- **도서관 책.** WoW: Forever의 도서관 책 38권이 놓여 있는 자리 그대로 지도에 표시됩니다. 가방이나 은행에 있는 책은 어둡게 표시되고 체크 표시가 붙으며, 이미 반납한 책은 사라집니다. 책을 클릭하면 가는 길을 보거나 경로에 추가할 수 있습니다. 필터 > 세계 > 도서관 책에서 끌 수 있습니다.
- **캐릭터의 휴식 경험치.** 맨 윗줄 앞쪽의 캐릭터 목록에 이제 각 캐릭터의 경험치와 지금까지 쌓인 휴식 경험치가 한 레벨의 몇 퍼센트인지 표시됩니다. 게임이 꺼져 있어도 볼 수 있습니다. 이 버전으로 한 번 플레이한 캐릭터부터 표시됩니다.
- **아이콘 크기.** 설정 > 모양에서 지도의 아이콘을 50%에서 150%까지 작게 또는 크게 할 수 있습니다. 컴퓨터와 휴대폰은 각각 따로 크기를 기억합니다. 우두머리와 내 핀은 그대로입니다.
- **가이드 패널에서 보는 Zygor.** 이제 Zygor에서 열어 둔 가이드를 한 단계씩 따라가고, 그 단계를 지도에 번호로 표시합니다. 뒤로, 다음, 열어 둔 가이드 고르기를 Twinmap에서 할 수 있습니다.
- **애드온이 제안하는 작업 공간.** 이제 애드온이 자기 패널과 Twinmap의 패널을 미리 배치한 작업 공간을 제안할 수 있습니다. 배치 편집에서 작업 공간 옆의 +를 누르면 목록이 나타나고, 클릭하면 추가됩니다. 지금 쓰는 작업 공간은 바뀌지 않습니다.
- **다른 애드온의 패널에 추가된 기능.** 애드온이 지원하면 목록에서 행을 선택해 그 행에 버튼을 쓸 수 있고, 클릭 한 번으로 그룹을 접을 수 있습니다. 애드온 제작자는 \`docs/api.md\`에서 방법을 볼 수 있습니다.
- **다른 애드온이 만드는 경로.** 이제 애드온이 Twinmap의 경로를 채우고, 진행에 맞춰 다음 경유지로 넘길 수 있습니다. 직접 만든 경로는 절대 바꾸지 않습니다. 실제 게임에서는 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.

### Changed

- **도로를 따라가는 먼 길.** 걸어서 가는 먼 길이 들판과 강을 곧장 가로질렀습니다. 이제 도로를 따라갑니다. 도로를 더 많이 따라가게 하려면 설정 > 모양 > 걷는 길에서 도로 우선을 고르십시오. 도보 거리도 이에 맞춰 계산합니다.
- **더 작아진 가이드 패널.** 열린 가이드가 없으면 지도 옆의 가이드 패널이 이제 글 높이만큼만 차지합니다. 제목을 클릭하면 접히고, Twinmap이 그 상태를 기억합니다.
- **의견 보내기의 로그.** 게임과의 연결이 끊겼거나 Twinmap이 예기치 않게 중단된 뒤에는 이제 의견 보내기에 로그 첨부가 미리 선택되어 있고, 그 이유도 표시됩니다. 보내지 않으려면 선택을 해제하십시오.
- **Twinmap 개선에 참여가 보내는 정보.** 켜 두면, Twinmap의 일부가 예기치 않게 중단되었을 때 그 사실과 오류도 이제 보냅니다.

### Fixed

- **"대기 중"에서 멈춘 패널.** 애드온이 저장된 데이터를 잃었거나 게임 폴더를 복사한 경우 다른 애드온의 패널이 계속 비어 있을 수 있었습니다. 이제 Twinmap이 스스로 고칩니다. 폴더를 복사한 뒤에는 처음 열 때 1분쯤 걸립니다.
- **3D의 낮과 밤.** 일부 지역은 밤에도 한낮만큼 밝았고, 달의 숲은 붉게 보였습니다. 이제 어디서나 밤이 똑같이 어둡습니다. 게임과의 연결이 끊겨도 올바른 시각을 유지합니다.
- **상인 가격.** 경매장에서 많은 무기와 방어구의 상인 가격이 잘못되어 있었고, 0으로 나오는 경우도 많았습니다. 대부분 WoW: Forever에 새로 나온 것들입니다. 이제 게임과 같은 방식으로 계산합니다.
- **사라지던 가이드 패널.** Twinmap용으로 만든 애드온의 가이드만 쓰는 경우, 앱을 열 때마다 가이드 패널이 작업 공간에서 사라졌습니다.
- **Mac 및 Linux 다운로드.** 새 버전이 나온 뒤 몇 시간 동안 다운로드 버튼을 누르면 Not Found가 나올 수 있었습니다. 이제 언제나 앱을 받을 수 있고, 받은 앱은 스스로 업데이트됩니다.
- **작은 수정.** 캐릭터 패널의 방어 숙련 줄에 색상 코드가 보였고, 경험치 바의 휴식 경험치 부분이 너무 왼쪽에서 시작했으며, 지도의 아이콘이 Twinmap을 다시 열 때까지 비어 있을 수 있었습니다.`,
    zhCN: `### New

- **地区出入口。**地图上的标志会显示从一个地区前往相邻地区的地方：共70处，包括山口、道路、隧道、城门、升降梯和传送门，2D和3D中都有。把鼠标停在标志上可以看到两边地区的名称，点击它可以查看前往的路。在“筛选”>“世界”>“地区出入口”中可以关闭。
- **图书馆书籍。**WoW: Forever的38本图书馆书籍都在地图上，各自位于它所在的地方。已在你背包或银行中的书会变暗并带有勾号，已经上交的书会消失。点击一本书可以查看前往的路，或把它加入你的路线。在“筛选”>“世界”>“图书馆书籍”中可以关闭。
- **你的角色有多精力充沛。**顶部一行开头的角色列表现在会显示每个角色的经验值，以及目前积累的精力充沛经验相当于一级的多少，游戏关闭时也能看到。用这个版本玩过一次的角色才会显示。
- **图标大小。**在“设置”>“外观”中，可以把地图上的图标缩小或放大，范围是50%到150%。你的电脑和手机各自保存自己的大小。首领和我的标记保持不变。
- **指南面板支持Zygor。**Twinmap现在会一步步跟随你在Zygor中打开的指南，并在地图上为它的步骤编号。“返回”、“下一步”以及在已打开的指南之间切换，都可以在Twinmap中操作。
- **插件推荐的工作区。**插件现在可以推荐一个工作区，其中它的面板和Twinmap的面板都已摆放好。在“编辑布局”中，工作区旁边的+会列出它们，点击即可添加。你现有的工作区不会改变。
- **其他插件的面板有了更多功能。**如果插件使用了这些功能，你可以选择列表中的一行，让它的按钮作用于这一行，也可以点击一下折叠一个分组。插件作者请看\`docs/api.md\`中的说明。
- **来自其他插件的路线。**插件现在可以填写你在Twinmap中的路线，并随着你的进度推进。它绝不会替换你自己制定的路线。目前还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。

### Changed

- **较长的步行路径会走道路。**以前它们会径直穿过田野和河流。想更多地沿着道路走，请在“设置”>“外观”>“步行路径”中选择“优先走道路”。步行距离也按此计算。
- **更小的指南面板。**没有打开指南时，地图旁的指南面板现在只有文字那么高。点击它的标题可以折叠，Twinmap会记住你的选择。
- **“反馈”中的日志。**与游戏的连接中断时，或Twinmap意外停止之后，“反馈”中的“附上日志”现在会预先勾选，并说明原因。不想发送请取消勾选。
- **“帮助改进Twinmap”发送的内容。**开启后，如果Twinmap的某个部分意外停止，现在也会把这件事和对应的错误告诉我们。

### Fixed

- **一直停在“正在等待”的面板。**如果插件丢失了保存的数据，或者游戏文件夹被复制过，其他插件的面板可能会一直空白。现在Twinmap会自行修复：复制之后，第一次打开时大约需要一分钟。
- **3D中的昼夜。**有些地区的夜晚几乎和正午一样亮，月光林地则是红色的。现在各处的夜晚都一样暗。与游戏的连接中断时，视图也会保持正确的时间。
- **商人价格。**在拍卖行中，许多武器和护甲的商人价格是错的，常常为0，其中大多是WoW: Forever新增的。现在Twinmap会像游戏一样计算。
- **会消失的指南面板。**如果你的指南只来自为Twinmap制作的插件，每次打开应用时，指南面板都会从你的工作区中消失。
- **Mac和Linux的下载。**新版本发布后，下载按钮可能连续几小时显示Not Found。现在它们总能给你一个应用，之后应用会自行更新。
- **一些小问题。**角色面板的防御一行显示了颜色代码，经验条中精力充沛的部分起点太靠左，地图上的图标可能一直空白，直到你重新打开Twinmap。`,
  },
  go: {
    'Zone exits.': 'layers',
    'Library books.': 'layers',
    'Icon size.': 'settings',
    'Zygor in the Guide panel.': 'now',
    'Long ways on foot take the roads.': 'settings',
    'A smaller Guide panel.': 'now',
    'Vendor prices.': 'ah',
  },
} satisfies News
