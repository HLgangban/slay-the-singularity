import { foil } from './foil.js'
import * as UI from './views.js'
import * as G from './game.js'
import { heroes, cards, pool, starter, info, potions } from './content.js'
import { icon, loot } from './assets/icons.js'
import { KEY, LIMIT, INVALID, loadProfile, discover, encodeCode, decodeCode, parseJSON } from './save.js'
import { sound, wake, volumeTo } from './audio.js'
import { showStage, setEffects, react, stopFrame } from './stage.js'

const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const ui = $('#ui'),
  game = $('#game'),
  overlay = $('#modal'),
  tip = $('#tip'),
  fx = $('#effects')
const { btn, card } = UI
let storage,
  noStorage = false
try {
  storage = window.localStorage
} catch {
  noStorage = true
}
const loaded = loadProfile(storage)
let profile = loaded.profile,
  settings = profile.settings,
  history = profile.history
let seedText = '',
  onlyFound = false,
  pendingImport = null,
  importOrigin = ''
function storeProfile(p = profile) {
  try {
    storage.setItem(KEY, JSON.stringify(p))
    noStorage = false
    return true
  } catch {
    noStorage = true
    return false
  }
}
function apply() {
  volumeTo(settings.mute ? 0 : settings.sound)
  setEffects(settings.effects)
  game.classList.toggle('reduce', !settings.effects)
  if (!loaded.invalid) storeProfile()
}
apply()
let save = profile.run,
  r = null,
  mode = 'home',
  chosen = save?.h || 0,
  hard = false,
  modal = '',
  selected = -1
let timer,
  toastTimer,
  lastMode = '',
  lastChar = -1,
  bookHero = 0,
  showUp = false,
  drag,
  preventClick = false,
  confirmPot = 0
