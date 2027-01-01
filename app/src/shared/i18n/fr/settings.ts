// Le français des options: les notes sur chaque clé sont dans en/settings.ts.
export default {
  // The game's menu entry is "Options" (GS GAMEMENU_OPTIONS), not "Réglages".
  title: 'Options',
  categories: {
    label: 'Catégories',
    general: 'Général',
    appearance: 'Apparence',
    graphics: 'Graphismes',
    game: 'Jeu et addons',
    privacy: 'Confidentialité',
    about: 'À propos de Twinmap',
  },

  gameFolder: {
    title: 'Dossier du jeu',
    notFound: 'Introuvable',
    change: 'Changer de dossier',
    choose: 'Choisir le dossier du jeu',
  },

  distances: {
    label: 'Distances',
    yards: 'Yards',
    metres: 'Mètres',
  },

  layout: {
    label: 'Carte',
    left: 'À gauche',
    right: 'À droite',
    hint: 'M la fait passer de l’autre côté à tout moment.',
    custom: 'Votre disposition place la carte : déplacez-la avec {edit}.',
  },

  appearanceTabs: {
    map: 'Carte',
    themes: 'Thèmes',
  },

  themes: {
    lines: {
      dusk: 'Bleu nuit, l’or des étoiles, une bande de ciel en haut.',
      twinmap: 'Bronze, pierre et l’empattement du logo. Comme depuis toujours.',
      slate: 'Plat et sombre, bordures fines, une seule couleur d’accent.',
    },
    soon: 'D’autres thèmes avec les prochaines versions',
  },

  accent: {
    label: 'Couleur d’accent',
    theme: 'Celle du thème',
    faction: 'Ma faction',
    class: 'Ma classe',
    own: 'Une autre couleur',
    hint: 'Titres, section affichée et éléments actifs. Les couleurs des quêtes, des objectifs et des services ne changent pas.',
  },

  density: {
    label: 'Densité',
    normal: 'Normale',
    compact: 'Compacte',
    hint: 'Compacte affiche plus de lignes dans un panneau : lignes et titres moins hauts.',
  },

  mapLook: {
    label: 'Carte 2D',
    tiles: 'Minicarte',
    parchment: 'Carte du monde',
    hint: 'En carte du monde, elle est dessinée comme la carte du jeu, chaque zone comme explorée, sans les noms de lieux de Twinmap. La vue 3D garde la minicarte.',
  },

  again: {
    label: 'Retour à votre personnage',
    after10: 'Après 10 secondes',
    after30: 'Après 30 secondes',
    after60: 'Après 1 minute',
    after0: 'Jamais',
    hint: 'Quand « Suivre » est activé et que vous déplacez la carte, puis n’y touchez plus. Quand « Suivre » est désactivé, la carte reste où vous l’avez mise.',
  },

  roads: {
    label: 'Chemins à pied',
    balanced: 'Équilibrés',
    prefer: 'Préférer les routes',
    hint: 'Avec « Préférer les routes », ils suivent davantage les routes, même s’ils sont un peu plus longs. Les distances à pied en tiennent compte aussi.',
  },

  arrow: {
    title: 'Flèche',
    colour: 'Couleur',
    size: 'Taille',
    default: 'Par défaut',
  },

  you: {
    label: 'Vous dans la vue 3D',
    arrow: 'Flèche',
    both: 'Flèche et personnage',
    character: 'Personnage',
    hint: "De près, votre personnage se tient là, avec ce qu'il porte. De plus loin, et pendant sa préparation, vous voyez la flèche.",
  },

  face: {
    title: 'Le visage de votre personnage',
    get: 'Le demander à Blizzard',
    asking: 'Demande à Blizzard en cours',
    got: 'Fourni par Blizzard, {ago}',
    again: 'Redemander',
    remove: 'Supprimer',
    start: 'En 3D, {name} a un visage de départ de sa race. Blizzard connaît son vrai visage et sa vraie coiffure. Twinmap ne les demande que si vous appuyez sur le bouton et dites oui.',
    kept: 'Après un passage au salon de coiffure, déconnectez-vous du jeu, puis redemandez. Blizzard permet à Twinmap de garder le visage 30 jours : le {date}, il est supprimé et vous pouvez le redemander.',
    region: 'Twinmap ne connaît pas encore la région de ce personnage. Connectez-vous une fois avec lui pendant que Twinmap est ouvert.',
    elsewhere: 'Cela ne marche que pour les personnages des régions EU et US.',
    fails: {
      notFound: 'Blizzard n’a aucun personnage de ce nom, ou il est masqué. S’il est nouveau, déconnectez-vous une fois du jeu. S’il est masqué, autorisez le partage de vos données de jeu dans la section Confidentialité de votre compte Battle.net. Réessayez ensuite.',
      tooMany: 'Trop de demandes. Réessayez dans une heure.',
      off: 'Cette fonction est désactivée pour le moment. Réessayez un autre jour.',
      busy: 'Trop de joueurs font cette demande en ce moment. Réessayez plus tard.',
      noAnswer: 'Pas de réponse. Vérifiez votre connexion à Internet et réessayez.',
    },
    ask: {
      title: 'Demander à Blizzard le visage de {name} ?',
      sends: 'Twinmap envoie le prénom, le nom et la région ({region}) de ce personnage à notre serveur. Le serveur demande à Blizzard sa race, son sexe, son visage et sa coiffure, et ne garde ni le nom ni la réponse.',
      gets: 'Vous obtenez le personnage tel qu’il était à votre dernière déconnexion du jeu. La réponse reste sur cet ordinateur, 30 jours au plus. Un personnage masqué dans la section Confidentialité de votre compte Battle.net n’est pas trouvé.',
      later: 'Twinmap ne redemande que si vous appuyez sur « {again} ». « {remove} » dans les Options efface la réponse. Twinmap n’est ni affilié à Blizzard ni approuvé par Blizzard.',
      full: 'Tous les détails',
      yes: 'Oui, demander à Blizzard',
      no: 'Non merci',
    },
  },

  icons: {
    label: 'Icônes de la carte',
    game: 'Jeu',
    hint: 'Pour les quêtes disponibles, les quêtes à rendre et les objectifs. Quand les icônes choisies n’en ont pas, celle de Twinmap s’affiche.',
  },

  iconSize: {
    label: 'Taille des icônes',
    hint: 'Pour les quêtes, les objectifs, les PNJ, les gisements, les herbes et les autres icônes de la carte. Les boss et Mes repères restent tels quels.',
  },

  objectives: {
    label: 'Objectifs',
    icons: 'Icônes',
    areas: 'Zones',
    game: 'Zones du jeu',
    hint: 'Les zones, comme sur la carte du jeu, sont tracées autour des lieux où Questie place chaque objectif. Les zones du jeu sont celles que dessine sa propre carte.',
    tips: 'Afficher la progression au survol',
    list: 'Afficher les objectifs dans la liste des quêtes',
    listHint: 'Les signes - et + à côté d’une quête masquent et affichent ses objectifs dans la liste.',
  },

  graphics: {
    quality: 'Qualité',
    low: 'Basse',
    medium: 'Moyenne',
    high: 'Haute',
    custom: 'Personnalisée',
    qualityHint: 'Règle tout ce qui suit en une fois. Modifier une option la fait passer à Personnalisée.',
    view3d: 'Vue 3D',
    damaged: 'Des fichiers du jeu sont endommagés sur ce PC ({count}) : quelques bâtiments et objets manquent donc ici. Pour les réparer : Battle.net, la roue dentée à côté de Jouer, Vérifier et réparer.',
    buildings: 'Bâtiments',
    cost: 'Chaque option coûte de la mémoire et du temps à la carte graphique. Propre à cette fenêtre : un téléphone ou une tablette garde son propre choix.',
    trees: 'Arbres',
    density: "Combien d'arbres",
    few: 'Peu',
    some: 'Quelques-uns',
    many: 'Beaucoup',
    treesHint: "Les forêts denses sont éclaircies et aucune feuille n'est dessinée autour du personnage : le sol et les routes restent visibles.",
    objects: 'Objets',
    objectsHint: 'Clôtures, charrettes, lanternes, tentes, braseros.',
    npcs: 'PNJ',
    npcsHint: 'Personnages et créatures des quêtes et des services, de près.',
    npcsMove: 'PNJ animés',
    npcsMoveHint: "Ils bougent comme dans le jeu, et votre personnage aussi. Tant qu'il y en a un à l'écran, la vue 3D travaille un peu plus.",
    ground: 'Texture du sol de près',
    groundHint: 'De près, le sol est dessiné avec les textures du jeu et reste net.',
    daynight: 'Jour et nuit',
    daynightHint: "La lumière suit l'heure du jour dans le jeu, et les fenêtres s'allument la nuit. L'anneau sous le nom de la zone déplace le soleil ; un clic revient à l'heure du jeu.",
    dungeons: 'Donjon 3D (expérimental)',
    dungeonsHint: 'Donjons et raids dans la vue 3D, salles ouvertes vues d’en haut. Encore en chantier : l’affichage peut être faux ou lent.',
    memory: 'Mémoire de la carte graphique : {amount}',
    amount: 'environ {mb} Mo',
    costMb: '+{mb} Mo',
    card: 'Carte graphique',
  },

  window: {
    onTop: 'Garder Twinmap au-dessus des autres fenêtres',
    textSize: 'Taille du texte',
    gpu: 'Utiliser l’accélération matérielle',
    gpuHint: 'Désactivez-la si la carte clignote ou reste noire. Sans elle, la vue 3D est plus lente.',
    restartNeeded: 'Prend effet au redémarrage de Twinmap.',
    // "Redémarrer maintenant" is long for a button on the same line: the verb alone says it.
    restartNow: 'Redémarrer',
  },

  phone: {
    title: 'Téléphone et tablette',
    share: 'Afficher la carte sur mes autres appareils',
    codeLabel: 'L’adresse ci-contre, sous forme de code pour l’appareil photo d’un téléphone',
    scan: 'Scannez le code, ou ouvrez',
    homeOnly: 'Uniquement pour les appareils de votre réseau domestique. Windows peut demander une fois de l’autoriser.',
  },

  participate: {
    share: 'Partager des données anonymes sur le monde de Forever',
    // "the doors of dungeons" are the entrances on the map: "entrées", as French players name them. Chat is "Discussion", as in the game.
    what: 'Désactivé tant que vous ne l’activez pas. Twinmap envoie ce qui l’aide à mieux vous situer dans les donjons et à compléter ce qui manque à la carte : la minicarte dans les donjons, l’endroit où meurent les boss et les rares, les entrées des donjons, ce qu’enseignent les maîtres, les créatures, objets et quêtes que Questie ne connaît pas, et ses propres erreurs. Jamais un nom, un personnage, un compte, la discussion ou le reste de votre écran. Désactivez-le et plus rien n’est envoyé.',
    shareAh: 'Scanner l’Hôtel des ventes et partager ses prix',
    shareAhWhat: 'Pour les serveurs chinois, dont Blizzard ne publie pas les prix. Désactivé tant que vous ne l’activez pas. L’addon scanne l’Hôtel des ventes quand vous l’ouvrez, pendant environ une minute et au plus toutes les 15 minutes ; Twinmap envoie les numéros des objets, les prix les plus bas, les quantités, l’heure et l’Hôtel des ventes. Jamais un nom : ni le vôtre, ni celui de vos personnages, ni celui d’un vendeur. Désactivez-le et l’addon ne scanne plus.',
  },
  updates: {
    title: 'Mises à jour',
    on: 'Rechercher les nouvelles versions',
    what: 'Activé tant que vous ne le désactivez pas. Au démarrage, puis toutes les quelques heures tant qu’il reste ouvert, Twinmap demande à GitHub s’il existe une version plus récente, sans rien lui dire de vous. Désactivé : Twinmap ne se met plus à jour seul, et vous téléchargez les nouvelles versions sur twinmap.app.',
  },

  found: {
    inFolder: 'Trouvé dans ce dossier',
    addon: 'Addon Twinmap Forever',
    questie: 'PNJ, services et quêtes',
    installed: 'Installé',
    get: 'Obtenir sur CurseForge',
    map: 'Carte',
    mapLooking: 'Recherche en cours',
    mapNoGame: 'En attente du dossier du jeu',
    // French writes a narrow no-break space before %, as Intl fr-FR does.
    mapBuilding: 'En construction, {percent} %',
    // Feminine: it is "la carte".
    mapFailed: 'Non construite : {message}',
    mapReady: 'Prête, jeu {version}',
  },

  addons: {
    title: 'Addons qui ont quelque chose pour Twinmap',
    error: 'Arrêté sur une erreur : en jeu, /twinmap api indique laquelle.',
    hint: 'Leurs panneaux sont dans {edit} > {add}, leurs lignes de données dans le panneau {feeds}. Ce qu’ils envoient reste sur vos appareils. Un addon désactivé ici n’envoie rien.',
  },

  // Worded as settings.far in en/settings.ts. Maître de vol as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); étage as map.corner.levels.
  far: {
    title: 'Dans les donjons et les raids',
    on: 'Position exacte dans les donjons et les raids',
    what: 'Twinmap trouve où vous êtes d’après l’endroit où le jeu indique les maîtres de vol sur votre écran, ou la reprend de MapUtils ou de Dungeon Maps Navigation si vous les utilisez : à un mètre ou deux près, et l’étage où vous êtes. Pendant que Twinmap la cherche, la flèche du jeu vers la quête que vous suivez est masquée ; elle revient quand vous sortez. Désactivé : la position vient de la minicarte seule.',
  },

  version: {
    updatesNextStart: 'Se met à jour toute seule. Une nouvelle version trouvée pendant que Twinmap est ouverte s’installe à sa prochaine ouverture. L’addon se met à jour via CurseForge.',
    report: 'Signaler un bug ou une idée',
    firstRun: 'Refaire les premiers pas',
  },

  keys: {
    // Key Bindings in the game: "Raccourcis" (GS KEY_BINDINGS).
    title: 'Raccourcis',
    layers: 'Filtres',
    follow: 'Activer ou désactiver Suivre',
    north: 'La carte tourne avec votre personnage, ou le nord en haut',
    side: 'Carte de l’autre côté du panneau',
    spaces: 'Les sections du haut, de gauche à droite',
    fullScreen: 'Plein écran',
    ctrl: 'Ctrl',
    zoom: 'Taille du texte, aussi Ctrl et la molette hors de la carte',
    // "ces options": the page is called Options.
    close: 'Ferme une étiquette, les Filtres, ces options',
    arrows: 'Flèches',
    move: 'Déplacer la carte et zoomer',
    // How French players name holding the right button while moving the mouse.
    rightDrag: 'Clic droit maintenu',
    turn: 'Tourner la carte',
    // The game's name of the key (KEY_SPACE).
    space: 'Espace',
    label: 'Étiquette au centre de la carte',
  },

  about: {
    // Product and licence names stay as they are.
    what: 'Une carte en direct de World of Warcraft: Forever pour votre second écran. Logiciel libre sous la GNU General Public License, version 3. Fourni sans aucune garantie.',
    notAffiliated: 'Non affilié à Blizzard Entertainment, ni approuvé par cette société. World of Warcraft est une marque commerciale de Blizzard Entertainment, Inc.',
    // French "one" covers 0 and 1.
    built: {
      one: 'Conçu avec : la licence de {count} projet inclus',
      many: 'Conçu avec : les licences des {count} projets inclus',
      other: 'Conçu avec : les licences des {count} projets inclus',
    },
    seeText: 'Voir le texte',
  },

  feedback: {
    // "Avis", as the button that opens it (fr/app.ts, top.feedback).
    title: 'Avis',
    // A GitHub issue is "ticket", the common French word for it.
    intro: 'Vous avez trouvé un bug ou vous avez une idée ? Dites-le-nous. Écrivez ici et cliquez sur Envoyer, ouvrez un ticket sur GitHub ou écrivez un e-mail. Vous voyez chaque mot avant l’envoi.',
    placeholder: 'Ce qui s’est passé, ou ce que vous aimeriez',
    message: 'Votre message',
    email: 'Votre e-mail, si vous voulez une réponse',
    withLog: 'Joindre le journal',
    lost: 'La connexion au jeu est perdue. Le journal dit pourquoi, il est donc joint : décochez la case pour ne pas l’envoyer. Avec votre e-mail, nous pourrons vous aider.',
    fell: 'Quelque chose dans Twinmap s’est arrêté de façon inattendue. Le journal dit peut-être pourquoi, il est donc joint : décochez la case pour ne pas l’envoyer. Avec votre e-mail, nous pourrons vous aider.',
    send: 'Envoyer',
    sending: 'Envoi',
    github: 'Ouvrir un ticket sur GitHub',
    letter: 'Écrire un e-mail',
    sent: 'Envoyé. Merci.',
    delivers: 'Le bouton Envoyer transmet votre message au développeur de Twinmap : le texte que vous avez écrit, les détails affichés ici, votre e-mail si vous l’ajoutez, et le journal si sa case est cochée. Rien n’est envoyé tant que vous n’avez pas cliqué sur Envoyer.',
    privacy: 'Confidentialité',
    // The address goes after a colon, not after "à".
    noGithub: 'Pas de compte GitHub ? Écrivez en anglais ou en italien : {email}',
    details: 'Ce que Twinmap ajoute à votre message',
    logCopy: 'Pour un bug, le journal aide : c’est le relevé que Twinmap tient de ce qui lui arrive (démarrage, jeu trouvé, carte, liaison). Joignez-le à votre envoi, ou copiez-le et collez-le dans un ticket ou un e-mail.',
    log: 'Pour un bug, le journal aide : c’est le relevé que Twinmap tient de ce qui lui arrive (démarrage, jeu trouvé, carte, liaison). Joignez-le à votre envoi.',
    copyDetails: 'Copier les détails',
    copyLog: 'Copier le journal',
    copied: 'Copié',
    close: 'Fermer',
    letterTop: 'Ce qui s’est passé, ou ce que vous aimeriez :',
    fails: {
      empty: 'Écrivez d’abord votre message.',
      tooLong: 'Votre message est trop long : {most} caractères au maximum.',
      tooMany: 'Trop de messages en peu de temps. Attendez une minute et renvoyez-le.',
      badEmail: 'L’adresse e-mail ne semble pas valide.',
      notDelivered: 'Le message n’a pas pu être transmis. Réessayez plus tard, ou passez par GitHub ou par e-mail.',
      noAnswer: 'Pas de réponse du serveur. Vérifiez votre connexion et renvoyez le message.',
    },
  },
}
