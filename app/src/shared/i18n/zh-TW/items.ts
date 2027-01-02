// 繁體中文 物品: the notes on every key are in en/items.ts.
export default {
  unknownItem: '物品{id}',
  unknownSpell: '法術{id}',

  ago: {
    justNow: '剛剛',
    minutes: { other: '{count}分鐘前' },
    hours: { other: '{count}小時前' },
    days: { other: '{count}天前' },
    weeks: { other: '{count}週前' },
  },

  places: {
    // GS BAGSLOT.
    bags: '背包',
    bank: '銀行',
    // GS EQUIPPED.
    worn: '已裝備',
    // GS KEYRING.
    keyring: '鑰匙圈',
  },

  types: {
    weaponOf: '武器 · {kind}',
    armorOf: '護甲 · {kind}',
    // GS OTHER.
    unknown: '其他',
    // ItemClass zhTW; the classes it leaves as obsolete are ours.
    classes: {
      consumable: '消耗品',
      container: '容器',
      weapon: '武器',
      gem: '寶石',
      armor: '護甲',
      reagent: '材料',
      projectile: '彈藥',
      tradeGoods: '商品',
      itemEnhancement: '物品強化',
      recipe: '配方',
      money: '金錢',
      quiver: '箭袋',
      quest: '任務',
      key: '鑰匙',
      permanent: '永久',
      miscellaneous: '其他',
    },
    // ItemSubClass 2.x DisplayName zhTW.
    weapons: {
      axe: '斧',
      bow: '弓',
      gun: '槍械',
      mace: '錘',
      polearm: '長柄武器',
      sword: '劍',
      warglaive: '戰刃',
      staff: '法杖',
      exotic: '異種武器',
      fistWeapon: '拳套',
      miscellaneous: '其他',
      dagger: '匕首',
      thrown: '投擲武器',
      spear: '矛',
      crossbow: '弩',
      wand: '魔杖',
      fishingPole: '魚竿',
    },
    // ItemSubClass 4.x DisplayName zhTW; sigil (4.10) is not in Forever's table: the retail name. Relic: GS INVTYPE_RELIC.
    armors: {
      miscellaneous: '其他',
      cloth: '布甲',
      leather: '皮甲',
      mail: '鎖甲',
      plate: '鎧甲',
      cosmetic: '造型',
      shield: '盾牌',
      libram: '聖契',
      idol: '雕像',
      totem: '圖騰',
      sigil: '符印',
      relic: '聖物',
    },
  },

  // The game's slot names (GS HEADSLOT ... RANGEDSLOT); the tabard is 外袍 in the character window.
  slots: {
    head: '頭部',
    neck: '頸部',
    shoulder: '肩部',
    back: '背部',
    chest: '胸部',
    shirt: '襯衣',
    tabard: '外袍',
    wrist: '手腕',
    hands: '手',
    waist: '腰部',
    legs: '腿部',
    feet: '腳',
    // GS FINGER0SLOT: the game names the slot, not the ring.
    ring: '手指',
    trinket: '飾品',
    mainHand: '主手',
    offHand: '副手',
    ranged: '遠程',
  },

  // GS PLAYER_LEVEL_NO_SPEC_WITH_RACE "等級%s%s %s": a space between race and class.
  character: {
    line: '等級{level}{race} {class}',
    kind: '{race} {class}',
  },
  // ChrRaces zhTW.
  races: {
    human: '人類',
    orc: '獸人',
    dwarf: '矮人',
    nightElf: '夜精靈',
    undead: '不死族',
    tauren: '牛頭人',
    gnome: '地精',
    troll: '食人妖',
  },
  // ChrClasses zhTW.
  classes: {
    warrior: '戰士',
    paladin: '聖騎士',
    hunter: '獵人',
    rogue: '盜賊',
    priest: '牧師',
    shaman: '薩滿',
    mage: '法師',
    warlock: '術士',
    druid: '德魯伊',
  },
  // No plural in Chinese: the same names.
  classesAll: {
    warrior: '戰士',
    paladin: '聖騎士',
    hunter: '獵人',
    rogue: '盜賊',
    priest: '牧師',
    shaman: '薩滿',
    mage: '法師',
    warlock: '術士',
    druid: '德魯伊',
  },

  page: {
    noCharacter: '還沒有角色。開啟Twinmap Forever插件並登入角色，它的背包就會顯示在這裡，遊戲關閉時也看得到。',
    filter: '依名稱或類型篩選',
    filterLabel: '篩選物品',
    whereLabel: '位置',
    all: '全部',
    // Each part as "label：amount", like GS SELL_PRICE "售價".
    worth: '賣給商人：{money}',
    auction: '拍賣場：{money}',
    money: '金錢：{money}',
  },

  doll: {
    label: '已裝備',
    // GS CHARACTER_BUTTON "角色資訊".
    open: '在遊戲中開啟角色資訊視窗',
    keyHint: '{key}，除非你改過按鍵',
    waitNote: '視窗開啟且沒有東西遮住角色時，就會立刻擷取圖片。',
    cancel: '取消',
    save: '儲存…',
    retake: '重新擷取',
    taken: '{ago}擷取',
    none: '還沒有{name}的圖片',
    noneNote: '在遊戲中開啟角色資訊視窗，就會自動擷取。',
  },

  held: {
    bags: '背包',
    bagsNow: '目前的內容',
    bagsAsOf: '{ago}的內容',
    bank: '銀行',
    bankSeen: '{ago}查看',
    // The game calls both the backpack and a bag 背包 (GS BAG_NAME_BACKPACK, BAGSLOT).
    backpack: '背包',
    reagents: '材料袋',
    keyring: '鑰匙圈',
    bankBags: '銀行和銀行背包',
    used: '已用{used}/{count}格',
    // GS EMPTY "空".
    empty: { other: '空 · {count}格' },
  },

  bank: {
    none: '還沒有銀行的資料',
    open: '在遊戲中開啟一次銀行：裡面的物品就會顯示在這裡，遊戲關閉時也看得到。',
    where: '與任何主城的銀行職員交談。',
  },

  professions: {
    primary: '專業技能',
    // GS SECONDARY_SKILLS.
    secondary: '次要技能',
    filter: '篩選配方',
    known: '已學會',
    unknown: '未學習',
    unknownNote: '數字：該配方變成黃色時的技能等級。',
    optimal: '橘色：必定提升',
    medium: '黃色：很可能提升',
    easy: '綠色：很少提升',
    trivial: '灰色：不會提升',
    noMatch: '沒有符合的配方。',
    none: '還沒有專業技能',
    learn: '在任何主城向專業技能訓練師學習一項：它的等級和配方就會顯示在這裡。',
    also: '烹飪、急救和釣魚也算在內。',
    unseen: '還沒有配方的資料',
    open: '在遊戲中開啟一次{profession}：它的配方就會顯示在這裡，遊戲關閉時也看得到。',
    again: '在遊戲中再開啟一次{profession}：它的分類和未學習的配方也會顯示在這裡。',
    gathers: '{profession}沒有配方：只能顯示它的等級。',
  },

  spellbook: {
    filter: '篩選法術',
    // GS SPELL_PASSIVE.
    passive: '被動',
    noMatch: '沒有符合的法術。',
    none: '還沒有法術書',
    login: '更新Twinmap插件並登入遊戲：你法術書中的法術就會顯示在這裡，遊戲關閉時也看得到。',
  },

  talents: {
    spent: { other: '已使用{count}點' },
    // GS UNSPENT_TALENT_POINTS "未配置天賦：%s".
    free: '未配置天賦：{count}',
    // GS TOOLTIP_TALENT_RANK "等級 %d/%d", TOOLTIP_TALENT_NEXT_RANK "下一級：".
    rank: '等級 {rank}/{most}',
    next: '下一級：',
    // After GS TOOLTIP_TALENT_TIER_POINTS "需要%1$d點%2$s系天賦".
    need: { other: '還需要{count}點{tree}系天賦' },
    none: '還沒有天賦',
    learn: '天賦從等級10開始，之後每級獲得一點。在遊戲的天賦視窗中使用後，就會顯示在這裡。',
  },

  table: {
    columns: {
      item: '物品',
      character: '角色',
      type: '類型',
      where: '位置',
      qty: '數量',
      // GS SELL_PRICE.
      value: '售價',
      auction: '拍賣場',
    },
    nothingLike: '{name}沒有符合「{typed}」的物品。',
    nothing: '這裡沒有東西。',
    bagsNow: '背包為目前的內容',
    bagsAsOf: '背包為{ago}的內容',
    bankSeen: '銀行為{ago}最後一次開啟時的內容',
    bankUnseen: '還沒有銀行的資料：請在遊戲中開啟一次',
  },

  others: {
    title: '其他角色',
    where: '儲存在這台電腦上',
    show: '顯示{name}',
    seen: '{name}：{ago}上線',
  },

  popup: {
    sellPrice: '售價：{price}',
    auction: '拍賣場：{price}',
    each: '（單價{price}）',
    notOnSale: '拍賣場：沒有上架',
    wears: '裝備中',
    inBags: '背包{count}個',
    inBank: '銀行{count}個',
    noneHeld: '你的角色都沒有這件物品',
    restFromGame: '遊戲提供資料後，其餘內容就會顯示在這裡。',
    soldBy: '商人：{npc}',
    soldByIn: '商人：{npc}，{zone}',
    perPack: '{price}/{count}個',
    moreVendors: { other: '還有{count}個商人' },
    // GS WARDROBE_TOOLTIP_BOSS_DROP_FORMAT "首領掉落：%s".
    dropsFrom: '掉落：{npc}',
    dropsFromIn: '掉落：{npc}，{zone}',
    moreDrops: { other: '還有{count}個' },
    foundIn: '來源：{object}',
    foundInIn: '來源：{object}，{zone}',
  },

  npc: {
    sells: '出售{count}種物品',
    subSells: '{sub} · 出售{count}種物品',
    notLearned: '尚未學習{profession}',
    teaches: '只教導{classes}。',
    teachesPick: '只教導{classes}：請選擇角色來查看它能學習的內容。',
    learnNow: '現在可學 · {count}',
    atLevel: '等級 {level}',
    atSkill: '技能{skill}',
    nextRank: '下一級',
    sellsHeading: '出售 · {count}',
    rank: '等級 {rank}',
    nextNeeds: '技能{skill}，等級 {level}',
    talent: '天賦',
    quest: '任務',
    questTaught: '由任務「{quest}」習得',
    classQuest: '由職業任務習得',
    columns: {
      item: '物品',
      price: '價格',
      ah: '拍賣',
      bags: '背包',
      bank: '銀行',
    },
    ahNote: '拍賣場中相同數量的最低價',
    ahPrice: '拍賣{price}',
    known: '已學會 · {count}',
    show: '顯示',
    hide: '隱藏',
    noCharacter: '還沒有角色：請開啟Twinmap Forever插件並登入角色。',
    recipesRead: '{name} · 配方為最後一次開啟{profession}視窗時的內容',
    recipesUnread: '{name} · 請在遊戲中開啟一次{profession}視窗，以讀取已學會的配方',
    spellsNow: '{name}，等級 {level} · 法術為目前的內容',
    spellsAsOf: '{name}，等級 {level} · 法術為{ago}的內容',
    bankSeen: '銀行為{ago}查看的內容 · {name}',
    bankUnseen: '還沒有銀行的資料：請在遊戲中開啟一次 · {name}',
  },

  loot: {
    place: { other: '{place} · {count}件物品' },
    shared: '其他許多生物也會掉落 · {count}',
    chance: '已知的掉落機率會顯示出來。',
    none: '還不知道這個首領的戰利品。',
  },

  shopping: {
    title: '購物清單',
    empty: '清單還是空的。在專業技能訓練師的面板用+加入配方，或在搜尋中用+加入物品。',
    forWho: '給{name}',
    making: '製作中 · {count}',
    makeFirst: '先製作 · {count}',
    missing: '缺少 · {count}',
    fromDungeons: '來自地城 · {count}',
    bossIn: '{boss}，{dungeon}',
    learned: '已學會配方',
    ready: '已備齊 · {count}',
    toBuy: '需花費{price}',
    youKnow: '{profession} · 你已學會',
    needs: '需要{profession}{skill}，你目前{have}',
    notKnown: '{profession} · 未學習',
    unread: '{profession} · 請在遊戲中開啟一次它的視窗',
    takes: '每個需要{items}',
    takesFor: '每{count}個需要{items}',
    // "×" keeps the count off the name.
    amount: '{item}×{count}',
    toLearn: '需{profession}{skill}才能學習',
    make: '製作{count}個',
    of: '{missing}/{count}',
    folded: { other: '缺少{count}項' },
    foldedNone: '全部備齊',
    fold: '收合購物清單',
    unfold: '展開購物清單',
    fewer: '減少一個',
    more: '增加一個',
    add: '把{item}加入購物清單',
    remove: '把{item}從購物清單移除',
    onMap: '在地圖上顯示商人',
    toRoute: '加入路線',
  },

  picker: {
    inGame: '遊戲中',
    seen: '{ago}上線',
    // GS TUTORIAL_TITLE26.
    rested: '充分休息{percent}',
    list: '角色',
    forget: '移除',
    note: '儲存在這台電腦上，資料來自你遊玩時插件提供的內容。右鍵點擊角色可以將它移除。',
  },

  resize: '拖曳可調整寬度',
}
