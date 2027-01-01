// Das Deutsch der Optionen: the notes on every key are in en/settings.ts.
export default {
  // The game's menu entry is "Optionen" (GS GAMEMENU_OPTIONS), not "Einstellungen".
  title: 'Optionen',
  categories: {
    label: 'Kategorien',
    general: 'Allgemein',
    appearance: 'Darstellung',
    graphics: 'Grafik',
    game: 'Spiel und Addons',
    privacy: 'Datenschutz',
    about: 'Über Twinmap',
  },

  gameFolder: {
    title: 'Spielordner',
    notFound: 'Nicht gefunden',
    change: 'Ordner ändern',
    choose: 'Spielordner wählen',
  },

  distances: {
    label: 'Entfernungen',
    yards: 'Yards',
    metres: 'Meter',
  },

  layout: {
    label: 'Karte',
    left: 'Links',
    right: 'Rechts',
    hint: 'Mit M wechselt sie jederzeit die Seite.',
    custom: 'Eure Anordnung legt die Karte fest: Verschiebt sie mit {edit}.',
  },

  appearanceTabs: {
    map: 'Karte',
    themes: 'Designs',
  },

  themes: {
    lines: {
      dusk: 'Nachtblau, das Gold der Sterne, ein Streifen Himmel oben.',
      twinmap: 'Bronze, Stein und die Serifenschrift des Logos. Wie schon immer.',
      slate: 'Flach und dunkel, feine Ränder, eine Akzentfarbe.',
    },
    soon: 'Weitere Designs mit den nächsten Versionen',
  },

  accent: {
    label: 'Akzentfarbe',
    theme: 'Die des Designs',
    faction: 'Meine Fraktion',
    class: 'Meine Klasse',
    own: 'Andere Farbe',
    hint: 'Titel, die gezeigte Ansicht und was aktiv ist. Die Farben von Quests, Zielen und Diensten bleiben, wie sie sind.',
  },

  density: {
    label: 'Dichte',
    normal: 'Normal',
    compact: 'Kompakt',
    hint: 'Kompakt zeigt mehr Zeilen in einem Bereich: niedrigere Zeilen und Titel.',
  },

  mapLook: {
    label: '2D-Karte',
    tiles: 'Minikarte',
    parchment: 'Weltkarte',
    hint: 'Als Weltkarte wird sie wie die Karte des Spiels gezeichnet, jede Zone wie erkundet, ohne die Ortsnamen von Twinmap. Die 3D-Ansicht bleibt bei der Minikarte.',
  },

  again: {
    label: 'Zurück zu Eurem Charakter',
    after10: 'Nach 10 Sekunden',
    after30: 'Nach 30 Sekunden',
    after60: 'Nach 1 Minute',
    after0: 'Nie',
    hint: 'Wenn „Folgen“ an ist und Ihr die Karte verschiebt und dann in Ruhe lasst. Ist „Folgen“ aus, bleibt die Karte, wo Ihr sie hingeschoben habt.',
  },

  roads: {
    label: 'Wege zu Fuß',
    balanced: 'Ausgewogen',
    prefer: 'Straßen bevorzugen',
    hint: 'Mit „Straßen bevorzugen“ bleiben sie mehr auf den Straßen, auch wenn der Weg etwas länger ist. Die Entfernungen zu Fuß richten sich ebenfalls danach.',
  },

  arrow: {
    title: 'Pfeil',
    colour: 'Farbe',
    size: 'Größe',
    default: 'Standard',
  },

  you: {
    label: 'Ihr in der 3D-Ansicht',
    arrow: 'Pfeil',
    both: 'Pfeil und Charakter',
    character: 'Charakter',
    hint: 'Aus der Nähe steht dort Euer Charakter in dem, was er trägt. Aus größerer Entfernung und während er erstellt wird, seht Ihr den Pfeil.',
  },

  face: {
    title: 'Das Gesicht Eures Charakters',
    get: 'Von Blizzard holen',
    asking: 'Blizzard wird gefragt',
    got: 'Von Blizzard, {ago}',
    again: 'Erneut fragen',
    remove: 'Entfernen',
    start: 'In 3D hat {name} ein Anfangsgesicht seines Volkes. Blizzard kennt das echte Gesicht und die echte Frisur. Twinmap fragt nur danach, wenn Ihr die Schaltfläche drückt und Ja sagt.',
    kept: 'Loggt Euch nach einem Besuch beim Barbier aus dem Spiel aus und fragt dann erneut. Blizzard erlaubt Twinmap, das Gesicht 30 Tage zu behalten: Am {date} wird es gelöscht, und Ihr könnt erneut fragen.',
    region: 'Twinmap kennt die Region dieses Charakters noch nicht. Loggt Euch einmal mit ihm ein, während Twinmap offen ist.',
    elsewhere: 'Das geht nur für Charaktere der Regionen EU und US.',
    fails: {
      notFound: 'Blizzard hat keinen Charakter mit diesem Namen, oder er ist verborgen. Ist er neu, loggt Euch einmal aus dem Spiel aus. Ist er verborgen, erlaubt im Bereich Datenschutz Eures Battle.net-Accounts, dass Eure Spieldaten geteilt werden. Versucht es dann erneut.',
      tooMany: 'Zu viele Anfragen. Versucht es in einer Stunde erneut.',
      off: 'Das ist im Moment abgeschaltet. Versucht es ein andermal.',
      busy: 'Im Moment fragen zu viele Spieler. Versucht es später erneut.',
      noAnswer: 'Keine Antwort. Prüft Eure Internetverbindung und versucht es erneut.',
    },
    ask: {
      title: 'Blizzard nach dem Gesicht von {name} fragen?',
      sends: 'Twinmap schickt Vornamen, Nachnamen und Region ({region}) dieses Charakters an unseren Server. Der Server fragt Blizzard nach Volk, Geschlecht, Gesicht und Frisur und behält weder den Namen noch die Antwort.',
      gets: 'Ihr bekommt den Charakter so, wie er beim letzten Ausloggen aus dem Spiel war. Die Antwort bleibt höchstens 30 Tage auf diesem Computer. Ein Charakter, der im Bereich Datenschutz Eures Battle.net-Accounts verborgen ist, wird nicht gefunden.',
      later: 'Twinmap fragt nur dann erneut, wenn Ihr „{again}“ drückt. „{remove}“ in den Optionen löscht die Antwort. Twinmap ist weder mit Blizzard verbunden noch von Blizzard unterstützt.',
      full: 'Alle Einzelheiten',
      yes: 'Ja, Blizzard fragen',
      no: 'Nein, danke',
    },
  },

  icons: {
    label: 'Kartensymbole',
    game: 'Spiel',
    hint: 'Für verfügbare Quests, Quests zum Abgeben und Questziele. Wo die gewählten Symbole keines haben, erscheint das von Twinmap.',
  },

  iconSize: {
    label: 'Symbolgröße',
    hint: 'Für Quests, Questziele, NSC, Erze, Kräuter und die übrigen Symbole der Karte. Bosse und Meine Markierungen bleiben, wie sie sind.',
  },

  objectives: {
    label: 'Questziele',
    icons: 'Symbole',
    areas: 'Bereiche',
    game: 'Bereiche des Spiels',
    hint: 'Die Bereiche werden wie auf der Spielkarte um die Orte gezeichnet, an denen Questie jedes Questziel zeigt. Die Bereiche des Spiels sind die seiner eigenen Karte.',
    tips: 'Fortschritt beim Darüberfahren zeigen',
    list: 'Questziele in der Questliste zeigen',
    listHint: 'Mit - und + neben einer Quest blendest du ihre Questziele in der Liste aus und ein.',
  },

  graphics: {
    quality: 'Qualität',
    low: 'Niedrig',
    medium: 'Mittel',
    high: 'Hoch',
    custom: 'Benutzerdefiniert',
    qualityHint: 'Stellt alles darunter auf einmal ein. Wird eine Option geändert, steht hier Benutzerdefiniert.',
    view3d: '3D-Ansicht',
    damaged: 'Einige Spieldateien auf diesem PC sind beschädigt ({count}), daher fehlen hier ein paar Gebäude und Objekte. So werden sie repariert: Battle.net, Zahnrad neben „Spielen“, „Scannen und reparieren“.',
    buildings: 'Gebäude',
    cost: 'Jede Option kostet Speicher und Zeit der Grafikkarte. Gilt nur für dieses Fenster: Handy und Tablet haben ihre eigene Einstellung.',
    trees: 'Bäume',
    density: 'Wie viele Bäume',
    few: 'Wenige',
    some: 'Einige',
    many: 'Viele',
    treesHint: 'Dichte Wälder werden ausgedünnt und um die Figur herum fehlen die Blätter: Boden und Wege bleiben sichtbar.',
    objects: 'Objekte',
    objectsHint: 'Zäune, Karren, Laternen, Zelte, Feuerschalen.',
    npcs: 'NSC',
    npcsHint: 'Personen und Kreaturen von Quests und Diensten, aus der Nähe.',
    npcsMove: 'Animierte NSC',
    npcsMoveHint: 'Sie bewegen sich wie im Spiel, Euer Charakter ebenso. Solange einer zu sehen ist, arbeitet die 3D-Ansicht etwas mehr.',
    ground: 'Bodentextur aus der Nähe',
    groundHint: 'Aus der Nähe wird der Boden mit den Texturen des Spiels gezeichnet und bleibt scharf.',
    daynight: 'Tag und Nacht',
    daynightHint: 'Das Licht folgt der Tageszeit im Spiel, nachts leuchten die Fenster. Der Ring unter dem Namen der Zone verschiebt die Sonne, ein Klick kehrt zur Spielzeit zurück.',
    dungeons: '3D-Dungeon (experimentell)',
    dungeonsHint: 'Dungeons und Schlachtzüge in der 3D-Ansicht, die Räume von oben offen. Noch im Aufbau: Die Darstellung kann falsch oder langsam sein.',
    memory: 'Grafikspeicher: {amount}',
    amount: 'etwa {mb} MB',
    costMb: '+{mb} MB',
    card: 'Grafikkarte',
  },

  window: {
    // "Immer im Vordergrund" is how Windows and German apps name it.
    onTop: 'Twinmap immer im Vordergrund',
    // The game's "Schriftgröße" (GS FONT_SIZE).
    textSize: 'Schriftgröße',
    gpu: 'Hardwarebeschleunigung verwenden',
    gpuHint: 'Deaktiviert sie, wenn die Karte flimmert oder schwarz bleibt. Ohne sie ist die 3D-Ansicht langsamer.',
    // As the game's CLIENT_RESTART_ALERT.
    restartNeeded: 'Wird erst nach dem Neustart von Twinmap wirksam.',
    // The game's "Neu starten" (GS RESTART): "Jetzt neu starten" is long beside restartNeeded.
    restartNow: 'Neu starten',
  },

  phone: {
    // "Handy" is what German players say for a phone.
    title: 'Handy und Tablet',
    share: 'Karte auf anderen Geräten anzeigen',
    codeLabel: 'Die Adresse daneben als Code für die Kamera eines Handys',
    scan: 'Scannt den Code oder öffnet',
    homeOnly: 'Nur für Geräte in Eurem Heimnetz. Windows bittet eventuell einmal um Erlaubnis.',
  },

  participate: {
    share: 'Anonyme Daten über die Welt von Forever teilen',
    // Worded as participate.what in de/index.ts. Account as the game says it (GS MANAGE_ACCOUNT "Mein Account").
    what: 'Aus, solange Ihr es nicht einschaltet. Twinmap sendet, was ihm hilft, Euch in Dungeons besser zu finden und zu ergänzen, was der Karte fehlt: die Minikarte in Dungeons, wo Bosse und seltene Gegner sterben, die Eingänge der Dungeons, was Lehrer beibringen, die Kreaturen, Objekte und Quests, die Questie nicht kennt, und die Fehler von Twinmap selbst. Nie einen Namen, einen Charakter, einen Account, den Chat oder den Rest Eures Bildschirms. Schaltet Ihr es aus, wird nichts mehr gesendet.',
    shareAh: 'Das Auktionshaus scannen und seine Preise teilen',
    shareAhWhat: 'Für die chinesischen Server, deren Preise Blizzard nicht veröffentlicht. Aus, solange Ihr es nicht einschaltet. Das Addon scannt das Auktionshaus, sobald Ihr es öffnet, etwa eine Minute lang und höchstens alle 15 Minuten; Twinmap sendet Nummern der Gegenstände, Tiefstpreise, Mengen, die Zeit und das Auktionshaus. Nie einen Namen: weder Euren noch den Eurer Charaktere oder eines Verkäufers. Schaltet Ihr es aus, scannt das Addon nicht mehr.',
  },
  updates: {
    title: 'Aktualisierungen',
    on: 'Nach neuen Versionen suchen',
    what: 'An, solange Ihr es nicht ausschaltet. Beim Start und alle paar Stunden, solange es offen bleibt, fragt Twinmap bei GitHub, ob es eine neuere Version gibt, und verrät dabei nichts über Euch. Aus: Twinmap aktualisiert sich nicht mehr selbst, und neue Versionen ladet Ihr von twinmap.app herunter.',
  },

  found: {
    inFolder: 'Darin gefunden',
    addon: 'Twinmap-Forever-Addon',
    // "Dienste" as the services layer (de/map.ts).
    questie: 'NSC, Dienste und Quests',
    installed: 'Installiert',
    get: 'Von CurseForge laden',
    map: 'Karte',
    mapLooking: 'Wird gesucht',
    mapNoGame: 'Wartet auf den Spielordner',
    // A no-break space before %, as Intl de-DE writes it.
    mapBuilding: 'Wird erstellt, {percent} %',
    mapFailed: 'Nicht erstellt: {message}',
    mapReady: 'Bereit, Spiel {version}',
  },

  addons: {
    title: 'Addons mit etwas für Twinmap',
    error: 'Durch einen Fehler angehalten: Im Spiel nennt /twinmap api den Fehler.',
    hint: 'Ihre Panels findet Ihr unter {edit} > {add}, ihre einzelnen Datenzeilen im Panel „{feeds}“. Was sie senden, bleibt auf Euren Geräten. Ein hier ausgeschaltetes Addon sendet nichts.',
  },

  // Worded as settings.far in en/settings.ts. Flugmeister as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); Etage as map.corner.levels.
  far: {
    title: 'In Dungeons und Schlachtzügen',
    on: 'Genaue Position in Dungeons und Schlachtzügen',
    what: 'Twinmap bestimmt, wo Ihr seid, daraus, wohin das Spiel auf Eurem Bildschirm zu den Flugmeistern zeigt, oder übernimmt es von MapUtils oder Dungeon Maps Navigation, wenn Ihr sie nutzt: auf ein, zwei Meter genau, samt der Etage, auf der Ihr steht. Solange Twinmap danach sucht, ist der Pfeil des Spiels zur verfolgten Quest ausgeblendet; er kehrt zurück, wenn Ihr hinausgeht. Aus: Die Position kommt allein von der Minikarte.',
  },

  version: {
    updatesNextStart: 'Aktualisiert sich selbst. Eine neue Version, die gefunden wird, während Twinmap offen ist, wird beim nächsten Öffnen installiert. Das Addon wird über CurseForge aktualisiert.',
    report: 'Fehler oder Idee melden',
    firstRun: 'Erste Schritte wiederholen',
  },

  keys: {
    // Key Bindings in the game (GS KEY_BINDINGS).
    title: 'Tastaturbelegung',
    layers: 'Filter',
    // The game's "ein/aus" (GS BINDING_NAME_TOGGLEWORLDMAP "Weltkarte ein/aus").
    follow: 'Folgen ein/aus',
    // "genordet" is the German word for a map with north up.
    north: 'Karte dreht sich mit Eurem Charakter oder ist genordet',
    side: 'Karte auf die andere Seite',
    spaces: 'Die Bereiche oben, von links nach rechts',
    fullScreen: 'Vollbild',
    // German keyboards say Strg, as the game (GS CTRL_KEY_TEXT).
    ctrl: 'Strg',
    zoom: 'Schriftgröße, auch Strg und Mausrad außerhalb der Karte',
    // Our word for the label of a point: "Infofeld". "diese Optionen": the page is called Optionen.
    close: 'Schließt ein Infofeld, die Filter, diese Optionen',
    // Not "Pfeile": the Arrow of the route is "Pfeil".
    arrows: 'Pfeiltasten',
    move: 'Karte verschieben und zoomen',
    // The game's name of the button (GS KEY_BUTTON2): the drag goes in turn.
    rightDrag: 'Rechte Maustaste',
    turn: 'Halten und ziehen: Karte drehen',
    // The game's name of the key (GS KEY_SPACE).
    space: 'Leertaste',
    label: 'Infofeld in der Kartenmitte',
  },

  about: {
    // Product and licence names stay as they are.
    what: 'Eine Live-Karte von World of Warcraft: Forever für Euren zweiten Bildschirm. Freie Software unter der GNU General Public License, Version 3. Ohne jegliche Gewährleistung.',
    notAffiliated: 'Steht in keiner Verbindung zu Blizzard Entertainment und wird nicht von Blizzard Entertainment unterstützt. World of Warcraft ist eine Marke von Blizzard Entertainment, Inc.',
    built: {
      one: 'Erstellt mit {count} Projekt: seine Lizenz',
      other: 'Erstellt mit {count} Projekten: ihre Lizenzen',
    },
    seeText: 'Text anzeigen',
  },

  feedback: {
    title: 'Feedback',
    // A GitHub issue is "Issue", as German developers call it.
    intro: 'Einen Fehler gefunden oder eine Idee? Sagt es uns. Schreibt hier und klickt auf Senden, eröffnet ein Issue auf GitHub oder schreibt eine E-Mail. Ihr seht jedes Wort, bevor es gesendet wird.',
    placeholder: 'Was passiert ist oder was Ihr Euch wünscht',
    message: 'Eure Nachricht',
    email: 'Eure E-Mail, falls Ihr eine Antwort möchtet',
    withLog: 'Protokoll anhängen',
    lost: 'Die Verbindung zum Spiel ist getrennt. Das Protokoll sagt, warum, und wird deshalb angehängt: Entfernt das Häkchen, um es wegzulassen. Mit Eurer E-Mail können wir Euch helfen.',
    fell: 'Etwas in Twinmap wurde unerwartet beendet. Das Protokoll sagt vielleicht, warum, und wird deshalb angehängt: Entfernt das Häkchen, um es wegzulassen. Mit Eurer E-Mail können wir Euch helfen.',
    send: 'Senden',
    sending: 'Wird gesendet',
    github: 'Issue auf GitHub eröffnen',
    letter: 'E-Mail schreiben',
    sent: 'Gesendet. Vielen Dank.',
    delivers: 'Mit Senden geht Eure Nachricht an den Entwickler von Twinmap: der Text, den Ihr geschrieben habt, die hier gezeigten Details, Eure E-Mail, wenn Ihr sie angebt, und das Protokoll, wenn sein Kästchen angehakt ist. Nichts wird gesendet, bevor Ihr auf Senden klickt.',
    privacy: 'Datenschutz',
    // The address goes after a colon, not after "an".
    noGithub: 'Kein GitHub-Account? Schreibt uns auf Englisch oder Italienisch: {email}',
    details: 'Was Twinmap Eurer Nachricht hinzufügt',
    logCopy: 'Bei einem Fehler hilft das Protokoll: Darin hält Twinmap fest, was mit ihm passiert ist (Start, Spiel gefunden, Karte, Verbindung). Hängt es an Eure Nachricht an, oder kopiert es und fügt es in ein Issue oder eine E-Mail ein.',
    log: 'Bei einem Fehler hilft das Protokoll: Darin hält Twinmap fest, was mit ihm passiert ist (Start, Spiel gefunden, Karte, Verbindung). Hängt es an Eure Nachricht an.',
    copyDetails: 'Details kopieren',
    copyLog: 'Protokoll kopieren',
    copied: 'Kopiert',
    close: 'Schließen',
    letterTop: 'Was passiert ist oder was Ihr Euch wünscht:',
    fails: {
      empty: 'Schreibt zuerst Eure Nachricht.',
      tooLong: 'Eure Nachricht ist zu lang: höchstens {most} Zeichen.',
      tooMany: 'Zu viele Nachrichten in kurzer Zeit. Wartet eine Minute und sendet erneut.',
      badEmail: 'Die E-Mail-Adresse scheint nicht zu stimmen.',
      notDelivered: 'Die Nachricht konnte nicht zugestellt werden. Versucht es später erneut oder nutzt GitHub oder E-Mail.',
      noAnswer: 'Keine Antwort vom Server. Prüft Eure Verbindung und sendet erneut.',
    },
  },
}
