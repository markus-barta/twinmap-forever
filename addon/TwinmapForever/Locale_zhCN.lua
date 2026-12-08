-- 简体中文插件: the notes on every key are in Locale.lua, the rules and the glossary in the design notes (l10n.md).
-- The game's 你, its full-width punctuation, no spaces between Chinese and Latin words or numbers.
local _, ns = ...

ns.texts.zhCN = {
  ["say"] = "Twinmap Forever：{line}",

  ["command.noRoute"] = "没有可以跳过的路线。",
  ["command.paused"] = "信号条已暂停。",
  ["command.on"] = "信号条已开启。",
  ["command.appPausedToo"] = "Twinmap也暂停了信号条，请在Twinmap中恢复。",
  ["status.version"] = "Twinmap Forever {version}，协议{protocol}",
  ["status.appPaused"] = "Twinmap暂停了信号条。请在Twinmap中恢复，或输入/reload。",
  ["status.noInbox"] = "本次登录无法接收来自Twinmap的任何内容（{why}）。请打开一次Twinmap，然后重新启动游戏。",

  ["inbox.newer"] = "CurseForge上有新版本（{version}），你正在使用{current}。",

  ["arrow.followed"] = "箭头正在指向{name}。",
  ["arrow.afterRoute"] = "路线完成后，箭头将指向{name}。",
  ["arrow.unfollowed"] = "不再追踪{name}。",
  ["arrow.nextStop"] = "这是路线的下一个途经点：输入/twinmap skip跳过。",
  ["arrow.onRoute"] = "箭头正在沿路线指引：输入/twinmap skip前往下一个途经点。",
  ["arrow.arrived"] = "你已到达{name}。",
  ["arrow.yards"] = "{yards}码",
  ["arrow.noWay"] = "此处无方向",
  ["arrow.stopOf"] = "{far} · 途经点{index}/{count}",
  ["pin.default"] = "标记",
  ["pin.point"] = "该地点",

  ["marks.removed"] = "{name}已从你的标记中移除。",
  ["marks.waiting"] = "请先打开Twinmap再放置更多标记：最近的{count}个标记还未被接收。",
  ["marks.set"] = "{name}将保持标记，直到你到达那里。在Twinmap中保存即可保留。",
  ["marks.tip"] = "Twinmap标记。点击以追踪。",
  ["marks.tipFollowed"] = "Twinmap标记，正在追踪。点击以停止追踪。",
  ["marks.tipRemove"] = "Alt+右键点击以移除。",

  ["route.stop"] = "途经点{index}/{count}：{name}。",
  ["route.complete"] = "路线完成。",
  ["route.defaultStop"] = "途经点{index}",

  ["alerts.again"] = "{item}重新在拍卖行上架，最低{price}。",
  ["alerts.againHour"] = "{item}重新在拍卖行上架，最低{price}（{hour}的价格）。",
  ["alerts.below"] = "{item}在拍卖行的价格为{price}，低于{limit}。",
  ["alerts.belowHour"] = "{item}在拍卖行的价格为{price}，低于{limit}（{hour}的价格）。",
  ["alerts.above"] = "{item}在拍卖行的价格为{price}，高于{limit}。",
  ["alerts.aboveHour"] = "{item}在拍卖行的价格为{price}，高于{limit}（{hour}的价格）。",
  ["alerts.undercut"] = "你的{item}（单价{limit}）被压价：拍卖行{price}。",
  ["alerts.undercutHour"] = "你的{item}（单价{limit}）被压价：拍卖行{price}（{hour}的价格）。",

  ["strip.reminder"] = "Twinmap：请勿遮挡微缩地图，\n不要旋转，缩到最小",
  ["strip.tipInside"] = "在地下城和战场中，Twinmap通过这个微缩地图找到你的位置。",
  ["strip.tipHideInside"] = "右键点击以隐藏，直到下一个地下城或战场。",

  ["options.flicker"] = "光敏性警告：Twinmap通过每秒多次改变游戏窗口边缘一条1像素宽的线的颜色，向应用传送数据。如果闪烁的光线会对你造成影响，请用下方的按钮暂停信号条，或随时输入/twinmap pause暂停。",
  ["options.row"] = "{label}：{value}",
  ["options.strip"] = "信号条",
  ["options.strip.on"] = "开启",
  ["options.strip.paused"] = "已暂停",
  ["options.strip.hint"] = "已暂停：不绘制任何内容，应用也不再跟随你的角色。",
  ["options.position"] = "位置",
  ["options.position.top"] = "顶部边缘",
  ["options.position.bottom"] = "底部边缘",
  ["options.position.left"] = "左侧边缘",
  ["options.position.right"] = "右侧边缘",
  ["options.position.hint"] = "线条所在的游戏窗口边缘。",
  ["options.map"] = "游戏地图",
  ["options.altClick"] = "Alt+左键点击放置Twinmap标记",
  ["options.altClick.hint"] = "在游戏的世界地图上。关闭：点击留给其他导航插件。",
  ["options.commands"] = "命令",
  ["options.command"] = "{command}：{what}",
  ["options.commands.status"] = "插件版本，以及是否收到应用的信号",
  ["options.commands.pause"] = "暂停信号条，或重新开启",
  ["options.commands.skip"] = "将路线推进到下一站",
}