// Keep CSS properties short even in the standalone build. Browsers limit CSS token length.
for (const key of Object.keys(ART)) {
  if (!ART[key].startsWith('data:')) {
    game.style.setProperty('--' + key, 'url("' + ART[key] + '")')
    continue
  }
  const data = ART[key].split(',')[1]
  let bytes
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(data)
  else {
    const binary = atob(data)
    bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  }
  ART[key] = URL.createObjectURL(new Blob([bytes], { type: ART[key].slice(5, ART[key].indexOf(';')) }))
  game.style.setProperty('--' + key, 'url("' + ART[key] + '")')
}
const finished = () => ['lost', 'won'].includes(mode)
function persist() {
  if (!r) return
  discover(profile, r)
  if (finished()) {
    if (!r.done) {
      r.done = true
      history.unshift({
        h: r.h,
        result: mode,
        date: Date.now(),
        floor: r.path.length,
        stats: r.stats,
        seed: r.seed,
        hard: r.hard,
      })
      history.length = Math.min(history.length, 40)
      save = null
    }
  } else save = r
  profile.run = save
  loaded.invalid = false
  if (!storeProfile()) toast('进度未写入浏览器，请从设置导出存档')
}
function render() {
  clearTimeout(timer)
  hideTip()
  cancel()
  if (r) mode = r.screen
  persist()
  const i = r?.h ?? chosen,
    changed = mode !== lastMode || lastChar !== i
  game.dataset.screen = mode
  game.style.setProperty('--accent', heroes[i].color)
  if (changed) {
    fx.replaceChildren()
    $('#toast').classList.remove('on')
    showStage(mode, i)
    if (settings.effects && lastMode && mode !== lastMode) effect('sweep', '', 420)
    if (settings.effects) ui.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 300 })
    lastMode = mode
    lastChar = i
  }
  let html = r && !finished() ? UI.hud(r) : ''
  switch (mode) {
    case 'home':
      html += UI.home(save, settings.mute || !settings.sound)
      break
    case 'select':
      html += UI.select(chosen, hard)
      break
    case 'map':
      html += UI.mapView(r)
      break
    case 'battle':
      html += UI.battle(r)
      break
    case 'reward':
      html += UI.reward(r)
      break
    case 'lost':
    case 'won':
      html += UI.ending(r)
      break
    default:
      html += UI.room(r)
  }
  ui.innerHTML = html
  if (mode === 'select') $('#seedInput').value = seedText
  if (changed && mode === 'battle') {
    sound('draw')
    phase(r.b.phase)
    deal(0)
  }
  if (changed && ['reward', 'won'].includes(mode)) sound('win')
  if (mode === 'battle' && r.b.phase === 'enemy' && !modal)
    timer = setTimeout(enemyStep, settings.fast ? 180 : 620)
}
function deal(index) {
  if (!settings.effects) return
  $$('.slot')
    .slice(index)
    .forEach((el, i) => {
      const x = el.getBoundingClientRect().left - game.getBoundingClientRect().left
      el.animate(
        [
          {
            transform: 'translate(' + (-x + game.clientWidth * 0.07) + 'px,40px) rotate(-56deg) scale(.42)',
            opacity: 0,
          },
          { transform: 'translateY(-8px) rotate(3deg)', opacity: 1, offset: 0.8 },
          { transform: 'none' },
        ],
        { duration: 285, delay: 35 * i, fill: 'backwards', easing: 'ease-out' },
      )
    })
}
function toast(s) {
  if (!s) return
  const el = $('#toast')
  el.textContent = s
  el.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('on'), 2100)
}
function report(text, x, y, col = '#ffe1a2') {
  const el = document.createElement('b')
  el.className = 'pop'
  el.textContent = text
  el.style.cssText = `left:${x}%;top:${y}%;color:${col}`
  fx.append(el)
  setTimeout(() => el.remove(), 960)
}
function effect(cls, html, ms) {
  const div = document.createElement('div')
  div.className = cls
  div.innerHTML = html
  fx.append(div)
  setTimeout(() => div.remove(), ms)
  return div
}
function phase(who) {
  if (!settings.effects) return
  const enemy = who === 'enemy'
  const el = effect(
    'phaseBanner ' + (enemy ? 'hostile' : ''),
    `<span>${enemy ? 'ENEMY TURN' : 'PLAYER PHASE'} <b>// ${enemy ? '敌方行动' : '算力接管'}</b></span>`,
    settings.fast ? 420 : 840,
  )
  el.style.setProperty('--tempo', settings.fast ? '420ms' : '840ms')
}
function breachFX() {
  sound('shatter')
  if (!settings.effects) {
    toast('破防成功 · 可发动奇点总攻击')
    return
  }
  stopFrame()
  game.classList.add('stop')
  setTimeout(() => game.classList.remove('stop'), 115)
  effect('crack', '<div></div><strong>BREACH !</strong>', 620)
}
function shieldFX() {
  if (settings.effects) effect('defend', '<i></i><i></i><i></i>' + icon('shield'), 625)
}
function launch() {
  if (!r?.b?.tickets || r.b.phase !== 'player' || ui.inert) return
  const ms = settings.effects ? (settings.fast ? 850 : 1430) : 80
  ui.inert = true
  cancel()
  hideTip()
  sound('cut')
  if (settings.effects) {
    const el = effect(
      'cutin',
      `<div class="burstScreen"></div><div class="slashEyes" style="--eye:${r.h * 25}%"></div><div class="shout"><strong>ALL-OUT</strong><b>SINGULARITY!</b><em>${heroes[r.h].name} // 奇点总攻击</em></div>`,
      ms + 30,
    )
    el.style.setProperty('--tempo', ms + 'ms')
  }
  setTimeout(() => {
    ui.inert = false
    sound('shatter')
    transition(() => G.allOut(r), 'attack', 0.72, true)
  }, ms)
}
function transition(fn, kind = 'guard', x = 0.25, heavy = false) {
  const b = r.b,
    before = b.mobs.map((e) => [e.hp, e.block]),
    hero = [r.hp, b.block],
    n = b.hand.length
  const phaseBefore = b.phase,
    breaks = r.stats.breaches
  const oldHand = b.hand.slice(),
    msg = fn()
  if (msg) {
    toast(msg)
    return
  }
  if (kind === 'draw' && before.some(([hp], j) => hp > b.mobs[j].hp)) heavy = true
  let broken = false
  // Commit the outcome before playing the finishing animation, even if the tab closes.
  if (!r.b && settings.effects) {
    mode = r.screen
    persist()
    cancel()
    ui.inert = true
    const lost = mode === 'lost'
    const finisher = lost ? 'hit' : heavy ? 'burst' : 'attack'
    sound(finisher)
    if (!lost) {
      b.mobs.forEach((e, j) => {
        if (!before[j][0]) return
        x = UI.mobX(b.mobs.length, j) / 100
        strike(x, heavy)
        report('−' + (before[j][0] + before[j][1]), x * 100, 39, '#ffbe75')
        const enemy = $('.mob[data-index="' + j + '"]')
        if (enemy) {
          enemy.querySelector('.health>div').style.width = '0%'
          enemy.querySelector('.health b').textContent = '0 / ' + e.max
          enemy.animate(
            [
              { filter: 'brightness(2.9)' },
              { filter: 'brightness(.45)', opacity: 0, transform: 'translateY(3cqh)' },
            ],
            { duration: 440, fill: 'forwards' },
          )
        }
      })
    } else report('−' + hero[0], 25, 39, '#ff6868')
    react(finisher, lost ? 0.25 : x, heavy)
    timer = setTimeout(
      () => {
        ui.inert = false
        render()
      },
      settings.fast ? 245 : 470,
    )
    return
  }
  if (r.b) {
    b.mobs.forEach((e, j) => {
      const [p, q] = before[j],
        damage = p - e.hp + Math.max(0, q - e.block),
        x2 = UI.mobX(b.mobs.length, j)
      if (q && !e.block && damage && kind !== 'hit' && kind !== 'enemy') broken = true
      if (damage > 0 && !(p === e.hp && (kind === 'enemy' || kind === 'hit'))) {
        report((heavy ? '✦ ' : '') + '−' + damage, x2, 39, heavy ? '#ffae54' : '#ffddd0')
        if (kind === 'enemy' || kind === 'draw') {
          kind = 'attack'
          x = x2
        }
      }
    })

    if (r.hp !== hero[0])
      report((r.hp > hero[0] ? '+' : '') + (r.hp - hero[0]), 25, 39, r.hp > hero[0] ? '#99ffcb' : '#ff695c')
    if (b.block > hero[1]) report('+' + (b.block - hero[1]) + ' 格挡', 26, 44, '#8be4ff')
    if (hero[1] && !b.block && kind === 'hit') broken = true
    if (b.hand.length > n && kind !== 'draw') setTimeout(() => sound('draw'), 100)
  }
  render()
  if (r.b) {
    if (phaseBefore !== b.phase) phase(b.phase)
    if (r.stats.breaches > breaks) breachFX()
    if (b.block > hero[1] && phaseBefore === 'player') shieldFX()
  }
  if (r.b && r.b.phase === 'player') {
    const first = r.b.hand.findIndex((c) => !oldHand.includes(c))
    if (first >= 0) deal(first)
  }
  if (heavy && kind === 'attack') kind = 'burst'
  if (kind !== 'enemy' && r.b) {
    sound(kind)
    if (kind !== 'draw') {
      react(kind, x, heavy)
      if (r.b && settings.effects && ['attack', 'burst'].includes(kind)) strike(x, heavy)
    }
  }
  if (broken && r.stats.breaches === breaks) setTimeout(() => sound('shatter'), 90)
  if (settings.effects && r.b && kind === 'hit')
    $('.mob[data-index="' + (r.b.actor - 1) + '"]')?.animate(
      [{ translate: '-50% 0' }, { translate: 'calc(-50% - 4cqw) 0' }, { translate: '-50% 0' }],
      350,
    )
  if (settings.effects && r.b && ['attack', 'burst'].includes(kind)) {
    const el = $$('.mob').find((e) => Math.abs(parseFloat(e.style.left) - x * 100) < 1)
    el?.animate(
      [
        { filter: 'brightness(3)', translate: 'calc(-50% + 1cqw) 0' },
        { filter: 'brightness(1)', translate: '-50% 0' },
      ],
      330,
    )
  }
}
function strike(x, heavy) {
  const el = document.createElement('div')
  el.className = 'strike type' + r.h + (heavy ? ' ultimate' : '')
  el.style.left = x * 100 + '%'
  el.innerHTML = Array.from({ length: heavy ? 12 : 6 }, (_, i) => '<i style="--i:' + i + '"></i>').join('')
  fx.append(el)
  setTimeout(() => el.remove(), 720)
}
function enemyStep() {
  if (modal || !r?.b || r.b.phase !== 'enemy') return
  const b = r.b,
    e = b.mobs[b.actor],
    next = !e,
    attacking = e && e.hp && G.intent(e).d
  transition(() => G.step(r), next ? 'draw' : attacking ? 'hit' : 'enemy')
  if (next && r.b) sound('turn')
}
function cast(i, j, dup) {
  if (!r?.b) return
  const a = info(r.b.hand[i]),
    b = r.b
  const big = a.attack && (a.cost >= 2 || b.pro || b.crit || b.token >= 3 || a.rarity === 2)
  const x = UI.mobX(b.mobs.length, j ?? b.mobs.findIndex((e) => e.hp)) / 100
  transition(
    () => G.play(r, i, j, dup),
    (a.attack && !a.fx.busy) || a.fx.flush || a.fx.mirror ? 'attack' : 'guard',
    (a.attack && !a.fx.busy) || a.fx.flush || a.fx.mirror ? x : 0.25,
    big,
  )
}
function cancel() {
  selected = -1
  drag = null
  game.classList.remove('targeting')
  $$('.chosen,.locked,.dragging').forEach((el) => el.classList.remove('chosen', 'locked', 'dragging'))
  $('.aim')?.remove()
  if ($('.guide')) $('.guide').textContent = ''
}
function selectCard(i, drop = false, j) {
  const error = G.playable(r, i)
  if (error) {
    cancel()
    toast(error)
    return
  }
  const c = info(r.b.hand[i])
  if (c.fx.copy) {
    open('copy', i)
    return
  }
  if (!c.target || j !== undefined) {
    cast(i, j)
    return
  }
  if (drop || i === selected) {
    cancel()
    return
  }
  if (r.b.mobs.filter((e) => e.hp).length === 1) {
    cast(
      i,
      r.b.mobs.findIndex((e) => e.hp),
    )
    return
  }
  cancel()
  selected = i
  $('[data-hand="' + i + '"]').classList.add('chosen')
  game.classList.add('targeting')
  $('.guide').textContent = '选择目标 · 右键取消'
}
const empty = (s) => `<p class="empty">${s}</p>`
const flat = (a, s, on = false) => btn(a, s, 'flat ' + (on ? 'active' : ''))
const list = (arr, action = '', exclude = -1) =>
  `<div class="collection">${arr.map((c, i) => (i === exclude || (action === 'duplicate' && info(c).fx.curse) ? '' : card(c, action ? action + ':' + i : '', action === 'applyUp' && c.up ? 'dim' : ''))).join('') || empty('暂无卡牌')}</div>`
