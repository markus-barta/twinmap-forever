// 简体中文 Twinmap: the notes on every key are in en/.
export default {
  // GS SETTINGS.
  title: '设置',
  categories: {
    label: '类别',
    general: '常规',
    appearance: '外观',
    graphics: '图形',
    game: '游戏和插件',
    privacy: '隐私',
    about: '关于 Twinmap',
  },
  // Back is 返回; GS BACK 后退 is a step back in a list of pages.

  gameFolder: {
    title: '游戏文件夹',
    notFound: '未找到',
    change: '更改文件夹',
    choose: '选择游戏文件夹',
  },

  distances: {
    label: '距离',
    yards: '码',
    metres: '米',
  },

  layout: {
    label: '地图',
    left: '左侧',
    right: '右侧',
    hint: '随时按 M 切换到另一侧。',
    custom: '地图的位置由你的布局决定：用{edit}来移动它。',
  },

  appearanceTabs: {
    map: '地图',
    themes: '主题',
  },

  themes: {
    lines: {
      dusk: '夜空蓝、星光金，顶部一道天空。',
      twinmap: '青铜、石材与标志的衬线字体。一如既往。',
      slate: '扁平深色，细边框，一种强调色。',
    },
    soon: '更多主题将在后续版本中推出',
  },

  accent: {
    label: '强调色',
    theme: '主题默认',
    faction: '我的阵营',
    class: '我的职业',
    own: '其他颜色',
    hint: '用于标题、当前页面和已开启的项目。任务、目标和服务的颜色保持不变。',
  },

  density: {
    label: '密度',
    normal: '标准',
    compact: '紧凑',
    hint: '紧凑模式下面板能显示更多行：行和标题更矮。',
  },

  mapLook: {
    label: '2D地图',
    tiles: '微缩地图',
    parchment: '世界地图',
    hint: '世界地图按游戏自己的地图绘制，所有区域都显示为已探索，不显示 Twinmap 的地名。3D视图仍使用微缩地图。',
  },

  again: {
    label: '回到你的角色',
    after10: '10秒后',
    after30: '30秒后',
    after60: '1分钟后',
    after0: '从不',
    hint: '开启“跟随”时，移开地图后不再操作，地图就会回到角色。关闭“跟随”时，地图停在你移到的位置。',
  },

  roads: {
    label: '步行路径',
    balanced: '均衡',
    prefer: '优先走道路',
    hint: '“优先走道路”会更多地沿着道路走，即使路程稍长。步行距离也按此计算。',
  },

  arrow: {
    title: '箭头',
    colour: '颜色',
    size: '大小',
    default: '默认',
  },

  you: {
    label: '3D视图中的你',
    arrow: '箭头',
    both: '箭头和角色',
    character: '角色',
    hint: '近处显示你的角色，穿着当前的装备。距离较远或角色尚在生成时，显示箭头。',
  },

  face: {
    title: '你角色的面部',
    get: '向Blizzard获取',
    asking: '正在向Blizzard查询',
    got: '由Blizzard提供，{ago}',
    again: '重新查询',
    remove: '移除',
    start: '在3D视图中，{name}显示的是其种族的初始面部。Blizzard知道真实的面部和发型。只有在你按下按钮并同意后，Twinmap才会查询。',
    kept: '去过理发店后，请先登出游戏，再重新查询。Blizzard允许Twinmap将面部保留30天：它将于{date}删除，之后你可以重新查询。',
    region: 'Twinmap还不知道这个角色所在的地区。请在Twinmap打开时用该角色登录一次游戏。',
    elsewhere: '仅适用于EU和US地区的角色。',
    fails: {
      notFound: 'Blizzard没有这个名字的角色，或者该角色已隐藏。如果是新角色，请先登出一次游戏。如果已隐藏，请在Battle.net账号的隐私部分允许共享你的游戏数据。然后再试一次。',
      tooMany: '查询次数过多。请一小时后再试。',
      off: '此功能目前已关闭。请改天再试。',
      busy: '目前查询的玩家过多。请稍后再试。',
      noAnswer: '没有回应。请检查网络连接后再试。',
    },
    ask: {
      title: '向Blizzard查询{name}的面部？',
      sends: 'Twinmap会把该角色的名字、姓氏和地区（{region}）发送到我们的服务器。服务器向Blizzard查询其种族、性别、面部和发型，不保留名字，也不保留查询结果。',
      gets: '你得到的是上次登出游戏时的角色外观。查询结果保存在这台电脑上，最多30天。在Battle.net账号的隐私部分中隐藏的角色无法找到。',
      later: '只有当你按下“{again}”时，Twinmap才会再次查询。设置中的“{remove}”会删除查询结果。Twinmap与Blizzard无关联，也未获得其认可。',
      full: '全部详情',
      yes: '是，查询',
      no: '不，谢谢',
    },
  },

  icons: {
    label: '地图图标',
    game: '游戏',
    hint: '用于可接任务、可交任务和任务目标。所选图标中没有的，显示 Twinmap 的图标。',
  },

  iconSize: {
    label: '图标大小',
    hint: '用于任务、任务目标、NPC、矿脉、草药和地图上的其他图标。首领和我的标记保持不变。',
  },

  objectives: {
    label: '任务目标',
    icons: '图标',
    areas: '区域',
    game: '游戏的区域',
    hint: '区域与游戏地图一样，围绕 Questie 标出每个任务目标的位置绘制。游戏的区域就是游戏地图自己绘制的区域。',
    tips: '悬停时显示进度',
    list: '在任务列表中显示任务目标',
    listHint: '任务旁的 - 和 + 可在列表中隐藏或显示该任务的目标。',
  },

  graphics: {
    quality: '画质',
    low: '低',
    medium: '中',
    high: '高',
    custom: '自定义',
    qualityHint: '一次设置下面的所有项目。改动其中任何一项，就会变为自定义。',
    view3d: '3D视图',
    damaged: '这台电脑上有部分游戏文件已损坏（{count}个），因此这里缺少一些建筑和物件。修复方法：打开战网，点击“进入游戏”旁的齿轮，选择“扫描和修复”。',
    buildings: '建筑',
    cost: '每一项都会占用内存和显卡时间。只保存在此窗口：手机或平板各自保存自己的选择。',
    trees: '树木',
    density: '树木数量',
    few: '少',
    some: '中',
    many: '多',
    treesHint: '茂密的森林会被疏化，角色周围不绘制树叶，地面和道路保持可见。',
    objects: '物件',
    objectsHint: '栅栏、推车、路灯、帐篷、火盆。',
    npcs: 'NPC',
    npcsHint: '近处显示任务和服务相关的人物与生物。',
    npcsMove: 'NPC动画',
    npcsMoveHint: '像游戏中一样活动，你的角色也是如此。视野中有他们时，3D视图的负担会略微增加。',
    ground: '近处地面纹理',
    groundHint: '近处的地面使用游戏自身的纹理绘制，保持清晰。',
    daynight: '昼夜',
    daynightHint: '光照跟随游戏中的时间，夜晚窗户会亮起。区域名称下方的圆环可以移动太阳，点击即回到游戏时间。',
    dungeons: '3D地下城（实验性）',
    dungeonsHint: '在3D视图中显示地下城和团队副本，房间从上方敞开。仍在开发中：显示可能有误或较慢。',
    memory: '显卡内存：{amount}',
    amount: '约 {mb} MB',
    costMb: '+{mb} MB',
    card: '显卡',
  },

  window: {
    onTop: '让Twinmap始终显示在其他窗口上方',
    // GS FONT_SIZE.
    textSize: '字体大小',
    gpu: '使用硬件加速',
    gpuHint: '如果地图闪烁或一直黑屏，请关闭此项。关闭后3D视图会变慢。',
    restartNeeded: '重新启动Twinmap后生效。',
    // GS RESTART.
    restartNow: '立即重新启动',
  },

  phone: {
    title: '手机和平板',
    share: '在我的其他设备上显示地图',
    codeLabel: '旁边的地址，以二维码形式供手机相机扫描',
    scan: '扫描二维码，或打开',
    homeOnly: '仅限你家庭网络中的设备。Windows可能会询问一次是否允许。',
  },

  participate: {
    share: '分享关于Forever世界的匿名数据',
    // Worded as participate.what in zh/index.ts. Chat is 聊天, as the game (GS CHAT).
    what: '除非你手动开启，否则保持关闭。Twinmap会发送有助于在地下城中更准确地找到你、并补全地图所缺内容的数据：地下城内的微缩地图、首领和稀有怪物死亡的位置、地下城的入口、训练师教授的内容、Questie没有收录的生物、物体和任务，以及Twinmap自身的错误。绝不发送名字、角色、账号、聊天内容或屏幕上的其他内容。关闭后便不再发送任何内容。',
    shareAh: '扫描拍卖行并分享价格',
    shareAhWhat: '适用于中国服务器，因为Blizzard不公开其拍卖价格。除非你手动开启，否则保持关闭。插件会在你打开拍卖行时进行扫描，每次约一分钟，最多每15分钟一次；Twinmap会发送物品编号、最低价、数量、时间和拍卖行。绝不发送任何名字：你的、你角色的或卖家的都不会。关闭后插件便停止扫描。',
  },
  updates: {
    title: '更新',
    on: '检查新版本',
    what: '除非你手动关闭，否则保持开启。Twinmap会在启动时以及运行期间每隔几小时向GitHub询问是否有更新的版本，不会透露任何关于你的信息。关闭后，Twinmap将不再自动更新，新版本需要从twinmap.app下载。',
  },

  found: {
    inFolder: '文件夹中找到的内容',
    // Addon is 插件, as the game's AddOns button (GS ADDONS).
    addon: 'Twinmap Forever插件',
    // Services is 服务, as the group of the map.
    questie: 'NPC、服务和任务',
    installed: '已安装',
    get: '从CurseForge获取',
    map: '地图',
    mapLooking: '正在查找',
    mapNoGame: '等待游戏文件夹',
    mapBuilding: '正在生成，{percent}%',
    mapFailed: '未生成：{message}',
    mapReady: '已就绪，游戏版本{version}',
  },

  addons: {
    title: '可向Twinmap提供内容的插件',
    error: '因错误而停止：在游戏中输入/twinmap api可查看具体错误。',
    hint: '它们的面板位于{edit} > {add}，单行数据位于{feeds}面板。它们发送的内容只保留在你的设备上。在此处关闭的插件不会发送任何内容。',
  },

  // Worded as settings.far in en/settings.ts. 飞行管理员 as the game (GS MINIMAP_TRACKING_FLIGHTMASTER); 层 as map.corner.levels.
  far: {
    title: '地下城和团队副本',
    on: '地下城和团队副本中的精确位置',
    what: 'Twinmap根据游戏在你屏幕上指向飞行管理员的方向确定你的位置；如果你在使用MapUtils或Dungeon Maps Navigation，则直接采用它们的位置：误差在一两码以内，还能知道你所在的层。Twinmap查找位置期间，游戏中指向你所追踪任务的箭头会被隐藏，离开后会恢复。关闭后，位置仅来自微缩地图。',
  },

  version: {
    updatesNextStart: '自动更新。Twinmap打开时发现的新版本会在下次打开时安装。插件通过CurseForge更新。',
    // "Bug" in Latin letters, as the game (GS SEND_BUG 提交Bug, GS BUG_BUTTON Bug及建议).
    report: '提交Bug或建议',
    firstRun: '重新进行首次设置',
  },

  keys: {
    // Key Bindings in the game (GS KEY_BINDINGS).
    title: '按键设置',
    layers: '筛选',
    // The map following the character is GS FOLLOW 跟随 (glossary); "打开/关闭" as GS BINDING_NAME_TOGGLEMINIMAPROTATION.
    follow: '打开/关闭跟随',
    north: '地图随角色转向，或保持北方朝上',
    side: '地图移到面板另一侧',
    spaces: '顶部的分区，从左到右',
    // GS VIDEO_OPTIONS_FULLSCREEN.
    fullScreen: '全屏幕',
    // Chinese keyboards print Ctrl (GS CTRL_KEY "CTRL键").
    ctrl: 'Ctrl',
    zoom: '字体大小，在地图外也可用Ctrl+鼠标滚轮',
    // 信息卡: our word for the label that opens on a point.
    close: '关闭信息卡、筛选或设置',
    // 键 after it: the Arrow of the route is 箭头.
    arrows: '方向键',
    move: '移动和缩放地图',
    // The game's name of the button (GS KEY_BUTTON2): the drag goes in turn, as in German and Korean.
    rightDrag: '鼠标右键',
    turn: '按住拖动：旋转地图',
    // GS KEY_SPACE.
    space: '空格键',
    label: '地图中央地点的信息卡',
  },

  about: {
    // Names under the licence and the trademark stay as their owners write them.
    what: '用于第二块屏幕的World of Warcraft: Forever实时地图。基于GNU General Public License第3版的自由软件。不提供任何担保。',
    notAffiliated: '与Blizzard Entertainment无关联，也未获其认可。World of Warcraft是Blizzard Entertainment, Inc.的商标。',
    built: { other: '构建所用：内含{count}个项目的许可证' },
    seeText: '查看全文',
  },

  feedback: {
    // Feedback is 反馈 (glossary).
    title: '反馈',
    // A GitHub issue is "Issue", as Chinese GitHub users say.
    intro: '发现了Bug，或者有什么想法？告诉我们。在这里写下来并点击“发送”，或者在GitHub上提交Issue，或者发电子邮件。发出之前，你能看到其中的每一个字。',
    placeholder: '发生了什么，或者你希望有什么功能',
    message: '你的消息',
    email: '你的电子邮件（如需回复）',
    withLog: '附上日志',
    lost: '与游戏的连接已中断。日志会说明原因，因此已附上：不想发送请取消勾选。留下你的电子邮件，我们就能帮助你。',
    fell: 'Twinmap的某个部分意外停止了。日志可能会说明原因，因此已附上：不想发送请取消勾选。留下你的电子邮件，我们就能帮助你。',
    // GS SEND_LABEL.
    send: '发送',
    sending: '正在发送',
    github: '在GitHub上提交Issue',
    letter: '写电子邮件',
    sent: '已发送。谢谢。',
    delivers: '点击“发送”会把你的消息交给Twinmap开发者：你写的文字、这里显示的详细信息、你填写的电子邮件（如有），以及勾选时的日志。点击“发送”之前，什么都不会发出。',
    privacy: '隐私',
    noGithub: '没有GitHub账号？请用英语或意大利语写信至{email}。',
    details: 'Twinmap添加到你消息中的内容',
    logCopy: '如果是Bug，日志会有帮助：它是Twinmap对自身运行情况的记录（启动、找到游戏、地图、连接）。把它附在要发送的内容中，或者复制后粘贴到Issue或电子邮件里。',
    log: '如果是Bug，日志会有帮助：它是Twinmap对自身运行情况的记录（启动、找到游戏、地图、连接）。把它附在要发送的内容中。',
    copyDetails: '复制详细信息',
    copyLog: '复制日志',
    copied: '已复制',
    close: '关闭',
    letterTop: '发生了什么，或者你希望有什么功能：',
    fails: {
      empty: '请先写下你的消息。',
      tooLong: '你的消息太长了：最多{most}个字符。',
      tooMany: '短时间内发送的消息太多。请等一分钟后再发送。',
      badEmail: '电子邮件地址似乎不正确。',
      notDelivered: '消息未能送达。请稍后再试，或者使用GitHub或电子邮件。',
      noAnswer: '服务器没有响应。请检查网络连接后再发送。',
    },
  },
}
