// O português do Brasil de settings: the notes on every key are in en/settings.ts.
export default {
  // GS GAMEMENU_OPTIONS, as the game's menu.
  title: 'Opções',
  categories: {
    label: 'Categorias',
    general: 'Geral',
    appearance: 'Aparência',
    graphics: 'Gráficos',
    game: 'Jogo e addons',
    privacy: 'Privacidade',
    about: 'Sobre o Twinmap',
  },

  gameFolder: {
    title: 'Pasta do jogo',
    notFound: 'Não encontrada',
    change: 'Mudar pasta',
    choose: 'Escolher a pasta do jogo',
  },

  distances: {
    label: 'Distâncias',
    yards: 'Jardas',
    metres: 'Metros',
  },

  layout: {
    label: 'Mapa',
    left: 'À esquerda',
    right: 'À direita',
    hint: 'M muda de lado a qualquer momento.',
    custom: 'Seu layout define onde fica o mapa: mova-o em "{edit}".',
  },

  appearanceTabs: {
    map: 'Mapa',
    themes: 'Temas',
  },

  themes: {
    lines: {
      dusk: 'Azul da noite, o dourado das estrelas, uma faixa de céu no alto.',
      twinmap: 'Bronze, pedra e a serifa da marca. Como sempre foi.',
      slate: 'Plano e escuro, bordas finas, uma só cor de destaque.',
    },
    soon: 'Mais temas nas próximas versões',
  },

  accent: {
    label: 'Cor de destaque',
    theme: 'A do tema',
    faction: 'Minha facção',
    class: 'Minha classe',
    own: 'Outra cor',
    hint: 'Os títulos, a seção aberta e o que está ativado. As cores de missões, objetivos e serviços continuam como são.',
  },

  density: {
    label: 'Densidade',
    normal: 'Normal',
    compact: 'Compacta',
    hint: 'Compacta coloca mais linhas em um painel: linhas e títulos mais baixos, menos espaço vazio.',
  },

  mapLook: {
    label: 'Mapa 2D',
    tiles: 'Minimapa',
    parchment: 'Mapa-múndi',
    hint: 'Mapa-múndi desenha como o mapa do próprio jogo, com todas as zonas exploradas e sem os nomes de lugares do Twinmap. A visão 3D continua com o minimapa.',
  },

  again: {
    label: 'Voltar ao personagem',
    after10: 'Depois de 10 segundos',
    after30: 'Depois de 30 segundos',
    after60: 'Depois de 1 minuto',
    after0: 'Nunca',
    hint: 'Com Seguir ativado, quando você move o mapa e depois não mexe mais nele. Com Seguir desativado, o mapa fica onde você o deixou.',
  },

  roads: {
    label: 'Caminhos a pé',
    balanced: 'Equilibrado',
    prefer: 'Preferir estradas',
    hint: '"Preferir estradas" segue mais as estradas, mesmo quando o caminho fica um pouco mais longo. As distâncias a pé também mudam.',
  },

  arrow: {
    title: 'Seta',
    colour: 'Cor',
    size: 'Tamanho',
    default: 'Padrão',
  },

  you: {
    label: 'Você, na visão 3D',
    arrow: 'Seta',
    both: 'Seta e personagem',
    character: 'Personagem',
    hint: 'De perto, seu personagem aparece ali, com o que está usando. De longe, e enquanto ele é criado, você vê a seta.',
  },

  face: {
    title: 'O rosto do seu personagem',
    get: 'Pedir à Blizzard',
    asking: 'Pedindo à Blizzard',
    got: 'Da Blizzard, {ago}',
    again: 'Pedir de novo',
    remove: 'Remover',
    start: 'Em 3D, {name} tem um rosto inicial da própria raça. A Blizzard conhece o rosto e o cabelo verdadeiros. O Twinmap só pede esses dados se você clicar no botão e disser que sim.',
    kept: 'Depois de ir ao barbeiro, saia do jogo e peça de novo. A Blizzard permite que o Twinmap guarde o rosto por 30 dias: em {date} ele é excluído, e você pode pedir de novo.',
    region: 'O Twinmap ainda não sabe a região deste personagem. Entre no jogo com ele uma vez enquanto o Twinmap estiver aberto.',
    elsewhere: 'Isso só funciona para personagens das regiões EU e US.',
    fails: {
      notFound: 'A Blizzard não tem nenhum personagem com este nome, ou ele está oculto. Se ele for novo, saia do jogo uma vez. Se estiver oculto, permita o compartilhamento dos seus dados de jogo na seção Privacidade da sua conta Battle.net. Depois tente de novo.',
      tooMany: 'Pedidos demais. Tente de novo daqui a uma hora.',
      off: 'Isto está desligado no momento. Tente de novo outro dia.',
      busy: 'Muitos jogadores estão pedindo agora. Tente de novo mais tarde.',
      noAnswer: 'Sem resposta. Verifique sua conexão com a internet e tente de novo.',
    },
    ask: {
      title: 'Pedir à Blizzard o rosto de {name}?',
      sends: 'O Twinmap envia o nome, o sobrenome e a região ({region}) deste personagem ao nosso servidor. O servidor pede à Blizzard a raça, o sexo, o rosto e o cabelo dele, e não guarda cópia do nome nem da resposta.',
      gets: 'Você recebe o personagem como ele estava quando você saiu do jogo pela última vez. A resposta fica neste computador, por 30 dias no máximo. Um personagem oculto na seção Privacidade da sua conta Battle.net não é encontrado.',
      later: 'O Twinmap só pede de novo quando você clica em "{again}". "{remove}", em Opções, exclui a resposta. O Twinmap não é afiliado à Blizzard nem endossado por ela.',
      full: 'Todos os detalhes',
      yes: 'Sim, pedir à Blizzard',
      no: 'Não, obrigado',
    },
  },

  icons: {
    label: 'Ícones do mapa',
    game: 'Jogo',
    hint: 'Para missões a aceitar, missões a entregar e objetivos. Onde os ícones escolhidos não têm um, aparece o do Twinmap.',
  },

  iconSize: {
    label: 'Tamanho dos ícones',
    hint: 'Para missões, objetivos, PNJs, minérios, plantas e os outros ícones do mapa. Os chefes e Meus marcadores continuam como são.',
  },

  objectives: {
    label: 'Objetivos',
    icons: 'Ícones',
    areas: 'Áreas',
    game: 'As áreas do jogo',
    hint: 'As áreas, como no mapa do jogo, são desenhadas em volta dos lugares onde o Questie coloca cada objetivo. As áreas do jogo são as que o próprio mapa dele desenha.',
    tips: 'Mostrar o progresso ao passar o mouse',
    list: 'Mostrar os objetivos na lista de missões',
    listHint: 'O - e o + ao lado de uma missão ocultam e mostram os objetivos dela na lista.',
  },

  graphics: {
    // Feminine, as "qualidade".
    quality: 'Qualidade',
    low: 'Baixa',
    medium: 'Média',
    high: 'Alta',
    custom: 'Personalizada',
    qualityHint: 'Define tudo o que está abaixo de uma vez. Se você mudar um item, ela passa a Personalizada.',
    view3d: 'Visão 3D',
    // Jogar, Verificar e Reparar: as the Battle.net app writes them in ptBR.
    damaged: 'Alguns arquivos do jogo estão danificados neste PC ({count}), por isso faltam aqui algumas construções e objetos. Para reparar: Battle.net, a engrenagem ao lado de Jogar, Verificar e Reparar.',
    buildings: 'Construções',
    cost: 'Cada um custa memória e tempo da placa de vídeo. Vale para esta janela: um celular ou tablet guarda as próprias opções.',
    trees: 'Árvores',
    density: 'Quantas árvores',
    few: 'Poucas',
    some: 'Algumas',
    many: 'Muitas',
    treesHint: 'As florestas densas ficam mais ralas e não há folhas em volta do personagem, para que o chão e as estradas apareçam.',
    objects: 'Objetos',
    objectsHint: 'Cercas, carroças, lampiões, tendas, braseiros.',
    npcs: 'PNJs',
    npcsHint: 'Pessoas e criaturas de missões e serviços, de perto.',
    npcsMove: 'PNJs animados',
    npcsMoveHint: 'Eles se mexem como no jogo, e o seu personagem também. Enquanto um estiver à vista, a visão 3D trabalha um pouco mais.',
    ground: 'Textura do chão de perto',
    groundHint: 'De perto, o chão é desenhado com as texturas do próprio jogo, então continua nítido.',
    daynight: 'Dia e noite',
    daynightHint: 'A luz segue a hora do dia no jogo, e as janelas se acendem à noite. O anel embaixo do nome da zona move o sol; um clique volta à hora do jogo.',
    // Named again in map.corner.dungeonsOffText.
    dungeons: 'Masmorra 3D (experimental)',
    dungeonsHint: 'Masmorras e raides na visão 3D, com as salas abertas por cima. Ainda em construção: pode ter erros ou ficar lento.',
    memory: 'Memória da placa de vídeo: {amount}',
    amount: 'cerca de {mb} MB',
    costMb: '+{mb} MB',
    card: 'Placa de vídeo',
  },

  window: {
    onTop: 'Manter o Twinmap sobre as outras janelas',
    textSize: 'Tamanho do texto',
    gpu: 'Usar aceleração de hardware',
    gpuHint: 'Desative se o mapa piscar ou ficar preto. Sem ela, a visão 3D fica mais lenta.',
    restartNeeded: 'Passa a valer quando o Twinmap reiniciar.',
    restartNow: 'Reiniciar agora',
  },

  phone: {
    title: 'Celular e tablet',
    share: 'Mostrar o mapa nos meus outros aparelhos',
    codeLabel: 'O endereço ao lado, como um código para a câmera de um celular',
    scan: 'Escaneie o código ou abra',
    homeOnly: 'Só para aparelhos na sua rede doméstica. O Windows pode pedir permissão uma vez.',
  },

  participate: {
    share: 'Compartilhar dados anônimos sobre o mundo de Forever',
    what: 'Desativado até você ativar. O Twinmap envia o que ajuda a localizar melhor você dentro das masmorras e a completar o que falta no mapa: o minimapa dentro das masmorras, onde morrem os chefes e as criaturas raras, as portas das masmorras, o que os instrutores ensinam, as criaturas, objetos e missões que o Questie não conhece e os erros do próprio Twinmap. Nunca um nome, um personagem, uma conta, o bate-papo ou o resto da sua tela. Se você desativar, nada mais é enviado.',
    shareAh: 'Escanear a casa de leilões e compartilhar os preços',
    shareAhWhat: 'Para os servidores chineses, cujos preços a Blizzard não publica. Desativado até você ativar. O addon escaneia a casa de leilões quando você a abre, por cerca de um minuto e no máximo a cada 15 minutos; o Twinmap envia números de itens, preços mínimos, quantidades, a hora e a casa de leilões. Nunca um nome: nem o seu, nem os dos seus personagens, nem o de um vendedor. Se você desativar, o addon para de escanear.',
  },
  updates: {
    title: 'Atualizações',
    on: 'Procurar novas versões',
    what: 'Ativado até você desativar. Ao iniciar, e de tempos em tempos enquanto fica aberto, o Twinmap pergunta ao GitHub se há uma versão mais nova dele, sem dizer nada sobre você. Desativado: o Twinmap não se atualiza mais sozinho, e você baixa as novas versões em twinmap.app.',
  },

  found: {
    inFolder: 'Encontrado nela',
    addon: 'Addon Twinmap Forever',
    questie: 'PNJs, serviços e missões',
    installed: 'Instalado',
    get: 'Baixar no CurseForge',
    map: 'Mapa',
    mapLooking: 'Procurando',
    mapNoGame: 'Aguardando a pasta do jogo',
    mapBuilding: 'Em criação, {percent}%',
    mapFailed: 'Não criado: {message}',
    mapReady: 'Pronto, jogo {version}',
  },

  addons: {
    title: 'Addons com algo para o Twinmap',
    error: 'Parou por causa de um erro: no jogo, /twinmap api diz qual.',
    hint: 'Os painéis deles estão em {edit} > {add}, e os dados de uma linha só no painel {feeds}. O que eles enviam fica nos seus aparelhos. Um addon desativado aqui não envia nada.',
  },

  far: {
    title: 'Em masmorras e raides',
    on: 'Posição exata em masmorras e raides',
    what: 'O Twinmap descobre onde você está pela direção em que o jogo aponta os mestres de voo na sua tela, ou usa a posição do MapUtils ou do Dungeon Maps Navigation, se você usar um deles: a precisão é de um ou dois metros, com o andar em que você está. Enquanto o Twinmap procura a posição, a seta do jogo para a missão que você acompanha fica oculta; ela volta quando você sai. Desativado: a posição vem só do minimapa.',
  },

  version: {
    updatesNextStart: 'Atualiza-se sozinho. Uma nova versão encontrada com o Twinmap aberto é instalada na próxima vez que você o abrir. O addon se atualiza pelo CurseForge.',
    report: 'Relatar um erro ou sugerir uma ideia',
    firstRun: 'Refazer os primeiros passos',
  },

  // GS KEY_BINDINGS "Teclas de atalho".
  keys: {
    title: 'Teclas de atalho',
    layers: 'Filtros',
    follow: 'Ativar e desativar Seguir',
    north: 'O mapa gira com o personagem, ou norte para cima',
    side: 'Mapa do outro lado do painel',
    spaces: 'As seções no alto, a partir da esquerda',
    fullScreen: 'Tela cheia',
    ctrl: 'Ctrl',
    zoom: 'Tamanho do texto, também com Ctrl e a roda do mouse fora do mapa',
    close: 'Fecha uma etiqueta, Filtros, estas opções',
    arrows: 'Setas',
    move: 'Mover e aproximar o mapa',
    rightDrag: 'Arrastar com o direito',
    turn: 'Girar o mapa',
    space: 'Espaço',
    label: 'Etiqueta no meio do mapa',
  },

  about: {
    what: 'Um mapa ao vivo de World of Warcraft: Forever para a sua segunda tela. Software livre sob a GNU General Public License, versão 3. Não oferece nenhuma garantia.',
    notAffiliated: 'Não é afiliado à Blizzard Entertainment nem endossado por ela. World of Warcraft é uma marca registrada da Blizzard Entertainment, Inc.',
    built: { one: 'Feito com: a licença de {count} projeto incluído', many: 'Feito com: as licenças dos {count} projetos incluídos', other: 'Feito com: as licenças dos {count} projetos incluídos' },
    seeText: 'Ver o texto',
  },

  feedback: {
    title: 'Feedback',
    intro: 'Encontrou um erro ou teve uma ideia? Conte para a gente. Escreva aqui e clique em Enviar, abra uma issue no GitHub ou escreva um e-mail. Você vê cada palavra antes de ela sair.',
    placeholder: 'O que aconteceu, ou o que você gostaria',
    message: 'Sua mensagem',
    email: 'Seu e-mail, se quiser uma resposta',
    withLog: 'Incluir o log',
    lost: 'A conexão com o jogo se perdeu. O log diz por quê, por isso está incluído: desmarque para deixar de fora. Com o seu e-mail, podemos ajudar você.',
    fell: 'Algo no Twinmap parou de repente. O log pode dizer por quê, por isso está incluído: desmarque para deixar de fora. Com o seu e-mail, podemos ajudar você.',
    send: 'Enviar',
    sending: 'Enviando',
    github: 'Abrir uma issue no GitHub',
    letter: 'Escrever um e-mail',
    sent: 'Enviado. Obrigado.',
    delivers: 'Enviar entrega sua mensagem ao desenvolvedor do Twinmap: o texto que você escreveu, os detalhes mostrados aqui, seu e-mail se você o incluir e o log se a caixa dele estiver marcada. Nada é enviado até você clicar em Enviar.',
    privacy: 'Privacidade',
    noGithub: 'Não tem conta no GitHub? Escreva para {email}, em inglês ou em italiano.',
    details: 'O que o Twinmap adiciona à sua mensagem',
    logCopy: 'Para um erro, o log ajuda: é o registro do próprio Twinmap do que aconteceu com ele (início, jogo encontrado, mapa, conexão). Inclua no que você envia, ou copie e cole em uma issue ou em um e-mail.',
    log: 'Para um erro, o log ajuda: é o registro do próprio Twinmap do que aconteceu com ele (início, jogo encontrado, mapa, conexão). Inclua no que você envia.',
    copyDetails: 'Copiar detalhes',
    copyLog: 'Copiar log',
    copied: 'Copiado',
    close: 'Fechar',
    letterTop: 'O que aconteceu, ou o que você gostaria:',
    fails: {
      empty: 'Escreva sua mensagem primeiro.',
      tooLong: 'Sua mensagem é longa demais: no máximo {most} caracteres.',
      tooMany: 'Mensagens demais em pouco tempo. Espere um minuto e envie de novo.',
      badEmail: 'O endereço de e-mail não parece correto.',
      notDelivered: 'Não foi possível entregar a mensagem. Tente de novo mais tarde, ou use o GitHub ou o e-mail.',
      noAnswer: 'O servidor não respondeu. Verifique sua conexão e envie de novo.',
    },
  },
}
