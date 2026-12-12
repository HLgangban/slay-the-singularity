import { heroes, starter, cards, info, relics, potions, events, rooms } from './content.js'
import { icon as I, seal, loot, radar } from './assets/icons.js'
import { intent, playable, allowed, cost, ultimateDamage, formatSeed } from './game.js'
export const btn = (act, label, cls = '', tip = '', extra = '') =>
  `<button class="${cls}" data-a="${act}" ${tip ? 'data-tip="' + tip + '"' : ''} ${extra}>${label}</button>`
export const arrow = I('right')
const aux = (a, i, t) => btn(a, I(i), 'round', t, 'aria-label="' + t + '"')
const itemTip = (t) => t[0] + '｜' + t[1]
export function home(save, muted) {
  const menu = [
    ...(save ? [['resume', 'play', '继续攀塔']] : []),
    ['new', 'fight', '开始游戏'],
    ['book', 'book', '卡牌图鉴'],
    ['history', 'history', '攀塔记录'],
    ['settings', 'gear', '游戏设置'],
  ]
  return `<section class="home ${save ? 'resume' : ''}">
 <div class="wordmark"><h1><span>SLAY <em>THE</em></span><strong>SINGULARITY</strong></h1><b>弑神奇点</b></div>
 <nav>${menu.map(([a, i, label], j) => btn(a, `<span class="navico">${I(i)}</span><b>${label}</b><small>${{ resume: 'RESUME', new: 'NEW RUN', book: 'CARDS', history: 'HISTORY', settings: 'CONFIG' }[a]}</small><span class="navdec">❯❯</span>`, 'navbtn ' + (j === 0 ? 'hot' : ''), a === 'resume' ? heroes[save.h].name + ' · 第 ' + save.path.length + ' 层' : '')).join('')}</nav></section>
 <footer><span><i></i> VER. 2.1.0</span><aside>${aux('mute', muted ? 'mute' : 'sound', muted ? '开启音效' : '静音')}${aux('full', 'full', '切换全屏')}</aside></footer>`
}
export function select(i, hard) {
  const h = heroes[i],
    relic = relics[i]
  return `<div class="pagehead">${btn('home', I('back') + '主菜单', 'back')}<div>选择角色<small>CHOOSE YOUR AI</small></div>${aux('settings', 'gear', '游戏设置')}</div>
 <label class="seedEditor"><span>自定义种子</span><input id="seedInput" spellcheck="false" placeholder="留空随机 · 0–9 A–F" autocomplete="off" aria-label="自定义种子" maxlength="24"></label><section class="profile">
 <div class="eyebrow">${I('star')} ${h.title}</div><h2>${h.name}</h2>
 <div class="tags">${h.tags}</div><p class="quote">${h.line}</p>
 <div class="lined">${h.school}</div><p>${h.guide}</p><p>${h.extra}</p>
 </section>
 <div class="traits"><div class="lined">战斗风格</div>${radar(h.radar)}
 <div class="lined">初始遗物</div><div class="startrelic">${loot(5 + i)}<div><b>${relic[0]}</b><p>${relic[1]}</p></div></div>
 ${btn('starter', I('deck') + '初始牌组 · 10', 'flat')}</div>
 <div class="selbar">${btn('difficulty', I('boss') + (hard ? '噩梦难度' : '普通难度'), 'flat', hard ? '敌人生命 +25%，初始力量 +2。点击切换难度。' : '标准规则。点击切换为噩梦难度。')}
 <div class="choices">${heroes.map((h, k) => btn('char:' + k, `<i class="avatar f${k}" style="--portrait:var(--${h.name})"></i><span>${h.name}</span>`, 'choose ' + (i === k ? 'selected' : ''), '', `aria-label="${h.name}"`)).join('')}</div>
 ${btn('start', '进入高塔' + arrow, 'primary')}</div>`
}
export function hud(r) {
  return `<header>
 <div class="hudhero" data-tip="${heroes[r.h].name}｜${heroes[r.h].guide}">${loot(r.h)}<b>${heroes[r.h].name}</b></div>
 <span class="hp" data-tip="生命值｜降至零时本次攀塔结束">${I('heart')} ${r.hp} / ${r.max}</span><span class="gold" data-tip="金币｜可在神秘商店消费">${loot(23)} ${r.gold}</span>
 <div class="relics">${r.relics.map((j) => loot(j + 5, itemTip(relics[j]))).join('')}</div>
 <div class="vials">${[0, 1, 2]
   .map((j) => {
     let p = r.potions[j]
     return p === undefined
       ? `<span data-tip="空药水栏">${I('flask')}</span>`
       : btn('pot:' + j, loot(p + 20), 'vial', itemTip(potions[p]) + ' 战斗中点击使用。')
   })
   .join('')}</div>
 <span class="floor">${I('up')} ${Math.min(10, r.path.length + Number(r.screen === 'map'))} / 10 ${r.hard ? '· 噩梦' : ''}</span>
 ${aux('map', 'map', '查看路线')}${btn('deck', I('deck') + r.deck.length, 'round count', '查看牌组')}${aux('settings', 'gear', '设置与存档')}</header>`
}
export function mapView(r, preview = false) {
  const y = r.path.length,
    legal = allowed(r),
    pos = (n) => [n.y === 9 ? 50 : 50 + (n.x - 1) * 31 + n.dx, 93 - n.y * 9.56]
  let paths = '',
    nodes = ''
  for (const row of r.map)
    for (const n of row) {
      const [x1, y1] = pos(n),
        open = !preview && y === n.y && legal.includes(n.x),
        visited = n.x === r.path[n.y]
      if (n.y < 9)
        for (const k of n.next) {
          const [x2, y2] = pos(r.map[n.y + 1][k])
          const cls = visited && (r.path[n.y + 1] === k ? 'done' : n.y === y - 1 ? 'next' : '')
          paths += `<path class="${cls || ''}" d="M${x1} ${y1}C${x1} ${y1 - 4.3} ${x2} ${y2 + 4.3} ${x2} ${y2}"/>`
        }
      const tip = `第 ${n.y + 1} 层 · ${rooms[n.type]}${visited ? '（已选择）' : open ? '（可前往）' : ''}`
      nodes += btn(
        'node:' + n.x,
        I(n.type),
        `node ${n.type} ${visited ? 'passed' : ''} ${open ? 'open' : ''}`,
        tip,
        `aria-label="${tip}" style="left:${x1}%;top:${y1}%" ${open ? '' : 'disabled'}`,
      )
    }
  return `<div class="atlas"><aside>${seal}<h2>算力深渊</h2><small>THE ABYSS</small>
 <div class="lined">第 ${Math.min(10, y + Number(!preview))} 层</div><p>${preview ? '已选路线使用实线标记。' : y === 9 ? '击败奇点神谕，终结循环。' : '选择高亮的节点，继续攀塔。'}</p>
 </aside>
 ${btn('copySeed', I('copy') + '<span>SEED</span> ' + formatSeed(r.seed), 'mapSeed', '复制种子｜选用相同角色、难度和操作可复现本局。')}
 <div class="routes"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>${nodes}</div>
 <aside class="legend"><div class="lined">地图图例</div>${Object.entries(rooms)
   .map(([k, t]) => `<div>${I(k)} ${t}</div>`)
   .join('')}</aside></div>`
}
export function card(c, action = '', extra = '', attr = '') {
  const a = info(c)
  const desc = a.text.replace(/(\d+)/g, '<b>$1</b>')
  const kind = {
    curse: ['诅咒', 'down'],
    skill: ['技能', 'shield'],
    power: ['能力', 'star'],
    attack: ['攻击', 'sword'],
  }[a.type]
  const box = cardArt(a)
  return btn(
    action,
    `<div class="frame"><div class="cimage" style="${box}"></div><div class="cname">${a.name}</div><div class="ctext">${desc}</div><div class="ctype">${I(kind[1])}${kind[0]}${c.free ? ' · 副本' : ''}<i>${['▪', '▪▪', '▪▪▪'][a.rarity]}</i></div><div class="gloss"></div></div><div class="price">${a.fx.curse ? '×' : a.cost}</div>`,
    `card ${a.type} r${a.rarity} ${c.up ? 'upgraded' : ''} ${c.polluted != null ? 'polluted' : ''} ${extra}`,
    '',
    attr + ' aria-label="' + a.name + '" data-art="' + a.art + '"',
  )
}
// The sprite sampling rectangle is independent of card instances and upgrades.
export function cardArt(c) {
  if (c.image) return '--inkart:var(--' + c.image + ');--sx:100%;--sy:100%;--x:50%;--y:50%'
  return tile(c.owner, c.slot, c.owner === 5 ? 3 : 5)
}
export function tile(owner, n, grid) {
  const left = (n % grid) / grid,
    top = Math.floor(n / grid) / grid
  const width = 1 / grid,
    height = width
  return (
    '--inkart:var(--deck' +
    owner +
    ');--sx:' +
    100 / width +
    '%;--sy:' +
    100 / height +
    '%;--x:' +
    (100 * left) / (1 - width) +
    '%;--y:' +
    (100 * top) / (1 - height) +
    '%'
  )
}
function statusBar(r) {
  const { b, h } = r
  const special = [
    btn(
      'shift',
      I('star') + (b.pro ? 'Pro · 爆发' : b.charge === 2 ? '切换 Pro' : 'Flash ' + b.charge + '/2'),
      'mode ' + (!b.pro && b.charge === 2 ? 'ready' : ''),
      heroes[0].guide,
    ) +
      (b.pets
        ? `<span data-tip="星辰偶｜回合末每个攻击 ${4 + (b.powers.feral || 0)} 点并提供 ${2 + (b.powers.armor || 0)} 格挡">星辰偶 × ${b.pets}</span>`
        : ''),
    'Token × ' + b.token + (b.token >= 3 ? ' · 连锁' : ''),
    '戒律 × ' + b.law,
    (b.crit ? '过载 · 暴击' : '混沌待命') + (r.hp * 2 <= r.max ? ' · 狂怒' : ''),
    `连携 ${Math.min(3, b.played)}/3` + (b.queue.length ? ' · 排队 ' + b.queue.length : ''),
  ][h]
  return `<div class="status" data-tip="${heroes[h].school}｜${heroes[h].guide} ${heroes[h].extra}">${special}${b.weak ? '<em>虚弱 −25%</em>' : ''}</div>`
}
const bar = (hp, max, block) =>
  `<div class="health"><div style="width:${(hp / max) * 100}%"></div><b>${hp} / ${max}</b>${block ? `<span>${I('shield')}${block}</span>` : ''}</div>`
