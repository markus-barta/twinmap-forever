// What's new of 1.17.0 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### New

- **Le donjon où vous êtes.** Dans un donjon ou un raid, Maintenant donne la liste de ses boss avec leur portrait, aile par aile. Un boss que vous tuez s’assombrit. Cliquez sur l’un d’eux pour voir son butin, avec la probabilité quand elle est connue, et le + ajoute un objet à votre Liste de courses.
- **Journal des donjons.** Au même endroit, Twinmap chronomètre votre visite et compte les boss, vos morts et l’or que vous ramassez. Pour vos visites passées, jusqu’à 60 pour chaque personnage, ouvrez Modifier la disposition et choisissez Ajouter un panneau > Journal des donjons. Une visite continue après une mort ou un /reload. Elle se termine quand vous êtes dehors depuis une demi-heure, que vous réinitialisez le donjon ou que vous entrez dans un autre. Personne n’a encore essayé les boss et le journal dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Panneau Groupe.** Dans Ajouter un panneau, Groupe donne la liste de vos compagnons, en groupe ou en raid : rôle, niveau, zone, distance, et qui est mort, fantôme ou hors ligne. Cliquez sur l’un d’eux pour le voir sur la carte. Les points de vie n’y sont pas, parce que le jeu les cache aux addons en combat. Personne ne l’a encore essayé dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Panneau Amis.** Dans Ajouter un panneau, Amis montre qui joue à Forever en ce moment, parmi vos amis du jeu et de Battle.net : personnage, niveau, zone, absent ou occupé. L’addon n’envoie jamais leur BattleTag ni leur vrai nom, et il ne lit la liste que tant que vous avez le panneau. Personne ne l’a encore essayé dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Quand le bateau part.** Chaque quai de la carte dit désormais quand son bateau ou son zeppelin arrive et repart, avec un compte à rebours. Un ~ indique une estimation : prenez ce bateau une fois, et Twinmap corrige son horaire pour une journée. Le trajet que Twinmap prévoit pour vous attend le bateau aussi longtemps qu’il le faut vraiment. Personne ne l’a encore essayé dans le vrai jeu : si quelque chose vous semble faux, dites-le-nous avec Avis.
- **Deux langues de plus.** Twinmap parle désormais Português (Brasil) et 繁體中文, l’application comme l’addon. Choisissez votre langue dans Options > Général. Si un texte sonne faux dans votre langue, dites-le-nous avec Avis.
- **Des coffres à crocheter.** Filtres > Ressources > Crochetage montre 597 emplacements de coffres verrouillés, avec la compétence demandée quand elle est connue. Il est activé pour les voleurs et désactivé pour toutes les autres classes.
- **Les zones de quête comme le jeu les dessine.** Dans Options > Apparence > Objectifs, choisissez Zones du jeu pour voir les zones bleues de la carte du jeu. Merci à jdrobertso.
- **Les objectifs dans la liste des quêtes.** Au même endroit, Afficher les objectifs dans la liste des quêtes les place sous chaque quête, et Afficher la progression au survol ajoute leur compte quand vous laissez le pointeur sur une quête. Les deux sont désactivés tant que vous ne les activez pas. Merci à jdrobertso.
- **Votre liste de quêtes, à votre façon.** Le bouton au bout du titre Quêtes met les plus bas niveaux en premier, et masque les quêtes à faire, à rendre ou à prendre, ou l’XP. Il ne change que la liste : la carte a ses propres Filtres.
- **L’XP prête à rendre.** Une bande jaune sur la barre d’expérience montre combien d’XP donnent vos quêtes terminées, avec le nombre au-dessus. Le même menu de Quêtes la désactive.
- **PathLab.** Avec cet addon dans le jeu, et sans Shortest Path Forever, PathLab vous guide jusqu’au point ou le long de l’itinéraire que vous choisissez dans Twinmap, et la carte dessine le chemin qu’il a trouvé.

### Changed

- **Des quêtes violettes.** Le ! et le ? d’une quête de donjon ou de raid sont désormais violets sur la carte. Avec Questie, cela vaut aussi pour les quêtes à prendre.
- **Les petits panneaux.** Personnage, Sacs, Banque, Talents et Prochaine étape rétrécissent désormais, jusqu’à 70 %, avant de défiler. Personnage tient en entier dans un petit carré.
- **Shortest Path Forever 1.62.8.** Twinmap a les chemins à pied plus récents de cet addon. Il en trouve qui manquaient, comme l’accès à la Tour d’Azora, et lit les fichiers de la nouvelle version.
- **Un livre de bibliothèque de plus.** Le soin des familiers démoniaques pour les pas doués, dans le Marais des Chagrins, disparaît de la carte une fois que vous l’avez rendu, comme les autres.
- **Une bande plus épaisse sur Mac.** La ligne que l’addon dessine fait désormais deux pixels d’épaisseur sur Mac, parce que macOS peut couvrir ou mélanger le premier. Sur Windows et Linux, elle en fait toujours un.

### Fixed

- **Connexion perdue sur Mac.** Dans une fenêtre, ou en plein écran à une résolution plus basse, Twinmap pouvait rester sans connexion, ou la perdre pendant que vous jouiez jusqu’à ce que vous le rouvriez. Il y trouve désormais la bande, et la cherche à nouveau quand il la perd. Le plein écran sur un MacBook à encoche n’a pas encore été essayé.
- **Connexion perdue à certaines tailles.** Quand le jeu dessine à une taille plus petite que sa fenêtre, Twinmap ne pouvait pas lire la bande. Il essaie désormais toutes les largeurs.
- **Le trajet après un vol.** Après l’atterrissage, la carte pouvait garder le trajet d’avant le vol. Twinmap le calcule désormais à nouveau depuis l’endroit où vous êtes. Personne ne l’a encore essayé dans le vrai jeu.
- **Une longue liste de personnages.** Avec plus de personnages que la fenêtre ne peut en montrer, les derniers étaient hors d’atteinte. La liste défile désormais.`,
    deDE: `### New

