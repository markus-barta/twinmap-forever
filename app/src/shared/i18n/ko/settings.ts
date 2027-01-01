// 한국어 Twinmap: the notes on every key are in en/.
export default {
  // The game's menu entry (GS GAMEMENU_OPTIONS).
  title: '설정',
  categories: {
    label: '분류',
    general: '일반',
    appearance: '모양',
    graphics: '그래픽',
    game: '게임 및 애드온',
    privacy: '개인정보',
    about: 'Twinmap 정보',
  },

  gameFolder: {
    title: '게임 폴더',
    notFound: '찾을 수 없음',
    change: '폴더 변경',
    choose: '게임 폴더 선택',
  },

  distances: {
    label: '거리',
    yards: '야드',
    metres: '미터',
  },

  layout: {
    label: '지도',
    left: '왼쪽',
    right: '오른쪽',
    hint: 'M 키로 언제든지 반대쪽으로 옮길 수 있습니다.',
    custom: '지도 위치는 직접 만든 배치를 따릅니다. {edit}에서 옮기십시오.',
  },

  appearanceTabs: {
    map: '지도',
    themes: '테마',
  },

  themes: {
    lines: {
      dusk: '밤하늘의 남색, 별빛 같은 금색, 위쪽의 하늘 띠.',
      twinmap: '청동과 돌, 로고의 세리프 글꼴. 늘 그랬던 모습 그대로.',
      slate: '평평하고 어두운 화면, 얇은 테두리, 강조 색 하나.',
    },
    soon: '다음 버전에서 테마가 더 추가됩니다',
  },

  accent: {
    label: '강조 색',
    theme: '테마 기본',
    faction: '내 진영',
    class: '내 직업',
    own: '다른 색',
    hint: '제목, 열린 화면, 켜진 항목에 쓰입니다. 퀘스트, 목표, 서비스의 색은 그대로입니다.',
  },

  density: {
    label: '밀도',
    normal: '보통',
    compact: '촘촘하게',
    hint: '촘촘하게 하면 패널에 줄이 더 많이 보입니다. 줄과 제목이 낮아집니다.',
  },

  mapLook: {
    label: '2D 지도',
    tiles: '미니맵',
    parchment: '세계 지도',
    hint: '세계 지도는 게임 지도처럼 모든 지역을 탐험한 상태로, Twinmap의 장소 이름 없이 그립니다. 3D 보기는 미니맵을 그대로 씁니다.',
  },

  again: {
    label: '캐릭터로 돌아가기',
    after10: '10초 후',
    after30: '30초 후',
    after60: '1분 후',
    after0: '안 함',
    hint: '따라가기가 켜져 있을 때 지도를 옮긴 뒤 그대로 두면 돌아갑니다. 따라가기가 꺼져 있으면 지도는 옮긴 자리에 그대로 있습니다.',
  },

  roads: {
    label: '걷는 길',
    balanced: '균형',
    prefer: '도로 우선',
    hint: '도로 우선은 조금 더 멀더라도 도로를 더 많이 따라갑니다. 도보 거리도 이에 맞춰 계산합니다.',
  },

  arrow: {
    title: '화살표',
    colour: '색상',
    size: '크기',
    default: '기본값',
  },

  you: {
    label: '3D 보기의 내 캐릭터',
    arrow: '화살표',
    both: '화살표와 캐릭터',
    character: '캐릭터',
    hint: '가까이에서는 착용한 장비 그대로 내 캐릭터가 서 있습니다. 멀리 있거나 캐릭터를 준비하는 동안에는 화살표가 보입니다.',
  },

  face: {
    title: '내 캐릭터의 얼굴',
    get: 'Blizzard에서 가져오기',
    asking: 'Blizzard에 요청하는 중',
    got: 'Blizzard 제공, {ago}',
    again: '다시 요청',
    remove: '삭제',
    start: '3D에서 {name} 캐릭터는 종족의 기본 얼굴로 표시됩니다. 실제 얼굴과 머리 모양은 Blizzard가 알고 있습니다. Twinmap은 버튼을 누르고 동의할 때만 요청합니다.',
    kept: '미용실에 다녀온 뒤에는 게임 접속을 종료하고 다시 요청하십시오. Blizzard는 Twinmap이 얼굴을 30일 동안 보관하도록 허용합니다. {date}에 삭제되며, 다시 요청할 수 있습니다.',
    region: 'Twinmap이 아직 이 캐릭터의 지역을 모릅니다. Twinmap을 켜 둔 상태에서 이 캐릭터로 한 번 접속하십시오.',
    elsewhere: 'EU와 US 지역의 캐릭터만 가능합니다.',
    fails: {
      notFound: 'Blizzard에 이 이름의 캐릭터가 없거나 비공개 상태입니다. 새 캐릭터라면 게임 접속을 한 번 종료하십시오. 비공개라면 Battle.net 계정의 개인정보 항목에서 게임 데이터 공유를 허용하십시오. 그런 다음 다시 시도하십시오.',
      tooMany: '요청이 너무 많습니다. 한 시간 후에 다시 시도하십시오.',
      off: '지금은 이 기능이 꺼져 있습니다. 다른 날 다시 시도하십시오.',
      busy: '지금은 요청하는 플레이어가 너무 많습니다. 나중에 다시 시도하십시오.',
      noAnswer: '응답이 없습니다. 인터넷 연결을 확인하고 다시 시도하십시오.',
    },
    ask: {
      title: 'Blizzard에 {name} 캐릭터의 얼굴을 요청하시겠습니까?',
      sends: 'Twinmap은 이 캐릭터의 이름, 성, 지역({region})을 저희 서버로 보냅니다. 서버는 Blizzard에 종족, 성별, 얼굴, 머리 모양을 요청하며, 이름과 응답을 보관하지 않습니다.',
      gets: '마지막으로 게임 접속을 종료했을 때의 캐릭터 모습을 받습니다. 응답은 이 컴퓨터에 최대 30일 동안 보관됩니다. Battle.net 계정의 개인정보 항목에서 비공개로 설정한 캐릭터는 찾을 수 없습니다.',
      later: 'Twinmap은 "{again}" 버튼을 누를 때만 다시 요청합니다. 설정의 "{remove}" 버튼을 누르면 응답이 지워집니다. Twinmap은 Blizzard와 제휴하거나 Blizzard의 보증을 받지 않았습니다.',
      full: '자세한 내용 전체 보기',
      yes: '요청하기',
      no: '요청 안 함',
    },
  },

  icons: {
    label: '지도 아이콘',
    game: '게임',
    hint: '수락 가능한 퀘스트, 완료할 퀘스트, 임무에 쓰입니다. 선택한 아이콘에 없는 것은 Twinmap 아이콘으로 표시됩니다.',
  },

  iconSize: {
    label: '아이콘 크기',
    hint: '퀘스트, 임무, NPC, 광물, 약초와 지도의 다른 아이콘에 적용됩니다. 우두머리와 내 핀은 그대로입니다.',
  },

  objectives: {
    label: '임무',
    icons: '아이콘',
    areas: '영역',
    game: '게임의 구역',
    hint: '영역은 게임 지도처럼 Questie가 각 임무를 표시하는 곳을 둘러싸 그려집니다. 게임의 구역은 게임 지도가 직접 그리는 구역입니다.',
    tips: '마우스를 올리면 진행 상황 표시',
    list: '퀘스트 목록에 임무 표시',
    listHint: '퀘스트 옆의 -와 +로 목록에서 그 퀘스트의 임무를 숨기거나 표시합니다.',
  },

  graphics: {
    quality: '품질',
    low: '낮음',
    medium: '중간',
    high: '높음',
    custom: '사용자 지정',
    qualityHint: '아래 항목을 한 번에 설정합니다. 하나라도 바꾸면 사용자 지정이 됩니다.',
    view3d: '3D 보기',
    damaged: '이 PC의 게임 파일 일부가 손상되어({count}개) 여기에 건물과 사물 몇 개가 보이지 않습니다. 복구 방법: Battle.net에서 플레이 옆의 톱니바퀴, 검사 및 복구.',
    buildings: '건물',
    cost: '각 항목은 메모리와 그래픽 카드 시간을 사용합니다. 이 창에만 저장되며, 휴대폰이나 태블릿은 따로 저장합니다.',
    trees: '나무',
    density: '나무 수',
    few: '적게',
    some: '보통',
    many: '많이',
    treesHint: '빽빽한 숲은 성기게 하고 캐릭터 주변에는 나뭇잎을 그리지 않아 땅과 길이 보입니다.',
    objects: '사물',
    objectsHint: '울타리, 수레, 가로등, 천막, 화로.',
    npcs: 'NPC',
    npcsHint: '가까이에서 보이는 퀘스트와 서비스 관련 인물과 생물.',
    npcsMove: 'NPC 애니메이션',
    npcsMoveHint: '게임에서처럼 움직이며 내 캐릭터도 함께 움직입니다. 보이는 동안 3D 보기의 작업량이 조금 늘어납니다.',
    ground: '가까운 땅 텍스처',
    groundHint: '가까이에서는 게임의 텍스처로 땅을 그려 선명하게 보입니다.',
    daynight: '낮과 밤',
    daynightHint: '빛이 게임 속 시간을 따라가고, 밤에는 창문에 불이 켜집니다. 지역 이름 아래의 고리로 해를 옮길 수 있으며, 클릭하면 게임 시간으로 돌아갑니다.',
    dungeons: '3D 던전 (실험적)',
    dungeonsHint: '3D 보기에서 던전과 공격대를 방이 위에서 열린 모습으로 보여 줍니다. 아직 만드는 중이라 틀리거나 느릴 수 있습니다.',
    memory: '그래픽 카드 메모리: {amount}',
    amount: '약 {mb}MB',
    costMb: '+{mb}MB',
    card: '그래픽 카드',
  },

  window: {
    // Twinmap is read 트윈맵: the particles after it follow the final ㅂ.
    onTop: 'Twinmap을 항상 다른 창 위에 표시',
    // GS FONT_SIZE.
    textSize: '글자 크기',
    gpu: '하드웨어 가속 사용',
    gpuHint: '지도가 깜박이거나 검게 나오면 끄십시오. 끄면 3D 보기가 느려집니다.',
    restartNeeded: 'Twinmap을 다시 시작하면 적용됩니다.',
    restartNow: '지금 다시 시작',
  },

  phone: {
    title: '휴대폰 및 태블릿',
    share: '내 다른 기기에 지도 표시',
    codeLabel: '옆의 주소를 휴대폰 카메라로 읽을 수 있는 코드',
    scan: '코드를 스캔하거나 다음 주소를 여십시오',
    homeOnly: '홈 네트워크에 있는 기기에서만 사용할 수 있습니다. Windows에서 한 번 허용을 요청할 수 있습니다.',
  },

  participate: {
    share: 'Forever 세계에 대한 익명 데이터 공유',
    // Worded as participate.what in ko/index.ts. Chat is "대화", as the game (GS CHAT).
    what: '직접 켜지 않으면 꺼져 있습니다. Twinmap은 던전 안에서 위치를 더 정확하게 찾고 지도에 없는 정보를 채우는 데 도움이 되는 정보를 보냅니다. 던전 안의 미니맵, 우두머리와 희귀 몬스터가 처치되는 위치, 던전 입구, 상급자가 가르치는 기술, Questie에 없는 생물, 물체, 퀘스트, 그리고 Twinmap 자체의 오류입니다. 이름, 캐릭터, 계정, 대화, 화면의 나머지 부분은 절대 보내지 않습니다. 끄면 더 이상 아무것도 보내지 않습니다.',
    shareAh: '경매장을 스캔하고 가격 공유',
    shareAhWhat: 'Blizzard가 가격을 공개하지 않는 중국 서버용입니다. 직접 켜지 않으면 꺼져 있습니다. 경매장을 열 때 애드온이 1분 정도, 최대 15분에 한 번 경매장을 스캔하며, Twinmap은 아이템 번호, 최저가, 개수, 시각, 경매장을 보냅니다. 이름은 절대 보내지 않습니다. 내 이름도, 내 캐릭터의 이름도, 판매자의 이름도 보내지 않습니다. 끄면 애드온이 스캔을 멈춥니다.',
  },
  updates: {
    title: '업데이트',
    on: '새 버전 확인',
    what: '직접 끄지 않으면 켜져 있습니다. Twinmap은 시작할 때와 켜져 있는 동안 몇 시간마다 GitHub에 새 버전이 있는지 묻고, 사용자에 대한 정보는 전혀 보내지 않습니다. 끄면 Twinmap이 더 이상 스스로 업데이트하지 않으며, 새 버전은 twinmap.app에서 내려받아야 합니다.',
  },

  found: {
    inFolder: '폴더에서 찾은 항목',
    addon: 'Twinmap Forever 애드온',
    questie: 'NPC, 편의 시설, 퀘스트',
    installed: '설치됨',
    get: 'CurseForge에서 받기',
    map: '지도',
    mapLooking: '찾는 중',
    mapNoGame: '게임 폴더 대기 중',
    mapBuilding: '생성 중, {percent}%',
    mapFailed: '생성 실패: {message}',
    mapReady: '준비 완료, 게임 버전 {version}',
  },

  addons: {
    title: 'Twinmap에 내용을 제공하는 애드온',
    error: '오류로 멈춤: 어떤 오류인지는 게임에서 /twinmap api로 확인할 수 있습니다.',
    hint: '패널은 {edit} > {add}에 있고, 한 줄짜리 데이터는 {feeds} 패널에 있습니다. 애드온이 보내는 내용은 내 기기에만 남습니다. 여기서 끈 애드온은 아무것도 보내지 않습니다.',
  },

  // Worded as settings.far in en/settings.ts. 비행 조련사 as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); 층 as map.corner.levels.
  far: {
    title: '던전 및 공격대',
    on: '던전 및 공격대의 정확한 위치',
    what: 'Twinmap은 게임이 화면에서 비행 조련사를 가리키는 방향으로 현재 위치를 찾거나, MapUtils 또는 Dungeon Maps Navigation을 사용 중이면 그 위치를 가져옵니다. 오차는 1~2미터이며, 서 있는 층까지 알 수 있습니다. Twinmap이 위치를 찾는 동안 추적 중인 퀘스트를 가리키는 게임의 화살표는 숨겨지며, 밖으로 나가면 다시 나타납니다. 끄면 미니맵만으로 위치를 찾습니다.',
  },

  version: {
    updatesNextStart: '자동으로 업데이트됩니다. Twinmap이 열려 있는 동안 찾은 새 버전은 다음에 열 때 설치됩니다. 애드온은 CurseForge를 통해 업데이트됩니다.',
    report: '버그 또는 아이디어 제보',
    firstRun: '첫 단계 다시 진행',
  },

  keys: {
    // Key Bindings in the game (GS KEY_BINDINGS).
    title: '단축키 설정',
    layers: '필터',
    // The game's "켜기/끄기" (GS BINDING_NAME_TOGGLEMINIMAPROTATION); Follow is "추적" (glossary).
    follow: '추적 켜기/끄기',
    north: '캐릭터 방향에 맞춰 지도 회전, 또는 북쪽이 위',
    side: '지도를 패널 반대쪽으로',
    spaces: '위쪽 섹션, 왼쪽부터 차례로',
    // GS VIDEO_OPTIONS_FULLSCREEN.
    fullScreen: '전체 화면',
    // Korean keyboards print Ctrl (GS CTRL_KEY "CTRL 키").
    ctrl: 'Ctrl',
    // "+" between the keys: no particle after Ctrl.
    zoom: '글자 크기, 지도 밖에서는 Ctrl + 마우스 휠로도 조절',
    // "정보 카드": our word for the label that opens on a point.
    close: '정보 카드, 필터, 설정 창 닫기',
    // "키" after it: the Arrow of the route is "화살표".
    arrows: '화살표 키',
    move: '지도 이동 및 확대/축소',
    // The game's name of the button (GS KEY_BUTTON2): the drag goes in turn, as in German.
    rightDrag: '오른쪽 마우스 버튼',
    turn: '누른 채 끌기: 지도 회전',
    // GS KEY_SPACE.
    space: '스페이스 바',
    label: '지도 중앙 지점의 정보 카드',
  },

  about: {
    what: '두 번째 화면에 띄우는 World of Warcraft: Forever 실시간 지도입니다. GNU General Public License 버전 3에 따른 자유 소프트웨어입니다. 어떠한 보증도 제공하지 않습니다.',
    notAffiliated: 'Blizzard Entertainment와 제휴 관계가 없으며 Blizzard Entertainment의 승인을 받지 않았습니다. World of Warcraft는 Blizzard Entertainment, Inc.의 상표입니다.',
    built: { other: '제작에 사용: 포함된 프로젝트 {count}개의 라이선스' },
    seeText: '전문 보기',
  },

  feedback: {
    // Feedback is "의견 보내기" (glossary).
    title: '의견 보내기',
    // A GitHub issue is "이슈", as Korean GitHub users say.
    intro: '버그를 발견했거나 아이디어가 있습니까? 알려 주십시오. 여기에 작성하고 "보내기"를 누르거나, GitHub에 이슈를 올리거나, 이메일을 보내십시오. 보내기 전에 모든 내용을 직접 확인할 수 있습니다.',
    placeholder: '무슨 일이 있었는지, 또는 원하는 기능',
    message: '메시지',
    email: '이메일 주소 (답변을 원할 경우)',
    withLog: '로그 첨부',
    lost: '게임과의 연결이 끊겼습니다. 로그에 그 이유가 남으므로 함께 첨부됩니다. 보내지 않으려면 선택을 해제하십시오. 이메일 주소를 남기면 도와드릴 수 있습니다.',
    fell: 'Twinmap의 일부가 예기치 않게 중단되었습니다. 로그에 그 이유가 남아 있을 수 있으므로 함께 첨부됩니다. 보내지 않으려면 선택을 해제하십시오. 이메일 주소를 남기면 도와드릴 수 있습니다.',
    // GS SEND_LABEL.
    send: '보내기',
    sending: '보내는 중',
    github: 'GitHub에 이슈 올리기',
    letter: '이메일 쓰기',
    sent: '보냈습니다. 감사합니다.',
    delivers: '"보내기"를 누르면 작성한 내용과 여기에 표시된 세부 정보가 Twinmap 개발자에게 전달됩니다. 이메일 주소는 입력한 경우에만, 로그는 해당 항목을 선택한 경우에만 전달됩니다. "보내기"를 누르기 전에는 아무것도 보내지 않습니다.',
    privacy: '개인정보 보호',
    // The address goes after a colon: no particle after it.
    noGithub: 'GitHub 계정이 없습니까? 영어나 이탈리아어로 이메일을 보내 주십시오: {email}',
    details: 'Twinmap이 메시지에 추가하는 정보',
    logCopy: '버그라면 로그가 도움이 됩니다. 로그는 Twinmap에 일어난 일을 Twinmap이 직접 남긴 기록입니다(시작, 게임 발견, 지도, 연결). 보낼 내용에 추가하거나, 복사해서 이슈나 이메일에 붙여 넣으십시오.',
    log: '버그라면 로그가 도움이 됩니다. 로그는 Twinmap에 일어난 일을 Twinmap이 직접 남긴 기록입니다(시작, 게임 발견, 지도, 연결). 보낼 내용에 추가하십시오.',
    copyDetails: '세부 정보 복사',
    copyLog: '로그 복사',
    copied: '복사됨',
    close: '닫기',
    letterTop: '무슨 일이 있었는지, 또는 원하는 기능:',
    fails: {
      empty: '먼저 메시지를 작성하십시오.',
      tooLong: '메시지가 너무 깁니다. 최대 {most}자까지 쓸 수 있습니다.',
      tooMany: '짧은 시간에 메시지를 너무 많이 보냈습니다. 1분 후에 다시 보내십시오.',
      badEmail: '이메일 주소가 올바르지 않은 것 같습니다.',
      notDelivered: '메시지를 전달하지 못했습니다. 나중에 다시 시도하거나 GitHub 또는 이메일을 이용하십시오.',
      noAnswer: '서버가 응답하지 않습니다. 연결 상태를 확인하고 다시 보내십시오.',
    },
  },
}
