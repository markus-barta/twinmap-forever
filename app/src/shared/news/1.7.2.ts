// What's new of 1.7.2 in the other languages of the app: the section of CHANGELOG.md, entry by entry in the same order.
import type { News } from '../news'

export default {
  langs: {
    frFR: `### Fixed

- **Votre position dans les donjons et les raids.** Quand vous ne suivez rien en entrant, Twinmap trouve désormais votre position à partir de l’endroit que le jeu indique sur votre écran, comme quand vous suivez une quête. Jusqu’ici, il abandonnait pour le reste de la session au bout de quelques secondes, et votre flèche venait de la minicarte seule.`,
    deDE: `### Fixed

- **Eure Position in Dungeons und Schlachtzügen.** Wenn Ihr beim Betreten nichts verfolgt, findet Twinmap Eure Position jetzt daraus, wohin das Spiel auf Eurem Bildschirm zeigt, wie wenn Ihr eine Quest verfolgt. Bisher gab es nach wenigen Sekunden für den Rest der Sitzung auf, und Euer Pfeil kam allein von der Minikarte.`,
    esES: `### Fixed

- **Tu posición en mazmorras y bandas.** Cuando no sigues nada al entrar, Twinmap encuentra ahora tu posición a partir de dónde señala el juego en tu pantalla, como cuando sigues una misión. Hasta ahora se rendía para el resto de la sesión al cabo de unos segundos, y tu flecha venía solo del minimapa.`,
    esMX: `### Fixed

- **Tu posición en calabozos y bandas.** Cuando no sigues nada al entrar, Twinmap encuentra ahora tu posición a partir de dónde señala el juego en tu pantalla, como cuando sigues una misión. Hasta ahora se rendía para el resto de la sesión después de unos segundos, y tu flecha venía solo del minimapa.`,
    ruRU: `### Fixed

- **Ваше место в подземельях и рейдах.** Если при входе вы ничего не отслеживаете, Twinmap теперь находит ваше место по тому, куда игра указывает на вашем экране, как и при отслеживании задания. До сих пор через несколько секунд он сдавался до конца сеанса, и ваша стрелка бралась только с миникарты.`,
    koKR: `### Fixed

- **던전과 공격대에서의 내 위치.** 들어갈 때 아무것도 추적하지 않아도 이제 Twinmap은 퀘스트를 추적할 때처럼 게임이 화면에 가리키는 곳으로 위치를 찾습니다. 지금까지는 몇 초 뒤 남은 세션 동안 포기했고, 화살표는 미니맵에서만 나왔습니다.`,
    zhCN: `### Fixed

- **你在地下城和团队副本中的位置。**进入时即使没有追踪任何东西，Twinmap现在也会像追踪任务时一样，根据游戏在你屏幕上指向的位置找到你。此前它会在几秒后放弃，直到本次会话结束，你的箭头只能来自小地图。`,
  },
  go: {},
} satisfies News