export const mobX = (n, i) => (n === 1 ? 72 : i ? 83 : 60)
function enemy(e, i, n) {
  const m = intent(e),
    id = e.id
  const tip = `${e.name}｜${e.down ? '已倒地，跳过本次行动。' : ''}${m.skip && !e.down ? '攻击已被缴械。' : ''}${m.d ? '攻击 ' + m.d + ' 点 × ' + m.hits + ' 次。' : ''}${m.block ? '获得 ' + m.block + ' 格挡。' : ''}${m.power ? '力量 +' + m.power + '。' : ''}${m.curse ? '施加虚弱，下回合攻击降低 25%。' : ''}`
  const w = id === 5 ? 27 : id >= 3 ? 22 : n === 1 ? 19 : 16
  return `<button class="mob enemy${id} ${e.down ? 'downed' : ''}" data-a="target:${i}" data-index="${i}" style="left:${mobX(n, i)}%;--mw:${w}cqw;--k:${id % 3};--row:${Math.floor(id / 3)};">
 <div class="intent" data-tip="${tip}">${m.d ? I('sword') + m.d + (m.hits > 1 ? ' × ' + m.hits : '') : ''}${e.down ? 'DOWN' : m.skip ? '缴械' : !m.d && !m.block && !m.power ? '封印' : ''}${m.block ? I('shield') + m.block : ''}${m.power ? I('up') + m.power : ''}${m.curse ? I('down') : ''}</div>
 <div class="sprite"></div><div class="meter" data-tip="破防 ${e.fracture}/3｜每张攻击牌叠 1 层。满 3 层或击穿格挡使敌人倒地并获得免费总攻击。每个敌人限一次。">${e.broken ? (e.down ? 'BREACH !' : '已破防') : [0, 1, 2].map((k) => (k < e.fracture ? '<b></b>' : '<i></i>')).join('')}</div>${bar(e.hp, e.max, e.block)}<div class="enemyname">${e.name}${e.seal ? '<span data-tip="封印｜本次行动无法获得力量"> 封印</span>' : ''}${e.power ? `<span data-tip="力量｜每段攻击增加相同点数伤害"> 力量 ${e.power}</span>` : ''}${e.weak ? `<span data-tip="违禁｜攻击伤害降低 40%"> 违禁 ${e.weak}</span>` : ''}${e.bleed ? `<em data-tip="流血｜行动前失去生命，然后流血减一"> 流血 ${e.bleed}</em>` : ''}</div></button>`
}
const iconQueue = (q) => q.map(({ c }) => '<b>' + info(c).name + ' ×2</b>').join('')
export function battle(r) {
  const b = r.b,
    n = b.mobs.length,
    player = b.phase === 'player',
    hand = b.hand.length
  return `${b.tickets && player ? btn('ultimate', '<b>ALL-OUT !</b>奇点总攻击 × ' + b.tickets, 'allout' + (n > 1 ? ' multi' : ''), '免费总攻击 [R]｜无视格挡，对全体造成 ' + ultimateDamage(r) + ' 伤害。可保留至本场战斗结束。') : ''}
 ${b.active.length ? btn('powers', I('star') + '能力 × ' + b.active.length, 'powers', b.active.map((c) => info(c).name).join(' · ')) : ''}<div class="turn"><b>第 ${b.turn} 回合</b> · ${player ? '你的行动' : '敌方行动'}</div>
 <div class="heroshadow"></div>
 ${b.pets ? '<div class="pets">' + Array.from({ length: Math.min(3, b.pets) }, (_, i) => '<span style="--i:' + i + '"></span>').join('') + '</div>' : ''}
 ${b.queue.length ? '<div class="queued" data-tip="服务器繁忙｜下回合自动双倍释放">' + iconQueue(b.queue) + '</div>' : ''}<div class="heroStats">${bar(r.hp, r.max, b.block)}${statusBar(r)}</div>
 ${b.mobs.map((e, i) => (e.hp ? enemy(e, i, n) : '')).join('')}
 <div class="bottomfade"></div><div class="energy" data-tip="能量｜每回合补充至 3。出牌消耗左上角显示的能量。">${I('bolt')}<strong>${b.energy}</strong>/3</div>
 <div class="hand">${b.hand
   .map((c, i) => {
     const dist = i - (hand - 1) / 2,
       x = dist * Math.min(9.45, 55 / Math.max(1, hand - 1)),
       rot = x * 0.36,
       dy = x * x * 0.007
     return `<div class="slot" style="--x:${x}cqw;--z:${i};--rot:${rot}deg;--dy:${dy}cqh">${card(c, 'play:' + i, playable(r, i) ? 'dim' : '', `data-hand="${i}"`)}</div>`
   })
   .join('')}</div>
 ${btn('pile:draw', I('deck') + ' 抽牌堆 <strong>' + b.draw.length + '</strong>', 'stack draw')}
 <div class="rightside">${btn('end', '结束回合' + arrow, 'primary end', '结束回合 [E]，丢弃非滞留手牌。' + (b.hand.some((c) => info(c).fx.curse === 'oom') ? ' 显存溢出将扣除生命！' : ''), player ? '' : 'disabled')}
 <div>${btn('pile:discard', '弃牌 ' + b.discard.length, 'stack')}${btn('pile:exhaust', '消耗 ' + b.exhaust.length, 'stack')}</div></div>
 <div class="combatTools">${aux('log', 'history', '战斗记录')}${aux('help', 'help', '战斗说明')}</div>
 <div class="guide"></div>`
}
export function reward(r) {
  const o = r.reward
  return `<section class="center rewards">${seal}<h2>战斗胜利</h2><p class="gains">${loot(23)} +${o.gold} ${o.loot ? '　✦ ' + o.loot : ''} ${o.p ? '　✦ ' + o.p : ''}</p>
 <div class="lined">选择一张卡牌加入牌组</div><div class="cards">${o.cards.map((c, i) => card(c, 'gain:' + i)).join('')}</div>${btn('leave', '跳过奖励' + arrow, 'flat')}</section>`
}
export function room(r) {
  const shop = r.screen === 'shop',
    fire = r.screen === 'rest',
    o = r.shop
  let right = '',
    scene = shop ? 0 : fire ? 1 : 2
  const ev = events[r.event ?? 0]
  const option = (id, name, desc, no = false) =>
    btn(id, `<b>${name}</b><span>${desc}</span>${arrow}`, 'option', '', no ? 'disabled' : '')
  if (shop) {
    right = `<h2>神秘商店</h2><div class="cards">${o.cards.map((c, i) => (c ? `<div>${card(c, 'buy:' + i)}<span class="gold">${loot(23)} ${cost(c)}</span></div>` : '<div class="sold">已售出</div>')).join('')}</div>
  <div class="wares">${o.loot >= 0 ? btn('buyRelic', loot(5 + o.loot) + relics[o.loot][0] + ' · 105', 'flat', itemTip(relics[o.loot])) : ''}
  ${o.p >= 0 ? btn('buyPot', loot(20 + o.p) + potions[o.p][0] + ' · 35', 'flat', itemTip(potions[o.p])) : ''}
  ${!o.removed ? btn('remove', I('deck') + '移除 · 65', 'flat') : ''}</div>${btn('leave', '离开商店' + arrow, 'primary')}`
  } else if (fire)
    right = `<h2>余烬篝火</h2><p>火光驱散了算力深渊的寒意。你可以在此休整一次。</p>
 ${option('rest', '休息', '恢复 ' + Math.ceil(0.35 * r.max) + ' 点生命', r.hp === r.max)}
 ${option(
   'up',
   '锻造',
   '永久升级牌组中的一张牌',
   r.deck.every((c) => c.up || info(c).fx.curse),
 )}${btn('leave', '继续前行' + arrow, 'flat')}`
  else
    right = `<h2>${ev[0]}</h2><p>${ev[1]}</p>${ev
      .slice(2)
      .map(([a, d], i) => option(r.event === 2 ? (i ? 'remove' : 'up') : 'option:' + i, a, d))
      .join('')}${btn('leave', '离开' + arrow, 'flat')}`
  return `<div class="encounter ${shop ? 'merchant' : ''}"><div class="storyArt s${scene}"></div><div class="text">${right}</div></div>`
}
export function ending(r) {
  const win = r.screen === 'won'
  return `<section class="center final">${seal}<small>${win ? 'SINGULARITY SLAIN' : 'SIGNAL LOST'}</small><h2>${win ? '奇点已陨' : '攀塔失败'}</h2>
 <p>${win ? '高塔的钟声停了。星光第一次落在了深渊。' : '星火在第 ' + r.path.length + ' 层熄灭。下一次，试试不同的路径。'}</p>
 <div class="result">${loot(r.h)}<b>${heroes[r.h].name}</b>${r.hard ? '噩梦' : '普通'} · 第 ${r.path.length} 层</div>
 <div class="numbers">${['击败敌人', '累计伤害', '打出卡牌', '战斗回合', '破防', '总攻击'].map((s, i) => `<div><strong>${r.stats[['kills', 'hits', 'cards', 'turns', 'breaches', 'ultimates'][i]]}</strong>${s}</div>`).join('')}</div>
 ${btn('new', '再来一局' + arrow, 'primary')}${btn('home', '主菜单', 'flat')}</section>`
}