- **Der Dungeon, in dem Ihr seid.** In einem Dungeon oder Schlachtzug listet „Jetzt“ dessen Bosse mit Porträt auf, Flügel für Flügel. Ein Boss, den Ihr tötet, wird dunkel. Klickt auf einen, um seine Beute zu sehen, mit der Dropchance, wo sie bekannt ist, und das + setzt einen Gegenstand auf Eure Einkaufsliste.
- **Dungeon-Protokoll.** An derselben Stelle stoppt Twinmap die Zeit Eures Durchgangs und zählt die Bosse, Eure Tode und das Gold, das Ihr plündert. Für Eure früheren Durchgänge, bis zu 60 für jeden Charakter, öffnet „Anordnung bearbeiten“ und wählt „Panel hinzufügen“ > „Dungeon-Protokoll“. Ein Durchgang geht nach einem Tod oder einem /reload weiter. Er endet, wenn Ihr eine halbe Stunde draußen wart, den Dungeon zurücksetzt oder einen anderen betretet. Die Bosse und das Protokoll hat im echten Spiel noch niemand ausprobiert: Wenn etwas falsch aussieht, sagt es uns über Feedback.
- **Panel „Gruppe“.** Unter „Panel hinzufügen“ listet „Gruppe“ Eure Gefährten auf, in einer Gruppe oder im Schlachtzug: Rolle, Stufe, Zone, wie weit sie entfernt sind und wer tot, ein Geist oder offline ist. Klickt auf einen, um ihn auf der Karte zu sehen. Die Gesundheit fehlt, weil das Spiel sie im Kampf vor Addons verbirgt. Im echten Spiel hat das noch niemand ausprobiert: Wenn etwas falsch aussieht, sagt es uns über Feedback.
- **Panel „Freunde“.** Unter „Panel hinzufügen“ listet „Freunde“ auf, wer gerade Forever spielt, aus dem Spiel und aus Battle.net: Charakter, Stufe, Zone, abwesend oder beschäftigt. Das Addon sendet nie ihren BattleTag oder echten Namen und liest die Liste nur, solange Ihr das Panel habt. Im echten Spiel hat das noch niemand ausprobiert: Wenn etwas falsch aussieht, sagt es uns über Feedback.
- **Wann das Schiff ablegt.** Jeder Anleger auf der Karte sagt jetzt, wann sein Schiff oder Zeppelin ankommt und abfährt, mit einem Countdown. Ein ~ steht für eine Schätzung: Nehmt dieses Schiff einmal, und Twinmap stellt seine Zeit für einen Tag richtig. Der Weg, den Twinmap für Euch plant, wartet so lange auf das Schiff, wie es wirklich dauert. Im echten Spiel hat das noch niemand ausprobiert: Wenn etwas falsch aussieht, sagt es uns über Feedback.
- **Zwei weitere Sprachen.** Twinmap spricht jetzt Português (Brasil) und 繁體中文, die App und das Addon. Wählt Eure Sprache unter Optionen > Allgemein. Wenn sich in Eurer Sprache etwas falsch liest, sagt es uns über Feedback.
- **Kisten zum Knacken.** Filter > Rohstoffe > Schlossknacken zeigt 597 Stellen mit verschlossenen Kisten und Truhen, mit der nötigen Fertigkeit, wo sie bekannt ist. Für Schurken ist es an, für alle anderen Klassen aus.
- **Questbereiche, wie das Spiel sie zeichnet.** Wählt unter Optionen > Darstellung > Questziele „Bereiche des Spiels“, um die blauen Bereiche der Karte des Spiels zu sehen. Danke an jdrobertso.
- **Questziele in der Questliste.** An derselben Stelle setzt „Questziele in der Questliste zeigen“ sie unter jede Quest, und „Fortschritt beim Darüberfahren zeigen“ ergänzt ihren Stand, wenn Ihr den Mauszeiger auf einer Quest haltet. Beides ist aus, bis Ihr es einschaltet. Danke an jdrobertso.
- **Eure Questliste, wie Ihr sie wollt.** Die Schaltfläche am Ende des Titels „Quests“ setzt die niedrigste Stufe an den Anfang und blendet Quests aus, die zu erledigen, abzugeben oder anzunehmen sind, oder die EP. Sie ändert nur die Liste: Die Karte hat ihre eigenen Filter.
- **EP, die zur Abgabe bereit sind.** Ein gelber Streifen auf der Erfahrungsleiste zeigt, wie viele EP Eure fertigen Quests geben, mit der Zahl darüber. Dasselbe Menü von „Quests“ schaltet ihn aus.
- **PathLab.** Mit diesem Addon im Spiel und ohne Shortest Path Forever führt Euch PathLab zu dem Punkt oder auf der Route, die Ihr in Twinmap wählt, und die Karte zeichnet den Weg, den es gefunden hat.

### Changed

- **Violette Quests.** Das ! und das ? einer Quest für einen Dungeon oder Schlachtzug sind auf der Karte jetzt violett. Mit Questie gilt das auch für Quests, die Ihr annehmen könnt.
- **Kleine Panels.** „Charakter“, „Taschen“, „Bank“, „Talente“ und „Nächster Wegpunkt“ werden jetzt kleiner, bis auf 70 %, bevor sie scrollen. „Charakter“ passt ganz in ein kleines Quadrat.
- **Shortest Path Forever 1.62.8.** Twinmap hat die neueren Wege zu Fuß dieses Addons. Es findet einige, die fehlten, etwa den Weg in den Turm von Azora, und liest die Dateien der neuen Version.
- **Ein Bibliotheksbuch mehr.** „Anleitung zur Pflege eines dämonischen Begleiters für Anfänger“ in den Sümpfen des Elends verschwindet von der Karte, sobald Ihr es abgegeben habt, wie die anderen.
- **Ein dickerer Streifen auf dem Mac.** Die Linie, die das Addon zeichnet, ist auf dem Mac jetzt zwei Pixel dick, weil macOS den ersten verdecken oder vermischen kann. Unter Windows und Linux ist es weiterhin einer.

### Fixed

- **„Getrennt“ auf dem Mac.** Im Fenster oder im Vollbild bei niedrigerer Auflösung konnte Twinmap ohne Verbindung bleiben oder sie beim Spielen verlieren, bis Ihr es neu geöffnet habt. Jetzt findet es den Streifen dort und sucht ihn erneut, wenn es ihn verliert. Das Vollbild auf einem MacBook mit Notch wurde noch nicht ausprobiert.
- **„Getrennt“ bei manchen Größen.** Zeichnete das Spiel kleiner als sein Fenster, konnte Twinmap den Streifen nicht lesen. Jetzt versucht es jede Breite.
- **Der Weg nach einem Flug.** Nach der Landung konnte die Karte den Weg von vor dem Flug behalten. Twinmap plant ihn jetzt neu, von dort, wo Ihr seid. Im echten Spiel hat das noch niemand ausprobiert.
- **Eine lange Charakterliste.** Bei mehr Charakteren, als ins Fenster passen, waren die letzten nicht zu erreichen. Die Liste lässt sich jetzt scrollen.`,
    esES: `### New

