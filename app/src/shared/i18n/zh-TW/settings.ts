// 繁體中文 設定: the notes on every key are in en/settings.ts.
export default {
  // GS SETTINGS.
  title: '設定',
  categories: {
    label: '分類',
    // 一般, as apps write it: the game's 綜合 (GS GENERAL) is the general chat and its tab.
    general: '一般',
    // GS APPEARANCE_LABEL.
    appearance: '外觀',
    // GS GRAPHICS_LABEL.
    graphics: '影像',
    game: '遊戲和插件',
    privacy: '隱私權',
    about: '關於Twinmap',
  },

  gameFolder: {
    title: '遊戲資料夾',
    notFound: '找不到',
    change: '變更資料夾',
    choose: '選擇遊戲資料夾',
  },

  distances: {
    label: '距離',
    yards: '碼',
    metres: '公尺',
  },

  layout: {
    label: '地圖',
    left: '在左側',
    right: '在右側',
    hint: '隨時按M就能把它移到另一側。',
    custom: '地圖的位置由你的版面決定：請用「{edit}」移動。',
  },

  appearanceTabs: {
    map: '地圖',
    themes: '主題',
  },

  themes: {
    lines: {
      dusk: '夜空的藍、星星的金，上方橫著一抹天空。',
      twinmap: '青銅、石材和標誌的襯線字。一如往常。',
      slate: '平面深色、細邊框、單一強調色。',
    },
    soon: '後續版本會推出更多主題',
  },

  accent: {
    label: '強調色',
    theme: '主題的顏色',
    faction: '我的陣營',
    class: '我的職業',
    own: '其他顏色',
    hint: '用於標題、目前的分頁和已開啟的項目。任務、目標和服務的顏色不會改變。',
  },

  density: {
    label: '密度',
    normal: '標準',
    compact: '緊湊',
    hint: '緊湊可以在面板中顯示更多列：列和標題較矮，留白較少。',
  },

  mapLook: {
    label: '2D地圖',
    tiles: '小地圖',
    parchment: '世界地圖',
    hint: '「世界地圖」會畫成遊戲本身的地圖，所有地區都視為已探索，不顯示Twinmap的地名。3D檢視仍使用小地圖。',
  },

  again: {
    label: '返回你的角色',
    after10: '10秒後',
    after30: '30秒後',
    after60: '1分鐘後',
    after0: '永不',
    hint: '「跟隨」開啟時，移開地圖後如果沒有再操作，經過這段時間就會回到你的角色。「跟隨」關閉時，地圖會停在你放的位置。',
  },

  roads: {
    label: '步行路徑',
    balanced: '平衡',
    prefer: '優先走道路',
    hint: '「優先走道路」會盡量沿著道路走，即使路程稍微長一點。步行距離也會跟著改變。',
  },

  arrow: {
    title: '箭頭',
    colour: '顏色',
    size: '大小',
    default: '預設',
  },

  you: {
    label: '3D檢視中的你',
    arrow: '箭頭',
    both: '箭頭和角色',
    character: '角色',
    hint: '靠近時，你的角色會穿著身上的裝備站在那裡。距離較遠或角色還在製作時，會顯示箭頭。',
  },

  face: {
    title: '角色的臉部外觀',
    get: '向Blizzard取得',
    asking: '正在向Blizzard查詢',
    got: '來自Blizzard，{ago}',
    again: '重新查詢',
    remove: '移除',
    start: '在3D檢視中，{name}使用的是其種族的預設臉型。Blizzard知道它真正的臉和髮型。只有在你按下按鈕並同意後，Twinmap才會查詢。',
    kept: '去過美容沙龍後，請先登出遊戲再重新查詢。Blizzard允許Twinmap保留臉部資料30天：{date}會將它刪除，之後你可以再次查詢。',
    region: 'Twinmap還不知道這個角色的區域。請在Twinmap開啟時用它登入一次遊戲。',
    elsewhere: '這項功能僅適用於EU和US區域的角色。',
    fails: {
      notFound: 'Blizzard找不到這個名字的角色，或該角色已隱藏。如果是新角色，請先登出遊戲一次。如果已隱藏，請在你Battle.net帳號的「隱私權」區段中允許分享遊戲資料。然後再試一次。',
      tooMany: '查詢次數太多。請一小時後再試。',
      off: '這項功能目前關閉。請改天再試。',
      busy: '目前查詢的玩家太多。請稍後再試。',
      noAnswer: '沒有回應。請檢查你的網路連線後再試一次。',
    },
    ask: {
      title: '要向Blizzard查詢{name}的臉部外觀嗎？',
      sends: 'Twinmap會把這個角色的名字、姓氏和區域（{region}）傳送到我們的伺服器。伺服器會向Blizzard查詢它的種族、性別、臉和髮型，不會保留名字或查詢結果的副本。',
      gets: '你會取得角色上次登出遊戲時的樣子。查詢結果只會保留在這台電腦上，最多30天。在你Battle.net帳號的「隱私權」區段中隱藏的角色會查不到。',
      later: '只有在你按下「{again}」時，Twinmap才會重新查詢。在設定中按「{remove}」會刪除查詢結果。Twinmap與Blizzard沒有關聯，也未獲其認可。',
      full: '所有細節',
      yes: '好，向Blizzard查詢',
      no: '不用了，謝謝',
    },
  },

  icons: {
    label: '地圖圖示',
    game: '遊戲',
    hint: '用於可接任務、可回報任務和目標。所選的圖示沒有對應項目時，會顯示Twinmap的圖示。',
  },

  iconSize: {
    // GS HUD_EDIT_MODE_SETTING_ACTION_BAR_ICON_SIZE.
    label: '圖示大小',
    hint: '用於任務、目標、NPC、礦脈、草藥和地圖上的其他圖示。首領和我的標記維持不變。',
  },

  objectives: {
    label: '目標',
    icons: '圖示',
    areas: '區域',
    game: '遊戲的區域',
    hint: '「區域」就像遊戲的地圖一樣，畫在Questie標示每個目標的地點周圍。「遊戲的區域」則是遊戲本身的地圖所畫的區域。',
    tips: '游標移到上面時顯示進度',
    list: '在任務列表中顯示目標',
    listHint: '任務旁的-和+可以在列表中隱藏和顯示它的目標。',
  },

  graphics: {
    quality: '品質',
    low: '低',
    medium: '中',
    high: '高',
    // GS CUSTOM.
    custom: '自訂',
    qualityHint: '一次設定下面所有項目。變更其中一項後就會變成「自訂」。',
    view3d: '3D檢視',
    // 開始遊戲 and 掃描與修復 as the Battle.net app writes them in Traditional Chinese.
    damaged: '這台電腦上有部分遊戲檔案損壞（{count}），所以這裡缺少一些建築和物體。修復方法：Battle.net > 「開始遊戲」旁的齒輪 > 「掃描與修復」。',
    buildings: '建築',
    cost: '每一項都會占用記憶體和顯示卡效能。這些設定只屬於這個視窗：手機或平板有自己的設定。',
    trees: '樹木',
    density: '樹木數量',
    few: '少',
    some: '適中',
    many: '多',
    treesHint: '濃密的樹林會變得稀疏，角色周圍也不會畫出樹葉，讓地面和道路看得清楚。',
    objects: '物體',
    objectsHint: '柵欄、推車、燈、帳篷、火盆。',
    npcs: 'NPC',
    npcsHint: '任務和服務的人物與生物，靠近時顯示。',
    npcsMove: 'NPC動畫',
    npcsMoveHint: '他們會像在遊戲中一樣動作，你的角色也是。畫面中有他們時，3D檢視的負擔會稍微增加。',
    ground: '近處地面材質',
    groundHint: '靠近時，地面會用遊戲本身的材質繪製，維持清晰。',
    daynight: '日夜變化',
    daynightHint: '光線會隨著遊戲一天的時刻變化，窗戶在夜晚會亮起。地區名稱下方的圓環可以移動太陽；點擊就會回到遊戲的時刻。',
    dungeons: '3D地城（實驗性）',
    dungeonsHint: '在3D檢視中顯示地城和團隊副本，房間不畫天花板，可以從上方看到內部。還在開發中：可能有誤或較慢。',
    memory: '顯示卡記憶體：{amount}',
    amount: '約{mb} MB',
    costMb: '+{mb} MB',
    card: '顯示卡',
  },

  window: {
    onTop: '讓Twinmap保持在其他視窗上方',
    textSize: '文字大小',
    gpu: '使用硬體加速',
    gpuHint: '如果地圖閃爍或一直是黑的，請關閉它。關閉後3D檢視會比較慢。',
    restartNeeded: 'Twinmap重新啟動後生效。',
    restartNow: '立即重新啟動',
  },

  phone: {
    title: '手機和平板',
    share: '在我的其他裝置上顯示地圖',
    codeLabel: '旁邊網址的行動條碼，可用手機相機掃描',
    scan: '掃描行動條碼，或開啟',
    homeOnly: '僅限你家用網路中的裝置。Windows可能會詢問一次是否允許。',
  },

  participate: {
    share: '分享關於Forever世界的匿名資料',
    what: '預設為關閉。Twinmap會傳送有助於在地城裡更準確找到你的位置，以及補齊地圖缺漏的資料：地城裡的小地圖、首領和稀有生物死亡的位置、地城的入口、訓練師教授的內容、Questie沒有收錄的生物、物體和任務，以及Twinmap本身的錯誤。絕不包含名字、角色、帳號、聊天內容或螢幕的其他部分。關閉後就不會再傳送任何資料。',
    shareAh: '掃描拍賣場並分享價格',
    shareAhWhat: '適用於中國伺服器，因為Blizzard沒有公布它們的價格。預設為關閉。插件會在你開啟拍賣場時進行掃描，約需一分鐘，最多每15分鐘一次；Twinmap會傳送物品編號、最低價、數量、時間和拍賣場。絕不包含任何名字，不論是你的、你角色的，還是賣家的。關閉後插件就會停止掃描。',
  },
  updates: {
    title: '更新',
    on: '檢查新版本',
    what: '預設為開啟。Twinmap會在啟動時，以及開啟期間每隔幾小時，向GitHub查詢是否有新版本，不會提供任何關於你的資料。關閉後：Twinmap不會再自動更新，你需要從twinmap.app下載新版本。',
  },

  found: {
    inFolder: '在資料夾中找到',
    addon: 'Twinmap Forever插件',
    questie: 'NPC、服務和任務',
    installed: '已安裝',
    get: '到CurseForge取得',
    map: '地圖',
    mapLooking: '尋找中',
    mapNoGame: '正在等待遊戲資料夾',
    mapBuilding: '製作中，{percent}%',
    mapFailed: '未完成：{message}',
    mapReady: '已就緒，遊戲版本{version}',
  },

  addons: {
    title: '為Twinmap提供內容的插件',
    error: '因錯誤而停止：在遊戲中輸入「/twinmap api」可以查看是哪個錯誤。',
    hint: '它們的面板在{edit} > {add}中，單行資料在「{feeds}」面板中。它們傳送的內容只會留在你的裝置上。在這裡關閉的插件不會傳送任何內容。',
  },

  // 飛行管理員 as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); 樓層 as map.corner.levels.
  far: {
    title: '在地城和團隊副本中',
    on: '地城和團隊副本中的精確位置',
    what: 'Twinmap會根據遊戲畫面上指向飛行管理員的標示來推算你的位置；如果你使用MapUtils或Dungeon Maps Navigation，則會從這些插件取得。誤差約一兩碼，也能知道你在哪一層樓。Twinmap尋找位置時，遊戲中指向你所追蹤任務的箭頭會隱藏，離開後就會恢復。關閉後：位置只從小地圖取得。',
  },

  version: {
    updatesNextStart: '會自動更新。Twinmap開啟時找到的新版本，會在你下次開啟時安裝。插件則透過CurseForge更新。',
    // "Bug" in Latin letters, as the game (GS BUG_BUTTON "Bug及建議").
    report: '回報Bug或提出建議',
    firstRun: '重新進行初始設定',
  },

  keys: {
    // 快捷鍵, as apps write it: the game's 按鍵設定 (GS KEY_BINDINGS) is where keys are changed, and here none is.
    title: '快捷鍵',
    layers: '篩選',
    follow: '開啟或關閉「跟隨」',
    north: '地圖跟著角色轉動，或北方朝上',
    side: '把地圖移到面板的另一側',
    spaces: '最上方的工作區，從左邊算起',
    // GS VIDEO_OPTIONS_FULLSCREEN.
    fullScreen: '全螢幕',
    ctrl: 'Ctrl',
    zoom: '文字大小，在地圖以外也可用Ctrl加滾輪',
    // 資訊卡: our word for the label that opens on a point.
    close: '關閉資訊卡、篩選和設定',
    // 鍵 after it: the Arrow of the route is 箭頭.
    arrows: '方向鍵',
    move: '移動和縮放地圖',
    // The game's name of the button (GS KEY_BUTTON2): the drag goes in turn.
    rightDrag: '滑鼠右鍵',
    turn: '拖曳以轉動地圖',
    // GS KEY_SPACE.
    space: '空白鍵',
    label: '在地圖中央開啟資訊卡',
  },

  about: {
    what: '為你的第二螢幕打造的World of Warcraft: Forever即時地圖。依據GNU General Public License第3版發布的自由軟體。不提供任何擔保。',
    notAffiliated: '與Blizzard Entertainment沒有關聯，也未獲其認可。World of Warcraft是Blizzard Entertainment, Inc.的商標。',
    built: { other: '使用的專案：{count}個專案的授權條款' },
    seeText: '查看內容',
  },

  feedback: {
    title: '意見回饋',
    // A GitHub issue is "Issue", as GitHub users in Taiwan say.
    intro: '發現Bug，或有什麼想法嗎？告訴我們。在這裡輸入後按「傳送」，或在GitHub上建立Issue，或寫電子郵件。送出之前，你看得到其中的每一個字。',
    placeholder: '發生了什麼事，或你希望有什麼功能',
    message: '你的訊息',
    email: '你的電子郵件（想收到回覆時填寫）',
    withLog: '附上記錄檔',
    lost: '與遊戲的連線中斷了。記錄檔會說明原因，所以已經附上：取消勾選就不會附上。留下電子郵件，我們就能協助你。',
    fell: 'Twinmap的某個部分意外停止。記錄檔可能會說明原因，所以已經附上：取消勾選就不會附上。留下電子郵件，我們就能協助你。',
    send: '傳送',
    sending: '傳送中',
    github: '在GitHub上建立Issue',
    letter: '寫電子郵件',
    sent: '已傳送。謝謝你。',
    delivers: '按下「傳送」會把你的訊息送給Twinmap的開發者：你寫的文字、這裡顯示的詳細資訊、你填寫的電子郵件，以及已勾選時的記錄檔。在你按下「傳送」之前，不會送出任何內容。',
    privacy: '隱私權',
    noGithub: '沒有GitHub帳號？請用英文或義大利文寫信到{email}。',
    details: 'Twinmap附加在你訊息中的內容',
    logCopy: '回報Bug時，記錄檔很有幫助：它是Twinmap對自身狀況的記錄（啟動、找到遊戲、地圖、連線）。請把它附在你傳送的內容中，或複製後貼到Issue或電子郵件裡。',
    log: '回報Bug時，記錄檔很有幫助：它是Twinmap對自身狀況的記錄（啟動、找到遊戲、地圖、連線）。請把它附在你傳送的內容中。',
    copyDetails: '複製詳細資訊',
    copyLog: '複製記錄檔',
    copied: '已複製',
    close: '關閉',
    letterTop: '發生了什麼事，或你希望有什麼功能：',
    fails: {
      empty: '請先輸入你的訊息。',
      tooLong: '你的訊息太長：最多{most}個字元。',
      tooMany: '短時間內傳送太多訊息。請等一分鐘後再傳送。',
      badEmail: '電子郵件地址看起來不正確。',
      notDelivered: '無法送達訊息。請稍後再試，或使用GitHub或電子郵件。',
      noAnswer: '伺服器沒有回應。請檢查你的連線後再傳送。',
    },
  },
}
