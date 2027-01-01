// El español de Latinoamérica de las opciones: the notes on every key are in en/settings.ts.
export default {
  // The game's menu entry is "Opciones" (GS GAMEMENU_OPTIONS), not "Configuración".
  title: 'Opciones',
  categories: {
    label: 'Categorías',
    general: 'General',
    appearance: 'Apariencia',
    graphics: 'Gráficos',
    game: 'Juego y addons',
    privacy: 'Privacidad',
    about: 'Acerca de Twinmap',
  },

  gameFolder: {
    title: 'Carpeta del juego',
    notFound: 'No encontrada',
    change: 'Cambiar carpeta',
    choose: 'Elegir la carpeta del juego',
  },

  distances: {
    label: 'Distancias',
    yards: 'Yardas',
    metres: 'Metros',
  },

  layout: {
    label: 'Mapa',
    left: 'A la izquierda',
    right: 'A la derecha',
    hint: 'M lo cambia de lado en cualquier momento.',
    custom: 'Tu disposición coloca el mapa: muévelo con {edit}.',
  },

  appearanceTabs: {
    map: 'Mapa',
    themes: 'Temas',
  },

  themes: {
    lines: {
      dusk: 'Azul noche, el dorado de las estrellas, una franja de cielo arriba.',
      twinmap: 'Bronce, piedra y la tipografía serif del logo. Como siempre.',
      slate: 'Plano y oscuro, bordes delgados, un solo color de acento.',
    },
    soon: 'Más temas en las siguientes versiones',
  },

  accent: {
    label: 'Color de acento',
    theme: 'El del tema',
    faction: 'Mi facción',
    class: 'Mi clase',
    own: 'Otro color',
    hint: 'Títulos, la sección que se muestra y lo que está activo. Los colores de misiones, objetivos y servicios no cambian.',
  },

  density: {
    label: 'Densidad',
    normal: 'Normal',
    compact: 'Compacta',
    hint: 'La compacta muestra más filas en un panel: filas y títulos más bajos.',
  },

  mapLook: {
    label: 'Mapa 2D',
    tiles: 'Minimapa',
    parchment: 'Mapa del mundo',
    hint: 'Como mapa del mundo se dibuja igual que el mapa del juego, con cada zona explorada y sin los nombres de lugares de Twinmap. La vista 3D mantiene el minimapa.',
  },

  again: {
    label: 'Volver a tu personaje',
    after10: 'Después de 10 segundos',
    after30: 'Después de 30 segundos',
    after60: 'Después de 1 minuto',
    after0: 'Nunca',
    hint: 'Con «Seguir» activado, cuando mueves el mapa y luego dejas de tocarlo. Con «Seguir» desactivado, el mapa se queda donde lo pongas.',
  },

  roads: {
    label: 'Recorridos a pie',
    balanced: 'Equilibrados',
    prefer: 'Preferir caminos',
    hint: 'Con «Preferir caminos» siguen más los caminos, aunque sean un poco más largos. Las distancias a pie también lo toman en cuenta.',
  },

  arrow: {
    title: 'Flecha',
    colour: 'Color',
    size: 'Tamaño',
    default: 'Predeterminado',
  },

  you: {
    label: 'Tú en la vista 3D',
    arrow: 'Flecha',
    both: 'Flecha y personaje',
    character: 'Personaje',
    hint: 'De cerca verás a tu personaje con lo que trae puesto. Desde más lejos, y mientras se prepara, verás la flecha.',
  },

  face: {
    title: 'El rostro de tu personaje',
    get: 'Pedirlo a Blizzard',
    asking: 'Consultando a Blizzard',
    got: 'De Blizzard, {ago}',
    again: 'Pedir otra vez',
    remove: 'Quitar',
    start: 'En 3D, {name} tiene un rostro inicial de su raza. Blizzard conoce su rostro y su cabello reales. Twinmap solo los pide si presionas el botón y dices que sí.',
    kept: 'Después de ir a la peluquería, cierra sesión en el juego y pídelo otra vez. Blizzard le permite a Twinmap guardar el rostro 30 días: el {date} se borra y puedes volver a pedirlo.',
    region: 'Twinmap todavía no conoce la región de este personaje. Entra una vez al juego con él mientras Twinmap está abierto.',
    elsewhere: 'Solo funciona con personajes de las regiones EU y US.',
    fails: {
      notFound: 'Blizzard no tiene ningún personaje con este nombre, o está oculto. Si es nuevo, cierra sesión en el juego una vez. Si está oculto, permite que se compartan tus datos de juego en la sección Privacidad de tu cuenta de Battle.net. Luego vuelve a intentarlo.',
      tooMany: 'Demasiadas solicitudes. Vuelve a intentarlo en una hora.',
      off: 'Por ahora está desactivado. Vuelve a intentarlo otro día.',
      busy: 'Demasiados jugadores lo están pidiendo en este momento. Vuelve a intentarlo más tarde.',
      noAnswer: 'No hay respuesta. Revisa tu conexión a internet y vuelve a intentarlo.',
    },
    ask: {
      title: '¿Pedirle a Blizzard el rostro de {name}?',
      sends: 'Twinmap envía el nombre, el apellido y la región ({region}) de este personaje a nuestro servidor. El servidor le pide a Blizzard su raza, su sexo, su rostro y su cabello, y no guarda copia del nombre ni de la respuesta.',
      gets: 'Recibes el personaje como estaba la última vez que cerraste sesión en el juego. La respuesta se queda en esta computadora, 30 días como máximo. Un personaje oculto en la sección Privacidad de tu cuenta de Battle.net no se encuentra.',
      later: 'Twinmap solo vuelve a preguntar si presionas "{again}". "{remove}", en Opciones, borra la respuesta. Twinmap no está afiliado a Blizzard ni respaldado por Blizzard.',
      full: 'Todos los detalles',
      yes: 'Sí, pedirlo a Blizzard',
      no: 'No, gracias',
    },
  },

  icons: {
    label: 'Íconos del mapa',
    game: 'Juego',
    hint: 'Para misiones disponibles, misiones para entregar y objetivos. Donde los íconos elegidos no tienen uno, se muestra el de Twinmap.',
  },

  iconSize: {
    label: 'Tamaño de los íconos',
    hint: 'Para misiones, objetivos, PNJ, minerales, hierbas y los demás íconos del mapa. Los jefes y Mis marcadores se quedan como están.',
  },

  objectives: {
    label: 'Objetivos',
    icons: 'Íconos',
    areas: 'Áreas',
    game: 'Áreas del juego',
    hint: 'Las áreas, como en el mapa del juego, se dibujan alrededor de los lugares donde Questie ubica cada objetivo. Las áreas del juego son las que dibuja su propio mapa.',
    tips: 'Mostrar el progreso al pasar el mouse',
    list: 'Mostrar los objetivos en la lista de misiones',
    listHint: 'Los signos - y + junto a una misión ocultan y muestran sus objetivos en la lista.',
  },

  graphics: {
    quality: 'Calidad',
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
    custom: 'Personalizada',
    qualityHint: 'Ajusta todo lo de abajo a la vez. Al cambiar una opción, pasa a Personalizada.',
    view3d: 'Vista 3D',
    damaged: 'Algunos archivos del juego están dañados en esta PC ({count}), por eso aquí faltan algunos edificios y objetos. Para repararlos: Battle.net, el engrane junto a Jugar, Explorar y reparar.',
    buildings: 'Edificios',
    cost: 'Cada opción consume memoria y tiempo de la tarjeta gráfica. Se guarda en esta ventana: el celular o la tableta guardan su propia elección.',
    trees: 'Árboles',
    density: 'Cuántos árboles',
    few: 'Pocos',
    some: 'Algunos',
    many: 'Muchos',
    treesHint: 'Los bosques densos se aclaran y no se dibujan hojas alrededor del personaje: el suelo y los caminos se ven.',
    objects: 'Objetos',
    objectsHint: 'Cercas, carretas, faroles, tiendas, braseros.',
    npcs: 'PNJ',
    npcsHint: 'Personajes y criaturas de misiones y servicios, de cerca.',
    npcsMove: 'PNJ animados',
    npcsMoveHint: 'Se mueven como en el juego, y tu personaje también. Mientras haya alguno a la vista, la vista 3D trabaja un poco más.',
    ground: 'Textura del suelo de cerca',
    groundHint: 'De cerca, el suelo se dibuja con las texturas del juego y se ve nítido.',
    daynight: 'Día y noche',
    daynightHint: 'La luz sigue la hora del día en el juego y por la noche se encienden las ventanas. El anillo bajo el nombre de la zona mueve el sol; un clic vuelve a la hora del juego.',
    dungeons: 'Calabozo 3D (experimental)',
    dungeonsHint: 'Calabozos y bandas en la vista 3D, con las salas abiertas desde arriba. Aún en construcción: puede verse mal o ir lenta.',
    memory: 'Memoria de la tarjeta gráfica: {amount}',
    amount: 'unos {mb} MB',
    costMb: '+{mb} MB',
    card: 'Tarjeta gráfica',
  },

  window: {
    onTop: 'Mantener Twinmap sobre las demás ventanas',
    textSize: 'Tamaño del texto',
    gpu: 'Usar aceleración por hardware',
    gpuHint: 'Desactívala si el mapa parpadea o se queda en negro. Sin ella, la vista 3D es más lenta.',
    restartNeeded: 'Se aplica al reiniciar Twinmap.',
    restartNow: 'Reiniciar ahora',
  },

  phone: {
    title: 'Celular y tableta',
    share: 'Mostrar el mapa en mis otros dispositivos',
    codeLabel: 'La dirección de al lado, como código para la cámara del celular',
    scan: 'Escanea el código o abre',
    homeOnly: 'Solo para dispositivos en la red de tu casa. Es posible que Windows te pida una vez que lo permitas.',
  },

  participate: {
    share: 'Compartir datos anónimos sobre el mundo de Forever',
    // Rares are "Raro" on the game's map legend. Chat is "Chat", as in the game.
    what: 'Desactivado mientras no lo actives. Twinmap envía lo que le ayuda a ubicarte mejor dentro de los calabozos y a completar lo que le falta al mapa: el minimapa dentro de los calabozos, dónde mueren los jefes y los enemigos raros, las entradas de los calabozos, lo que enseñan los instructores, las criaturas, objetos y misiones que Questie no conoce, y los propios errores de Twinmap. Nunca un nombre, un personaje, una cuenta, el chat ni el resto de tu pantalla. Si lo desactivas, ya no se envía nada.',
    shareAh: 'Escanear la casa de subastas y compartir sus precios',
    shareAhWhat: 'Para los servidores chinos, cuyos precios Blizzard no publica. Desactivado mientras no lo actives. El addon escanea la casa de subastas cuando la abres, durante un minuto aproximadamente y como máximo cada 15 minutos; Twinmap envía números de objeto, precios mínimos, cantidades, la hora y la casa de subastas. Nunca un nombre: ni el tuyo, ni el de tus personajes, ni el de un vendedor. Si lo desactivas, el addon deja de escanear.',
  },
  updates: {
    title: 'Actualizaciones',
    on: 'Buscar nuevas versiones',
    what: 'Activado mientras no lo desactives. Al iniciarse, y cada pocas horas mientras sigue abierto, Twinmap le pregunta a GitHub si hay una versión más reciente, sin decirle nada de ti. Desactivado: Twinmap ya no se actualiza solo, y las nuevas versiones las descargas de twinmap.app.',
  },

  found: {
    inFolder: 'Encontrado en la carpeta',
    // The game says "addon" in its texts (GS DISABLE_ADDONS "Desactivar addons").
    addon: 'Addon Twinmap Forever',
    questie: 'PNJ, servicios y misiones',
    installed: 'Instalado',
    get: 'Descargar de CurseForge',
    map: 'Mapa',
    mapLooking: 'Buscando',
    mapNoGame: 'Esperando la carpeta del juego',
    // No space before %, as Intl es-MX writes it.
    mapBuilding: 'Generando, {percent}%',
    // Masculine: it is "el mapa".
    mapFailed: 'No generado: {message}',
    mapReady: 'Listo, juego {version}',
  },

  addons: {
    title: 'Addons con algo para Twinmap',
    error: 'Detenido por un error: en el juego, /twinmap api dice cuál.',
    hint: 'Sus paneles están en {edit} > {add}, y sus líneas de datos, en el panel {feeds}. Lo que envían se queda en tus dispositivos. Un addon desactivado aquí no envía nada.',
  },

  // Worded as settings.far in en/settings.ts. Maestro de vuelo as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); piso as map.corner.levels.
  far: {
    title: 'En calabozos y bandas',
    on: 'Posición exacta en calabozos y bandas',
    what: 'Twinmap calcula dónde estás a partir de hacia dónde señala el juego a los maestros de vuelo en tu pantalla, o la toma de MapUtils o Dungeon Maps Navigation si los usas: con uno o dos metros de margen, y el piso en el que estás. Mientras Twinmap la busca, la flecha del juego hacia la misión que sigues se oculta; regresa cuando sales. Desactivado: la posición sale solo del minimapa.',
  },

  version: {
    updatesNextStart: 'Se actualiza sola. Una versión nueva encontrada con Twinmap abierta se instala la próxima vez que la abras. El addon se actualiza a través de CurseForge.',
    report: 'Reportar un error o una idea',
    firstRun: 'Repetir los primeros pasos',
  },

  keys: {
    // Key Bindings in the game: "Teclado" (GS KEY_BINDINGS).
    title: 'Teclado',
    layers: 'Filtros',
    follow: 'Activar o desactivar Seguir',
    north: 'El mapa gira con tu personaje, o el norte arriba',
    side: 'Mapa al otro lado del panel',
    spaces: 'Las secciones de arriba, de izquierda a derecha',
    fullScreen: 'Pantalla completa',
    ctrl: 'Ctrl',
    zoom: 'Tamaño del texto, también Ctrl y la rueda fuera del mapa',
    // "estas opciones": the page is called Opciones.
    close: 'Cierra una etiqueta, Filtros, estas opciones',
    arrows: 'Flechas',
    move: 'Mover el mapa y hacer zoom',
    // The game's short name of the button (GS KEY_BUTTON2 "Botón dcho. ratón"): the drag goes in turn.
    rightDrag: 'Botón dcho.',
    turn: 'Arrastrar para girar el mapa',
    // The game's "Barra espaciadora" (GS KEY_SPACE) is too long for a key cap.
    space: 'Espacio',
    label: 'Etiqueta en el centro del mapa',
  },

  about: {
    // Product and licence names stay as they are.
    what: 'Un mapa en vivo de World of Warcraft: Forever para tu segunda pantalla. Software libre bajo la GNU General Public License, versión 3. Se ofrece sin ninguna garantía.',
    notAffiliated: 'No está afiliado a Blizzard Entertainment ni cuenta con su respaldo. World of Warcraft es una marca comercial de Blizzard Entertainment, Inc.',
    built: {
      one: 'Creado con: la licencia de {count} proyecto incluido',
      many: 'Creado con: las licencias de los {count} proyectos incluidos',
      other: 'Creado con: las licencias de los {count} proyectos incluidos',
    },
    seeText: 'Ver el texto',
  },

  feedback: {
    title: 'Comentarios',
    // A GitHub issue is "reporte", as Latin American players say it.
    intro: '¿Encontraste un error o tienes una idea? Cuéntanos. Escribe aquí y presiona Enviar, abre un reporte en GitHub o escribe un correo. Verás cada palabra antes de que se envíe.',
    placeholder: 'Qué pasó o qué te gustaría',
    message: 'Tu mensaje',
    email: 'Tu correo, si quieres una respuesta',
    withLog: 'Adjuntar el registro',
    lost: 'Se perdió la conexión con el juego. El registro dice por qué, así que se adjunta: desmarca la casilla si no quieres enviarlo. Con tu correo podremos ayudarte.',
    fell: 'Algo en Twinmap se detuvo de forma inesperada. El registro puede decir por qué, así que se adjunta: desmarca la casilla si no quieres enviarlo. Con tu correo podremos ayudarte.',
    send: 'Enviar',
    sending: 'Enviando',
    github: 'Abrir reporte en GitHub',
    letter: 'Escribir un correo',
    sent: 'Enviado. Gracias.',
    delivers: 'Enviar hace llegar tu mensaje al desarrollador de Twinmap: el texto que escribiste, los detalles que se muestran aquí, tu correo si lo agregas y el registro si su casilla está marcada. No se envía nada hasta que presiones Enviar.',
    privacy: 'Privacidad',
    // The address goes after a colon, not after "a".
    noGithub: '¿No tienes cuenta de GitHub? Escríbenos en inglés o en italiano: {email}',
    details: 'Lo que Twinmap añade a tu mensaje',
    logCopy: 'Si es un error, el registro ayuda: es lo que Twinmap anota de lo que le pasa (inicio, juego encontrado, mapa, conexión). Adjúntalo a tu envío, o cópialo y pégalo en un reporte o un correo.',
    log: 'Si es un error, el registro ayuda: es lo que Twinmap anota de lo que le pasa (inicio, juego encontrado, mapa, conexión). Adjúntalo a tu envío.',
    copyDetails: 'Copiar detalles',
    copyLog: 'Copiar registro',
    copied: 'Copiado',
    close: 'Cerrar',
    letterTop: 'Qué pasó o qué te gustaría:',
    fails: {
      empty: 'Escribe primero tu mensaje.',
      tooLong: 'Tu mensaje es demasiado largo: {most} caracteres como máximo.',
      tooMany: 'Demasiados mensajes en poco tiempo. Espera un minuto y vuelve a enviarlo.',
      badEmail: 'La dirección de correo no parece válida.',
      notDelivered: 'No se pudo entregar el mensaje. Inténtalo más tarde o usa GitHub o el correo.',
      noAnswer: 'El servidor no responde. Revisa tu conexión y vuelve a enviarlo.',
    },
  },
}