- **La mazmorra en la que estás.** Dentro de una mazmorra o de una banda, Ahora muestra la lista de sus jefes con su retrato, ala por ala. Un jefe que matas se oscurece. Haz clic en uno para ver lo que suelta, con la probabilidad donde se conoce, y el + añade un objeto a tu Lista de la compra.
- **Registro de mazmorras.** En el mismo sitio, Twinmap cronometra tu visita y cuenta los jefes, tus muertes y el oro que consigues. Para ver tus visitas anteriores, hasta 60 de cada personaje, abre Editar disposición y elige Añadir panel > Registro de mazmorras. Una visita continúa después de una muerte o de un /reload. Termina cuando llevas media hora fuera, reinicias la mazmorra o entras en otra. Nadie ha probado todavía los jefes y el registro en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **Panel Grupo.** En Añadir panel, Grupo muestra la lista de tus compañeros, en grupo o en banda: función, nivel, zona, a qué distancia están y quién está muerto, es un fantasma o se ha desconectado. Haz clic en uno para verlo en el mapa. La salud no está, porque el juego se la oculta a los addons en combate. Nadie lo ha probado todavía en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **Panel Amigos.** En Añadir panel, Amigos muestra quién está jugando ahora a Forever, del juego y de Battle.net: personaje, nivel, zona, ausente u ocupado. El addon nunca envía su BattleTag ni su nombre real, y solo lee la lista mientras tienes el panel. Nadie lo ha probado todavía en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **Cuándo sale el barco.** Cada muelle del mapa dice ahora cuándo llega y cuándo sale su barco o su zepelín, con una cuenta atrás. Un ~ indica una estimación: toma ese barco una vez, y Twinmap corrige su horario durante un día. El camino que Twinmap planea para ti espera al barco el tiempo que de verdad tarda. Nadie lo ha probado todavía en el juego de verdad: si algo te parece mal, dínoslo con Comentarios.
- **Dos idiomas más.** Twinmap habla ahora Português (Brasil) y 繁體中文, tanto la aplicación como el addon. Elige el tuyo en Opciones > General. Si algo suena mal en tu idioma, dínoslo con Comentarios.
- **Cofres para forzar.** Filtros > Recursos > Ganzúa muestra 597 lugares con cofres y cajas cerrados, con la habilidad que piden donde se conoce. Está activado para los pícaros y desactivado para las demás clases.
- **Las áreas de misión como las dibuja el juego.** En Opciones > Apariencia > Objetivos, elige Áreas del juego para ver las áreas azules del mapa del propio juego. Gracias a jdrobertso.
- **Los objetivos en la lista de misiones.** En el mismo sitio, Mostrar los objetivos en la lista de misiones los pone debajo de cada misión, y Mostrar el progreso al pasar el ratón añade su recuento cuando dejas el puntero sobre una misión. Los dos están desactivados hasta que los actives. Gracias a jdrobertso.
- **Tu lista de misiones, a tu manera.** El botón al final del título de Misiones pone primero las de nivel más bajo, y oculta las misiones por hacer, por entregar o por aceptar, o la experiencia. Solo cambia la lista: el mapa tiene sus propios Filtros.
- **Experiencia lista para entregar.** Una franja amarilla en la barra de experiencia muestra cuánta experiencia dan tus misiones terminadas, con el número encima. El mismo menú de Misiones la desactiva.
- **PathLab.** Con este addon en el juego, y sin Shortest Path Forever, PathLab te guía hasta el punto o por la ruta que eliges en Twinmap, y el mapa dibuja el camino que ha encontrado.

### Changed

- **Misiones moradas.** Los signos ! y ? de una misión de mazmorra o de banda son ahora morados en el mapa. Con Questie, también los de las misiones por aceptar.
- **Paneles pequeños.** Personaje, Bolsas, Banco, Talentos y Siguiente parada se hacen ahora más pequeños, hasta el 70 %, antes de desplazarse. Personaje cabe entero en un cuadrado pequeño.
- **Shortest Path Forever 1.62.8.** Twinmap tiene los recorridos a pie más nuevos de este addon. Encuentra algunos que faltaban, como la entrada a la Torre de Azora, y lee los archivos de la nueva versión.
- **Un libro de la biblioteca más.** Guía del ludita para cuidar de tu mascota demoníaca, en el Pantano de las Penas, desaparece del mapa cuando lo entregas, como los demás.
- **Una franja más gruesa en Mac.** La línea que dibuja el addon tiene ahora dos píxeles de grosor en Mac, porque macOS puede tapar o mezclar el primero. En Windows y Linux sigue teniendo uno.

### Fixed

- **Conexión perdida en Mac.** En una ventana, o a pantalla completa con una resolución más baja, Twinmap podía quedarse sin conexión, o perderla mientras jugabas hasta que lo abrías de nuevo. Ahora encuentra ahí la franja, y la vuelve a buscar cuando la pierde. La pantalla completa en un MacBook con muesca aún no se ha probado.
- **Conexión perdida con algunos tamaños.** Cuando el juego dibuja a un tamaño menor que su ventana, Twinmap no podía leer la franja. Ahora prueba todos los anchos.
- **El camino después de un vuelo.** Al aterrizar, el mapa podía conservar el camino de antes del vuelo. Ahora Twinmap lo vuelve a planear desde donde estás. Nadie lo ha probado todavía en el juego de verdad.
- **Una lista de personajes larga.** Con más personajes de los que caben en la ventana, no se podía llegar a los últimos. Ahora la lista se desplaza.`,
    esMX: `### New

