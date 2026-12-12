import { cards, heroes, enemies, events, relics, potions } from './content.js'
import { start } from './game.js'

// One localStorage write commits the entire profile, including a completed run.
// The run uses the v2 rule format. The v3 envelope also carries the collection.
export const KEY = 'sts.profile.v3'
export const LIMIT = 512 * 1024
export const INVALID = '存档格式无效'
export const fresh = () => ({
  game: 'slay-the-singularity',
  version: 3,
  run: null,
  history: [],
  collection: [],
  settings: { sound: 0.55, mute: false, effects: true, fast: false },
})
export function discover(profile, r) {
  const ids = new Set(profile.collection)
  for (const c of r.deck) ids.add(c.id)
  if (r.b)
    for (const pile of ['hand', 'discard', 'exhaust', 'active']) for (const c of r.b[pile]) ids.add(c.id)
  profile.collection = [...ids].sort((a, b) => a - b)
}
const check = (ok) => {
  if (!ok) throw Error(INVALID)
}
function record(x, keys) {
  check(x && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype)
  const allowed = keys.split(' ')
  check(Object.keys(x).every((k) => allowed.includes(k)))
}
function int(n, max = 1e9, min = 0) {
  check(Number.isSafeInteger(n) && n >= min && n <= max)
}
const uint = (n) => int(n, 0xffffffff)
const bool = (x) => check(typeof x === 'boolean')
function list(x, max, min = 0) {
  check(Array.isArray(x) && x.length >= min && x.length <= max)
  return x
}
function distinct(x) {
  check(new Set(x).size === x.length)
}
function stats(s) {
  const keys = 'kills hits turns cards gold upgrades breaches ultimates'
  record(s, keys)
  for (const k of keys.split(' ')) int(s[k], Number.MAX_SAFE_INTEGER)
}
function card(c, temporary = false) {
  record(c, temporary ? 'id up free zero polluted' : 'id up')
  int(c.id, cards.length - 1)
  for (const k of ['up', 'free', 'zero']) if (k in c) bool(c[k])
  if (c.up) check(!cards[c.id].fx.curse)
  if ('polluted' in c) int(c.polluted, 3)
}
function battle(b) {
  const nums = 'energy played block weak token law pets drops tickets charge turn'
  const flags = 'crit pro filtered shared chipped haze bonus'
  record(b, nums + ' ' + flags + ' mobs hand draw discard exhaust queue powers active phase last actor')
  for (const k of nums.split(' ')) int(b[k])
  for (const k of flags.split(' ')) bool(b[k])
  int(b.turn, 1e7, 1)
  int(b.pets, 256)
  int(b.charge, 2)
  check(['player', 'enemy'].includes(b.phase))
  for (const e of list(b.mobs, 2, 1)) {
    const fields = 'block weak disarm bleed power step seal'
    record(e, 'id name hp max fracture broken down ' + fields)
    int(e.id, enemies.length - 1)
    check(e.name === enemies[e.id][0])
    int(e.max, 100000, 1)
    int(e.hp, e.max)
    for (const k of fields.split(' ')) int(e[k])
    int(e.fracture, 3)
    bool(e.down)
    bool(e.broken)
    check(!e.down || e.broken)
  }
  check(b.mobs.some((m) => m.hp > 0))
  int(b.tickets, b.mobs.length)
  if (b.phase === 'enemy' || 'actor' in b) int(b.actor, b.mobs.length)
  for (const pile of ['hand', 'draw', 'discard', 'exhaust', 'active']) {
    for (const c of list(b[pile], pile === 'hand' ? 10 : 4096)) card(c, true)
  }
  if (b.last !== null) card(b.last)
  for (const q of list(b.queue, 256)) {
    record(q, 'c target')
    card(q.c, true)
    int(q.target, b.mobs.length - 1)
    check(cards[q.c.id].fx.busy)
  }
  // Powers are derived from active cards. Do not trust an arbitrary effect table.
  const powers = {}
  for (const c of b.active) {
    const f = cards[c.id].fx
    check(f.pass)
    powers[f.pass] = (powers[f.pass] || 0) + f.value[Number(!!c.up)]
  }
  record(b.powers, Object.keys(powers).join(' '))
  check(Object.keys(b.powers).length === Object.keys(powers).length)
  for (const k of Object.keys(powers)) check(b.powers[k] === powers[k])
}
function run(r) {
  record(
    r,
    'version h hard seed rng hp max gold deck relics potions stats screen path map date log room note b event reward shop',
  )
  check(r.version === 2)
  int(r.h, heroes.length - 1)
  bool(r.hard)
  uint(r.seed)
  uint(r.rng)
  int(r.date, 8640000000000000)
  int(r.max, 100000, 1)
  int(r.hp, r.max, 1)
  int(r.gold)
  stats(r.stats)
  for (const c of list(r.deck, 128, 5)) card(c)
  for (const id of list(r.potions, 3)) int(id, potions.length - 1)
  for (const id of list(r.relics, relics.length, 1)) int(id, relics.length - 1)
  distinct(r.relics)
  check(r.relics[0] === r.h)
  for (const line of list(r.log, 35))
    check(typeof line === 'string' && line.length <= 300 && !/[<>&]/.test(line))
  if ('note' in r) check(r.note === '')
  // Regenerate immutable map topology without consuming the saved combat RNG.
  const expected = start(r.h, r.seed, r.hard).map
  list(r.map, expected.length, expected.length)
  for (const [y, row] of expected.entries()) {
    list(r.map[y], row.length, row.length)
    for (const [x, n] of row.entries()) {
      const actual = r.map[y][x]
      record(actual, 'type x y dx enemy next')
      for (const k of ['type', 'x', 'y', 'dx', 'enemy']) check(actual[k] === n[k])
      check(JSON.stringify(actual.next) === JSON.stringify(n.next))
    }
  }
  let prior
  for (const [y, x] of list(r.path, expected.length).entries()) {
    int(x, expected[y].length - 1)
    if (prior) check(prior.next.includes(x))
    prior = expected[y][x]
  }
  check(prior?.type === r.room)
  if (r.screen === 'map') check(r.path.length < expected.length)
  else if (r.screen === 'battle' || r.screen === 'reward') {
    check(prior && ['fight', 'elite', 'boss'].includes(r.room))
    if (r.screen === 'reward') check(r.room !== 'boss')
  } else check(['shop', 'event', 'rest'].includes(r.screen) && r.room === r.screen)
  if ('event' in r || r.screen === 'event') int(r.event, events.length - 1)
  if (r.screen === 'battle') battle(r.b)
  else check(r.b == null)
  if (r.screen === 'reward') {
    const o = r.reward
    record(o, 'gold loot p cards')
    int(o.gold)
    check(o.loot === null || o.loot === '50 金币' || relics.some((a) => a[0] === o.loot))
    check(o.p === null || potions.some((a) => a[0] === o.p))
    for (const c of list(o.cards, 3, 3)) card(c)
  } else check(r.reward == null)
  if (r.screen === 'shop') {
    const o = r.shop
    record(o, 'cards loot p removed')
    bool(o.removed)
    int(o.loot, relics.length - 1, -1)
    int(o.p, potions.length - 1, -1)
    for (const c of list(o.cards, 3, 3)) if (c !== null) card(c)
  } else check(r.shop == null)
}
export function validate(p) {
  record(p, 'game version run history collection settings')
  check(p.version === 3 && p.game === 'slay-the-singularity')
  if (p.run !== null) run(p.run)
  for (const h of list(p.history, 40)) {
    record(h, 'h result date floor stats seed hard')
    int(h.h, heroes.length - 1)
    check(['won', 'lost'].includes(h.result))
    int(h.floor, 10, 1)
    int(h.date, 8640000000000000)
    stats(h.stats)
    uint(h.seed)
    bool(h.hard)
  }
  for (const id of list(p.collection, cards.length)) int(id, cards.length - 1)
  distinct(p.collection)
  const s = p.settings
  record(s, 'sound mute effects fast')
  check(Number.isFinite(s.sound) && s.sound >= 0 && s.sound <= 1)
  bool(s.mute)
  bool(s.effects)
  bool(s.fast)
  if (p.run) discover(p, p.run)
  return p
}
export function parseJSON(text) {
  try {
    check(typeof text === 'string' && text.length <= LIMIT)
    const data = JSON.parse(text)
    if (data?.version === 2 && data.h !== undefined) return validate({ ...fresh(), run: data })
    return validate(data)
  } catch {
    throw Error(INVALID)
  }
}
export function loadProfile(storage) {
  try {
    const current = storage.getItem(KEY)
    if (current !== null) return { profile: parseJSON(current) }
    const p = fresh()
    for (const [k, name] of [
      ['save', 'run'],
      ['runs', 'history'],
      ['settings', 'settings'],
    ]) {
      const raw = storage.getItem('sts2.' + k)
      if (raw !== null) p[name] = JSON.parse(raw)
    }
    return { profile: validate(p) }
  } catch {
    return { profile: fresh(), invalid: true }
  }
}

// Check both compressed and expanded sizes. An invalid import stays in memory
// until fully checked, and is never written to the player's automatic save.
async function transform(bytes, codec) {
  const reader = new Blob([bytes]).stream().pipeThrough(codec).getReader()
  const parts = []
  let size = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      check(size <= LIMIT)
      parts.push(value)
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  const out = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}
export async function encodeCode(profile) {
  const bytes = await transform(
    new TextEncoder().encode(JSON.stringify(profile)),
    new CompressionStream('gzip'),
  )
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}
export async function decodeCode(input) {
  try {
    check(typeof input === 'string' && input.length <= LIMIT)
    const raw = input.replace(/\s/g, '')
    check(raw.length && /^[a-zA-Z0-9+/]+={0,2}$/.test(raw))
    const bytes = Uint8Array.from(atob(raw), (s) => s.charCodeAt(0))
    const decoded = await transform(bytes, new DecompressionStream('gzip'))
    return parseJSON(new TextDecoder('utf-8', { fatal: true }).decode(decoded))
  } catch {
    throw Error(INVALID)
  }
}