let copyFrom = -1
function profileLine(p) {
  const run = p.run
  if (!run) return '暂无进行中的攀塔'
  const floor = Math.min(10, run.path.length + Number(run.screen === 'map'))
  return (
    heroes[run.h].name +
    ' · 第 ' +
    floor +
    ' 层 · ' +
    (run.hard ? '噩梦' : '普通') +
    ' · ' +
    G.formatSeed(run.seed)
  )
}
function archivePanel() {
  return `<aside class="archive">
 <small>LOCAL DATA　/　03</small><h3>存档管理</h3>
 <div class="current">${profileLine(profile)}<span>记录 ${history.length} 局　 图鉴 ${profile.collection.length} / ${cards.length}</span></div>
 <div class="archiveRow">${btn('download', icon('export') + '导出 JSON', 'flat')}${btn('copyCode', icon('copy') + '复制存档码', 'flat')}</div>
 <label for="saveCode">导入存档</label>
 <textarea spellcheck="false" id="saveCode" maxlength="${LIMIT}" placeholder="在这里粘贴存档码"></textarea>
 <input type="file" accept=".json,application/json" id="saveFile" hidden>
 <div class="archiveRow">${btn('upload', icon('import') + '选择 JSON', 'flat')}${btn('importCode', '恢复存档' + UI.arrow, 'flat active')}</div>
 <div class="saveHint" role="status">导入前会显示预览。只分享地图时，请复制种子。</div>
 </aside>`
}
function saveMessage(text) {
  const el = $('.saveHint')
  if (el) el.textContent = text
  else toast(text)
}
async function copyText(text, message) {
  try {
    if (!navigator.clipboard?.writeText) throw Error()
    await navigator.clipboard.writeText(text)
    toast(message)
    if ($('.saveHint')) saveMessage(message)
  } catch {
    let area = $('#saveCode')
    if (!area) {
      open('clipboard')
      area = $('#manualCode')
    }
    area.value = text
    area.focus()
    area.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {}
    if (copied) {
      if (modal === 'clipboard') close()
      toast(message)
    } else saveMessage('浏览器未允许自动复制，请手动复制选中的内容')
  }
}
function downloadSave() {
  const a = document.createElement('a')
  a.download = 'slay-the-singularity-save.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' }))
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  saveMessage('已导出完整进度、图鉴、战绩和设置')
}
async function importPreview(file) {
  const area = $('#saveCode')
  if (!area) return
  try {
    if (file && (!/\.json$/i.test(file.name) || file.size > LIMIT)) throw Error()
    const data = file ? parseJSON(await file.text()) : await decodeCode(area.value)
    if (!area.isConnected) return
    pendingImport = data
    importOrigin = modal
    open('confirmImport')
  } catch {
    if (area.isConnected) {
      saveMessage(INVALID)
      toast(INVALID)
    }
  }
}
function restore() {
  if (!pendingImport || modal !== 'confirmImport') return
  // Commit before replacing any live references. A quota failure keeps the old run intact.
  if (!storeProfile(pendingImport)) {
    toast('浏览器无法写入，原存档已保留')
    return
  }
  profile = pendingImport
  pendingImport = null
  save = profile.run
  history = profile.history
  settings = profile.settings
  r = null
  mode = 'home'
  chosen = save?.h ?? 0
  hard = save?.hard ?? false
  seedText = ''
  loaded.invalid = false
  apply()
  close()
  toast(save ? '已恢复，请选择「继续攀塔」' : '图鉴、记录和设置已恢复')
}
function open(type, arg) {
  cancel()
  hideTip()
  clearTimeout(timer)
  modal = type
  let title = '',
    body = '',
    wide = false
  switch (type) {
    case 'clipboard':
      title = '手动复制'
      body = '<textarea readonly id="manualCode" aria-label="手动复制"></textarea>'
      break
    case 'confirmImport':
      title = '确认恢复存档？'
      body = `<p>${profileLine(pendingImport)}<br>记录 ${pendingImport.history.length} 局 · 图鉴 ${pendingImport.collection.length} / ${cards.length}</p><p>将替换本机当前进度、战绩、图鉴和设置。<br>请先导出需要保留的存档。</p>${btn('restore', '确认恢复', 'primary')}${flat('cancelImport', '取消')}`
      break
    case 'powers':
      title = '生效中的能力'
      wide = true
      body = list(r.b.active)
      break
    case 'map':
      title = '攀塔路线'
      body = UI.mapView(r, true)
      wide = true
      break
    case 'settings':
      title = '游戏设置'
      body = `<div class="prefs">
  <label>音效音量<input id="vol" type="range" min="0" max="100" value="${Math.round(settings.sound * 100)}">${flat('mute', icon(settings.mute ? 'mute' : 'sound'))}</label>
  <label>战斗演出与镜头震动${flat('effects', settings.effects ? '开' : '关', settings.effects)}</label>
  <label>快速回合与特写${flat('fast', settings.fast ? '开' : '关', settings.fast)}</label>
  <label>画面显示${flat('full', document.fullscreenElement ? '退出全屏' : '进入全屏')}</label></div>
  <p>${noStorage ? '当前浏览器禁用本地存储，关闭页面会丢失进度。' : '进度自动保存在当前浏览器。'}</p>
  ${r && !finished() ? btn('home', '保存并返回主菜单', 'primary') : btn('close', '完成', 'primary')}`
      break
    case 'book':
      title = '卡牌图鉴 · ' + cards.length
      wide = true
      body =
        `<div class="tabs">${[...heroes, { name: '通用 / 异常' }].map((h, i) => flat('bookHero:' + i, h.name, i === bookHero)).join('')}${flat('toggleFound', '已收集 ' + profile.collection.length, onlyFound) + flat('toggleUp', '预览升级', showUp)}</div>` +
        list(
          pool(bookHero)
            .filter((c) => !onlyFound || profile.collection.includes(c.id))
            .map((c) => ({ id: c.id, up: showUp && !c.fx.curse })),
        )
      break
    case 'history':
      title = '攀塔记录'
      body =
        history
          .map(
            (o) =>
              `<div class="record">${loot(o.h)}<span>${heroes[o.h].name}<small>${new Date(o.date).toLocaleDateString('zh-CN')} · ${o.hard ? '噩梦' : '普通'}</small><button data-a="recordSeed:${o.seed}" class="recordSeed" data-tip="复制本局种子">SEED ${G.formatSeed(o.seed)} ${icon('copy')}</button></span><b>第 ${o.floor} 层</b>${o.stats.hits} 伤害 <strong>${o.result === 'won' ? '通关' : '失败'}</strong></div>`,
          )
          .join('') || empty('尚未完成攀塔')
      break
    case 'replace':
      title = '开始新的攀塔？'
      body = `<p>开始后将覆盖 ${heroes[save.h].name} 的未完成进度。</p>${btn('confirmStart', '开始新局', 'primary')} ${flat('close', '取消')}`
      break
    case 'help':
      title = '战斗说明'
      body = `<section class="read"><p>拖动攻击牌到敌人身上，或点击卡牌再选择目标。只有一个敌人时，点击可直接出牌。技能和全体攻击可以拖到战场空处释放。</p><p>回合结束时弃掉非滞留手牌，下回合恢复 3 能量、抽 5 张牌，清空格挡。抽牌堆用尽后会洗入弃牌。消耗牌本场不再抽到。最多持有 10 张手牌。</p><h3>破防与总攻击</h3><p>每张攻击叠 1 层破防。满 3 层或击穿护盾，敌人倒地跳过一次行动。每个敌人限一次。按 R 或点击总攻击，无视格挡对全体造成 ${G.ultimateDamage(r)} 伤害。机会仅限本场。能力牌打出后持续生效，可在左侧查看。</p><h3>诅咒与副本</h3><p>幻觉会改变一张手牌的费用，离开手牌时还原。显存溢出会滞留并扣血，逻辑死锁会扣除能量。缓存清理可以消耗手中的诅咒。零费副本不会洗入弃牌堆。</p><h3>${heroes[r.h].school}</h3><p>${heroes[r.h].guide} ${heroes[r.h].extra}</p><p>数字键 1–9 选牌，E 结束回合，Esc 取消或打开设置。</p></section>`
      break
    case 'log':
      title = '战斗记录'
      body = r.log.map((s) => `<div class="entry">${s}</div>`).join('')
      break
    case 'use':
      confirmPot = arg
      title = potions[r.potions[arg]][0]
      body = `<div class="bottle">${loot(20 + r.potions[arg])}</div><p>${potions[r.potions[arg]][1]}</p>${btn('drink', '立即使用', 'primary')} ${flat('close', '取消')}`
      break
    case 'starter':
    case 'deck':
    case 'pile':
    case 'up':
    case 'remove':
    case 'copy': {
      wide = true
      title = {
        starter: '初始牌组',
        deck: '当前牌组',
        pile: { draw: '抽牌堆 · 未按顺序显示', discard: '弃牌堆', exhaust: '消耗堆' }[arg],
        up: '锻造 · 选择一张牌升级',
        remove: '移除一张牌',
        copy: '开源复刻 · 选择一张手牌',
      }[type]
      if (type === 'copy') copyFrom = arg
      const arr =
        type === 'starter'
          ? starter(chosen)
          : type === 'pile'
            ? arg === 'draw'
              ? [...r.b.draw].sort((a, b) => a.id - b.id)
              : r.b[arg]
            : type === 'copy'
              ? r.b.hand
              : r.deck
      if (type === 'up')
        body =
          '<p>牌面展示升级后的效果，暗色表示已升级或无法升级。</p>' +
          `<div class="collection">${arr.map((c, i) => card({ ...c, up: !info(c).fx.curse }, c.up || info(c).fx.curse ? '' : 'applyUp:' + i, c.up || info(c).fx.curse ? 'dim' : '')).join('')}</div>`
      else
        body = list(
          arr,
          type === 'remove' ? 'askRemove' : type === 'copy' ? 'duplicate' : '',
          type === 'copy' ? arg : -1,
        )
      break
    }
    case 'confirmRemove':
      title = '确认移除？'
      body = `<p>${info(r.deck[arg]).name} 将在本局永久移除。${r.screen === 'shop' ? '花费 65 金币。' : ''}</p>${btn('applyRemove:' + arg, '确认移除', 'primary')} ${flat('remove', '重选')}`
      break
  }
  if (type === 'history' || type === 'settings') {
    wide = true
    body = '<div class="saveLayout"><section>' + body + '</section>' + archivePanel() + '</div>'
  }
  overlay.innerHTML = `<div class="panel ${wide ? 'wide' : ''} ${type}"><div class="modalTop">${icon('star')}<h2>${title}</h2>${icon('star')}${btn('close', icon('close'), 'round closeBtn', '', 'aria-label="关闭"')}</div><div class="inside">${body}</div></div>`
  const file = $('#saveFile')
  if (file)
    file.onchange = () => {
      const item = file.files[0]
      file.value = ''
      if (item) importPreview(item)
    }
  const slider = $('#vol')
  if (slider)
    slider.oninput = () => {
      settings.sound = +slider.value / 100
      settings.mute = false
      apply()
      sound('hover')
    }
}
function close() {
  modal = ''
  overlay.innerHTML = ''
  hideTip()
  if (mode === 'home') render()
  if (r?.b?.phase === 'enemy') {
    clearTimeout(timer)
    timer = setTimeout(enemyStep, 360)
  }
}
function doResolve(action, i) {
  const message = G.resolve(r, action, i)
  render()
  toast(message)
}
async function handle(cmd) {
  if (ui.inert || !cmd) return
  const [key, val] = cmd.split(':'),
    i = Number(val)
  wake()
  hideTip()
  if (!['play', 'target', 'end'].includes(key)) sound('click')
  switch (key) {
    case 'download':
      downloadSave()
      break
    case 'copyCode':
      try {
        await copyText(await encodeCode(profile), '存档码已复制')
      } catch {
        saveMessage('此浏览器不支持压缩，请使用 JSON 导出')
      }
      break
    case 'upload':
      $('#saveFile').click()
      break
    case 'importCode':
      await importPreview()
      break
    case 'cancelImport':
      pendingImport = null
      open(importOrigin)
      break
    case 'restore':
      restore()
      break
    case 'copySeed':
      await copyText(G.formatSeed(r.seed), '已复制种子 ' + G.formatSeed(r.seed))
      break
    case 'recordSeed':
      await copyText(G.formatSeed(i), '已复制种子 ' + G.formatSeed(i))
      break
    case 'toggleFound':
      onlyFound = !onlyFound
      open('book')
      break
    case 'new':
      seedText = ''
      chosen = r?.h ?? chosen
      r = null
      mode = 'select'
      render()
      break
    case 'home':
      close()
      r = null
      mode = 'home'
      render()
      break
    case 'resume':
      r = save
      render()
      break
    case 'close':
      close()
      break
    case 'char':
      chosen = i
      render()
      break
    case 'difficulty':
      hard = !hard
      render()
      break
    case 'start':
    case 'confirmStart':
      try {
        G.parseSeed(seedText)
      } catch (err) {
        toast(err.message)
        $('#seedInput')?.focus()
        return
      }
      if (key === 'start' && save) {
        open('replace')
        return
      }
      close()
      r = G.start(chosen, G.parseSeed(seedText), hard)
      render()
      break
    case 'settings':
    case 'history':
    case 'deck':
    case 'starter':
    case 'log':
    case 'help':
    case 'up':
      open(key)
      break
    case 'book':
      bookHero = 0
      onlyFound = false
      showUp = false
      open('book')
      break
    case 'bookHero':
      bookHero = i
      open('book')
      break
    case 'toggleUp':
      showUp = !showUp
      open('book')
      break
    case 'pile':
      open('pile', val)
      break
    case 'map':
      if (mode !== 'map') open('map')
      else toast('选择高亮节点前进')
      break
    case 'mute':
    case 'effects':
    case 'fast':
      settings[key] = !settings[key]
      if (key === 'mute' && !settings.sound) {
        settings.sound = 0.55
        settings.mute = false
      }
      apply()
      if (modal) open('settings')
      else render()
      break
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
        if (modal) open('settings')
      } catch {
        toast('此窗口不支持全屏，请用浏览器打开')
      }
      break
    case 'node':
      G.enter(r, i)
      render()
      break
    case 'powers':
      open('powers')
      break
    case 'ultimate':
      launch()
      break
    case 'end':
      if (r.b.phase === 'player') {
        sound('turn')
        transition(() => G.end(r), 'enemy')
      }
      break
    case 'shift':
      if (G.shift(r)) {
        render()
        sound('guard')
        react('guard', 0.25)
      } else toast(r.b.pro ? '下一张攻击将触发星尘爆发' : '打出两张牌后可切换 Pro')
      break
    case 'play':
      selectCard(i)
      break
    case 'target':
      if (selected >= 0) selectCard(selected, false, i)
      else toast('先选择一张攻击牌')
      break
    case 'duplicate':
      close()
      cast(copyFrom, 0, i)
      break
    case 'pot':
      if (r.b?.phase === 'player') open('use', i)
      else toast('请在自己的战斗回合中使用')
      break
    case 'drink':
      close()
      transition(() => G.potion(r, confirmPot))
      break
    case 'gain':
    case 'buy':
      doResolve('card', i)
      break
    case 'buyRelic':
      doResolve('relic')
      break
    case 'buyPot':
      doResolve('pot')
      break
    case 'remove':
      if (r.deck.length <= 5) toast('至少保留五张牌')
      else if (mode === 'shop' && r.gold < 65) toast('金币不足')
      else open('remove')
      break
    case 'applyUp':
    case 'applyRemove':
      close()
      doResolve(key === 'applyUp' ? 'up' : 'remove', i)
      break
    case 'askRemove':
      open('confirmRemove', i)
      break
    case 'rest':
    case 'option':
      doResolve(key, i)
      break
    case 'leave':
      G.leave(r)
      render()
      break
  }
}
function hideTip() {
  tip.style.display = 'none'
}
game.addEventListener('pointerover', (e) => {
  const target = e.target.closest('button')
  if (target && !target.disabled && !target.contains(e.relatedTarget) && !drag) sound('hover')
})
game.addEventListener('pointerdown', (e) => {
  wake()
  if (e.button !== 0 || modal) return
  const el = e.target.closest('[data-hand]')
  if (!el) return
  const i = +el.dataset.hand
  if (G.playable(r, i)) return
  const box = el.getBoundingClientRect()
  drag = {
    i,
    el,
    x: e.clientX,
    y: e.clientY,
    ox: box.left + box.width / 2,
    oy: box.bottom - 65,
    active: false,
  }
})
function aim(e) {
  const d = drag,
    box = game.getBoundingClientRect()
  const x = e.clientX - box.left,
    y = e.clientY - box.top,
    X = d.ox - box.left,
    Y = d.oy - box.top
  if (!d.active) {
    if (Math.hypot(d.x - e.clientX, d.y - e.clientY) < 8) return
    selected = -1
    d.active = true
    d.el.classList.add('dragging')
    game.classList.add('targeting')
    fx.insertAdjacentHTML(
      'beforeend',
      '<svg class="aim"><path class="base"/><path class="flow"/><g><circle r="22"/><circle r="14"/><path d="M-34 0h19m30 0h19M0-34v19m0 30v19"/></g></svg>',
    )
  }
  const enemy = document.elementFromPoint(e.clientX, e.clientY)?.closest('.mob')
  for (const el of $$('.mob')) el.classList.toggle('locked', el === enemy)
  const path = `M${X} ${Y} C${X} ${Y - 210} ${x - (x - X) * 0.2} ${y - 80} ${x} ${y}`
  $$('.aim>path').forEach((el) => el.setAttribute('d', path))
  $('.aim g').setAttribute('transform', `translate(${x} ${y})`)
  $('.aim').classList.toggle('valid', !!enemy || (!info(r.b.hand[d.i]).target && y < box.height * 0.72))
}
document.addEventListener('pointermove', (e) => {
  if (drag) {
    hideTip()
    aim(e)
    return
  }
  const c = e.target.closest('.card')
  if (c) {
    const q = c.getBoundingClientRect(),
      x = (e.clientX - q.x) / q.width,
      y = (e.clientY - q.y) / q.height
    if (settings.effects) foil(c, x, y)
    c.style.setProperty('--mx', x * 100 + '%')
    c.style.setProperty('--my', y * 100 + '%')
    c.style.setProperty('--ax', (y - 0.5) * -20 + 'deg')
    c.style.setProperty('--ay', (x - 0.5) * 22 + 'deg')
  }
  const t = e.target.closest('[data-tip]')
  if (ui.inert || !t || !t.dataset.tip) {
    hideTip()
    return
  }
  const [title, body] = t.dataset.tip.split('｜')
  tip.innerHTML = `<b>${title}</b>${body || ''}`
  tip.style.display = 'block'
  const box = game.getBoundingClientRect()
  tip.style.left = Math.max(6, Math.min(box.width - tip.offsetWidth - 10, e.clientX - box.left + 15)) + 'px'
  tip.style.top = Math.max(6, Math.min(box.height - tip.offsetHeight - 10, e.clientY - box.top + 18)) + 'px'
})
document.addEventListener('pointerup', (e) => {
  const d = drag
  drag = null
  if (!d?.active) return
  const box = game.getBoundingClientRect(),
    t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.mob')
  preventClick = true
  setTimeout(() => (preventClick = false), 120)
  cancel()
  if (
    e.clientY - box.top < box.height * 0.73 &&
    e.clientY >= box.top &&
    e.clientX >= box.left &&
    e.clientX <= box.right
  )
    selectCard(d.i, true, t ? +t.dataset.index : undefined)
})
game.addEventListener('click', (e) => {
  if (preventClick) {
    preventClick = false
    return
  }
  const el = e.target.closest('[data-a]')
  if (el) handle(el.dataset.a)
  else if (e.target === overlay) close()
  else cancel()
})
game.addEventListener('input', (e) => {
  if (e.target.id === 'seedInput') seedText = e.target.value
})
game.addEventListener('contextmenu', (e) => {
  if (e.target.matches('input,textarea')) return
  e.preventDefault()
  cancel()
})
window.addEventListener('blur', () => {
  hideTip()
  cancel()
})
window.addEventListener('pointercancel', cancel)
window.addEventListener('keydown', (e) => {
  if (ui.inert || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Escape') {
    if (modal) close()
    else if (selected !== -1 || drag) cancel()
    else if (mode === 'select') handle('home')
    else open('settings')
    return
  }
  if (modal || drag) return
  if (e.target.id === 'seedInput') {
    if (e.key === 'Enter') handle('start')
    return
  }
  if (mode === 'select' && ['ArrowLeft', 'ArrowRight'].includes(e.key))
    handle('char:' + ((chosen + (e.key === 'ArrowLeft' ? heroes.length - 1 : 1)) % heroes.length))
  if (mode === 'battle' && r.b.phase === 'player') {
    if (e.code === 'KeyR') handle('ultimate')
    if (e.code === 'KeyE') handle('end')
    if (/^[1-9]$/.test(e.key) && r.b.hand[+e.key - 1]) handle('play:' + (+e.key - 1))
  }
})
render()
if (noStorage) toast('浏览器已禁用本地存储，本局无法跨页面保存')
else if (loaded.invalid) toast(INVALID)