- **El calabozo en el que estás.** Dentro de un calabozo o de una banda, Ahora muestra la lista de sus jefes con su retrato, ala por ala. Un jefe que matas se oscurece. Haz clic en uno para ver lo que suelta, con la probabilidad cuando se conoce, y el + agrega un objeto a tu Lista de compras.
- **Registro de calabozos.** En el mismo lugar, Twinmap toma el tiempo de tu visita y cuenta los jefes, tus muertes y el oro que consigues. Para ver tus visitas anteriores, hasta 60 de cada personaje, abre Editar disposición y elige Agregar panel > Registro de calabozos. Una visita continúa después de una muerte o de un /reload. Termina cuando llevas media hora afuera, reinicias el calabozo o entras en otro. Todavía nadie probó los jefes y el registro en el juego real: si algo se ve mal, avísanos con Comentarios.
- **Panel Grupo.** En Agregar panel, Grupo muestra la lista de tus compañeros, en grupo o en banda: función, nivel, zona, a qué distancia están y quién está muerto, es un fantasma o se desconectó. Haz clic en uno para verlo en el mapa. La salud no aparece, porque el juego se la oculta a los addons en combate. Todavía nadie lo probó en el juego real: si algo se ve mal, avísanos con Comentarios.
- **Panel Amigos.** En Agregar panel, Amigos muestra quién está jugando Forever en este momento, del juego y de Battle.net: personaje, nivel, zona, ausente u ocupado. El addon nunca envía su BattleTag ni su nombre real, y solo lee la lista mientras tienes el panel. Todavía nadie lo probó en el juego real: si algo se ve mal, avísanos con Comentarios.
- **Cuándo sale el barco.** Cada muelle del mapa ahora dice cuándo llega y cuándo sale su barco o su zepelín, con una cuenta regresiva. Un ~ indica una estimación: toma ese barco una vez, y Twinmap corrige su horario durante un día. El camino que Twinmap planea para ti espera al barco el tiempo que de verdad tarda. Todavía nadie lo probó en el juego real: si algo se ve mal, avísanos con Comentarios.
- **Dos idiomas más.** Twinmap ahora habla Português (Brasil) y 繁體中文, tanto la aplicación como el addon. Elige el tuyo en Opciones > General. Si algo suena mal en tu idioma, avísanos con Comentarios.
- **Cofres para forzar.** Filtros > Recursos > Ganzúa muestra 597 lugares con cofres y cajas cerrados, con la habilidad que piden cuando se conoce. Está activado para los pícaros y desactivado para las demás clases.
- **Las áreas de misión como las dibuja el juego.** En Opciones > Apariencia > Objetivos, elige Áreas del juego para ver las áreas azules del mapa del propio juego. Gracias a jdrobertso.
- **Los objetivos en la lista de misiones.** En el mismo lugar, Mostrar los objetivos en la lista de misiones los pone debajo de cada misión, y Mostrar el progreso al pasar el mouse agrega su conteo cuando dejas el puntero sobre una misión. Los dos están desactivados hasta que los actives. Gracias a jdrobertso.
- **Tu lista de misiones, a tu manera.** El botón al final del título de Misiones pone primero las de nivel más bajo, y oculta las misiones por hacer, por entregar o por aceptar, o la experiencia. Solo cambia la lista: el mapa tiene sus propios Filtros.
- **Experiencia lista para entregar.** Una franja amarilla en la barra de experiencia muestra cuánta experiencia dan tus misiones terminadas, con el número arriba. El mismo menú de Misiones la desactiva.
- **PathLab.** Con este addon en el juego, y sin Shortest Path Forever, PathLab te guía hasta el punto o por la ruta que eliges en Twinmap, y el mapa dibuja el camino que encontró.

### Changed

- **Misiones moradas.** Los signos ! y ? de una misión de calabozo o de banda ahora son morados en el mapa. Con Questie, también los de las misiones por aceptar.
- **Paneles pequeños.** Personaje, Bolsas, Banco, Talentos y Próxima parada ahora se hacen más pequeños, hasta el 70%, antes de desplazarse. Personaje cabe completo en un cuadrado pequeño.
- **Shortest Path Forever 1.62.8.** Twinmap tiene los recorridos a pie más nuevos de este addon. Encuentra algunos que faltaban, como la entrada a la Torre de Azora, y lee los archivos de la nueva versión.
- **Un libro de la biblioteca más.** Guía de cuidado de mascotas demoníacas para el ludita común, en el Pantano de las Penas, desaparece del mapa cuando lo entregas, como los demás.
- **Una franja más gruesa en Mac.** La línea que dibuja el addon ahora tiene dos píxeles de grosor en Mac, porque macOS puede cubrir o mezclar el primero. En Windows y Linux sigue teniendo uno.

### Fixed

- **Conexión perdida en Mac.** En una ventana, o en pantalla completa con una resolución más baja, Twinmap podía quedarse sin conexión, o perderla mientras jugabas hasta que lo abrías de nuevo. Ahora encuentra ahí la franja, y la vuelve a buscar cuando la pierde. La pantalla completa en una MacBook con muesca todavía no se probó.
- **Conexión perdida con algunos tamaños.** Cuando el juego dibuja a un tamaño menor que su ventana, Twinmap no podía leer la franja. Ahora prueba todos los anchos.
- **El camino después de un vuelo.** Al aterrizar, el mapa podía conservar el camino de antes del vuelo. Ahora Twinmap lo vuelve a planear desde donde estás. Todavía nadie lo probó en el juego real.
- **Una lista de personajes larga.** Con más personajes de los que caben en la ventana, no se podía llegar a los últimos. Ahora la lista se desplaza.`,
    ptBR: `### New

- **A masmorra em que você está.** Dentro de uma masmorra ou de um raide, Agora lista os chefes com os retratos, ala por ala. Um chefe que você mata escurece. Clique em um para ver o saque dele, com a chance onde ela é conhecida, e o + coloca um item na sua Lista de compras.
- **Registro de masmorras.** No mesmo lugar, o Twinmap marca o tempo da sua visita e conta os chefes, as suas mortes e o ouro que você saqueia. Para ver as visitas passadas, até 60 de cada personagem, abra Editar layout e escolha Adicionar painel > Registro de masmorras. Uma visita continua depois de uma morte ou de um /reload. Ela termina quando você passa meia hora fora, reinicia a masmorra ou entra em outra. Ninguém testou ainda os chefes e o registro no jogo de verdade: se algo parecer errado, conte para a gente em Feedback.
- **Painel Grupo.** Em Adicionar painel, Grupo lista os seus companheiros, em grupo ou em raide: função, nível, zona, a que distância estão e quem está morto, é fantasma ou está desconectado. Clique em um para ver onde está no mapa. A vida não aparece, porque o jogo a esconde dos addons em combate. Ninguém testou ainda no jogo de verdade: se algo parecer errado, conte para a gente em Feedback.
- **Painel Amigos.** Em Adicionar painel, Amigos lista quem está jogando Forever agora, do jogo e do Battle.net: personagem, nível, zona, ausente ou ocupado. O addon nunca envia o BattleTag nem o nome real deles, e só lê a lista enquanto você tem o painel. Ninguém testou ainda no jogo de verdade: se algo parecer errado, conte para a gente em Feedback.
- **Quando o navio parte.** Cada cais do mapa agora diz quando o navio ou o zepelim chega e parte, em contagem regressiva. Um ~ indica uma estimativa: pegue esse navio uma vez, e o Twinmap acerta o horário dele por um dia. O caminho que o Twinmap planeja para você espera o navio pelo tempo que ele leva de verdade. Ninguém testou ainda no jogo de verdade: se algo parecer errado, conte para a gente em Feedback.
- **Mais dois idiomas.** O Twinmap agora fala Português (Brasil) e 繁體中文, no aplicativo e no addon. Escolha o seu em Opções > Geral. Se algo soar errado no seu idioma, conte para a gente em Feedback.
- **Baús para arrombar.** Filtros > Recursos > Arrombamento mostra 597 lugares de baús e cofres trancados, com a perícia que pedem onde ela é conhecida. Fica ativado para ladinos e desativado para todas as outras classes.
- **As áreas de missão como o jogo as desenha.** Em Opções > Aparência > Objetivos, escolha As áreas do jogo para ver as áreas azuis do mapa do próprio jogo. Agradecemos a jdrobertso.
- **Objetivos na lista de missões.** No mesmo lugar, Mostrar os objetivos na lista de missões coloca os objetivos embaixo de cada missão, e Mostrar o progresso ao passar o mouse acrescenta a contagem quando você deixa o ponteiro sobre uma missão. Os dois ficam desativados até você ativar. Agradecemos a jdrobertso.
- **Sua lista de missões, do seu jeito.** O botão no fim do título Missões coloca primeiro o nível mais baixo, e esconde as missões a fazer, a entregar ou a aceitar, ou a EXP. Ele muda só a lista: o mapa tem os próprios Filtros.
- **EXP pronta para entregar.** Uma faixa amarela na barra de experiência mostra quanta EXP as suas missões concluídas dão, com o número acima. O mesmo menu de Missões a desativa.
- **PathLab.** Com este addon no jogo, e sem o Shortest Path Forever, o PathLab guia você até o ponto ou pela rota que você escolhe no Twinmap, e o mapa desenha o caminho que ele encontrou.

