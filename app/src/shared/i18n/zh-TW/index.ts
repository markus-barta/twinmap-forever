// 繁體中文 Twinmap: the notes on every key are in en/. Written for itself in the words of Taiwan, never converted from zh/.
import app from './app'
import map from './map'
import items from './items'
import auction from './auction'
import settings from './settings'

export default {
  common: {
    close: '關閉',
  },
  // 碼 attached to the number, as the game (GS SPELL_RANGE "%s碼距離"); 公尺 the same way.
  units: {
    yards: '{n}碼',
    metres: '{n}公尺',
  },
  news: {
    title: 'Twinmap的新功能',
    updatedFrom: '已從{version}更新。',
    again: '想再看一次，請到{settings} > {button}。',
    button: '新功能',
    changed: '變更',
    fixed: '修正',
    done: '知道了',
    goTo: '開啟{name}',
  },

  participate: {
    title: '協助改進Twinmap',
    what: 'Twinmap可以從你在遊戲中看到的內容學習。如果你願意分享，它會傳送有助於在地城裡更準確找到你的位置，以及補齊地圖缺漏的資料：地城裡的小地圖、首領和稀有生物死亡的位置、地城的入口、訓練師教授的內容、Questie沒有收錄的生物、物體和任務，以及Twinmap本身的錯誤。',
    anonymous: '這些資料都不會透露你是誰：沒有名字，沒有角色，也沒有帳號。',
    later: '你隨時可以在設定中改變決定。',
    full: '完整的傳送內容',
    yes: '好，分享',
    no: '不用了，謝謝',
  },
  language: {
    step: '語言',
    title: '選擇你的語言',
    intro: 'Twinmap的語言。來自遊戲的名稱（地區、NPC、物品）會維持你遊戲的語言。',
    game: '你遊戲的語言',
    later: '你隨時可以在設定中變更。',
    // Shown in Traditional Chinese, so "your language" is named.
    newTitle: 'Twinmap現在支援繁體中文',
    newIntro: '請選擇Twinmap的語言。如果不選擇，就會維持英文。',
    done: '完成',
    label: 'Twinmap的語言',
    hint: '立即生效。來自遊戲的名稱會維持遊戲的語言。',
  },
  app,
  map,
  items,
  auction,
  settings,
}
