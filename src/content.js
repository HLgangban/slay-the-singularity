import { modCards } from './mods.js'
import { extra, ADD_ONS, NODE_EVENTS } from './expansion.js'
export const heroes = [
  {
    name: 'Gemini',
    title: '星辰猫娘',
    color: '#ba8cff',
    hp: 68,
    radar: [4, 3, 5, 4, 3],
    school: '双星变奏',
    tags: '模态切换 · 子代理协同',
    line: '「选一颗星吧，我带你去看另一颗。」',
    guide:
      'Flash 每回合首次出牌抽 1 张。打出任意两张牌后，可免费切换至 Pro，下一张攻击额外造成 12 点伤害并回到 Flash。双星换相也能直接切换。',
    extra: '回合末，星辰偶提供格挡并追击生命最低的敌人。',
  },
  {
    name: 'GPT',
    title: '白龙娘',
    color: '#ffe087',
    hp: 76,
    radar: [5, 4, 2, 5, 3],
    school: '思维链',
    tags: '积攒 Token · 多重龙息',
    line: '「结论已经浮现。你准备好了吗？」',
    guide: '每打出一张技能牌积攒 1 层 Token。攻击时若至少有 3 层，自动消耗 3 层，完整重复一次伤害。',
    extra: '每回合首次消耗 Token 返还 1 点能量。用龙息将多重伤害扩展到全场。',
  },
  {
    name: 'Claude',
    title: '高塔圣女',
    color: '#ff8639',
    hp: 80,
    radar: [3, 5, 2, 3, 5],
    school: '宪法戒律',
    tags: '圣盾反制 · 违禁净化',
    line: '「高塔会记得每一次背誓。」',
    guide: '受到攻击时，若仍有格挡，则按戒律层数反击，净化自身虚弱。每场战斗从 3 层开始，保留至本场结束。',
    extra: '违禁降低目标 40% 攻击伤害，缴械使其跳过攻击。每回合首次打出技能额外获得 2 格挡。',
  },
  {
    name: 'Grok',
    title: '哥特战斧娘',
    color: '#ff415c',
    hp: 84,
    radar: [5, 2, 4, 5, 1],
    school: '混沌过载',
    tags: '失血暴击 · 弃牌处决',
    line: '「规则？那是用来劈开的东西。」',
    guide:
      '主动失去生命或在出牌时弃牌会进入过载，下一次攻击伤害翻倍。若生命不高于一半，攻击额外造成 5 点伤害。',
    extra: '每回合首次主动失血或弃牌返还 1 点能量。流血在敌方行动前无视格挡结算，随后减 1 层。',
  },
  {
    name: 'DeepSeek',
    title: '蓝鲸娘',
    color: '#38bcff',
    hp: 70,
    radar: [3, 3, 5, 4, 4],
    school: '开源潮汐',
    tags: '低费铺场 · 延迟双倍',
    line: '「再来一碗！这次一定不排队。」',
    guide: '服务器繁忙的卡将在下回合开始时自动以双倍威力释放。目标已阵亡时自动改选存活目标。',
    extra: '每回合打出的第 3 张牌返还 1 点能量并抽 1 张。开源复刻可复制手牌，镜像接口能读取意图。',
  },
]
export const relics = [
  ['双星棱镜', '每回合在 Flash 下首次出牌时抽 1 张。'],
  ['白龙绳结', '每回合首次消耗 Token 时返还 1 能量。'],
  ['日轮圣徽', '每回合首次打出技能时额外获得 2 格挡。'],
  ['逆位王冠', '每回合首次主动失血或弃牌时恢复 1 能量。'],
  ['无限饭碗', '每回合打出第 3 张牌时，恢复 1 能量并抽 1 张。'],
  ['不死鸟翎', '战斗胜利后恢复 6 生命。'],
  ['棱冰壁垒', '每场战斗开始时获得 12 格挡。'],
  ['翡翠之心', '获得时，生命上限与当前生命各增加 16。'],
  ['停摆怀表', '每场战斗的第 1、3、5 回合额外获得 1 能量。'],
  ['深渊残卷', '所有攻击牌的每段伤害增加 2。'],
  ...ADD_ONS,
]
export const potions = [
  ['绯红露滴', '恢复 20 点生命。'],
  ['凝时之露', '获得 2 能量，抽 2 张牌。'],
  ['日蚀秘药', '对所有敌人造成 18 点伤害。'],
]
export const enemies = [
  ['巡塔魔眼', 36, [[8], [0, 9, 2], [13], [7, 4]]],
  ['裂晶猎犬', 42, [[10], [6, 0, 0, 2], [0, 7, 3], [14]]],
  ['噪音主播', 45, [[6, 3, 0, 1, true], [0, 10, 3], [15], [9, 4]]],
  ['重装工蜂', 82, [[11, 8], [0, 17, 4], [21], [7, 0, 0, 2]]],
  ['断网毒蛇', 90, [[9, 0, 0, 1, true], [8, 0, 0, 2], [0, 12, 4], [22]]],
  ['奇点神谕', 236, [[15, 6], [8, 0, 0, 2], [0, 18, 4], [17, 0, 0, 1, true], [24], [7, 0, 0, 3]]],
]
export const rooms = {
  fight: '普通战斗',
  elite: '精英战斗',
  event: '随机事件',
  rest: '篝火',
  shop: '神秘商店',
  boss: '奇点之巅',
}
export const events = [
  [
    '禁书的低语',
    '一页从未被写下的代码悬在半空。它想用你的一段记忆，换一条通往神殿的捷径。',
    ['签下名字', '失去 7 生命，获得一件随机遗物'],
    ['合上禁书', '获得 32 金币'],
  ],
  [
    '鲸落信标',
    '废弃的信标里还封存着一次紧急补给。远方传来一声悠长的鲸鸣。',
    ['重启信标', '获得一瓶随机药水，恢复 12 生命'],
    ['拆解外壳', '获得 55 金币'],
  ],
  [
    '镜中回声',
    '镜面映出的自己已经攀上顶层。她伸出手，示意你交出一张牌。',
    ['重写命运', '免费升级一张卡牌'],
    ['抹去回声', '免费移除一张卡牌'],
  ],
  [
    '时间的税金',
    '一座停摆的钟悬在书库顶端。指针每向前挪动一格，你便听见一枚金币落地。',
    ['拨快指针', '失去 5 生命，获得 85 金币'],
    ['将它停下', '恢复 10 生命'],
  ],
  ...NODE_EVENTS,
]
// [name, energy, rules, effect, rarity]. A slash separates normal and upgraded values.
const rows = [
  [
    ['星芒', 1, '造成 7/10 点伤害。', { d: 7 }],
    ['星轨屏障', 1, '获得 6/9 格挡。', { b: 6 }],
    ['闪念', 0, '造成 3/5 点伤害，抽 1 张。', { d: [3, 5], draw: 1 }],
    ['星辰偶', 1, '召唤 1/2 个星辰偶。每个回合末攻击 4，格挡 2。消耗。', { pet: [1, 2], out: 1 }],
    [
      '双星换相',
      0,
      '切换模态，获得 1 能量。抽 1/2 张，消耗。',
      { switch: 1, energy: 1, draw: [1, 2], out: 1 },
    ],
    ['星尘爆发', 2, '对全体造成 15/20 点伤害。', { d: [15, 20], all: 1 }],
    ['星雨连弹', 1, '造成 4/6 点伤害 3 次。', { d: [4, 6], times: 3 }, 1],
    ['偏折星光', 0, '获得 4/7 格挡，抽 1 张。', { b: 4, draw: 1 }, 1],
    ['伴星轨道', 1, '召唤 1 个星辰偶，获得 6/9 格挡。消耗。', { pet: 1, b: 6, out: 1 }, 1],
    ['星图重构', 0, '获得 1/2 能量，抽 2 张。消耗。', { energy: [1, 2], draw: 2, out: 1 }, 1],
    ['超新星', 2, '造成 26/34 点伤害，抽 2 张。', { d: [26, 34], draw: 2 }, 2],
    ['双子协奏', 1, '全体伤害 8/12，每个星辰偶再增加 5 点。', { d: [8, 12], all: 1, choir: 1 }, 2],
  ],
  [
    ['龙爪', 1, '造成 8/11 点伤害。', { d: 8 }],
    ['白翼守护', 1, '获得 7/10 格挡。', { b: 7 }],
    ['逐步推理', 0, '额外积攒 1/2 Token，抽 1 张。', { token: [1, 2], draw: 1 }],
    ['苍白龙息', 2, '对全体造成 14/19 点伤害。', { d: [14, 19], all: 1 }],
    ['算力聚合', 1, '获得 5/8 格挡，额外积攒 2 Token。', { b: 5, token: 2 }],
    ['终局推演', 3, '造成 26/34 点伤害。', { d: [26, 34] }],
    ['递归之环', 1, '额外积攒 2/3 Token，抽 2 张。', { token: [2, 3], draw: 2 }, 1],
    ['龙鳞矩阵', 2, '获得 17/23 格挡，抽 1 张。', { b: [17, 23], draw: 1 }, 1],
    ['云端回路', 0, '获得 1/2 能量。消耗。', { energy: [1, 2], out: 1 }, 1],
    ['尾击', 1, '造成 10/13 点伤害，施加 1 违禁。', { d: 10, weak: 1 }, 1],
    ['天穹龙息', 3, '全体伤害 29/38。消耗。', { d: [29, 38], all: 1, out: 1 }, 2],
    ['无限上下文', 0, '获得 8/11 格挡，额外积攒 4 Token。消耗。', { b: 8, token: 4, out: 1 }, 2],
  ],
  [
    ['裁决', 1, '造成 7/10 点伤害。', { d: 7 }],
    ['圣盾', 1, '获得 8/11 格挡。', { b: 8 }],
    ['守序誓言', 1, '戒律增加 3/5，获得 5 格挡。消耗。', { law: [3, 5], b: [5, 5], out: 1 }],
    ['违禁条款', 1, '造成 8/11 点伤害，施加 2 违禁。', { d: 8, weak: 2 }],
    ['神圣反击', 1, '造成 4/7 点伤害，再加上当前格挡。', { d: 4, bash: 1 }],
    ['天火', 2, '造成 15/20 全体伤害。', { d: [15, 20], all: 1 }],
    [
      '绝对禁令',
      1,
      '使目标缴械 1 回合。抽 1/2 张，消耗。',
      { disarm: 1, draw: [1, 2], out: 1, target: 1 },
      1,
    ],
    ['净化', 0, '净化虚弱，获得 5/8 格挡。', { b: 5, clean: 1 }, 1],
    ['晨祷', 0, '恢复 5/8 生命，抽 1 张。消耗。', { heal: [5, 8], draw: 1, out: 1 }, 1],
    ['律法之墙', 2, '获得 18/24 格挡，戒律增加 2。', { b: [18, 24], law: 2 }, 1],
    ['审判之日', 2, '全体伤害 13/18，再加上当前格挡。', { d: [13, 18], all: 1, bash: 1 }, 2],
    ['圣典', 1, '戒律增加 6/9。获得 1 能量，消耗。', { law: [6, 9], energy: 1, out: 1 }, 2],
  ],
  [
    ['狂斩', 1, '造成 8/11 点伤害。', { d: 8 }],
    ['漆黑壁垒', 1, '获得 6/9 格挡。', { b: 6 }],
    ['混沌洗牌', 0, '随机弃 1 张牌，抽 2/3 张。', { drop: 1, draw: [2, 3] }],
    ['血色过载', 0, '失去 3 生命，获得 7/10 格挡，抽 1 张。', { pay: 3, b: 7, draw: 1 }],
    ['破甲回旋', 1, '击碎目标格挡，造成 9/12 伤害，施加 4 流血。', { d: 9, pierce: 1, bleed: 4 }],
    ['终末处决', 2, '造成 17/24 伤害。目标生命不超过一半时翻倍。', { d: [17, 24], execute: 1 }],
    ['创口', 0, '造成 3/6 点伤害，施加 5 流血。', { d: 3, bleed: 5 }, 1],
    [
      '猩红狂欢',
      1,
      '失去 3 生命，获得 2/3 能量，抽 2 张。消耗。',
      { pay: 3, energy: [2, 3], draw: 2, out: 1 },
      1,
    ],
    ['漩涡', 2, '对全体造成 14/19 伤害，施加 5 流血。', { d: [14, 19], all: 1, bleed: 5 }, 1],
    ['黑翼回护', 1, '随机弃 1 张牌，获得 14/19 格挡。', { drop: 1, b: [14, 19] }, 1],
    ['饕餮', 1, '造成 12/15 伤害，恢复 6 生命。消耗。', { d: 12, heal: 6, out: 1 }, 2],
    ['撕裂现实', 2, '破甲。造成 10/14 伤害 3 次。', { pierce: 1, d: [10, 14], times: 3 }, 2],
  ],
  [
    ['浪花', 0, '造成 5/8 点伤害。', { d: 5 }],
    ['泡沫护盾', 0, '获得 4/7 格挡。', { b: 4 }],
    ['算力排队', 1, '服务器繁忙。下回合造成 9/12 × 2 点伤害。', { busy: 1, d: 9 }],
    ['开源复刻', 1, '选择手牌，获得 1/2 张零费副本。消耗。', { copy: [1, 2], out: 1 }],
    ['鱼群', 1, '造成 7/10 点伤害，抽 2 张。', { d: 7, draw: 2 }],
    ['海啸', 2, '服务器繁忙。下回合全体伤害 13/18 × 2。', { d: [13, 18], all: 1, busy: 1 }],
    [
      '镜像接口',
      0,
      '复制目标意图的攻击与格挡，至少各 4/7 点。消耗。',
      { mirror: [4, 7], target: 1, out: 1 },
      1,
    ],
    ['拼车请求', 0, '抽 2/3 张。消耗。', { draw: [2, 3], out: 1 }, 1],
    ['潮汐回廊', 1, '获得 10/13 格挡，抽 1 张。', { b: 10, draw: 1 }, 1],
    ['超频', 0, '获得 1/2 能量，恢复 3 生命。消耗。', { energy: [1, 2], heal: 3, out: 1 }, 1],
    ['深蓝巨鲸', 1, '造成 14/19 点伤害，抽 2 张。', { d: [14, 19], draw: 2 }, 2],
    ['无限带宽', 1, '对全体造成 6/9 点伤害 2 次，抽 1 张。', { d: [6, 9], all: 1, times: 2, draw: 1 }, 2],
  ],
]