### Changed

- **Missões roxas.** O ! e o ? de uma missão de masmorra ou de raide agora são roxos no mapa. Com o Questie, isso vale também para as missões a aceitar.
- **Painéis pequenos.** Personagem, Bolsas, Banco, Talentos e Próxima parada agora ficam menores, até 70%, antes de precisar rolar. Personagem cabe inteiro em um quadrado pequeno.
- **Shortest Path Forever 1.62.8.** O Twinmap tem os caminhos a pé mais novos deste addon. Ele encontra alguns que faltavam, como a entrada da Torre de Azora, e lê os arquivos da nova versão.
- **Mais um livro da biblioteca.** Um Guia Ludita para Cuidar da sua Mascote Demoníaca, no Pântano das Mágoas, some do mapa depois que você o entrega, como os outros.
- **Uma faixa mais grossa no Mac.** A linha que o addon desenha agora tem dois pixels de espessura no Mac, porque o macOS pode cobrir ou misturar o primeiro. No Windows e no Linux ela continua com um.

### Fixed

- **Conexão perdida no Mac.** Em janela, ou em tela cheia com uma resolução mais baixa, o Twinmap podia ficar sem conexão, ou perdê-la enquanto você jogava até você abri-lo de novo. Agora ele encontra a faixa ali, e volta a procurá-la quando a perde. A tela cheia em um MacBook com notch ainda não foi testada.
- **Conexão perdida em alguns tamanhos.** Quando o jogo desenha em um tamanho menor que a janela, o Twinmap não conseguia ler a faixa. Agora ele tenta todas as larguras.
- **O caminho depois de um voo.** Depois do pouso, o mapa podia manter o caminho de antes do voo. Agora o Twinmap planeja de novo a partir de onde você está. Ninguém testou ainda no jogo de verdade.
- **Uma lista longa de personagens.** Com mais personagens do que cabem na janela, não dava para chegar aos últimos. Agora a lista rola.`,
    ruRU: `### New

- **Подземелье, в котором вы находитесь.** В подземелье или рейде «Сейчас» показывает список боссов с портретами, крыло за крылом. Убитый вами босс темнеет. Щелкните босса, чтобы увидеть его добычу, с шансом там, где он известен, а знак + добавляет предмет в «Список покупок».
- **Журнал подземелий.** Там же Twinmap засекает время прохождения и считает боссов, ваши смерти и добытое золото. Чтобы увидеть прошлые прохождения, до 60 для каждого персонажа, откройте «Изменить расположение» и выберите «Добавить панель» > «Журнал подземелий». Прохождение продолжается после смерти или /reload. Оно заканчивается, если вы полчаса были снаружи, сбросили подземелье или вошли в другое. Боссов и журнал в настоящей игре еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Панель «Группа».** В меню «Добавить панель» есть «Группа»: список ваших спутников в группе или рейде. Роль, уровень, зона, расстояние, а также кто мертв, стал призраком или не в сети. Щелкните спутника, чтобы увидеть его на карте. Здоровья там нет, потому что в бою игра скрывает его от аддонов. В настоящей игре это еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Панель «Друзья».** В меню «Добавить панель» есть «Друзья»: кто сейчас играет в Forever, из друзей в игре и в Battle.net. Персонаж, уровень, зона, отошел или занят. Аддон никогда не отправляет их BattleTag или настоящее имя и читает список, только пока у вас есть эта панель. В настоящей игре это еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Когда отходит корабль.** Каждый причал на карте теперь показывает, когда его корабль или дирижабль прибудет и отправится, с обратным отсчетом. Знак ~ означает оценку: прокатитесь на этом корабле один раз, и Twinmap уточнит его время на сутки. Путь, который Twinmap строит для вас, учитывает настоящее время ожидания корабля. В настоящей игре это еще никто не проверял: если что-то выглядит неверно, напишите нам через «Отзыв».
- **Еще два языка.** Twinmap теперь говорит на Português (Brasil) и 繁體中文, и приложение, и аддон. Выберите свой язык в разделе Параметры > Общие. Если что-то на вашем языке звучит неправильно, напишите нам через «Отзыв».
- **Сундуки для взлома.** В «Фильтрах», в разделе «Ресурсы», пункт «Вскрытие замков» показывает 597 мест с запертыми сундуками и ящиками, с требуемым навыком там, где он известен. Он включен для разбойников и выключен для всех остальных классов.
- **Области заданий, как их рисует игра.** В разделе Параметры > Внешний вид > Задачи выберите «Области игры», чтобы видеть синие области с карты самой игры. Спасибо jdrobertso.
- **Задачи в списке заданий.** Там же «Показывать задачи в списке заданий» выводит их под каждым заданием, а «Показывать ход выполнения при наведении» добавляет их счет, когда вы наводите указатель на задание. Оба пункта выключены, пока вы их не включите. Спасибо jdrobertso.
- **Список заданий на ваш вкус.** Кнопка в конце заголовка «Задания» ставит первыми задания самого низкого уровня и скрывает те, что нужно выполнить, сдать или взять, или опыт. Она меняет только список: у карты есть свои «Фильтры».
- **Опыт, готовый к сдаче.** Желтая полоска на шкале опыта показывает, сколько опыта дадут выполненные задания, а над ней стоит число. Отключить ее можно в том же меню «Заданий».
- **PathLab.** Если в игре есть этот аддон и нет Shortest Path Forever, PathLab ведет вас к точке или по маршруту, которые вы выбрали в Twinmap, а карта рисует найденный им путь.

