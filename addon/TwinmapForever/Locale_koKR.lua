-- 한국어 애드온: the notes on every key are in Locale.lua, the rules and the glossary in the design notes (l10n.md).
-- The game's formal register (~습니다, ~하십시오). A name from the game is never followed by a particle that changes
-- with its last syllable: it comes after a colon.
local _, ns = ...

ns.texts.koKR = {
  ["say"] = "Twinmap Forever: {line}",

  ["command.noRoute"] = "건너뛸 경로가 없습니다.",
  ["command.paused"] = "띠 일시 정지.",
  ["command.on"] = "띠 켜짐.",
  ["command.appPausedToo"] = "Twinmap에서도 띠를 일시 정지했습니다. Twinmap에서 다시 켜십시오.",
  ["status.version"] = "Twinmap Forever {version}, 프로토콜 {protocol}",
  ["status.appPaused"] = "Twinmap에서 띠를 일시 정지했습니다. Twinmap에서 다시 켜거나 /reload를 입력하십시오.",
  ["status.noInbox"] = "이번 접속에서는 Twinmap에서 아무것도 받을 수 없습니다({why}). Twinmap을 한 번 연 뒤 게임을 다시 시작하십시오.",

  ["inbox.newer"] = "CurseForge에 새 버전({version})이 있습니다. 현재 버전: {current}.",

  ["arrow.followed"] = "화살표가 가리키는 곳: {name}.",
  ["arrow.afterRoute"] = "경로가 끝나면 화살표가 가리킬 곳: {name}.",
  ["arrow.unfollowed"] = "더 이상 추적하지 않습니다: {name}.",
  ["arrow.nextStop"] = "경로의 다음 경유지입니다. /twinmap skip으로 넘어갑니다.",
  ["arrow.onRoute"] = "화살표가 경로를 따라갑니다. /twinmap skip으로 다음 경유지로 넘어갑니다.",
  ["arrow.arrived"] = "도착했습니다: {name}.",
  ["arrow.yards"] = "{yards}미터",
  ["arrow.noWay"] = "여기서는 방향 없음",
  ["arrow.stopOf"] = "{far} · 경유지 {index}/{count}",
  ["pin.default"] = "핀",
  ["pin.point"] = "지점",

  ["marks.removed"] = "핀에서 삭제했습니다: {name}.",
  ["marks.waiting"] = "핀을 더 찍기 전에 Twinmap을 여십시오. 아직 받지 않은 핀: {count}개.",
  ["marks.set"] = "도착할 때까지 핀으로 남습니다: {name}. 계속 두려면 Twinmap에서 저장하십시오.",
  ["marks.tip"] = "Twinmap 핀. 클릭하면 추적합니다.",
  ["marks.tipFollowed"] = "Twinmap 핀, 추적 중. 클릭하면 추적을 멈춥니다.",
  ["marks.tipRemove"] = "Alt + 오른쪽 클릭: 삭제.",

  ["route.stop"] = "경유지 {index}/{count}: {name}.",
  ["route.complete"] = "경로 완료.",
  ["route.defaultStop"] = "경유지 {index}",

  ["alerts.again"] = "경매장에 다시 등록됨: {item}, 최저 {price}.",
  ["alerts.againHour"] = "경매장에 다시 등록됨: {item}, 최저 {price} ({hour} 기준 가격).",
  ["alerts.below"] = "경매장 가격 하락: {item}, {price} ({limit} 미만).",
  ["alerts.belowHour"] = "경매장 가격 하락: {item}, {price} ({limit} 미만, {hour} 기준 가격).",
  ["alerts.above"] = "경매장 가격 상승: {item}, {price} ({limit} 초과).",
  ["alerts.aboveHour"] = "경매장 가격 상승: {item}, {price} ({limit} 초과, {hour} 기준 가격).",
  ["alerts.undercut"] = "내 경매 언더컷: {item}, 개당 {limit}, 경매장 {price}.",
  ["alerts.undercutHour"] = "내 경매 언더컷: {item}, 개당 {limit}, 경매장 {price} ({hour} 기준 가격).",
  ["auction.reading"] = "Twinmap: 가격을 읽는 중",
  ["auction.readingPercent"] = "Twinmap: 가격을 읽는 중, {percent}%",
  ["auction.read"] = "Twinmap: 가격 읽기 완료",
  ["auction.stopped"] = "Twinmap: 검색으로 가격 읽기가 중단되었습니다. 다음에 경매장을 열면 다시 시작합니다.",

  ["strip.reminder"] = "Twinmap: 미니맵을 가리지 말고,\n회전 없이 끝까지 축소하십시오",
  ["strip.tipInside"] = "던전과 전장 안에서는 이 미니맵으로 위치를 찾습니다.",
  ["strip.tipHideInside"] = "오른쪽 클릭: 다음 던전이나 전장까지 숨기기.",

  ["options.flicker"] = "광과민성 경고: Twinmap은 게임 창 가장자리에 있는 1픽셀 두께의 선 색을 1초에 여러 번 바꿔 앱으로 정보를 보냅니다. 깜박이는 빛에 영향을 받는다면 아래 버튼으로 띠를 일시 정지하거나, /twinmap pause로 언제든 일시 정지하십시오.",
  ["options.row"] = "{label}: {value}",
  ["options.strip"] = "띠",
  ["options.strip.on"] = "켜짐",
  ["options.strip.paused"] = "일시 정지",
  ["options.strip.hint"] = "일시 정지: 아무것도 그리지 않으며 앱이 캐릭터를 따라가지 않습니다.",
  ["options.position"] = "위치",
  ["options.position.top"] = "위쪽 가장자리",
  ["options.position.bottom"] = "아래쪽 가장자리",
  ["options.position.left"] = "왼쪽 가장자리",
  ["options.position.right"] = "오른쪽 가장자리",
  ["options.position.hint"] = "선이 놓이는 게임 창의 가장자리입니다.",
  ["options.map"] = "게임 지도",
  ["options.altClick"] = "Alt + 왼쪽 클릭으로 Twinmap 핀 놓기",
  ["options.altClick.hint"] = "게임의 세계 지도에서. 끄면 클릭은 다른 길찾기 애드온에 맡깁니다.",
  ["options.commands"] = "명령어",
  ["options.command"] = "{command}: {what}",
  ["options.commands.status"] = "애드온 버전과 앱과의 연결 상태",
  ["options.commands.pause"] = "띠를 일시 정지하거나 다시 켭니다",
  ["options.commands.skip"] = "경로를 다음 경유지로 넘깁니다",
}