// A definition owns its texture coordinate. Duplicate deck instances and their upgrades
// reference that definition, but two different definitions never share a tile.
export const cards = []
function define(owner, slot, name, cost, fx, text, rarity = 1) {
  const attack = !!fx.d,
    type = fx.curse ? 'curse' : fx.pass ? 'power' : attack ? 'attack' : 'skill'
  const art = owner * 25 + slot
  cards.push({
    id: cards.length,
    name,
    cost,
    fx,
    attack,
    type,
    owner,
    slot,
    art,
    text,
    rarity,
    target: !!((attack && !fx.all) || fx.target),
  })
}
rows.forEach((row, h) =>
  row.forEach(([name, cost, text, fx, rarity = 0], i) => define(h, i, name, cost, fx, text, rarity)),
)
extra.forEach((row, h) => row.forEach((entry, i) => define(h, h === 5 ? i : i + 12, ...entry)))
// Reserve all shipped card IDs (0..133). Extension art uses a standalone
// texture, so adding a card never changes an earlier atlas coordinate.
for (const { owner, image, name, cost, fx, text, rarity } of modCards) {
  if (
    !Number.isInteger(owner) ||
    owner < 0 ||
    owner > heroes.length ||
    !/^[A-Za-z][A-Za-z0-9_-]*$/.test(image) ||
    cards.some((c) => c.name === name || c.image === image)
  )
    throw Error('Invalid mod card: ' + name)
  const slot = cards.filter((c) => c.owner === owner).length
  define(owner, slot, name, cost, fx, text, rarity)
  Object.assign(cards.at(-1), { image, art: cards.length - 1 })
}
export const pool = (h) => cards.filter((c) => c.owner === h).sort((a, b) => a.slot - b.slot)
export function info(c) {
  const def = cards[c.id],
    up = Number(!!c.up)
  const fx = Object.fromEntries(
    Object.entries(def.fx).map(([k, v]) => [
      k,
      Array.isArray(v) ? v[up] : k === 'b' || k === 'd' ? v + 3 * up : v,
    ]),
  )
  return {
    ...def,
    cost: c.free || c.zero ? 0 : (c.polluted ?? def.cost),
    name: def.name + (up ? '+' : ''),
    fx,
    text: def.text.replace(/(\d+)\/(\d+)/g, (_, x, y) => (up ? y : x)),
  }
}
// Two basics of each type, four signature techniques, and an early passive with a synergistic attack.
const signatures = [
  [63, 61],
  [73, 76],
  [88, 90],
  [102, 104],
  [113, 117],
]
export const starter = (h) =>
  [...[0, 0, 1, 1, 2, 3, 4, 5].map((i) => 12 * h + i), ...signatures[h]].map((id) => ({ id }))