### Changed

- **Фиолетовые задания.** Знаки ! и ? заданий подземелий и рейдов на карте теперь фиолетовые. С Questie это касается и заданий, которые можно взять.
- **Маленькие панели.** «Персонаж», «Сумки», «Банк», «Таланты» и «Следующая остановка» теперь сначала уменьшаются, до 70%, и только потом прокручиваются. «Персонаж» целиком помещается в небольшой квадрат.
- **Shortest Path Forever 1.62.8.** В Twinmap теперь более новые пешие пути этого аддона. Находятся пути, которых не хватало, например вход в Башню Азоры, и читаются файлы новой версии.
- **Еще одна библиотечная книга.** «Демонические питомцы: содержание и уход для луддитов» в Болоте Печали исчезает с карты, когда вы ее сдадите, как и остальные.
- **Полоса на Mac стала толще.** Линия, которую рисует аддон, на Mac теперь толщиной в два пикселя, потому что macOS может закрыть или смешать первый. В Windows и Linux она по-прежнему в один.

### Fixed

- **Потеря связи на Mac.** В окне или в полноэкранном режиме с более низким разрешением Twinmap могла оставаться без связи или терять ее во время игры, пока вы не открывали программу заново. Теперь она находит там полосу и ищет ее снова, если потеряет. Полноэкранный режим на MacBook с вырезом еще не проверяли.
- **Потеря связи при некоторых размерах.** Когда игра рисует изображение меньше своего окна, Twinmap не могла прочитать полосу. Теперь она пробует любую ширину.
- **Путь после полета.** После приземления на карте мог остаться путь, построенный до полета. Теперь Twinmap строит его заново от того места, где вы находитесь. В настоящей игре это еще никто не проверял.
- **Длинный список персонажей.** Если персонажей было больше, чем помещается в окне, до последних нельзя было добраться. Теперь список прокручивается.`,
    koKR: `### New

- **지금 있는 던전.** 던전이나 공격대 안에서는 현재에 그곳의 우두머리가 초상화와 함께 구역별로 표시됩니다. 처치한 우두머리는 어두워집니다. 우두머리를 클릭하면 떨어뜨리는 아이템이 나오고, 획득 확률은 알려진 경우에 표시됩니다. +를 누르면 아이템이 구매 목록에 추가됩니다.
- **던전 기록.** 같은 자리에서 Twinmap이 진행 시간을 재고 우두머리, 내 죽음, 획득한 골드를 셉니다. 캐릭터마다 최대 60개까지 남는 지난 기록을 보려면 배치 편집을 열고 패널 추가 > 던전 기록을 고르십시오. 죽거나 /reload를 해도 기록은 이어집니다. 30분 동안 밖에 있거나, 던전을 초기화하거나, 다른 던전에 들어가면 끝납니다. 우두머리 목록과 기록은 실제 게임에서 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **파티 패널.** 패널 추가의 파티는 파티나 공격대에 있는 동료를 목록으로 보여 줍니다. 역할, 레벨, 지역, 거리, 그리고 누가 죽었는지, 유령인지, 오프라인인지 알 수 있습니다. 동료를 클릭하면 지도에서 볼 수 있습니다. 전투 중에는 게임이 애드온에 생명력을 숨기므로 생명력은 나오지 않습니다. 실제 게임에서는 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **친구 패널.** 패널 추가의 친구는 게임 친구와 Battle.net 친구 중 지금 Forever를 플레이하는 사람을 보여 줍니다. 캐릭터, 레벨, 지역, 자리 비움 또는 다른 용무 중인지 알 수 있습니다. 애드온은 BattleTag나 실명을 절대 보내지 않으며, 이 패널이 있는 동안에만 목록을 읽습니다. 실제 게임에서는 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **배가 떠나는 시간.** 이제 지도의 모든 선착장에 배나 비행선이 언제 도착하고 떠나는지 남은 시간이 표시됩니다. ~는 추정 시간이라는 뜻입니다. 그 배를 한 번 타면 Twinmap이 하루 동안 시간을 바로잡습니다. Twinmap이 계획하는 길도 배를 실제로 기다려야 하는 만큼 기다립니다. 실제 게임에서는 아직 아무도 시험해 보지 못했습니다. 이상한 점이 있으면 의견 보내기로 알려 주십시오.
- **두 가지 언어 추가.** 이제 Twinmap의 앱과 애드온이 Português (Brasil)과 繁體中文을 지원합니다. 설정 > 일반에서 언어를 고르십시오. 어색한 표현이 있으면 의견 보내기로 알려 주십시오.
- **자물쇠를 딸 상자.** 필터 > 채집 > 자물쇠 따기에서 잠긴 상자와 금고가 있는 597곳을 볼 수 있으며, 필요한 숙련도는 알려진 경우에 표시됩니다. 도적에게는 켜져 있고 다른 모든 직업에게는 꺼져 있습니다.
- **게임이 그리는 그대로의 퀘스트 구역.** 설정 > 모양 > 임무에서 게임의 구역을 고르면 게임 지도의 파란 구역이 그대로 보입니다. jdrobertso 님께 감사드립니다.
- **퀘스트 목록의 임무.** 같은 곳에서 퀘스트 목록에 임무 표시를 켜면 각 퀘스트 아래에 임무가 나오고, 마우스를 올리면 진행 상황 표시를 켜면 퀘스트에 마우스를 올렸을 때 진행 수치가 함께 나옵니다. 둘 다 직접 켜기 전에는 꺼져 있습니다. jdrobertso 님께 감사드립니다.
- **내 방식대로 보는 퀘스트 목록.** 퀘스트 제목 끝의 버튼으로 가장 낮은 레벨을 먼저 놓거나, 진행할 퀘스트, 완료할 퀘스트, 받을 퀘스트, 경험치를 숨길 수 있습니다. 목록만 바뀌며, 지도에는 따로 필터가 있습니다.
- **받을 준비가 된 경험치.** 경험치 막대의 노란 줄이 완료한 퀘스트로 받을 경험치를 보여 주고, 그 위에 숫자가 나옵니다. 퀘스트의 같은 메뉴에서 끌 수 있습니다.
- **PathLab.** 게임에 이 애드온이 있고 Shortest Path Forever가 없으면, PathLab이 Twinmap에서 고른 지점이나 경로로 안내하고 지도는 PathLab이 찾은 길을 그립니다.

