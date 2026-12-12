import { pool, heroes, starter, info, enemies, relics, potions, events } from './content.js'
const emptyStats = () => ({
  kills: 0,
  hits: 0,
  turns: 0,
  cards: 0,
  gold: 0,
  upgrades: 0,
  breaches: 0,
  ultimates: 0,
})
const routes = [
  ['fight', 'fight', 'fight'],
  ['event', 'fight', 'fight'],
  ['shop', 'elite', 'event'],
  ['fight', 'rest', 'fight'],
  ['elite', 'fight', 'event'],
  ['shop', 'event', 'rest'],
  ['fight', 'elite', 'fight'],
  ['event', 'fight', 'shop'],
  ['rest', 'rest', 'rest'],
  ['boss'],
]
export const formatSeed = (seed) => seed.toString(16).toUpperCase().padStart(8, '0')
export function parseSeed(str) {
  const s = str.trim()
  if (!s) return undefined
  if (!/^(?:0x)?[a-f0-9]{1,8}$/i.test(s)) throw Error('种子应为 1–8 位十六进制字符（0–9、A–F）')
  return Number.parseInt(s, 16)
}
// Only a brand new run without an explicit seed uses entropy. All subsequent
// random choices advance the serialized 32-bit state, independent of the renderer.
export function start(h, seed = crypto.getRandomValues(new Uint32Array(1))[0], hard = false) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw RangeError('Invalid seed')
  const r = {
    version: 2,
    h,
    hard,
    seed,
    rng: seed,
    hp: heroes[h].hp,
    max: heroes[h].hp,
    gold: 85,
    deck: starter(h),
    relics: [h],
    potions: [0],
    stats: emptyStats(),
    screen: 'map',
    path: [],
    map: [],
    date: Date.now(),
    log: [],
  }
  r.map = routes.map((types, y) =>
    shuffle(r, types).map((type, x) => ({
      type,
      x,
      y,
      enemy: y === 0 ? x : rand(r, 3),
      dx: rand(r, 9) - 4,
      next: y >= 8 ? [0] : x === 0 ? [0, 1] : x === 2 ? [1, 2] : rand(r, 2) ? [1, 2] : [0, 1],
    })),
  )
  return r
}
function rand(r, n) {
  r.rng = (Math.imul(1664525, r.rng) + 1013904223) >>> 0
  return Math.floor((r.rng / 4294967296) * n)
}
function shuffle(r, a) {
  a = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    let j = rand(r, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function allowed(r) {
  return r.path.length ? r.map[r.path.length - 1][r.path.at(-1)].next : [0, 1, 2]
}
export function enter(r, x) {
  if (r.screen !== 'map' || !allowed(r).includes(x)) return
  const node = r.map[r.path.length][x]
  r.path.push(x)
  r.room = node.type
  r.screen = node.type
  r.note = ''
  if (['fight', 'elite', 'boss'].includes(node.type)) battle(r, node)
  if (r.screen === 'shop')
    r.shop = { cards: choices(r, true), loot: randomRelic(r), p: rand(r, 3), removed: false }
  if (r.screen === 'event') r.event = rand(r, events.length)
}
const randomRelic = (r) =>
  shuffle(
    r,
    [5, 6, 7, 8, 9, 10, 11, 12, 13, 14].filter((i) => !r.relics.includes(i)),
  )[0] ?? -1
function gainRelic(r, i) {
  if (i === -1) {
    money(r, 50)
    return '50 金币'
  }
  r.relics.push(i)
  if (i === 7) {
    r.max += 16
    r.hp += 16
  }
  return relics[i][0]
}
function money(r, v) {
  r.gold += v
  r.stats.gold += v
}
function heal(r, n) {
  const before = r.hp
  r.hp = Math.min(r.max, r.hp + n)
  return r.hp - before
}
function choices(r, rich) {
  const own = shuffle(
    r,
    pool(r.h).filter((c) => c.slot > 1),
  )
  const first = own.find((c) => (rich ? c.rarity === 2 : c.slot >= 12))
  const second = own.find((c) => c.id !== first.id)
  const neutral = pool(5).filter((c) => !c.fx.curse)
  const third =
    rich || rand(r, 3) === 0 ? neutral[rand(r, neutral.length)] : own.find((c) => c !== first && c !== second)
  return [first, second, third].map((c) => ({ id: c.id }))
}
export function leave(r) {
  if (['shop', 'event', 'rest', 'reward'].includes(r.screen)) {
    r.screen = 'map'
    r.shop = null
    r.reward = null
    r.note = ''
  }
}
export function resolve(r, action, i) {
  const s = r.screen
  if (s === 'reward' && action === 'card' && r.reward.cards[i]) {
    r.deck.push(r.reward.cards[i])
    leave(r)
    return
  }
  if (s === 'shop') {
    const o = r.shop,
      c = o.cards[i]
    if (action === 'card' && c) {
      const price = cost(c)
      if (r.gold >= price) {
        r.gold -= price
        r.deck.push(c)
        o.cards[i] = null
        return '已获得 ' + info(c).name
      }
    }
    if (action === 'relic' && o.loot >= 0 && r.gold >= 105) {
      r.gold -= 105
      const name = gainRelic(r, o.loot)
      o.loot = -1
      return '已获得 ' + name
    }
    if (action === 'pot' && o.p >= 0 && r.gold >= 35) {
      if (r.potions.length >= 3) return '药水栏已满'
      r.gold -= 35
      r.potions.push(o.p)
      o.p = -1
      return '药水已装入'
    }
    if (action === 'remove' && !o.removed && r.gold >= 65 && r.deck[i] && r.deck.length > 5) {
      r.gold -= 65
      o.removed = true
      return '已移除 ' + info(r.deck.splice(i, 1)[0]).name
    }
    return '无法购买'
  }
  if (s === 'rest' && action === 'rest') {
    const n = heal(r, Math.ceil(r.max * 0.35))
    leave(r)
    return '恢复了 ' + n + ' 点生命'
  }
  if (
    action === 'up' &&
    (s === 'rest' || (s === 'event' && r.event === 2)) &&
    r.deck[i] &&
    !r.deck[i].up &&
    !info(r.deck[i]).fx.curse
  ) {
    r.stats.upgrades++
    r.deck[i].up = true
    leave(r)
    return '已升级 ' + info(r.deck[i]).name
  }
  if (s !== 'event') return
  if (r.event === 2 && action === 'remove' && r.deck[i] && r.deck.length > 5) {
    const c = r.deck.splice(i, 1)[0]
    leave(r)
    return '已移除 ' + info(c).name
  }
  if (action !== 'option' || (i !== 1 && i !== 0) || r.event === 2) return
  let n = events[r.event][i + 2][1]
  if (r.event >= 4) {
    const bundle = [
      [[125, 131], [128]],
      [[126, 132], [127]],
      [[133], [129]],
    ][r.event - 4][i]
    for (const id of bundle) r.deck.push({ id })
    if (r.event === 5 && !i) money(r, 90)
    if (r.event === 6 && !i) n = '获得逻辑死锁与' + gainRelic(r, randomRelic(r))
  } else if (r.event === 0) {
    if (i === 0) {
      if (r.hp <= 7) return '生命不足'
      r.hp -= 7
      n = '失去 7 生命，获得 ' + gainRelic(r, randomRelic(r))
    } else money(r, 32)
  } else if (r.event === 1) {
    if (i === 0) {
      if (r.potions.length >= 3) return '药水栏已满'
      const p = rand(r, 3)
      r.potions.push(p)
      n = `获得${potions[p][0]}，恢复 ${heal(r, 12)} 生命`
    } else money(r, 55)
  } else if (r.event === 3) {
    if (i === 0) {
      if (r.hp <= 5) return '生命不足'
      r.hp -= 5
      money(r, 85)
    } else n = '恢复 ' + heal(r, 10) + ' 生命'
  }
  leave(r)
  return n
}
export const cost = (c) => [40, 55, 75][info(c).rarity]
function makeEnemy(id, bonus, offset) {
  const max = enemies[id][1] + bonus
  return {
    id,
    name: enemies[id][0],
    max,
    hp: max,
    block: 0,
    weak: 0,
    disarm: 0,
    bleed: 0,
    power: 0,
    step: offset,
    fracture: 0,
    broken: false,
    down: false,
    seal: 0,
  }
}
export function intent(e) {
  if (e.down) return { d: 0, hits: 0, block: 0, power: 0, curse: false, skip: true, down: true }
  const pattern = enemies[e.id][2],
    [attack, block = 0, power = 0, hits = 1, curse = false] = pattern[e.step % pattern.length]
  const d = attack ? Math.floor((attack + e.power) * (e.weak ? 0.6 : 1)) : 0
  return {
    d: e.disarm ? 0 : d,
    hits,
    block,
    power: e.seal ? 0 : power,
    curse: curse && !e.disarm,
    skip: e.disarm && d > 0,
  }
}
function battle(r, node) {
  const floor = r.path.length,
    kind = node.type,
    id = node.enemy
  const mobs =
    kind === 'elite'
      ? [makeEnemy(3 + rand(r, 2), floor * 3, 0)]
      : kind === 'boss'
        ? [makeEnemy(5, 0, 0)]
        : floor >= 4 && rand(r, 3) !== 0
          ? [makeEnemy(id, floor - 8, 0), makeEnemy((id + 1 + rand(r, 2)) % 3, floor - 8, 1)]
          : [makeEnemy(id, floor * 4, 0)]
  for (const e of mobs) {
    e.hp = e.max += kind === 'boss' ? 56 : kind === 'elite' ? 30 : floor > 1 ? 12 : 0
  }
  if (r.hard)
    for (const e of mobs) {
      e.hp = e.max = Math.ceil(e.max * 1.25)
      e.power += 2
    }
  r.b = {
    mobs,
    turn: 0,
    energy: 3,
    hand: [],
    draw: shuffle(
      r,
      r.deck.map((c) => ({ ...c })),
    ),
    discard: [],
    exhaust: [],
    queue: [],
    played: 0,
    block: 0,
    weak: 0,
    token: 0,
    law: 3,
    crit: false,
    pro: false,
    charge: 0,
    pets: 0,
    powers: {},
    active: [],
    drops: 0,
    tickets: 0,
    filtered: false,
    phase: 'player',
  }
  r.screen = 'battle'
  r.log = []
  begin(r)
}
function log(r, text) {
  r.log.unshift(text)
  if (r.log.length > 35) r.log.pop()
}
function exhaust(r, c) {
  r.b.exhaust.push(c)
  if (r.relics.includes(14) && (c.free || info(c).fx.curse)) r.b.block += 4
}
function receive(r, c) {
  const b = r.b
  const curse = info(c).fx.curse
  if (curse && r.relics.includes(10) && !b.filtered) {
    b.filtered = true
    exhaust(r, c)
    b.energy++
    log(r, '反编译器 · 拦截 ' + info(c).name)
    return
  }
  b.hand.push(c)
  if (curse === 'haze') {
    const list = b.hand.filter((x) => !info(x).fx.curse && !x.free && !x.zero)
    if (!list.length) b.haze = true
    else {
      const x = list[rand(r, list.length)]
      x.polluted = (info(x).cost + 1 + rand(r, 3)) % 4
      log(r, '幻觉 · ' + info(x).name + ' 费用变为 ' + x.polluted)
    }
  } else if (curse === 'lock') {
    b.energy = Math.max(0, b.energy - 1)
    log(r, '逻辑死锁 · 能量 −1')
  } else if (!curse && b.haze && !c.free && !c.zero) {
    b.haze = false
    c.polluted = (info(c).cost + 1 + rand(r, 3)) % 4
    log(r, '幻觉 · ' + info(c).name + ' 费用变为 ' + c.polluted)
  }
}
function draw(r, n, zero = false) {
  const b = r.b
  for (let i = 0; i < n && b.hand.length < 10; i++) {
    if (!b.draw.length) {
      b.draw = shuffle(r, b.discard)
      b.discard = []
    }
    if (!b.draw.length) break
    const c = b.draw.pop()
    if (zero && !info(c).fx.curse) {
      c.zero = true
      zero = false
    }
    receive(r, c)
  }
}
function flush(r) {
  const b = r.b
  const queued = b.queue.splice(0)
  for (const { c, target } of queued) {
    const e = b.mobs[target]?.hp ? b.mobs[target] : b.mobs.find((a) => a.hp)
    if (e) {
      log(r, '延迟释放 · ' + info(c).name)
      attack(r, info(c).fx, e, 2)
      draw(r, b.powers.pearl || 0)
    }
    discard(r, c, true)
  }
}
function begin(r) {
  const b = r.b
  b.phase = 'player'
  b.turn++
  r.stats.turns++
  b.played = 0
  b.drops = 0
  b.shared = false
  b.chipped = false
  b.haze = false
  b.last = null
  b.law += b.powers.solar || 0
  b.token += b.powers.cog || 0
  b.charge = Math.min(2, b.charge + (b.powers.orbit || 0))
  b.bonus = false
  b.energy = 3 + Number(r.relics.includes(8) && [1, 3, 5].includes(b.turn))
  b.block = r.relics.includes(6) && b.turn === 1 ? 12 : 0
  log(r, '第 ' + b.turn + ' 回合')
  draw(r, 5)
  flush(r)
  check(r)
}
function discard(r, c, played = false) {
  delete c.polluted
  delete c.zero
  const f = info(c).fx
  if (played && f.pass) r.b.active.push(c)
  else if (c.free || (played && f.out)) exhaust(r, c)
  else r.b.discard.push(c)
}
function breach(r, e, amount, shattered = false) {
  if (e.broken || !e.hp) return
  e.fracture = Math.min(3, e.fracture + amount)
  if (!shattered && e.fracture < 3) return
  e.broken = true
  e.down = true
  e.fracture = 3
  e.block = 0
  r.b.tickets++
  r.stats.breaches++
  log(r, 'BREACH · ' + e.name + ' 倒地')
  if (r.relics.includes(12)) {
    r.b.energy++
    draw(r, 1)
  }
}
function hit(r, e, value, pure = false) {
  const before = e.hp,
    shield = e.block
  const defended = pure ? 0 : Math.min(e.block, value)
  e.block -= defended
  e.hp = Math.max(0, e.hp - value + defended)
  if (before && !e.hp) r.stats.kills++
  r.stats.hits += before - e.hp
  if (shield && !e.block) breach(r, e, 0, true)
}
export function ultimateDamage(r) {
  return 26 + (r.relics.includes(13) ? 8 : 0)
}
export function allOut(r) {
  const b = r.b
  if (!b || b.phase !== 'player' || b.tickets <= 0) return '没有总攻击机会'
  b.tickets--
  r.stats.ultimates++
  const d = ultimateDamage(r)
  for (const e of b.mobs) if (e.hp) hit(r, e, d, true)
  if (r.relics.includes(13)) heal(r, 4)
  log(r, '奇点总攻击 · 全体穿透 ' + d)
  check(r)
  return ''
}
function randomHit(r, value) {
  const alive = r.b.mobs.filter((e) => e.hp)
  if (alive.length && value) hit(r, alive[rand(r, alive.length)], value)
}
function attack(r, f, enemy, scale = 1) {
  const b = r.b
  let bonus = (r.relics.includes(9) ? 2 : 0) + (f.bash ? b.block : 0) + (f.choir ? b.pets * 5 : 0)
  let repeat = f.times || 1,
    stardust = 0
  bonus +=
    (f.byCount || 0) * Math.max(0, b.played - 1) + (f.byLaw || 0) * b.law + (f.queueDmg || 0) * b.queue.length
  if (f.swarm) repeat += b.pets
  if (f.byDrop) repeat += b.drops
  if (f.missing) bonus += Math.floor((r.max - r.hp) / f.missing)
  if (f.drainToken) {
    if (b.token && r.h === 1) energyBonus(b)
    bonus += f.drainToken * b.token
    b.token = 0
  }
  if (f.scaleToken) bonus += f.scaleToken * b.token
  if (r.h === 0 && b.pro) {
    stardust = 12 + (f.proExtra || 0)
    b.energy += b.powers.battery || 0
    b.pro = false
    b.charge = 0
    log(r, 'Pro · 星尘爆发')
  }
  if (r.h === 1 && b.token >= 3) {
    b.token -= 3
    repeat *= 2
    b.block += b.powers.egg || 0
    energyBonus(b)
    log(r, '思维链 · 双重结算')
  }
  if (r.h === 3) {
    if (b.crit) {
      scale *= 2
      b.crit = false
      heal(r, b.powers.pact || 0)
      log(r, '混沌暴击')
    }
    if (r.hp * 2 <= r.max) bonus += 5
  }
  for (const e of f.all ? b.mobs : [enemy]) {
    if (e.hp === 0) continue
    const pierced = !!(f.pierce && e.block)
    if (f.pierce) e.block = 0
    if (f.seal) e.seal = 1
    if (f.weak) e.weak += f.weak
    if (f.bleed) e.bleed += f.bleed
    const mult = f.execute && e.hp * 2 <= e.max ? 2 : f.lowMult && r.hp * 2 <= r.max ? 2 : 1
    const d = Math.floor((f.d + bonus + ((e.weak && f.verdict) || 0)) * scale * mult * (b.weak ? 0.75 : 1))
    for (let i = 0; i < repeat && e.hp; i++) hit(r, e, d + (i === 0 ? stardust : 0))
    breach(r, e, 1 + (f.fracture || 0), pierced)
    log(r, `${e.name} ← ${d}${repeat > 1 ? ' × ' + repeat : ''}${stardust ? ' + ' + stardust : ''}`)
  }
}
function energyBonus(b) {
  if (!b.bonus) {
    b.bonus = true
    b.energy++
  }
}
export function shift(r) {
  const b = r.b
  if (r.h === 0 && b?.phase === 'player' && !b.pro && b.charge >= 2) {
    b.pro = true
    b.charge = 0
    log(r, '切换至 Pro')
    return true
  }
}
export function playable(r, i) {
  const b = r.b,
    c = b?.hand[i]
  if (!c || b.phase !== 'player') return '正在结算'
  const a = info(c)
  if (a.fx.curse) return '诅咒无法主动打出'
  if (a.fx.loop && (!b.last || b.last.id === 126)) return '先打出一张其他牌'
  if (a.fx.copy && !b.hand.some((x) => x !== c && !info(x).fx.curse)) return '没有可复制的牌'
  if (b.energy < a.cost) return '能量不足'
  if (a.fx.pay >= r.hp) return '生命不足'
  if (a.fx.copy && b.hand.length < 2) return '需要另一张手牌'
  return ''
}
export function play(r, i, target = 0, copyIndex = -1) {
  const reason = playable(r, i)
  if (reason) return reason
  const { b, h } = r,
    c = b.hand[i],
    a = info(c),
    f = a.fx,
    e = b.mobs[target],
    dup = b.hand[copyIndex]
  if (a.target && !e?.hp) return '请选择存活目标'
  if (f.copy && (!dup || dup === c || info(dup).fx.curse)) return '选择要复制的牌'
  b.hand.splice(i, 1)
  b.energy -= a.cost
  b.played++
  r.stats.cards++
  log(r, '▸ ' + a.name)
  const wasFlash = !b.pro
  const copy = (card, n) => {
    for (let j = 0; j < n && b.hand.length < 10; j++) b.hand.push({ id: card.id, up: !!card.up, free: true })
  }
  if (b.powers.open && b.played === 1) copy(c, b.powers.open)
  if (f.loop) copy(b.last, f.loop)
  b.last = { id: c.id, up: c.up }
  if (a.owner === 5 && r.relics.includes(11) && !b.shared) {
    b.shared = true
    b.block += 3
    draw(r, 1)
  }
  if (f.pass) b.powers[f.pass] = (b.powers[f.pass] || 0) + f.value
  if (f.purge) {
    const hand = b.hand.splice(0)
    b.haze = false
    for (const x of hand) {
      if (info(x).fx.curse) exhaust(r, x)
      else {
        delete x.polluted
        b.hand.push(x)
      }
    }
  }
  if (f.inject) {
    // Copies can refill the last slot before an effect adds a status.
    if (b.hand.length === 10) b.discard.push({ id: f.inject })
    else receive(r, { id: f.inject })
  }
  if (h === 0) {
    if (!b.pro) {
      b.charge = Math.min(2, b.charge + 1)
      if (!b.bonus) {
        b.bonus = true
        draw(r, 1)
      }
    }
    if (f.charge) b.charge = 2
    if (f.switch) {
      b.pro = !b.pro
      b.charge = 0
    }
  }
  if (h === 1 && a.type === 'skill') {
    b.token += 1 + (f.token || 0) + (b.chipped ? 0 : b.powers.chip || 0)
    b.chipped = true
  }
  if (h === 2 && a.type === 'skill' && !b.bonus) {
    b.bonus = true
    b.block += 2
  }
  if (h === 3 && (f.pay || (f.drop && b.hand.length))) {
    if (f.pay) {
      r.hp -= f.pay
      for (const m of b.mobs) m.bleed += b.powers.crown || 0
    }
    if (f.drop)
      for (let j = 0; j < f.drop && b.hand.length; j++) {
        discard(r, b.hand.splice(rand(r, b.hand.length), 1)[0])
        b.drops++
        randomHit(r, b.powers.bat)
      }
    b.crit = true
    energyBonus(b)
  }
  if (h === 4 && b.played === 3) {
    b.energy++
    draw(r, 1)
    log(r, '无限饭碗 · 能量 +1')
  }
  if (f.mirror) {
    const m = intent(e)
    hit(r, e, Math.max(m.d * m.hits, f.mirror))
    b.block += Math.max(m.block, f.mirror)
  }
  if (f.disarm) e.disarm += f.disarm
  if (f.clean) b.weak = 0
  if (f.heal) heal(r, f.heal)
  if (f.copy) copy(dup, f.copy)
  if (f.lowHeal && r.hp * 2 <= r.max) heal(r, f.lowHeal)
  if (!a.attack && f.weak) e.weak += f.weak
  if (!a.attack && f.seal) e.seal = 1
  b.pets += f.pet || 0
  b.law += f.law || 0
  b.block +=
    (f.b || 0) +
    (f.petBlock || 0) * b.pets +
    (f.byToken || 0) * b.token +
    (f.lawBlock || 0) * b.law +
    (f.queueBlock || 0) * b.queue.length +
    (f.byRelic || 0) * r.relics.length
  b.energy += f.energy || 0
  if (f.flush) flush(r)
  if (f.busy) {
    b.queue.push({ c, target })
    b.block += b.powers.ram || 0
  } else if (a.attack) attack(r, f, e)
  if (!a.cost) randomHit(r, b.powers.shoal)
  draw(r, (f.draw || 0) + ((wasFlash && f.flashDraw) || 0), f.freeDraw)
  if (!f.busy) discard(r, c, true)
  check(r)
  return ''
}
export function potion(r, index) {
  if (r.b?.phase !== 'player') return
  const p = r.potions[index]
  if (p === undefined) return
  if (p === 0) {
    if (r.hp === r.max) return '生命已满'
    heal(r, 20)
  }
  if (p === 1) {
    r.b.energy += 2
    draw(r, 2)
  }
  if (p === 2) for (const e of r.b.mobs) hit(r, e, 18)
  log(r, '饮用 · ' + potions[p][0])
  r.potions.splice(index, 1)
  check(r)
}
export function end(r) {
  const b = r.b
  if (b?.phase !== 'player') return
  b.phase = 'enemy'
  for (const c of b.hand.splice(0)) {
    if (info(c).fx.curse === 'oom') {
      b.hand.push(c)
      r.hp = Math.max(0, r.hp - 2)
      log(r, '显存溢出 · 生命 −2')
    } else discard(r, c)
  }
  if (!r.hp) {
    check(r)
    return
  }
  b.weak = Math.max(0, b.weak - 1)
  b.block += (2 + (b.powers.armor || 0)) * b.pets
  for (let i = 0; i < b.pets; i++) {
    const t = b.mobs.filter((e) => e.hp).sort((a, d) => a.hp - d.hp)[0]
    if (t) hit(r, t, 4 + (b.powers.feral || 0))
  }
  for (const e of b.mobs)
    if (e.hp && e.bleed) {
      hit(r, e, e.bleed, true)
      e.bleed--
    }
  b.actor = 0
  check(r)
}
// Enemy resolution is stepped so the interface can animate and save each action separately.
export function step(r) {
  const b = r.b
  if (b?.phase !== 'enemy') return
  if (b.actor >= b.mobs.length) {
    begin(r)
    return
  }
  const e = b.mobs[b.actor++]
  if (!e.hp) return
  const a = intent(e)
  if (e.down) {
    log(r, e.name + ' · 倒地跳过行动')
    e.down = false
    e.step++
    return
  }
  e.seal = 0
  e.block = a.block
  e.power += a.power
  e.step++
  if (a.curse) b.weak = 1
  if (a.d) log(r, `${e.name} 攻击 ${a.d} × ${a.hits}`)
  for (let i = 0; i < a.hits && a.d && e.hp && r.hp; i++) {
    const blocked = Math.min(a.d, b.block)
    b.block -= blocked
    r.hp = Math.max(0, r.hp - a.d + blocked)
    if (r.h === 2 && blocked && r.hp) {
      const counter = b.law + ((e.weak && b.powers.thorn) || 0)
      hit(r, e, counter)
      b.block += b.powers.bell || 0
      b.weak = 0
      log(r, '戒律反击 · ' + counter)
    }
  }
  e.disarm = Math.max(0, e.disarm - 1)
  e.weak = Math.max(0, e.weak - 1)
  check(r)
}
function check(r) {
  if (!r.hp) {
    r.screen = 'lost'
    r.b = null
    return
  }
  if (r.b.mobs.some((e) => e.hp)) return
  r.b = null
  const elite = r.room === 'elite',
    gold = elite ? 50 : 22 + rand(r, 12)
  money(r, gold)
  if (r.relics.includes(5)) heal(r, 6)
  if (r.room === 'boss') {
    r.screen = 'won'
    return
  }
  const loot = elite ? gainRelic(r, randomRelic(r)) : null
  let p = null
  if (r.potions.length < 3 && rand(r, 3) === 0) {
    const id = rand(r, 3)
    r.potions.push(id)
    p = potions[id][0]
  }
  r.reward = { gold, loot, p, cards: choices(r, elite) }
  r.screen = 'reward'
}