### Changed

- **보라색 퀘스트.** 이제 던전이나 공격대 퀘스트의 !와 ?가 지도에서 보라색입니다. Questie가 있으면 받을 수 있는 퀘스트에도 적용됩니다.
- **작은 패널.** 이제 캐릭터, 가방, 은행, 특성, 다음 경유지는 스크롤되기 전에 70%까지 작아집니다. 캐릭터는 작은 정사각형 안에 전부 들어갑니다.
- **Shortest Path Forever 1.62.8.** Twinmap에 이 애드온의 더 새로운 걷는 길이 들어 있습니다. 아조라의 탑으로 들어가는 길처럼 없던 길을 찾고, 새 버전의 파일을 읽습니다.
- **도서관 책 한 권 추가.** 슬픔의 늪에 있는 "루디트의 악마 소환수 관리법"도 다른 책처럼 반납하면 지도에서 사라집니다.
- **Mac에서 더 두꺼워진 띠.** macOS가 첫 번째 픽셀을 가리거나 섞을 수 있어서, 애드온이 그리는 선은 이제 Mac에서 두 픽셀 두께입니다. Windows와 Linux에서는 그대로 한 픽셀입니다.

### Fixed

- **Mac에서 끊기는 연결.** 창 모드나 더 낮은 해상도의 전체 화면에서 Twinmap이 연결되지 않거나, 플레이 중에 연결이 끊겨 다시 열 때까지 돌아오지 않을 수 있었습니다. 이제 그런 경우에도 띠를 찾고, 놓치면 다시 찾습니다. 노치가 있는 MacBook의 전체 화면에서는 아직 시험해 보지 못했습니다.
- **일부 크기에서 끊기는 연결.** 게임이 창보다 작은 크기로 그릴 때 Twinmap이 띠를 읽지 못했습니다. 이제 모든 너비를 시도합니다.
- **비행 후의 길.** 착륙한 뒤에도 지도에 비행 전의 길이 남아 있을 수 있었습니다. 이제 Twinmap이 지금 있는 곳에서 길을 다시 계획합니다. 실제 게임에서는 아직 아무도 시험해 보지 못했습니다.
- **긴 캐릭터 목록.** 캐릭터가 창에 들어가는 것보다 많으면 마지막 캐릭터들을 고를 수 없었습니다. 이제 목록이 스크롤됩니다.`,
    zhCN: `### New

- **你所在的地下城。**在地下城或团队副本中，“当前”会按区域列出其中的首领和头像。你击杀的首领会变暗。点击一个首领可以查看它的掉落，已知几率时也会显示，点击+可以把物品加入“购物清单”。
- **地下城记录。**在同一个地方，Twinmap会为你这一趟计时，并统计首领、你的死亡次数和拾取的金币。要查看以前的记录（每个角色最多60条），请打开“编辑布局”，选择“添加面板”>“地下城记录”。死亡或/reload之后，这一趟会继续。离开半小时、重置地下城或进入另一个地下城后，这一趟就结束。首领列表和记录目前还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **“小队”面板。**在“添加面板”中，“小队”会列出你在小队或团队中的队友：职责、等级、区域、距离，以及谁已死亡、是灵魂状态或离线。点击一个队友可以在地图上查看。其中没有生命值，因为战斗中游戏不向插件透露。目前还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **“好友”面板。**在“添加面板”中，“好友”会列出现在正在玩Forever的游戏好友和战网好友：角色、等级、区域、离开或忙碌。插件绝不会发送他们的BattleTag或真实姓名，而且只有在你使用这个面板时才会读取列表。目前还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **船什么时候开。**地图上的每个码头现在都会倒计时显示船或飞艇何时到达、何时离开。~表示这是估计时间：乘坐一次那艘船，Twinmap就会在一天内使用校准后的时间。Twinmap为你规划的路线也会按实际需要的时间等船。目前还没有人在真正的游戏中试过：如果有什么不对，请通过“反馈”告诉我们。
- **新增两种语言。**Twinmap的应用和插件现在支持Português (Brasil)和繁體中文。请在“设置”>“常规”中选择你的语言。如果你的语言中有读起来不对的地方，请通过“反馈”告诉我们。
- **可以开锁的箱子。**“筛选”>“采集”>“开锁”会显示597处上锁的箱子和保险箱，已知所需技能时也会显示。潜行者默认开启，其他职业默认关闭。
- **游戏原样的任务区域。**在“设置”>“外观”>“任务目标”中选择“游戏的区域”，就能看到游戏自带地图上的蓝色区域。感谢jdrobertso。
- **任务列表中的目标。**在同一个地方，“在任务列表中显示任务目标”会把目标列在每个任务下面，“悬停时显示进度”会在你把鼠标停在任务上时显示完成数量。两者默认关闭，需要你自己开启。感谢jdrobertso。
- **按你的方式显示任务列表。**“任务”标题末尾的按钮可以把等级最低的排在前面，也可以隐藏待完成、待交付或可接受的任务，或者经验值。它只改变列表：地图有自己的“筛选”。
- **可以领取的经验值。**经验条上的黄色条纹显示你已完成的任务会给多少经验值，数字显示在上方。在“任务”的同一个菜单中可以关闭。
- **PathLab。**如果游戏中装有这个插件，而没有Shortest Path Forever，PathLab会带你前往你在Twinmap中选择的地点或路线，地图则会画出它找到的路。

### Changed

- **紫色的任务。**地下城或团队副本任务的!和?现在在地图上是紫色的。装有Questie时，可接受的任务也是如此。
- **小面板。**“角色”、“背包”、“银行”、“天赋”和“下一个途经点”现在会先缩小，最小到70%，然后才需要滚动。“角色”可以完整放进一个小方块。
- **Shortest Path Forever 1.62.8。**Twinmap现在使用这个插件更新的步行路径。它能找到一些以前缺少的路，例如进入阿祖拉之塔的路，并能读取新版本的文件。
- **多一本图书馆书籍。**悲伤沼泽的《守旧者的恶魔宠物照护指南》在你上交后会从地图上消失，和其他书一样。
- **Mac上更粗的信号条。**插件画的线在Mac上现在有两个像素粗，因为macOS可能会遮住或混合第一个像素。在Windows和Linux上仍然是一个像素。

### Fixed

- **Mac上连接中断。**在窗口模式下，或以较低分辨率全屏时，Twinmap可能一直没有连接，或者在你玩的时候断开，直到你重新打开它。现在它能在这些情况下找到信号条，丢失后也会重新寻找。带刘海的MacBook全屏时还没有人试过。
- **某些尺寸下连接中断。**当游戏画面的绘制尺寸小于窗口时，Twinmap无法读取信号条。现在它会尝试所有宽度。
- **飞行之后的路线。**降落后，地图可能仍保留飞行前的路线。现在Twinmap会从你所在的位置重新规划。目前还没有人在真正的游戏中试过。
- **很长的角色列表。**当角色多到窗口放不下时，无法选到最后几个。现在列表可以滚动。`,
    zhTW: `### New

- **你所在的地城。**在地城或團隊副本裡，「目前」會依區域列出其中的首領和頭像。你擊殺的首領會變暗。點擊一個首領可以查看牠的戰利品，已知機率時也會顯示，按+可以把物品加入「購物清單」。
- **地城紀錄。**在同一個地方，Twinmap會為你這一趟計時，並統計首領、你的死亡次數和拾取的金錢。想看以前的紀錄（每個角色最多60筆），請打開「編輯版面」，選擇「新增面板」>「地城紀錄」。死亡或/reload之後，這一趟會繼續。離開半小時、重置地城或進入另一個地城後，這一趟就結束。首領列表和紀錄目前還沒有人在真正的遊戲中試過：如果有什麼不對，請用「意見回饋」告訴我們。
- **「隊伍」面板。**在「新增面板」裡，「隊伍」會列出你在隊伍或團隊中的隊友：角色職責、等級、地區、距離，以及誰已經死亡、是靈魂狀態或離線。點擊一位隊友可以在地圖上查看。裡面沒有生命力，因為戰鬥中遊戲不會告訴插件。目前還沒有人在真正的遊戲中試過：如果有什麼不對，請用「意見回饋」告訴我們。
- **「好友」面板。**在「新增面板」裡，「好友」會列出現在正在玩Forever的遊戲好友和Battle.net好友：角色、等級、地區、離開或忙碌。插件絕不會傳送他們的BattleTag或真實姓名，而且只有在你使用這個面板時才會讀取名單。目前還沒有人在真正的遊戲中試過：如果有什麼不對，請用「意見回饋」告訴我們。
- **船什麼時候開。**地圖上的每個碼頭現在都會倒數顯示船或飛艇何時抵達、何時離開。~表示這是估計時間：搭一次那艘船，Twinmap就會在一天內使用校正後的時間。Twinmap為你規劃的路線也會依實際需要的時間等船。目前還沒有人在真正的遊戲中試過：如果有什麼不對，請用「意見回饋」告訴我們。
- **新增兩種語言。**Twinmap的應用程式和插件現在支援Português (Brasil)和繁體中文。請在「設定」>「一般」選擇你的語言。如果你的語言裡有讀起來不對的地方，請用「意見回饋」告訴我們。
- **可以開鎖的箱子。**「篩選」>「採集」>「開鎖」會顯示597處上鎖的箱子和保險箱，已知所需技能時也會顯示。盜賊預設開啟，其他職業預設關閉。
- **和遊戲一樣的任務區域。**在「設定」>「外觀」>「目標」選擇「遊戲的區域」，就能看到遊戲本身地圖上的藍色區域。感謝jdrobertso。
- **任務列表中的目標。**在同一個地方，「在任務列表中顯示目標」會把目標列在每個任務下面，「游標移到上面時顯示進度」會在你把游標停在任務上時加上完成數量。兩者預設關閉，需要你自己開啟。感謝jdrobertso。
- **照你的方式顯示任務列表。**「任務」標題末端的按鈕可以把等級最低的排在前面，也可以隱藏待完成、可回報或可接的任務，或是經驗值。它只改變列表：地圖有自己的「篩選」。
- **可以領取的經驗值。**經驗條上的黃色條紋顯示你已完成的任務會給多少經驗值，數字顯示在上方。在「任務」的同一個選單中可以關閉。
- **PathLab。**如果遊戲中有這個插件，而沒有Shortest Path Forever，PathLab會帶你前往你在Twinmap中選擇的地點或路線，地圖則會畫出它找到的路。

### Changed

- **紫色的任務。**地城或團隊副本任務的!和?現在在地圖上是紫色的。有Questie時，可接的任務也一樣。
- **小面板。**「角色」、「背包」、「銀行」、「天賦」和「下一站」現在會先縮小，最小到70%，然後才需要捲動。「角色」可以完整放進一個小方塊。
- **Shortest Path Forever 1.62.8。**Twinmap現在使用這個插件較新的步行路徑。它能找到一些以前缺少的路，例如進入阿祖拉之塔的路，也能讀取新版本的檔案。
- **多一本圖書館書籍。**悲傷沼澤的「守舊者的惡魔寵物照護指南」在你交出後會從地圖上消失，和其他書一樣。
- **Mac上較粗的訊號條。**插件畫的線在Mac上現在有兩個像素粗，因為macOS可能會遮住或混合第一個像素。在Windows和Linux上仍然是一個像素。

### Fixed

- **Mac上連線中斷。**在視窗模式下，或以較低解析度全螢幕時，Twinmap可能一直沒有連線，或是在你玩的時候斷線，直到你重新開啟它。現在它能在這些情況下找到訊號條，遺失後也會重新尋找。有瀏海的MacBook全螢幕時還沒有人試過。
- **某些尺寸下連線中斷。**當遊戲畫面的繪製尺寸小於視窗時，Twinmap無法讀取訊號條。現在它會嘗試所有寬度。
- **飛行之後的路線。**降落後，地圖可能仍保留飛行前的路線。現在Twinmap會從你所在的位置重新規劃。目前還沒有人在真正的遊戲中試過。
- **很長的角色列表。**當角色多到視窗放不下時，無法選到最後幾個。現在列表可以捲動。`,
  },
  go: {
    'Two more languages.': 'settings',
    'Footlockers to pick.': 'layers',
    'Quest areas as the game draws them.': 'settings',
    'Objectives in the quest list.': 'settings',
    'Your quest list, your way.': 'now',
    'XP ready to hand in.': 'now',
  },
} satisfies News
